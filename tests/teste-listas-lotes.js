'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const app=fs.readFileSync('js/app.js','utf8');
const start=app.indexOf('  function renderOffline() {'),end=app.indexOf('  function jumpToDownloads(',start);
assert.ok(start>=0 && end>start);
const tracks=Array.from({length:95},(_,i)=>({id:'id'+i,src:'track'+i,duration:60}));
const elements=new Map(),$=id=>{if(!elements.has(id))elements.set(id,{innerHTML:'',textContent:''});return elements.get(id)};
const state={};
const ctx={state,$,LIST_BATCH_SIZE:40,libraryTracks:()=>tracks,offlineSources:new Set(['track90']),offline:{absolute:s=>s},
  songRow:t=>'<div data-track="'+t.id+'"></div>',empty:()=>'<div>vazio</div>',
  moreTracksButton:(action,shown,total)=>shown<total?'<button data-action="'+action+'">'+shown+' de '+total+'</button>':''};
vm.createContext(ctx);vm.runInContext(app.slice(start,end),ctx);
ctx.renderOffline();
assert.equal(($('offline-available-tracks').innerHTML.match(/data-track=/g)||[]).length,40);
assert.match($('offline-available-tracks').innerHTML,/data-action="more-offline"/);
assert.match($('offline-tracks').innerHTML,/data-track="id90"/,'Música salva não deve desaparecer');
state._offlineLimit=80;ctx.renderOffline();
assert.equal(($('offline-available-tracks').innerHTML.match(/data-track=/g)||[]).length,80);
state._offlineLimit=120;ctx.renderOffline();
assert.equal(($('offline-available-tracks').innerHTML.match(/data-track=/g)||[]).length,95);
assert.doesNotMatch($('offline-available-tracks').innerHTML,/data-action="more-offline"/);
assert.match(app,/case 'more-tracks':[\s\S]*?renderExplore\(\)/);
assert.match(app,/case 'more-offline':[\s\S]*?renderOffline\(\)/);
console.log('LISTAS EM LOTES OK: downloads, faixas salvas e controles.');
