const test=require('node:test');
const assert=require('node:assert/strict');
const routing=require('../../d84m-routing.js');

test('D84M exposes all approved Working Loop assignments',()=>{
 assert.deepEqual(Object.keys(routing.TARGETS),['CH1','CH2','CH3','CH4','CH1&2','CH3&4']);
 assert.deepEqual(routing.channels('CH1&2'),[0,1]);assert.deepEqual(routing.channels('CH3&4'),[2,3]);
});

test('a stereo object remains one object on a single stereo-capable channel',()=>{
 const stereo={channels:2},tracks=Array.from({length:4},()=>({content:null,name:'EMPTY'}));routing.assign(tracks,'CH3',stereo);
 assert.equal(tracks[2].content,stereo);assert.equal(tracks[0].content,null);assert.equal(tracks[3].content,null);
});

test('commit contribution selection leaves unrelated D84M channels intact',()=>{
 const tracks=['a','b','c','d'].map(content=>({content})),before=tracks.map(x=>x.content);
 assert.deepEqual(routing.contribution(tracks,[0,1]).map(x=>x.content),['a','b']);assert.deepEqual(tracks.map(x=>x.content),before);
});
