import {campaign} from './full-boards.mjs?v=82';

const board=(digits,holes)=>Object.freeze({solution:Object.freeze([...digits].map(Number)),blanks:Object.freeze(holes)});
const original='534678912672195348198342567859761423426853791713924856961537284287419635345286179';
const earlierSets={
  first:Object.freeze({
    garden:board(original,[9,13,17,20,24,29,34,37,43,46,51,56,60,65,69,74,78]),
    pond:board([...original].map(x=>{const n=+x;return n===5?5:n<5?n+5:n-5;}).join(''),[1,5,8,10,15,22,25,28,33,38,42,47,53,55,61,67,71,76,80])
  }),
  deeper:Object.freeze({
    garden:board('528479136419635728367182945643958217892714563175263489954326871231897654786541392',[1,2,9,11,12,15,16,20,22,25,27,32,33,34,37,38,40,41,45,48,51,52,53,54,55,58,62,65,66,67,68,70,71,72,73,74,75,77,78,79]),
    pond:board('564931827928675134173482659647129583289543716315768942731256498856394271492817365',[2,3,4,5,7,8,9,10,11,14,15,17,20,21,24,25,26,27,28,32,35,37,41,42,45,46,48,50,55,59,60,61,62,63,65,66,68,69,72,74,75,79,80])
  })
};
const journey=Object.freeze({
    ...earlierSets.deeper,
    rain:board('176389245482165379395742816821653794967428531534917682219836457753294168648571923',
      [1,4,5,6,7,11,12,13,14,16,23,24,25,26,30,31,33,36,37,38,39,41,42,43,44,47,49,50,54,55,56,57,64,66,67,68,69,73,74,75,76,79])
});
const wander=Object.freeze({
    ...journey,
    snow:board('724659831958314672136728459297186543461532798583497216379265184615843927842971365',
      [2,6,8,11,13,16,19,22,24,25,26,29,31,32,33,36,37,39,41,43,44,47,48,49,51,54,55,56,58,61,64,67,69,72,74,78]),
    geese:board('274835619168297345539641728926513874345782196781469253612354987857926431493178562',
      [2,6,8,10,13,14,16,18,19,20,21,22,24,27,28,29,30,35,37,43,45,50,51,52,53,56,58,59,60,61,62,64,66,67,70,72,74,78])
});

// A new journey uses sparser children. Keep the old preset for existing saves.
const withGivens=(base,givens)=>Object.freeze({
  solution:base.solution,
  blanks:Object.freeze([...givens].flatMap((digit,i)=>digit==='0'?[i]:[]))
});
const sparse=Object.freeze({
  garden:wander.garden,
  pond:withGivens(wander.pond,'560000800000070000100082000007100000200540016000000902000250000000090001090007300'),
  rain:withGivens(wander.rain,'106300005400000309005740000020003004000020000500900080000036400703000008600001903'),
  snow:withGivens(wander.snow,'700600030000300002006708000090000043001000700580000010000205100600003000040001005'),
  geese:withGivens(wander.geese,'270000010000200305000000008000013070305080106080460000600000000807006000090000062'),
});
// The optional pacing walk changes only the three comparison boards.
const pace=Object.freeze({
  ...sparse,
  pond:withGivens(board('687294513354817296912536847298741365731965482465382179529178634843629751176453928',[]),'607094503350007000000506000090000305001000400405000070000108000000600051106450908'),
  rain:withGivens(board('237165498981743526465928371123694785754812639698537142846271953312459867579386214',[]),'007105008900703020000028371103600000000000000000007102846270000010409007500306200'),
  snow:withGivens(board('164825379853971246279634581382749615496158723517362498925413867641587932738296154',[]),'164005009050970000009000000082009005000108000500300490000000800000087030700200154'),
});
const paceSeeds=Object.freeze({pond:47,rain:3,snow:68});
const authoredBoard=({solution,givens})=>board(solution,
  [...givens].flatMap((digit,cell)=>digit==='0'?[cell]:[])
);
const full=campaign?Object.freeze({
  garden:authoredBoard(campaign.parent),
  ...Object.fromEntries(campaign.doors.map(d=>[d.id,authoredBoard(d.child)]))
}):null;
export const sets=Object.freeze({...earlierSets,journey,wander,sparse,pace,...(full?{full}:{})});

