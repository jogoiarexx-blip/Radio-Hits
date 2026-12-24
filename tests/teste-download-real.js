'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../js/offline.js'),'utf8');
const catalog=JSON.parse(fs.readFileSync(path.join(__dirname,'../catalogo.json'),'utf8'));
const cacheMap=new Map();
const calls=[];
const fakeCache={
  match:async key=>cacheMap.get(String(key))?.clone()||null,
  put:async(key,response)=>{
    // Cache.put consome o corpo streaming antes de gravar a entrada.
    const bytes=await response.arrayBuffer();
    cacheMap.set(String(key),new Response(bytes,{status:200,headers:response.headers}));
  },
  delete:async key=>cacheMap.delete(String(key)),
  keys:async()=>Array.from(cacheMap.keys(),url=>new Request(url))
};
const web={
  window:{caches:{}},
  document:{baseURI:'https://jogoiarexx-blip.github.io/Radio-Hits/'},
  caches:{open:async()=>fakeCache},
  navigator:{storage:{estimate:async()=>({quota:1e9,usage:0})}},
  fetch:async(url)=>{
    calls.push(String(url));
    return new Response(new Uint8Array([73,68,51,0,0,0]),{
      status:200,headers:{'content-length':'6','content-type':'audio/mpeg'}
    });
  },
  URL,Blob,Response,Request,ReadableStream,Error,Set,Map,Number,Math,Promise,console
};
vm.createContext(web);
vm.runInContext(source,web);
const offline=web.window.RadioHitsOffline;
assert.ok(offline && !offline.isNative);
assert.equal(offline.isCatalogAudio(catalog.tracks[0].src),true);
assert.equal(offline.isCatalogAudio('https://outro-servidor.com/musicas/music.mp3'),false);
assert.equal(offline.isCatalogAudio('../admin/config.json'),false);
assert.equal(offline.isCatalogAudio('../playlist-radio-hits/sertanejo/01%20-%20teste.m4a'),true);
assert.equal(offline.isCatalogAudio('../playlist-radio-hits/rock/teste.mp3'),false);
assert.equal(offline.isCatalogAudio('../playlist-radio-hits/sertanejo/dir%2Fteste.m4a'),false);
assert.equal(offline.isCatalogAudio('../playlist-radio-hits/sertanejo/teste.m4a?x=1'),false);
assert.equal(offline.isCatalogAudio('./musicas/malicioso.html'),false);
// As seis demos originais estão desativadas. O fluxo de teste usa duas
// faixas sintéticas autorizadas para nunca depender de gravações comerciais.
assert.ok(catalog.tracks.some(t=>!t.isJingle && t.downloadAllowed===false),
  'Biblioteca comercial deve continuar disponível');
assert.ok(!catalog.tracks.some(t=>t.artist==='Pulso Originals'),
  'Faixas demonstrativas não devem voltar à biblioteca');
const commercial={id:'qa-audio-local-1',src:'./musicas/qa-audio-local-1.mp3',downloadAllowed:true};
const original={id:'qa-audio-local-2',src:'./musicas/qa-audio-local-2.mp3',downloadAllowed:true};
const external={id:'qa-audio-externo',src:'../playlist-radio-hits/sertanejo/teste.m4a',downloadAllowed:true};
(async()=>{
  for(const t of [commercial,original,external]){
    const progress=[];
    await offline.download(t,p=>progress.push(p));
    const saved=await offline.list();
    assert.ok(saved.has(offline.absolute(t.src)),'Faixa não persistiu no Cache Storage');
    const offlineSrc=await offline.playableSource(t);
    assert.ok(offlineSrc.startsWith('blob:'),'Player não usa mídia local');
    assert.ok(progress.includes(100),'Progresso não concluiu');
  }
  assert.equal(calls.length,3,'Devem ocorrer somente downloads explícitos');
  const oldUrl='https://jogoiarexx-blip.github.io/Radio-Hits/musicas/sertanejo/antiga.m4a';
  const moved={id:'migrada',src:'../playlist-radio-hits/sertanejo/antiga.m4a'};
  await fakeCache.put(oldUrl,new Response(new Uint8Array([1,2,3])));
  assert.ok((await offline.list()).has(offline.absolute(moved.src)),'Download antigo precisa aparecer na nova origem');
  assert.ok((await offline.playableSource(moved)).startsWith('blob:'),'Download antigo deve tocar sem rede');
  await offline.remove(moved);
  assert.ok(!(await fakeCache.match(oldUrl)),'Excluir download migrado deve remover a cópia anterior');
  await offline.remove(commercial);
  assert.ok(!(await offline.list()).has(offline.absolute(commercial.src)),'Remoção não funcionou');
  const app=fs.readFileSync(path.join(__dirname,'../js/app.js'),'utf8');
  const native=fs.readFileSync(path.join(__dirname,'../android/app/src/main/java/br/com/radiohits/app/MainActivity.java'),'utf8');
  assert.match(app,/nativeIsLocal/,'O navegador do APK precisa reconhecer mídia local');
  assert.match(native,/status\.put\("isLocal"/,'O Android precisa informar se usa arquivo salvo');
  console.log('DOWNLOAD OFFLINE OK: duas faixas simuladas, Cache Storage, blob, remoção e ponte Android.');
})().catch(e=>{console.error(e);process.exitCode=1;});
