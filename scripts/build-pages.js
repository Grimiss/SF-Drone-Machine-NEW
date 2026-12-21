#!/usr/bin/env node
'use strict';

const fs=require('node:fs');
const path=require('node:path');

const root=path.resolve(__dirname,'..');
const output=path.join(root,'dist-pages');
const sourceAudio='Assets/test-audio.wav';
const deployedAudio='Assets/audio/startup-test-mono.wav';
const maxFileBytes=25*1024*1024;

function fail(message){throw new Error(`Pages build: ${message}`)}
function safePath(relative){
 const normalized=path.posix.normalize(relative.replaceAll('\\','/')).replace(/^\.\//,'');
 if(!normalized||normalized.startsWith('../')||path.isAbsolute(normalized))fail(`unsafe path ${relative}`);
 return normalized;
}
function copy(relative){
 relative=safePath(relative);const source=path.join(root,relative),target=path.join(output,relative);
 if(!fs.statSync(source,{throwIfNoEntry:false})?.isFile())fail(`missing runtime source ${relative}`);
 fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(source,target);
}
function wavChunks(buffer){
 if(buffer.toString('ascii',0,4)!=='RIFF'||buffer.toString('ascii',8,12)!=='WAVE')fail('startup audio is not RIFF/WAVE');
 const chunks=new Map();for(let offset=12;offset+8<=buffer.length;){const id=buffer.toString('ascii',offset,offset+4),size=buffer.readUInt32LE(offset+4),start=offset+8;if(start+size>buffer.length)fail(`invalid ${id} WAV chunk`);chunks.set(id,{start,size});offset=start+size+(size&1)}return chunks;
}
function createMonoDerivative(){
 const input=fs.readFileSync(path.join(root,sourceAudio)),chunks=wavChunks(input),fmt=chunks.get('fmt '),data=chunks.get('data');if(!fmt||!data)fail('startup WAV lacks fmt or data chunk');
 const format=input.readUInt16LE(fmt.start),channels=input.readUInt16LE(fmt.start+2),sampleRate=input.readUInt32LE(fmt.start+4),bits=input.readUInt16LE(fmt.start+14);
 if(format!==1||bits!==16||channels<1)fail(`unsupported startup WAV format ${format}/${bits}-bit/${channels}ch`);
 const frameBytes=channels*2,frames=Math.floor(data.size/frameBytes),dataBytes=frames*2,out=Buffer.allocUnsafe(44+dataBytes);
 out.write('RIFF',0);out.writeUInt32LE(out.length-8,4);out.write('WAVE',8);out.write('fmt ',12);out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(1,22);out.writeUInt32LE(sampleRate,24);out.writeUInt32LE(sampleRate*2,28);out.writeUInt16LE(2,32);out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(dataBytes,40);
 for(let frame=0;frame<frames;frame++){let sum=0;const base=data.start+frame*frameBytes;for(let channel=0;channel<channels;channel++)sum+=input.readInt16LE(base+channel*2);out.writeInt16LE(Math.max(-32768,Math.min(32767,Math.round(sum/channels))),44+frame*2)}
 const target=path.join(output,deployedAudio);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,out);return out.length;
}
function localHtmlReferences(html){return [...html.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)].map(match=>match[1]).filter(value=>!/^([a-z]+:|#|\/\/)/i.test(value))}
function assetReferences(text){return [...text.matchAll(/["'`](Assets\/[^"'`]+?)["'`]/g)].map(match=>match[1])}
function walk(directory){return fs.readdirSync(directory,{withFileTypes:true}).flatMap(entry=>{const absolute=path.join(directory,entry.name);return entry.isDirectory()?walk(absolute):[absolute]})}

fs.rmSync(output,{recursive:true,force:true});fs.mkdirSync(output,{recursive:true});copy('index.html');copy('dream-dattorro-worklet.js');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),runtimeFiles=localHtmlReferences(html).map(safePath);for(const file of runtimeFiles)copy(file);
const deployedApp=path.join(output,'app.js'),app=fs.readFileSync(deployedApp,'utf8');if(!app.includes(sourceAudio))fail('app.js no longer contains the expected startup audio URL');fs.writeFileSync(deployedApp,app.replaceAll(sourceAudio,deployedAudio));
const runtimeText=['index.html',...runtimeFiles].filter(file=>/\.(?:html|css|js)$/i.test(file)).map(file=>fs.readFileSync(path.join(output,file),'utf8')).join('\n');
for(const asset of new Set(assetReferences(runtimeText))){if(asset===deployedAudio)continue;if(asset===sourceAudio)fail('generated runtime still references oversized source audio');copy(asset)}
const derivativeBytes=createMonoDerivative(),deployedFiles=walk(output);for(const file of deployedFiles){const size=fs.statSync(file).size;if(size>maxFileBytes)fail(`${path.relative(output,file)} is ${size} bytes (limit ${maxFileBytes})`)}
for(const reference of localHtmlReferences(fs.readFileSync(path.join(output,'index.html'),'utf8'))){if(!fs.statSync(path.join(output,safePath(reference)),{throwIfNoEntry:false})?.isFile())fail(`index.html reference missing: ${reference}`)}
for(const asset of assetReferences(fs.readFileSync(deployedApp,'utf8'))){if(!fs.statSync(path.join(output,safePath(asset)),{throwIfNoEntry:false})?.isFile())fail(`app.js runtime asset missing: ${asset}`)}
if(fs.existsSync(path.join(output,sourceAudio))||fs.existsSync(path.join(output,'Assets/Test Audio')))fail('oversized test audio leaked into deployment output');
console.log(`Built dist-pages: ${deployedFiles.length} files; startup derivative ${derivativeBytes} bytes; largest file ${Math.max(...deployedFiles.map(file=>fs.statSync(file).size))} bytes.`);