// Door IDs survive save/reload; parent cells and matching child givens are authored here.
const doors=Object.freeze([
  Object.freeze({id:'pond-gate',parent:'garden',cell:0,child:'pond',seed:0,trigger:'clue'}),
  Object.freeze({id:'rain-gate',parent:'garden',cell:40,child:'rain',seed:0,trigger:'placement'}),
  Object.freeze({id:'snow-gate',parent:'garden',cell:35,child:'snow',seed:0,trigger:'clue'}),
  Object.freeze({id:'geese-gate',parent:'garden',cell:80,child:'geese',seed:0,trigger:'clue'})
]);
export const gate=doors[0].cell,seed=doors[0].seed;
const paceDoors=Object.freeze(doors.map(d=>Object.hasOwn(paceSeeds,d.child)
  ?Object.freeze({...d,seed:paceSeeds[d.child]})
  :d
));
const fullDoors=Object.freeze(campaign?.doors.map(d=>Object.freeze({
  id:d.id,parent:'garden',cell:d.cell,child:d.id,seed:d.child.anchor,trigger:d.trigger
}))??[]);
const fullDoorByCell=new Map(fullDoors.map(d=>[d.cell,d]));
const fullDoorByChild=new Map(fullDoors.map(d=>[d.child,d]));
export function doorsFor(s){
  if(s.puzzle==='full')return fullDoors;
  return (s.puzzle==='pace'?paceDoors:doors).filter(d=>Object.hasOwn(sets[s.puzzle],d.child));
}
export function doorAt(s,i,mode=s.mode){
  if(s.puzzle==='full')return mode==='garden'?fullDoorByCell.get(i):undefined;
  return doorsFor(s).find(d=>d.parent===mode&&d.cell===i);
}
export function entryDoor(s){
  return s.puzzle==='full'?fullDoorByChild.get(s.mode):doorsFor(s).find(d=>d.child===s.mode);
}
export function doorReturned(s,d){return s.returnedDoors.includes(d.id);}
export function boardFor(s,mode=s.mode){return sets[s.puzzle][mode];}
export function given(s,i,mode=s.mode){
  return doorAt(s,i,mode)?.trigger!=='clue'&&!boardFor(s,mode).blanks.includes(i);
}
export function fresh(puzzle='sparse'){
  return {v:2,puzzle,...(puzzle==='full'?{campaignVersion:campaign.version}:{}),mode:'garden',started:false,celebrating:null,finished:false,selected:gate,
    openedDoors:[],returnedDoors:[],...Object.fromEntries(Object.keys(sets[puzzle]).map(id=>[id,{}]))};
}
export function hydrate(raw,defaultPuzzle='sparse'){
  try{
    const saved=JSON.parse(raw);
    if(![1,2].includes(saved?.v))return fresh(defaultPuzzle);
    const preset=defaultPuzzle==='full'?'full':
      Object.hasOwn(sets,saved.puzzle)&&saved.puzzle!=='full'?saved.puzzle:defaultPuzzle==='pace'?'pace':'first';
    if(defaultPuzzle==='full'&&(saved.puzzle!=='full'||saved.campaignVersion!==campaign.version)){
      return fresh('full');
    }
    const s=fresh(preset);
    for(const mode of Object.keys(sets[s.puzzle])){
      const b=boardFor(s,mode);
      for(const i of b.blanks)if(saved[mode]?.[i]===b.solution[i])s[mode][i]=saved[mode][i];
    }
    let active;
    for(const d of doorsFor(s)){
      const opened=d.trigger==='placement'
        ?Object.hasOwn(s[d.parent],d.cell)
        :saved.v===1?saved.opened===true:saved.openedDoors?.includes(d.id);
      if(!opened)continue;
      s.openedDoors.push(d.id);
      const solved=complete(s,d.child);
      if(solved&&saved.celebrating!==d.child)s.returnedDoors.push(d.id);
      else if(!active || saved.mode===d.child)active=d;
    }
    s.mode=active?.child??'garden';
    s.started=saved.started===true||s.openedDoors.length>0;
    s.finished=journeyComplete(s);
    if(active&&saved.celebrating===active.child&&complete(s,active.child))s.celebrating=active.child;
    else if(s.finished&&['garden','farewell'].includes(saved.celebrating))s.celebrating=saved.celebrating;
    if(s.mode===saved.mode&&Number.isInteger(saved.selected)&&saved.selected>=0&&saved.selected<81)s.selected=saved.selected;
    else if(active)s.selected=boardFor(s).blanks[0];
    else s.selected=doorsFor(s).find(d=>d.child===saved.mode)?.cell??gate;
    return s;
  }catch{return fresh(defaultPuzzle);}
}
export const complete=(s,mode)=>boardFor(s,mode).blanks.every(i=>s[mode][i]===boardFor(s,mode).solution[i]);
function journeyComplete(s){return complete(s,'garden')&&doorsFor(s).every(d=>doorReturned(s,d));}
// Older playtests retain their tutorial lock. The free-order garden never locks
// ordinary placements while a jade clue is still hidden.
export const isFreeOrder=s=>s.puzzle==='wander'||s.puzzle==='sparse'||s.puzzle==='pace'||s.puzzle==='full';
export const isGateLocked=s=>!isFreeOrder(s)&&doorsFor(s).some(
  d=>d.parent===s.mode&&d.trigger==='clue'&&!doorReturned(s,d)
);
function descend(s,d){
  s.openedDoors.push(d.id);
  s.mode=d.child;
  s.selected=boardFor(s).blanks[0];
  return 'descend';
}
export function select(s,i){
  if(!Number.isInteger(i)||i<0||i>80)return false;
  s.selected=i;
  const d=doorAt(s,i);
  if(d?.trigger==='clue'&&!s.openedDoors.includes(d.id))return descend(s,d);
  return 'select';
}
export function canPlace(s,i=s.selected){
  return !s.finished&&!isGateLocked(s)&&!complete(s,s.mode)&&boardFor(s).blanks.includes(i)&&!Object.hasOwn(s[s.mode],i);
}
export function valueAt(s,i){
  const d=doorAt(s,i);
  return given(s,i)||(d?.trigger==='clue'&&doorReturned(s,d))?boardFor(s).solution[i]:s[s.mode][i]||0;
}
// Count only values currently visible, including givens.
export function digitCounts(s){
  const counts=Array(10).fill(0);
  for(let i=0;i<81;i++){const value=valueAt(s,i);if(value)counts[value]++;}
  return counts;
}
export function place(s,n){
  if(!canPlace(s)||!Number.isInteger(n)||n<1||n>9)return 'idle';
  if(n!==boardFor(s).solution[s.selected])return 'wrong';
  s[s.mode][s.selected]=n;
  const d=doorAt(s,s.selected);
  if(d?.trigger==='placement'&&!s.openedDoors.includes(d.id))return descend(s,d);
  if(!complete(s,s.mode))return 'placed';
  if(entryDoor(s))return 'child-complete';
  s.finished=journeyComplete(s);
  return s.finished?'garden-complete':'placed';
}
export function returnToGarden(s){
  const d=entryDoor(s);
  if(!d||!complete(s,d.child)||doorReturned(s,d))return false;
  s.returnedDoors.push(d.id);
  s.mode=d.parent;
  s.celebrating=null;
  s.selected=d.cell;
  s.finished=journeyComplete(s);
  return true;
}
export function peers(a,b){
  const row=i=>Math.floor(i/9),col=i=>i%9;
  return row(a)===row(b)||col(a)===col(b)||(Math.floor(row(a)/3)===Math.floor(row(b)/3)&&Math.floor(col(a)/3)===Math.floor(col(b)/3));
}
