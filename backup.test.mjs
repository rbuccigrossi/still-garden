import test from 'node:test';
import assert from 'node:assert/strict';
import {boardFor,doorsFor,fresh,place,select,returnToGarden} from './dist/puzzles.mjs';
import {makeBackup,parseBackup,backupSummary} from './dist/backup.mjs';
import {compareAndSave} from './dist/progress.mjs';

const clone=x=>JSON.parse(JSON.stringify(x));
function activeChild(){
  const state=fresh('full');
  state.started=true;
  const door=doorsFor(state).find(d=>d.trigger==='clue');
  assert.equal(select(state,door.cell),'descend');
  const board=boardFor(state);
  assert.equal(place(state,board.solution[state.selected]),'placed');
  return {state,door};
}

test('a full backup resumes mid-child, with the board and selected tile unchanged',()=>{
  const {state}=activeChild();
  assert.deepEqual(parseBackup(makeBackup(state,'full'),'full'),state);
  assert.match(backupSummary(state),/1 of \d+ entries in the current puzzle/);
});

test('a backup preserves a completed child and then its revealed garden tile',()=>{
  const {state,door}=activeChild();
  const board=boardFor(state);
  for(const i of board.blanks)if(!Object.hasOwn(state[state.mode],i)){
    select(state,i); place(state,board.solution[i]);
  }
  state.celebrating=state.mode;
  assert.deepEqual(parseBackup(makeBackup(state,'full'),'full'),state);
  assert.equal(returnToGarden(state),true);
  const restored=parseBackup(makeBackup(state,'full'),'full');
  assert.equal(restored.selected,door.cell);
  assert.ok(restored.returnedDoors.includes(door.id));
});

test('fresh and short journeys round-trip without touching a different campaign',()=>{
  for(const [preset,journey] of [['full','full'],['pace','pace'],['sparse','short'],['first','short']]){
    const state=fresh(preset);
    assert.deepEqual(parseBackup(makeBackup(state,journey),journey),state);
    assert.throws(()=>parseBackup(makeBackup(state,journey),journey==='full'?'short':'full'),/different Still Garden journey/);
  }
});

test('malformed, unsupported, corrupt, and unreachable progress is rejected',()=>{
  const {state}=activeChild();
  assert.throws(()=>parseBackup('{','full'),/not a Still Garden JSON/);
  assert.throws(()=>parseBackup('{}','full'),/not a Still Garden JSON/);
  const envelope=JSON.parse(makeBackup(state,'full'));
  assert.throws(()=>parseBackup(JSON.stringify({...envelope,version:999}),'full'),/not supported/);
  const obsolete={...state,campaignVersion:'unknown'};
  assert.throws(()=>parseBackup(makeBackup(obsolete,'full'),'full'),/different version/);
  const corrupt=clone(state);
  corrupt[corrupt.mode][corrupt.selected]=10;
  assert.throws(()=>parseBackup(makeBackup(corrupt,'full'),'full'),/invalid/);
  const unreachable=clone(state);
  const other=doorsFor(state).find(d=>d.child!==state.mode);
  const b=boardFor(state,other.child);
  unreachable[other.child][b.blanks[0]]=b.solution[b.blanks[0]];
  assert.throws(()=>parseBackup(makeBackup(unreachable,'full'),'full'),/invalid/);
  assert.throws(()=>parseBackup(makeBackup({...state,garden:null},'full'),'full'),/invalid/);
});

test('restoring a valid backup neither clobbers a newer save nor changes state if storage fails',()=>{
  const {state}=activeChild();
  const pending=parseBackup(makeBackup(state,'full'),'full');
  let raw='other-tab';
  const storage={getItem:()=>raw,setItem:(_key,next)=>{raw=next;}};
  assert.equal(compareAndSave(()=>storage,'garden','older-tab',pending).outcome,'conflict');
  assert.equal(raw,'other-tab');
  assert.equal(compareAndSave(()=>({...storage,setItem(){throw new Error('full');}}),'garden',raw,pending).outcome,'failed');
  assert.equal(raw,'other-tab');
  assert.equal(compareAndSave(()=>storage,'garden',raw,pending).outcome,'saved');
  assert.deepEqual(JSON.parse(raw),pending);
});
