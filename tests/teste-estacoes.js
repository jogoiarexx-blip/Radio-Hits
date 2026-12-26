'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const app=fs.readFileSync('js/app.js','utf8'), catalog=JSON.parse(fs.readFileSync('catalogo.json','utf8'));
const start=app.indexOf('  function playableTracks()'),end=app.indexOf('  function queueFutureRadio(',start);
const state={tracks:catalog.tracks,radioOrder:catalog.radioOrder,radioSchedule:catalog.radioSchedule,station:'hits'};
const ctx={state,EPOCH:Date.UTC(2026,0,1),Date,Number,Math};vm.createContext(ctx);vm.runInContext(app.slice(start,end),ctx);
assert.equal(ctx.radioTracks().length,catalog.radioOrder.length);
for (const [id,genres] of Object.entries({rock:['Rock'],flashback:['Anos 80 e 90','Clássicos'],hiphop:['Hip Hop'],dance:['Dance','Summer EletroHits'],malhacao:['Malhação Internacional 2003'],gospel:['Música Religiosa'],romantica:['Românticas'],brasil:['MPB','Reggae'],pop:['Pop'],country:['Country'],sertanejo:['Sertanejo']})) {
 state.station=id;const tracks=ctx.radioTracks();assert.ok(tracks.length,id);assert.ok(tracks.every(t=>!t.isJingle && genres.includes(t.genre)),id);const a=ctx.getRadioInfo(1800000000000),b=ctx.getRadioInfo(1800000000000);assert.equal(a.track.id,b.track.id);assert.equal(a.offset,b.offset);
 const keys=tracks.map(t=>(t.artist+'|'+t.title).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9|]+/g,''));assert.equal(keys.length,new Set(keys).size);
 console.log(id,tracks.length);
}
console.log('Estações, categorias, duplicatas e relógio: OK');

state.station='sertanejo';
const sertanejas=catalog.tracks.filter(t=>!t.isJingle && t.src && Number(t.duration)>0 && String(t.genre||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().startsWith('sertanejo'));
assert.deepEqual(new Set(ctx.radioTracks().map(t=>t.id)),new Set(sertanejas.map(t=>t.id)),'A rádio deve incluir todas as faixas sertanejas');
const sample=sertanejas[0];assert.ok(sample,'É necessário existir ao menos uma faixa sertaneja');
const variantes=[{...sample,id:'teste-a',genre:'Sertanejo Universitário'},{...sample,id:'teste-b',genre:'Sertanejo'}];
assert.equal(ctx.themedTracks(variantes,{id:'sertanejo',genres:['Sertanejo']}).length,2,'Deve incluir subgêneros e gravações distintas com mesmo nome');
console.log('Rádio Sertanejo inclui todas as faixas e subgêneros: OK');

// Artistas concentrados devem ser distribuídos, inclusive no fim da lista.
const skew = [...Array(6)].map((_, i) => ({id:'a'+i, artist:'Artista A', title:'A'+i, genre:'Sertanejo', src:'a', duration:10})).concat([...Array(5)].map((_, i) => ({id:'b'+i, artist:'Artista B', title:'B'+i, genre:'Sertanejo', src:'b', duration:10})));
const ordered = ctx.themedTracks(skew, {id:'sertanejo',genres:['Sertanejo']});
assert.equal(ordered.length, skew.length);
assert.ok(ordered.every((t,i) => !i || t.artist !== ordered[i-1].artist), 'intercalar artistas quando possível');
assert.deepEqual(ordered.map(t=>t.id), ctx.themedTracks(skew, {id:'sertanejo',genres:['Sertanejo']}).map(t=>t.id), 'ordem determinística');
