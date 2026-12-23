'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const app=fs.readFileSync('js/app.js','utf8');
const block=app.slice(app.indexOf('  function tick() {'),app.indexOf('  setInterval(tick, 1000);'));
let calls=[];let state={loaded:true,mode:'radio',currentId:'old'};
let ctx={state,nativeBridge:false,document:{hidden:false},navigator:{onLine:false},radioWantsPlayback:true,audio:{ended:false,paused:false,readyState:4,currentTime:24},getRadioInfo:()=>({track:{id:'new'},offset:0}),updateProgress:()=>calls.push('progress'),loadTrack:()=>calls.push('load'),requestPlay:()=>calls.push('play'),renderRadio:()=>{},renderPlayer:()=>{},renderQueue:()=>{},prepareNextAudio:()=>{},clockFmt:()=>"",$:()=>({textContent:''}),Date,Math};vm.createContext(ctx);vm.runInContext(block,ctx);ctx.tick();assert.deepEqual(calls,['progress']);assert.equal(state.currentId,'old');ctx.navigator.onLine=true;ctx.tick();assert.equal(state.currentId,'new');assert.ok(calls.includes('load'));console.log('BUFFER OK: preserva faixa ao perder rede e retoma relógio ao reconectar.');
