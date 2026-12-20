import {fresh,hydrate,sets,doorsFor,boardFor} from './puzzles.mjs?v=82';

const format='still-garden-progress';
export const maxBackupBytes=256*1024;
const journeyTypes=['full','pace','short'];
const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const sameMembers=(a,b)=>Array.isArray(a)&&a.length===b.length&&new Set(a).size===a.length&&a.every(id=>b.includes(id));
const invalid=()=>{throw new Error('This backup has invalid or incomplete progress. Your current journey was not changed.');};

export function makeBackup(state,journey){
  return JSON.stringify({format,version:1,journey,progress:state},null,2)+'\n';
}

// Local browser hydration is forgiving and may silently start fresh. A
// portable backup must validate before we offer to replace anything.
export function parseBackup(text,journey){
  let data;
  try {data=JSON.parse(text);} catch {throw new Error('That file is not a Still Garden JSON backup.');}
  if(data?.format!==format)throw new Error('That file is not a Still Garden JSON backup.');
  if(data.version!==1)throw new Error('This backup format is not supported by this version of Still Garden.');
  if(!journeyTypes.includes(data.journey))invalid();
  if(data.journey!==journey)throw new Error('This backup is for a different Still Garden journey. Open that journey before restoring it.');
  const s=data.progress;
  if(!record(s)||s.v!==2||typeof s.puzzle!=='string'||!Object.hasOwn(sets,s.puzzle))invalid();
  if((journey==='full'&&s.puzzle!=='full')||(journey==='pace'&&s.puzzle!=='pace')||
     (journey==='short'&&['full','pace'].includes(s.puzzle)))invalid();
  if(s.puzzle==='full'&&s.campaignVersion!==fresh('full').campaignVersion){
    throw new Error('This backup uses a different version of the full journey. Your current progress was not changed.');
  }
  const clean=hydrate(JSON.stringify(s),journey==='short'?'sparse':journey);
  for(const key of ['puzzle','mode','started','celebrating','finished','selected']){
    if(s[key]!==clean[key])invalid();
  }
  if(!sameMembers(s.openedDoors,clean.openedDoors)||!sameMembers(s.returnedDoors,clean.returnedDoors))invalid();
  for(const mode of Object.keys(sets[s.puzzle])){
    if(!record(s[mode]))invalid();
    const entries=Object.entries(s[mode]);
    if(entries.length!==Object.keys(clean[mode]).length||
       entries.some(([key,digit])=>!Object.hasOwn(clean[mode],key)||clean[mode][key]!==digit))invalid();
  }
  for(const door of doorsFor(clean)){
    if(Object.keys(clean[door.child]).length&&!clean.openedDoors.includes(door.id))invalid();
  }
  return clean;
}

export function backupSummary(state){
  const done=state.returnedDoors.length;
  const total=doorsFor(state).length;
  const tiles=Object.keys(state.garden).length;
  const open=state.mode!=='garden';
  const filled=open?Object.keys(state[state.mode]).length:0;
  const blanks=open?boardFor(state).blanks.length:0;
  return `${done} of ${total} paintings completed · ${tiles} garden tiles placed`+
    (open?` · ${filled} of ${blanks} entries in the current puzzle`:'');
}
