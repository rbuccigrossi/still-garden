const board=(digits,holes)=>Object.freeze({solution:Object.freeze([...digits].map(Number)),blanks:Object.freeze(holes)});
const original='534678912672195348198342567859761423426853791713924856961537284287419635345286179';
export const sets=Object.freeze({
  first:Object.freeze({
    garden:board(original,[9,13,17,20,24,29,34,37,43,46,51,56,60,65,69,74,78]),
    pond:board([...original].map(x=>{const n=+x;return n===5?5:n<5?n+5:n-5;}).join(''),[1,5,8,10,15,22,25,28,33,38,42,47,53,55,61,67,71,76,80])
  }),
  deeper:Object.freeze({
    garden:board('528479136419635728367182945643958217892714563175263489954326871231897654786541392',[1,2,9,11,12,15,16,20,22,25,27,32,33,34,37,38,40,41,45,48,51,52,53,54,55,58,62,65,66,67,68,70,71,72,73,74,75,77,78,79]),
    pond:board('564931827928675134173482659647129583289543716315768942731256498856394271492817365',[2,3,4,5,7,8,9,10,11,14,15,17,20,21,24,25,26,27,28,32,35,37,41,42,45,46,48,50,55,59,60,61,62,63,65,66,68,69,72,74,75,79,80])
  })
});
export const gate=0,seed=0;
export function boardFor(s,mode=s.mode){return sets[s.puzzle][mode];}
export function given(s,i,mode=s.mode){return !((mode==='garden'&&i===gate)||boardFor(s,mode).blanks.includes(i));}
export function fresh(puzzle='deeper'){return {v:1,puzzle,mode:'garden',opened:false,started:false,celebrating:null,finished:false,garden:{},pond:{},selected:gate,resumed:false};}
export function hydrate(raw){
  try{
    const saved=JSON.parse(raw);
    if(saved?.v!==1)return fresh();
    const s=fresh(saved.puzzle==='deeper'?'deeper':'first');
    s.opened=saved.opened===true;
    for(const mode of ['garden','pond']){
      const b=boardFor(s,mode);
      for(const i of b.blanks)if(saved[mode]?.[i]===b.solution[i])s[mode][i]=saved[mode][i];
    }
    const pondSolved=s.opened&&complete(s,'pond');
    // Old saves already return to the garden. New saves can hold a solved
    // pond on its artwork card until the player deliberately continues.
    const pendingPond=pondSolved&&saved.celebrating==='pond';
    s.started=saved.started===true||s.opened;
    s.resumed=pondSolved&&!pendingPond;
    s.mode=s.opened&&!s.resumed?'pond':'garden';
    s.finished=s.resumed&&complete(s,'garden');
    if(pendingPond)s.celebrating='pond';
    else if(s.finished&&['garden','farewell'].includes(saved.celebrating))s.celebrating=saved.celebrating;
    s.selected=s.resumed&&saved.mode==='pond'?gate:Number.isInteger(saved.selected)&&saved.selected>=0&&saved.selected<81?saved.selected:0;
    return s;
  }catch{return fresh();}
}
export const complete=(s,mode)=>boardFor(s,mode).blanks.every(i=>s[mode][i]===boardFor(s,mode).solution[i]);
export const isGateLocked=s=>s.mode==='garden'&&!s.resumed;
export function select(s,i){
  if(!Number.isInteger(i)||i<0||i>80)return false;
  s.selected=i;
  if(i===gate&&isGateLocked(s)){
    s.opened=true;s.mode='pond';s.selected=boardFor(s).blanks[0];return 'descend';
  }
  return 'select';
}
export function canPlace(s,i=s.selected){
  return !s.finished&&!isGateLocked(s)&&!complete(s,s.mode)&&boardFor(s).blanks.includes(i)&&!Object.hasOwn(s[s.mode],i);
}
export function valueAt(s,i){
  return (given(s,i)||(s.mode==='garden'&&i===gate&&s.resumed))?boardFor(s).solution[i]:s[s.mode][i]||0;
}
// Count only the values currently visible on this board, including givens.
export function digitCounts(s){
  const counts=Array(10).fill(0);
  for(let i=0;i<81;i++){const value=valueAt(s,i);if(value)counts[value]++;}
  return counts;
}
export function place(s,n){
  if(!canPlace(s)||!Number.isInteger(n)||n<1||n>9)return 'idle';
  if(n!==boardFor(s).solution[s.selected])return 'wrong';
  s[s.mode][s.selected]=n;
  if(!complete(s,s.mode))return 'placed';
  if(s.mode==='pond')return 'pond-complete';
  s.finished=true;return 'garden-complete';
}
export function returnToGarden(s){
  if(s.mode!=='pond'||!complete(s,s.mode))return false;
  s.mode='garden';s.resumed=true;s.celebrating=null;s.selected=gate;return true;
}
export function peers(a,b){
  const row=i=>Math.floor(i/9),col=i=>i%9;
  return row(a)===row(b)||col(a)===col(b)||(Math.floor(row(a)/3)===Math.floor(row(b)/3)&&Math.floor(col(a)/3)===Math.floor(col(b)/3));
}
