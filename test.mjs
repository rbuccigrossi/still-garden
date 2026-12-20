import test from 'node:test';
import assert from 'node:assert/strict';
import {gate,seed,doorsFor,entryDoor,doorReturned,sets,boardFor,given,valueAt,digitCounts,peers,fresh,hydrate,canPlace,select,place,returnToGarden} from './dist/puzzles.mjs';
import {cueForMove,normalizeMix,setSoundMix,enableSound,muteSound,setSoundScene,playPlacement,setCeremony} from './dist/sound.mjs';
import {selection,tapCell,tapDigit} from './dist/selection.mjs';

const numbers=[1,2,3,4,5,6,7,8,9];
const units=[
  ...numbers.map(r=>numbers.map(c=>(r-1)*9+c-1)),
  ...numbers.map(c=>numbers.map(r=>(r-1)*9+c-1)),
  ...numbers.map(k=>numbers.map(q=>Math.floor((k-1)/3)*27+((k-1)%3)*3+Math.floor((q-1)/3)*9+(q-1)%3))
];
const options=(b,i)=>numbers.filter(n=>!b.some((v,j)=>j!==i&&v===n&&peers(i,j)));
function singles(b){
  const filled=b.slice();let hiddenSteps=0;
  while(filled.some(x=>!x)){
    const candidates=new Map(filled.flatMap((v,i)=>v?[]:[[i,options(filled,i)]]));
    const naked=[...candidates].find(([,ns])=>ns.length===1);
    if(naked){filled[naked[0]]=naked[1][0];continue;}
    const hidden=[];
    for(const unit of units)for(const digit of numbers){
      const matches=unit.filter(i=>candidates.get(i)?.includes(digit));
      if(matches.length===1)hidden.push([matches[0],digit]);
    }
    if(!hidden.length)throw new Error('No single available');
    hidden.sort(([i,a],[j,b])=>i-j||a-b);
    filled[hidden[0][0]]=hidden[0][1];hiddenSteps++;
  }
  return {filled,hiddenSteps};
}
function count(b){
  const i=b.indexOf(0);
  if(i===-1)return 1;
  let sum=0;
  for(const n of options(b,i)){const c=b.slice();c[i]=n;sum+=count(c);if(sum>1)break;}
  return sum;
}
for(const puzzle of Object.keys(sets).filter(p=>p!=='full'))for(const mode of Object.keys(sets[puzzle]))test(puzzle+' '+mode+' has a unique solution reachable by singles without notation',()=>{
  const s=fresh(puzzle), fixture=boardFor(s,mode);
  for(const unit of units)assert.equal(new Set(unit.map(i=>fixture.solution[i])).size,9);
  const start=fixture.solution.map((v,i)=>given(s,i,mode)||(mode==='garden'&&doorsFor(s).some(d=>d.parent===mode&&d.cell===i&&d.trigger==='clue'))?v:0);
  assert.equal(count(start),1);
  const trace=singles(start);
  assert.deepEqual(trace.filled,fixture.solution);
  if(puzzle==='deeper'){assert.equal(fixture.blanks.length,mode==='garden'?40:43);assert.ok(trace.hiddenSteps>0);}
});
for(const puzzle of ['first','deeper'])test(puzzle+' descent preserves the matching given and returns focus on reload',()=>{
  const state=fresh(puzzle);assert.equal(canPlace(state),false);assert.equal(place(state,5),'idle');
  assert.equal(select(state,gate),'descend');assert.equal(state.mode,'pond');
  assert.ok(given(state,seed));assert.equal(valueAt(state,seed),boardFor(state,'garden').solution[gate]);
  assert.equal(returnToGarden(state),false);
  const i=state.selected,n=boardFor(state).solution[i];assert.equal(place(state,n===9?1:n+1),'wrong');assert.deepEqual(state.pond,{});
  assert.equal(hydrate(JSON.stringify(state)).mode,'pond');
  const pond=boardFor(state);
  for(const i of pond.blanks){select(state,i);assert.equal(place(state,pond.solution[i]),i===pond.blanks.at(-1)?'child-complete':'placed');}
  assert.equal(hydrate(JSON.stringify(state)).mode,'garden');assert.equal(hydrate(JSON.stringify(state)).selected,gate);
  assert.equal(returnToGarden(state),true);assert.equal(state.selected,gate);
  const garden=boardFor(state);
  for(const i of garden.blanks){select(state,i);assert.equal(place(state,garden.solution[i]),i===garden.blanks.at(-1)?'garden-complete':'placed');}
  assert.equal(hydrate(JSON.stringify(state)).finished,true);
});
test('saved v1 progress keeps original boards; a fresh journey uses harder boards',()=>{
  const state=fresh('first');select(state,gate);
  const i=state.selected,n=boardFor(state).solution[i];place(state,n);
  state.v=1;state.opened=true;delete state.openedDoors;delete state.puzzle;
  const old=hydrate(JSON.stringify(state));
  assert.equal(old.puzzle,'first');assert.equal(old.pond[i],n);assert.equal(old.mode,'pond');
  assert.equal(fresh().puzzle,'sparse');
});
test('square first places once; number first repeats and switches to a square on unlock',()=>{
  const s=fresh('journey'), p=selection();
  assert.equal(tapDigit(s,p,7),'locked');
  assert.equal(tapCell(s,p,gate),'descend');
  assert.equal(p.digit,null);assert.equal(p.target,null);
  const b=boardFor(s),i=b.blanks[0],n=b.solution[i], j=b.blanks.find(k=>k!==i&&b.solution[k]===n);
  assert.equal(tapCell(s,p,i),'target');assert.equal(tapDigit(s,p,n),'placed');assert.equal(p.digit,null);assert.equal(p.target,null);
  assert.equal(tapDigit(s,p,n),'locked');
  assert.equal(tapCell(s,p,j),'placed');assert.equal(p.digit,n);assert.equal(s.pond[j],n);
  const wrong=b.blanks.find(k=>b.solution[k]!==n);
  assert.equal(tapCell(s,p,wrong),'wrong');assert.equal(p.digit,n);assert.equal(s.pond[wrong],undefined);
  assert.equal(tapDigit(s,p,n),'unlocked');assert.equal(tapCell(s,p,wrong),'target');
  assert.equal(tapDigit(s,p,n),'wrong');assert.equal(p.target,wrong);
  assert.equal(tapDigit(s,p,b.solution[wrong]),'placed');
});
test('tapping either a given or a previously placed number picks up the digit',()=>{
  const s=fresh('journey'),p=selection();tapCell(s,p,gate);
  const b=boardFor(s),i=b.blanks[0],n=b.solution[i];
  assert.equal(tapCell(s,p,seed),'locked');assert.equal(p.digit,5);
  assert.equal(tapDigit(s,p,n),'locked');assert.equal(p.digit,n);
  assert.equal(tapCell(s,p,i),'placed');tapDigit(s,p,n);
  assert.equal(tapCell(s,p,i),'locked');assert.equal(p.digit,n);
});
test('completed digits count visible givens and placements, not hidden or wrong values',()=>{
  const s=fresh('journey'),p=selection(),five=5;
  const initial=digitCounts(s);
  assert.equal(initial[five],boardFor(s).solution.filter((n,i)=>n===five&&given(s,i)).length);
  tapCell(s,p,gate);
  const pond=boardFor(s), fives=pond.blanks.filter(i=>pond.solution[i]===five);
  assert.ok(fives.length>0);
  assert.equal(digitCounts(s)[five],9-fives.length);
  assert.equal(tapDigit(s,p,five),'locked');
  const wrong=pond.blanks.find(i=>pond.solution[i]!==five);
  assert.equal(tapCell(s,p,wrong),'wrong');assert.equal(digitCounts(s)[five],9-fives.length);
  for(const i of fives)assert.equal(tapCell(s,p,i),'placed');
  assert.equal(digitCounts(s)[five],9);assert.equal(p.digit,five);
  assert.equal(tapDigit(s,p,five),'unlocked');
  assert.equal(tapDigit(s,p,five),'locked');
  assert.equal(hydrate(JSON.stringify(s)).mode,'pond');
  assert.equal(digitCounts(hydrate(JSON.stringify(s)))[five],9);
  assert.ok(digitCounts(fresh())[five]<9);
});

