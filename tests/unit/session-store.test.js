const test=require('node:test');
const assert=require('node:assert/strict');
const SessionStore=require('../../session-store.js');

function fakeBuffer(channels){return {sampleRate:48000,length:channels[0].length,numberOfChannels:channels.length,getChannelData:i=>channels[i]}}
test('session audio packing copies platform buffers and round-trips channels',()=>{const left=Float32Array.from([.1,.2]),right=Float32Array.from([-.1,-.2]),source=fakeBuffer([left,right]),packed=SessionStore.packAudio(source);source.getChannelData(0)[0]=.9;const context={createBuffer:(count,length,sampleRate)=>{const channels=Array.from({length:count},()=>new Float32Array(length));return {numberOfChannels:count,length,sampleRate,copyToChannel:(data,i)=>channels[i].set(data),getChannelData:i=>channels[i]}}},restored=SessionStore.unpackAudio(packed,context);assert.equal(restored.sampleRate,48000);assert.deepEqual(restored.getChannelData(0),Float32Array.from([.1,.2]));assert.deepEqual(restored.getChannelData(1),right)});
