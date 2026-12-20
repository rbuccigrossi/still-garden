import test from 'node:test';
import assert from 'node:assert/strict';
import { stat } from 'node:fs/promises';
import { fresh, hydrate, doorsFor, entryDoor, boardFor, given, valueAt, select, place, returnToGarden, peers } from './dist/puzzles.mjs';
import { fullScenes } from './dist/full-scenes.mjs';
import { campaign } from './dist/full-boards.mjs';
import { compareAndSave } from './dist/progress.mjs';

const cells=Array.from({length:81},(_,i)=>i);
const digits=[1,2,3,4,5,6,7,8,9];
const groups=[i=>Math.floor(i/9),i=>i%9,i=>Math.floor(i/27)*3+Math.floor(i%9/3)];
const units=groups.flatMap(fn=>digits.map((_,index)=>cells.filter(cell=>fn(cell)===index)));
const neighbors=cells.map(i=>cells.filter(j=>j!==i&&peers(i,j)));
function options(board,i){return digits.filter(n=>!neighbors[i].some(j=>board[j]===n));}
function single(board,allowed=()=>true){
  const choices=board.map((v,i)=>v?[]:options(board,i));
  for(const [cell,ns] of choices.entries())if(ns.length===1&&allowed(cell))return [cell,ns[0]];
  for(const unit of units)for(const digit of digits){
    const remaining=unit.filter(i=>choices[i].includes(digit));
    if(remaining.length===1&&allowed(remaining[0]))return [remaining[0],digit];
  }
  return null;
}
function countSolutions(board,limit=2){
  let best=null;
  for(const i of cells){
    if(board[i])continue;
    const ns=options(board,i);
    if(!ns.length)return 0;
    if(!best||ns.length<best[1].length)best=[i,ns];
    if(ns.length===1)break;
  }
  if(!best)return 1;
  let found=0;
  for(const n of best[1]){
    board[best[0]]=n;
    found+=countSolutions(board,limit-found);
    if(found>=limit)break;
  }
  board[best[0]]=0;
  return found;
}
function checkPuzzle(board,id){
  for(const unit of units)assert.equal(new Set(unit.map(i=>board.solution[i])).size,9,id);
  const start=board.solution.map((v,i)=>board.blanks.includes(i)?0:v);
  assert.equal(countSolutions(start),1,id);
  while(start.includes(0)){
    const next=single(start);
    assert.ok(next,'Needs more than singles: '+id);
    start[next[0]]=next[1];
  }
  assert.deepEqual(start,board.solution,id);
}

test('all 82 boards are unique, solve by singles, and link to the right child clue',()=>{
  const s=fresh('full'), ds=doorsFor(s), parent=boardFor(s);
  assert.equal(ds.length,81);
  assert.equal(new Set(ds.map(d=>d.id)).size,81);
  assert.deepEqual(ds.map(d=>d.cell),cells);
  assert.ok(cells.every(i=>valueAt(s,i)===0));
  assert.equal(new Set(ds.map(d=>boardFor(s,d.child).solution.join(''))).size,81);
  checkPuzzle(parent,'outer garden');
  for(const door of ds){
    const child=boardFor(s,door.child);
    assert.equal(door.trigger,parent.blanks.includes(door.cell)?'placement':'clue');
    assert.ok(given(s,door.seed,door.child),door.id);
    assert.equal(child.solution[door.seed],parent.solution[door.cell]);
    assert.ok(child.blanks.every(i=>child.blanks.includes(80-i)),door.id);
    checkPuzzle(child,door.id);
  }
});

test('every child has its own work, reflection and accessible licensed art',async()=>{
  assert.equal(Object.keys(fullScenes).length,81);
  assert.equal(new Set(Object.values(fullScenes).map(s=>s.quote)).size,81);
  assert.equal(new Set(Object.values(fullScenes).map(s=>s.source)).size,81);
  for(const {id} of campaign.doors){
    const art=fullScenes[id];
    assert.ok(art&&art.source.startsWith('https://')&&art.license&&art.alt&&art.credit&&art.width>0&&art.height>0,id);
    for(const filename of new Set([art.board,art.standard,art.desktop])){
      const asset=new URL('./dist/art/'+filename,import.meta.url);
      assert.ok((await stat(asset)).size>0,filename);
    }
  }
});

test('full journeys complete across very different routes and recover at every chapter',()=>{
  for(const route of ['ascending','descending','interleaved']){
    let s=fresh('full');
    const ds=doorsFor(s), clues=ds.filter(d=>d.trigger==='clue');
    if(route==='descending')clues.reverse();
    if(route==='interleaved'){
      const opening=[0,18,28,56];
      clues.sort((a,b)=>(opening.includes(a.cell)?opening.indexOf(a.cell):a.cell+4)
        -(opening.includes(b.cell)?opening.indexOf(b.cell):b.cell+4));
    }
    let interleavedBeforeAll=false, firstPlacement=null;
    for(let step=0;step<81;step++){
      const visible=cells.map(i=>valueAt(s,i));
      const next=single(visible,i=>ds[i].trigger==='placement');
      if(next&&clues.length)interleavedBeforeAll=true;
      if(next&&firstPlacement===null)firstPlacement=step;
      const door=next?ds[next[0]]:clues.shift();
      assert.ok(door);
      assert.equal(select(s,door.cell),next?'select':'descend');
      if(next)assert.equal(place(s,next[1]),'descend');
      assert.equal(entryDoor(s).id,door.id);
      const b=boardFor(s);
      for(const [n,cell] of b.blanks.entries()){
        select(s,cell);
        const move=place(s,b.solution[cell]);
        assert.equal(move,n===b.blanks.length-1?'child-complete':'placed');
        if(n===0){
          s=hydrate(JSON.stringify(s),'full');
          assert.equal(s.mode,door.child);
          assert.equal(valueAt(s,cell),b.solution[cell]);
        }
      }
      s.celebrating=s.mode;
      s=hydrate(JSON.stringify(s),'full');
      assert.equal(s.celebrating,door.child);
      assert.ok(returnToGarden(s));
      assert.equal(s.selected,door.cell);
      assert.equal(valueAt(s,door.cell),b.solution[door.seed]);
      assert.equal(s.finished,step===80);
    }
    assert.ok(interleavedBeforeAll);
    if(route==='interleaved')assert.equal(firstPlacement,4);
    assert.equal(s.returnedDoors.length,81);
    assert.equal(s.mode,'garden');
    s.celebrating='farewell';
    assert.equal(hydrate(JSON.stringify(s),'full').celebrating,'farewell');
  }
});

test('the full save cannot be overwritten by a stale tab or loaded into the short playtests',()=>{
  const memory=new Map();
  const storage=()=>({getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)});
  const key='still-garden-full-v1';
  const first=compareAndSave(storage,key,null,fresh('full'));
  assert.equal(first.outcome,'saved');
  const a=hydrate(first.raw,'full'), b=hydrate(first.raw,'full');
  const clues=doorsFor(a).filter(x=>x.trigger==='clue');
  select(a,clues[0].cell);
  select(b,clues[1].cell);
  const advanced=compareAndSave(storage,key,first.raw,a);
  assert.equal(advanced.outcome,'saved');
  assert.equal(compareAndSave(storage,key,first.raw,b).outcome,'conflict');
  assert.equal(memory.get(key),advanced.raw);
  assert.equal(hydrate(advanced.raw,'full').mode,clues[0].child);
  assert.notEqual(hydrate(advanced.raw).puzzle,'full');
  assert.equal(compareAndSave(()=>{throw Error('Denied');},key,advanced.raw,a).outcome,'failed');
});