test('each meaningful audio outcome picks one cue, and no-op selections stay quiet',()=>{
  for(const move of ['target','focus','locked','unlocked']){
    assert.equal(cueForMove(move,true),'tap');
    assert.equal(cueForMove(move,false),null);
  }
  assert.equal(cueForMove('wrong',false),'tap');
  assert.equal(cueForMove('placed',false),'place');
  assert.equal(cueForMove('descend'),'descend');
  assert.equal(cueForMove('child-complete'),'resolve');
  assert.equal(cueForMove('garden-complete'),'resolve');
  assert.equal(cueForMove('idle'),null);
});

test('volume settings load independently, allow zero and reject invalid stored data',()=>{
  assert.deepEqual(normalizeMix(null),{ambience:70,effects:75});
  assert.deepEqual(normalizeMix({ambience:0,effects:99.8}),{ambience:0,effects:100});
  assert.deepEqual(normalizeMix({ambience:-5,effects:Infinity}),{ambience:0,effects:75});
  assert.deepEqual(normalizeMix({ambience:'30',effects:0}),{ambience:70,effects:0});
  assert.doesNotThrow(()=>setSoundMix({ambience:14,effects:0}));
});

test('recorded ambience is opt-in, stale tracks never start, and placement notes progress after long pauses and across scene cards',async()=>{
  const loads=[],starts=[],gains=[],rates=[],ended=[];
  let clock;
  const param=()=>({value:0,setTargetAtTime(n){this.value=n;},setValueAtTime(n){this.value=n;},linearRampToValueAtTime(n){this.value=n;},cancelAndHoldAtTime(){}});
  const node=()=>({connect(x){return x;},disconnect(){}});
  const originalFetch=globalThis.fetch;
  globalThis.window={AudioContext:class{
    constructor(){clock=this;this.currentTime=1;this.state='running';this.destination=node();}
    async resume(){}
    createGain(){const gain=param();gains.push(gain);return {...node(),gain};}
    createBufferSource(){return {...node(),playbackRate:{value:1},start(){starts.push(this.buffer);if(this.buffer==='vibraphone-c5.mp3')rates.push(this.playbackRate.value);},stop(){ended.push(this.buffer);this.onended?.();}};}
    async decodeAudioData(buffer){return buffer;}
  }};
  globalThis.fetch=(url,{signal}={})=>new Promise(resolve=>loads.push({file:url.pathname.split('/').at(-1),signal,resolve}));
  const flush=()=>new Promise(resolve=>setImmediate(resolve));
  const finish=load=>load.resolve({ok:true,arrayBuffer:async()=>load.file});
  try {
    setSoundMix({ambience:70,effects:75});
    setSoundScene('garden');
    assert.equal(loads.length,0);
    assert.ok(await enableSound('garden'));
    const firstWind=loads.find(x=>x.file==='garden-wind.mp3');
    setSoundScene('pond');
    const firstPond=loads.find(x=>x.file==='pond-brook.mp3');
    assert.equal(firstWind.signal.aborted,true);
    finish(firstWind);finish(firstPond);
    loads.filter(x=>['vibraphone-c5.mp3','deep-taiko.mp3'].includes(x.file)).forEach(finish);
    await flush();
    assert.deepEqual(starts,['pond-brook.mp3']);
    for(const seconds of [.3,.3,2,6,12,.3]){clock.currentTime+=seconds;playPlacement();}
    assert.deepEqual(rates.map(rate=>Math.round(rate*524.5*100)/100),[466.16,523.25,622.25,783.99,698.46,466.16]);
    assert.equal(ended.length,0,'rapid placements must not cut off old notes');
    clock.currentTime+=10;
    playPlacement();
    assert.equal(rates.at(-1),523.25/524.5);
    setCeremony(true);
    setCeremony(false);
    playPlacement();
    assert.equal(rates.at(-1),622.25/524.5);
    setSoundMix({ambience:70,effects:0});
    playPlacement();
    assert.equal(rates.length,8);
    setSoundMix({ambience:70,effects:75});
    muteSound();
    assert.equal(gains[0].value,0);
    await enableSound('pond');
    assert.equal(loads.filter(x=>x.file==='pond-brook.mp3').length,1);
    setSoundScene('garden');
    finish(loads.at(-1));
    await flush();
    assert.deepEqual(starts,['pond-brook.mp3',...Array(8).fill('vibraphone-c5.mp3'),'garden-wind.mp3']);
  } finally {
    muteSound();
    globalThis.fetch=originalFetch;
    delete globalThis.window;
  }
});

