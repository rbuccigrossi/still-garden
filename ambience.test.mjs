import test from 'node:test';
import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import {ambienceFor, bedFiles, sceneBeds} from './dist/ambience.mjs';
import {fullScenes} from './dist/full-scenes.mjs';

test('all 82 campaign scenes resolve to a local bed', async () => {
  const modes=['garden',...Object.keys(fullScenes)];
  assert.equal(modes.length,82);
  assert.equal(new Set(modes.map(ambienceFor)).size,6);
  for (const mode of modes) await access(new URL('./dist/audio/'+bedFiles[ambienceFor(mode)],import.meta.url));
  for (const k of Object.keys(sceneBeds)) assert.ok(k==='pond'||k==='rain'||Object.hasOwn(fullScenes,k), k);
  assert.equal(ambienceFor('r5c7'),'rain');
  assert.equal(ambienceFor('r5c2'),'pond');
  assert.equal(ambienceFor('unmapped'),'garden');
});

test('sound opt-in, level change, late download, mute and child resume use the expected bed', async () => {
  const urls=[], played=[];
  let unblock;
  const priorFetch=globalThis.fetch, priorWindow=globalThis.window;
  const tick=()=>new Promise(resolve=>setImmediate(resolve));
  const param={setValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){},cancelAndHoldAtTime(){}};
  class Audio {
    currentTime=0;
    state='running';
    resume(){}
    createGain(){return {gain:Object.create(param),connect(){return this},disconnect(){}};}
    createBufferSource(){return {connect(){return this},disconnect(){},start(){played.push(this.buffer);},stop(){}};}
    decodeAudioData(data){return data;}
  }
  globalThis.window={AudioContext:Audio};
  globalThis.fetch=async (url,opts)=>{
    const file=url.pathname.split('/').at(-1);
    urls.push(file);
    if(file==='spring-forest.mp3') await new Promise(resolve=>{unblock=resolve;});
    return {ok:true,arrayBuffer:async()=>file};
  };
  try {
    const s=await import('./dist/sound.mjs');
    s.setSoundScene('r5c7');
    assert.equal(urls.length,0);
    assert.ok(await s.enableSound('r5c7')); await tick();
    s.setSoundScene('r2c1');
    s.setSoundScene('garden'); await tick();
    unblock(); await tick();
    s.muteSound();
    s.setSoundScene('r5c2');
    await s.enableSound('r5c2'); await tick();
    assert.deepEqual(played,['rain-on-leaves.mp3','garden-wind.mp3','pond-brook.mp3']);
    assert.equal(urls.filter(x=>x==='garden-wind.mp3').length,1);
  } finally {
    globalThis.fetch=priorFetch;
    globalThis.window=priorWindow;
  }
});
