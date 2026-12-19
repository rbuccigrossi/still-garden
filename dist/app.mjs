import {gate,seed,boardFor,given,valueAt,digitCounts,fresh,hydrate,complete,isGateLocked,returnToGarden,peers} from './puzzles.mjs';
import {selection,tapCell,tapDigit,clearSelection} from './selection.mjs';
import {enableSound,muteSound,pluck} from './sound.mjs';

const $=id=>document.getElementById(id), board=$('board'), pad=$('keypad');
const key='still-garden-journey-v1';
let state;try {state=hydrate(localStorage.getItem(key));} catch {state=fresh();}
let sound=false, pending, miss=null, clearMiss=0, toggling=false;
const cells=[], digits=[], input=selection();
for(let i=0;i<81;i++){
  const b=document.createElement('button');b.type='button';b.className='cell';b.dataset.index=i;
  b.append(document.createElement('span'));b.addEventListener('click',()=>pick(i));
  board.append(b);cells.push(b);
}
for(let i=1;i<=9;i++){
  const b=document.createElement('button');b.type='button';b.className='number';b.textContent=i;b.addEventListener('click',()=>write(i));pad.append(b);digits.push(b);
}
const save=()=>{try {localStorage.setItem(key,JSON.stringify(state));} catch {}};
const focus=i=>cells[i].focus({preventScroll:true});
const status=message=>{$('status').textContent=message;};
function render(){
  const {mode,selected,resumed,finished}=state, isPond=mode==='pond', locked=isGateLocked(state);
  const choosing=input.digit!==null;
  $('heading').textContent=isPond?'Quiet Pond':'Still Garden';
  board.setAttribute('aria-label',isPond?'Quiet Pond Sudoku board':'Still Garden Sudoku board');
  const p=Object.keys(state[mode]).length/boardFor(state).blanks.length;
  const landscape=document.querySelector('.scene');
  landscape.style.setProperty('--reveal',String((isPond?.35:.51)+(resumed&&!isPond?.16:0)+.32*p));
  landscape.style.setProperty('--growth',String((isPond?.13:.36)+(resumed&&!isPond?.18:0)+.43*p));
  landscape.style.setProperty('--birds',String(finished?1:Math.max(0,p-.28)*.9));
  landscape.classList.toggle('pond',isPond);
  cells.forEach((b,i)=>{
    const gateway=!isPond&&i===gate&&locked;
    const started=given(state,i)||(!isPond&&i===gate&&resumed);
    const selectedNow=i===selected;
    const n=valueAt(state,i);
    const active=input.target===i||(!isPond&&i===gate&&selectedNow);
    const match=choosing&&n===input.digit;
    const wrong=miss?.index===i&&miss.mode===mode;
    b.className=['cell',gateway?'gateway':'',started?'given':'',(isPond&&i===seed)||(!isPond&&i===gate&&resumed)?'seed':'',active?'selected':'',match?'number-match':'',!started&&n?'placed':'',!locked&&input.target!==null&&peers(i,input.target)?'peer':'',wrong?'wrong':''].filter(Boolean).join(' ');
    b.firstElementChild.textContent=gateway?'◆':wrong?miss.n:(n||'');
    b.tabIndex=i===selected?0:-1;
    const index='Row '+(Math.floor(i/9)+1)+', column '+(i%9+1);
    b.setAttribute('aria-label',gateway?index+', marked stone. Open the Quiet Pond':index+(!n?', empty':', '+n+(started?', given':'')));
    b.setAttribute('aria-pressed',String(active||match));
  });
  const counts=digitCounts(state);
  const solved=finished||complete(state,mode);
  digits.forEach((b,i)=>{
    const digit=i+1, placed=counts[digit]===9;
    b.classList.toggle('number-complete',placed);
    b.disabled=solved;
    b.setAttribute('aria-label',placed?`${digit}, all placed`:String(digit));
    b.setAttribute('aria-pressed',String(input.digit===digit));
  });
}
function pick(i){
  clearTimeout(clearMiss);miss=null;
  const n=input.digit, move=tapCell(state,input,i);
  apply(move,n);
  focus(state.selected);
}
function write(n){
  clearTimeout(clearMiss);miss=null;
  const move=tapDigit(state,input,n);
  apply(move,n);
  if(['wrong','placed','pond-complete','garden-complete'].includes(move))focus(state.selected);
}
function apply(move,n){
  if(move==='idle'){render();return;}
  if(move==='descend'){
    if(sound)pluck(5,'pond',true);
    status('The Quiet Pond. Your starting five is in the first square.');
  }
  if(move==='locked')status(`Number ${input.digit} selected.`);
  if(move==='unlocked')status('Number cleared.');
  if(move==='wrong'){
    miss={mode:state.mode,index:state.selected,n};render();
    status('That number did not stay.');
    clearMiss=setTimeout(()=>{miss=null;render();},370);return;
  }
  if(sound&&['placed','pond-complete','garden-complete'].includes(move))pluck(n,state.mode,move.endsWith('complete'));
  if(move==='pond-complete'||move==='garden-complete')clearSelection(input);
  save();render();
  if(move==='pond-complete'){
    status('Pond complete. Returning to the outer garden.');
    pending=setTimeout(()=>{if(returnToGarden(state)){save();render();focus(gate);status('Back at the marked square. Five is now a given.');}},650);
  }
  if(move==='garden-complete')status('The outer garden is complete.');
}
board.addEventListener('keydown',e=>{
  if(!e.target.matches('.cell')) return;
  const i=+e.target.dataset.index, row=Math.floor(i/9), col=i%9;
  const next={ArrowUp:row?i-9:i,ArrowDown:row<8?i+9:i,ArrowLeft:col?i-1:i,ArrowRight:col<8?i+1:i}[e.key];
  if(next!==undefined){e.preventDefault();miss=null;state.selected=next;render();focus(next);save();}
  if(e.key==='Escape'){e.preventDefault();clearSelection(input);render();status('Selection cleared.');}
  if(/^[1-9]$/.test(e.key)){e.preventDefault();write(+e.key);}
});
$('sound').addEventListener('click',async()=>{
  if(toggling) return;toggling=true;
  if(sound){muteSound();sound=false;}else{sound=await enableSound();if(sound)pluck(5,state.mode);}
  $('sound').setAttribute('aria-pressed',String(sound));
  toggling=false;
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&sound)muteSound();else if(sound)enableSound();});
$('restart').addEventListener('click',()=>{const d=$('confirmation');if(!d.open){d.returnValue='stay';d.showModal();}});
$('confirmation').addEventListener('close',e=>{
  if(e.target.returnValue!=='reset')return;
  clearTimeout(pending);clearTimeout(clearMiss);miss=null;clearSelection(input);state=fresh();save();render();focus(gate);status('A new journey begins at the outer garden.');
});
render();