test('completed pond keeps its artwork card across reload until the player returns',()=>{
  const s=fresh('journey');
  s.started=true;
  select(s,gate);
  const b=boardFor(s);
  for(const i of b.blanks){select(s,i);place(s,b.solution[i]);}
  s.celebrating='pond';
  const saved=hydrate(JSON.stringify(s));
  assert.equal(saved.mode,'pond');
  assert.equal(saved.celebrating,'pond');
  assert.equal(doorReturned(saved,entryDoor(saved)),false);
  assert.equal(returnToGarden(saved),true);
  const garden=hydrate(JSON.stringify(saved));
  assert.equal(garden.mode,'garden');
  assert.equal(garden.selected,gate);
  assert.equal(garden.celebrating,null);
  assert.equal(valueAt(garden,gate),5);
});

test('only a finished journey can restore the final artwork or farewell',()=>{
  assert.equal(fresh().started,false);
  const freshRound=hydrate(JSON.stringify({...fresh(),started:true,celebrating:'pond'}));
  assert.equal(freshRound.started,true);
  assert.equal(freshRound.celebrating,null);
  assert.equal(hydrate(JSON.stringify({...fresh(),celebrating:'farewell'})).celebrating,null);
  const s=fresh('deeper');
  select(s,gate);
  for(const mode of ['pond','garden']){
    const b=boardFor(s);
    for(const i of b.blanks){select(s,i);place(s,b.solution[i]);}
    if(mode==='pond')returnToGarden(s);
  }
  s.celebrating='garden';
  const finished=hydrate(JSON.stringify(s));
  assert.equal(finished.celebrating,'garden');
  finished.celebrating='farewell';
  const farewell=hydrate(JSON.stringify(finished));
  assert.equal(farewell.celebrating,'farewell');
  assert.equal(farewell.finished,true);
  assert.equal(farewell.mode,'garden');
  finished.celebrating=null;
  assert.equal(hydrate(JSON.stringify(finished)).finished,true);
  assert.equal(hydrate(JSON.stringify(finished)).celebrating,null);
});

test('quote bell remains a single low strike; completion uses one taiko and obeys the sound controls',async()=>{
  const audio=await import('./dist/sound.mjs?bell-test');
  const voices=[], samples=[];
  const param=()=>({value:0,setTargetAtTime(){},setValueAtTime(){},exponentialRampToValueAtTime(){}});
  const node=()=>({connect(x){return x;},disconnect(){}});
  const oldWindow=globalThis.window, oldFetch=globalThis.fetch;
  globalThis.window={AudioContext:class{
    constructor(){this.currentTime=1;this.state='running';this.destination=node();}
    async resume(){}
    createGain(){return {...node(),gain:param()};}
    createBufferSource(){return {...node(),playbackRate:{value:1},start(){samples.push(this.buffer);}};}
    async decodeAudioData(buffer){return buffer;}
    createOscillator(){
      const voice={...node(),frequency:param(),start(t){this.startTime=t;},stop(t){this.stopTime=t;}};
      voices.push(voice);
      return voice;
    }
  }};
  globalThis.fetch=async url=>({ok:true,arrayBuffer:async()=>url.pathname.split('/').at(-1)});
  try{
    audio.ringJourney();
    assert.equal(voices.length,0);
    audio.setSoundMix({ambience:0,effects:75});
    assert.ok(await audio.enableSound('garden'));
    audio.ringJourney();
    assert.ok(voices[0].frequency.value>=120&&voices[0].frequency.value<=140);
    assert.equal(new Set(voices.map(v=>v.startTime)).size,1);
    assert.ok(voices[0].stopTime-voices[0].startTime>5);
    const count=voices.length;
    await new Promise(resolve=>setImmediate(resolve));
    audio.ringJourney(true);
    assert.deepEqual(samples,['deep-taiko.mp3']);
    audio.setSoundMix({ambience:0,effects:0});
    audio.ringJourney();
    audio.ringJourney(true);
    assert.equal(voices.length,count);
    assert.deepEqual(samples,['deep-taiko.mp3']);
    audio.setSoundMix({ambience:0,effects:75});
    audio.muteSound();
    audio.ringJourney();
    audio.ringJourney(true);
    assert.equal(voices.length,count);
    assert.deepEqual(samples,['deep-taiko.mp3']);
  }finally{
    globalThis.fetch=oldFetch;
    if(oldWindow===undefined)delete globalThis.window;
    else globalThis.window=oldWindow;
  }
});

test('both authored doors match a given in their child',()=>{
  const s=fresh('journey');
  assert.deepEqual(doorsFor(s).map(d=>d.id),['pond-gate','rain-gate']);
  for(const d of doorsFor(s)){
    assert.ok(given(s,d.seed,d.child));
    assert.equal(boardFor(s,d.child).solution[d.seed],boardFor(s,d.parent).solution[d.cell]);
  }
});

function withPondReturned(){
  const s=fresh('journey');select(s,gate);
  const b=boardFor(s);
  for(const i of b.blanks){select(s,i);place(s,b.solution[i]);}
  returnToGarden(s);
  return s;
}

test('a correct center placement opens Night Rain from either selection mode, restores it, and returns to the exact tile',()=>{
  for(const method of ['square-first','number-first']){
    let s=withPondReturned(), p=selection();
    const d=doorsFor(s)[1], n=boardFor(s).solution[d.cell];
    assert.equal(select(s,d.cell),'select');assert.equal(s.mode,'garden');
    assert.equal(place(s,n===9?1:n+1),'wrong');assert.equal(s.mode,'garden');
    if(method==='square-first'){assert.equal(tapCell(s,p,d.cell),'target');assert.equal(tapDigit(s,p,n),'descend');}
    else{assert.equal(tapDigit(s,p,n),'locked');assert.equal(tapCell(s,p,d.cell),'descend');}
    assert.deepEqual(p,selection());assert.equal(s.mode,'rain');
    const b=boardFor(s), first=b.blanks[0];
    assert.equal(place(s,b.solution[first]),'placed');
    s=hydrate(JSON.stringify(s));
    assert.equal(s.mode,'rain');assert.equal(valueAt(s,first),b.solution[first]);
    for(const i of b.blanks.slice(1)){select(s,i);assert.equal(place(s,b.solution[i]),i===b.blanks.at(-1)?'child-complete':'placed');}
    s.celebrating='rain';s=hydrate(JSON.stringify(s));
    assert.equal(s.mode,'rain');assert.equal(s.celebrating,'rain');
    assert.ok(returnToGarden(s));assert.equal(s.selected,d.cell);assert.equal(valueAt(s,d.cell),n);
    s=hydrate(JSON.stringify(s));assert.equal(s.mode,'garden');assert.equal(s.selected,d.cell);
    assert.equal(select(s,d.cell),'select');assert.equal(s.mode,'garden');
  }
});

test('a doorway can be the final parent placement without skipping the child',()=>{
  let s=withPondReturned();
  const d=doorsFor(s)[1], garden=boardFor(s);
  for(const i of garden.blanks.filter(i=>i!==d.cell)){select(s,i);place(s,garden.solution[i]);}
  select(s,d.cell);assert.equal(place(s,garden.solution[d.cell]),'descend');assert.equal(s.finished,false);
  const rain=boardFor(s);
  for(const i of rain.blanks){select(s,i);place(s,rain.solution[i]);}
  assert.equal(s.finished,false);
  assert.ok(returnToGarden(s));assert.equal(s.finished,true);assert.equal(s.mode,'garden');
  s.celebrating='garden';s=hydrate(JSON.stringify(s));
  assert.equal(s.finished,true);assert.equal(s.celebrating,'garden');assert.equal(s.selected,d.cell);
});

function solveActiveChild(s){
  const b=boardFor(s);
  for(const i of b.blanks){select(s,i);place(s,b.solution[i]);}
  s.celebrating=s.mode;
  s=hydrate(JSON.stringify(s));
  assert.ok(returnToGarden(s));
  return hydrate(JSON.stringify(s));
}

test('all three jade clues are optional first stops; ordinary deductions exist even before any are opened',()=>{
  const empty=fresh();
  const clues=doorsFor(empty).filter(d=>d.trigger==='clue');
  assert.equal(clues.length,3);
  const visible=Array.from({length:81},(_,i)=>valueAt(empty,i));
  assert.ok(boardFor(empty).blanks.some(i=>options(visible,i).length===1));
  for(const d of clues){
    assert.equal(visible[d.cell],0);
    assert.equal(boardFor(empty,d.child).solution[d.seed],boardFor(empty,d.parent).solution[d.cell]);
  }
  // All six orders ultimately produce the same visible parent without stranding a save.
  for(const a of clues)for(const b of clues.filter(d=>d!==a)){
    const c=clues.find(d=>d!==a&&d!==b);
    let s=fresh(), placed=false;
    const first=boardFor(s).blanks.find(i=>i!==40&&options(visible,i).length===1);
    select(s,first);
    placed=place(s,boardFor(s).solution[first])==='placed';
    assert.ok(placed);
    for(const d of [a,b,c]){
      assert.equal(select(s,d.cell),'descend');assert.equal(s.mode,d.child);
      s=solveActiveChild(s);
      assert.equal(s.selected,d.cell);assert.equal(s.mode,'garden');
      assert.equal(valueAt(s,d.cell),boardFor(s).solution[d.cell]);
    }
    const b0=boardFor(s);
    assert.deepEqual(singles(b0.solution.map((n,i)=>valueAt(s,i))).filled,b0.solution);
  }
});

test('a placement door can be the first child and the final jade clue can finish the journey',()=>{
  let s=fresh();
  const placement=doorsFor(s).find(d=>d.trigger==='placement');
  const garden=boardFor(s);
  select(s,placement.cell);
  assert.equal(place(s,garden.solution[placement.cell]),'descend');
  assert.equal(s.mode,'rain');s=solveActiveChild(s);
  for(const i of garden.blanks.filter(i=>i!==placement.cell)){select(s,i);place(s,garden.solution[i]);}
  assert.equal(s.finished,false);
  for(const d of doorsFor(s).filter(d=>d.trigger==='clue')){
    assert.equal(select(s,d.cell),'descend');
    s=solveActiveChild(s);
  }
  assert.equal(s.finished,true);
});

test('fresh journeys pick all four sparse children without changing old saves or the outer board',()=>{
  const recent=fresh(), old=fresh('wander');
  assert.deepEqual(boardFor(recent,'garden'),boardFor(old,'garden'));
  assert.equal(hydrate(JSON.stringify(old)).puzzle,'wander');
  assert.equal(hydrate(JSON.stringify(recent)).puzzle,'sparse');
  const counts={pond:23,rain:27,snow:24,geese:25};
  for(const door of doorsFor(recent)){
    const {child,seed,cell}=door;
    const lighter=boardFor(recent,child), previous=boardFor(old,child);
    assert.deepEqual(lighter.solution,previous.solution);
    assert.equal(81-lighter.blanks.length,counts[child]);
    assert.ok(previous.blanks.every(i=>lighter.blanks.includes(i)));
    assert.ok(given(recent,seed,child));
    assert.equal(lighter.solution[seed],boardFor(recent,door.parent).solution[cell]);
  }
});

test('the pacing walk keeps Returning Geese as a control and changes three children',()=>{
  const pacing=hydrate(null,'pace'), normal=hydrate(null);
  assert.equal(normal.puzzle,'sparse');
  assert.equal(pacing.puzzle,'pace');
  assert.equal(hydrate(JSON.stringify(pacing),'pace').puzzle,'pace');
  assert.equal(hydrate(JSON.stringify(normal)).puzzle,'sparse');
  assert.deepEqual(boardFor(pacing,'garden'),boardFor(normal,'garden'));
  assert.deepEqual(boardFor(pacing,'geese'),boardFor(normal,'geese'));
  for(const door of doorsFor(pacing)){
    const child=boardFor(pacing,door.child);
    if(door.child!=='geese'){
      assert.notDeepEqual(child.solution,boardFor(normal,door.child).solution);
      const blanks=new Set(child.blanks);
      assert.ok(child.blanks.every(i=>blanks.has(80-i)));
    }
    assert.ok(given(pacing,door.seed,door.child));
    assert.equal(child.solution[door.seed],boardFor(pacing,door.parent).solution[door.cell]);
  }
});

test('a relocated anchor is announced at its actual row and column',async()=>{
  const {startingClueMessage}=await import('./dist/progress.mjs');
  const s=fresh('pace');
  const pond=doorsFor(s).find(d=>d.child==='pond');
  assert.equal(select(s,pond.cell),'descend');
  assert.equal(startingClueMessage('Quiet Pond',valueAt(s,pond.seed),pond.seed),
    'Quiet Pond. Your starting 5 is in row 6, column 3.');
});

test('progress round trips mid-child and before art return; denied writes preserve in-memory play',async()=>{
  const {saveProgress}=await import('./dist/progress.mjs');
  const s=fresh('pace'), door=doorsFor(s).find(d=>d.child==='pond');
  const storage=new Map(), acquire=()=>({setItem:(key,value)=>storage.set(key,value)});
  select(s,door.cell);
  const b=boardFor(s), focus=b.blanks[0];
  select(s,focus);
  assert.equal(place(s,b.solution[focus]),'placed');
  assert.equal(saveProgress(acquire,'trial',s),true);
  const resumed=hydrate(storage.get('trial'),'pace');
  assert.equal(resumed.mode,door.child);
  assert.equal(resumed.selected,focus);
  assert.equal(valueAt(resumed,focus),b.solution[focus]);
  for(const cell of b.blanks.slice(1)){select(resumed,cell);place(resumed,b.solution[cell]);}
  resumed.celebrating=resumed.mode;
  const denied=()=>({setItem(){throw new Error('Denied');}});
  assert.equal(saveProgress(denied,'trial',resumed),false);
  assert.equal(saveProgress(()=>{throw new Error('Unavailable');},'trial',resumed),false);
  assert.equal(hydrate(storage.get('trial'),'pace').celebrating,null);
  assert.equal(saveProgress(acquire,'trial',resumed),true);
  const fromArt=hydrate(storage.get('trial'),'pace');
  assert.equal(fromArt.celebrating,door.child);
  assert.ok(returnToGarden(fromArt));
  assert.equal(fromArt.selected,door.cell);
  assert.equal(valueAt(fromArt,door.cell),b.solution[door.seed]);
});
