import {gate,given,valueAt,digitCounts,fresh,hydrate,complete,isGateLocked,returnToGarden,peers} from './puzzles.mjs?v=farewell';
import {selection,tapCell,tapDigit,clearSelection} from './selection.mjs';
import {enableSound,muteSound,cueForMove,touchTick,normalizeMix,setSoundMix,setSoundScene,playPlacement,setCeremony,ringJourney} from './sound.mjs';

const $=id=>document.getElementById(id), board=$('board'), pad=$('keypad');
const key='still-garden-journey-v1';
let state;try {state=hydrate(localStorage.getItem(key));} catch {state=fresh();}
let sound=false, miss=null, clearMiss=0, toggling=false, card=null;
const cells=[], digits=[], input=selection();
for(let i=0;i<81;i++){
  const b=document.createElement('button');b.type='button';b.className='cell';b.dataset.index=i;
  // Nine equal repeats position the same image continuously across the whole board.
  b.style.setProperty('--art-x', (i % 9) * 12.5 + '%');
  b.style.setProperty('--art-y', Math.floor(i / 9) * 12.5 + '%');
  b.append(document.createElement('span'));b.addEventListener('click',()=>pick(i));
  board.append(b);cells.push(b);
}
for(let i=1;i<=9;i++){
  const b=document.createElement('button');b.type='button';b.className='number';b.textContent=i;b.addEventListener('click',()=>write(i));pad.append(b);digits.push(b);
}
const save=()=>{try {localStorage.setItem(key,JSON.stringify(state));} catch {}};
const focus=i=>cells[i].focus({preventScroll:true});
const status=message=>{$('status').textContent=message;};
const quotes={
  garden:'“You do not have to earn this moment. It is already yours.”',
  pond:'“There is a world in the pause between one thing and the next.”'
};
const cardEl=$('journey-card'), intro=$('journey-intro'), next=$('journey-next');
const quote=$('journey-quote'), picture=$('journey-art'), farewell=$('journey-farewell');
const desktopArt=$('journey-desktop-art'), credit=$('journey-credit');
const artworkByScene={
  garden:{
    standard:'quiet-pond.webp', desktop:'quiet-pond-desktop.webp',
    alt:'An ink painting of a plum tree leaning over still water',
    action:'Plum tree and still water. Continue to the farewell'
  },
  pond:{
    standard:'lake-biwa-full.webp', desktop:'lake-biwa-full.webp',
    alt:'A pale moon above Lake Biwa, with a mountain slope and a bridge',
    action:'The Autumn Moon at Ishiyama on Lake Biwa. Return to the garden',
    credit:'Utagawa Hiroshige · ca. 1835 · The Metropolitan Museum of Art'
  }
};

function setArtwork(scene){
  const art=artworkByScene[scene];
  cardEl.dataset.art=scene;
  desktopArt.srcset='./art/'+art.desktop;
  picture.src='./art/'+art.standard;
  picture.alt=art.alt;
  credit.textContent=art.credit||'';
  credit.hidden=!art.credit;
  if(art.credit)next.setAttribute('aria-describedby','journey-credit');
  else next.removeAttribute('aria-describedby');
  return art.action;
}

function showCard(kind,{ring=true,reveal=false}={}){
  card=kind;
  const visible=Boolean(kind), artwork=kind==='art';
  setCeremony(visible);
  document.querySelector('.scene').inert=visible;
  document.querySelector('.play').inert=visible;
  cardEl.inert=!visible;
  if(visible){
    cardEl.dataset.kind=kind;
    intro.hidden=kind!=='intro';
    next.hidden=kind!=='quote'&&kind!=='art';
    farewell.hidden=kind!=='farewell';
    quote.hidden=artwork;
    picture.hidden=!artwork;
    quote.textContent=kind==='quote'?quotes[state.mode]:'';
    if(!artwork){
      credit.hidden=true;
      next.removeAttribute('aria-describedby');
    }
    next.setAttribute('aria-label',artwork
      ?setArtwork(state.mode)
      :quotes[state.mode]+' Continue to the puzzle');
  }
  cardEl.classList.toggle('art-reveal',artwork&&reveal);
  cardEl.classList.toggle('visible',visible);
  if(visible){
    const target=kind==='intro'?$('begin-journey'):kind==='farewell'?farewell:next;
    target.focus({preventScroll:true});
    if(ring&&sound&&(kind==='quote'||artwork))ringJourney(artwork);
  }else focus(state.selected);
}

async function begin(withSound){
  if(card!=='intro'||toggling)return;
  toggling=true;
  try {
    // Invoke resume directly from this touch, before showing the quote.
    if(withSound&&!sound)sound=await enableSound(state.mode);
    if(!withSound&&sound){muteSound();sound=false;}
    $('sound').setAttribute('aria-pressed',String(sound));
    showCard('quote');
  }finally{toggling=false;}
}
$('begin-journey').addEventListener('click',()=>begin(true));
$('begin-silent').addEventListener('click',()=>begin(false));
next.addEventListener('click',()=>{
  if(card==='quote'){
    state.started=true;save();showCard(null);
  }else if(card==='art'){
    if(state.celebrating==='pond'){
      if(!returnToGarden(state))return;
      save();render();showCard(null);
      status('Back at the jade square. Five is now a given.');
    }else if(state.finished){
      state.celebrating='farewell';save();showCard('farewell');
    }
  }
});

farewell.addEventListener('click',()=>{
  if(card!=='farewell')return;
  state.celebrating=null;save();showCard(null);
  status('The outer garden is complete.');
});

function render(){
  const {mode,selected,resumed,finished}=state, isPond=mode==='pond', locked=isGateLocked(state);
  const choosing=input.digit!==null;
  board.dataset.scene=mode;
  $('heading').textContent=isPond?'Quiet Pond':'Still Garden';
  setSoundScene(mode);
  board.setAttribute('aria-label',isPond?'Quiet Pond Sudoku board':'Still Garden Sudoku board');
  const solved=finished||complete(state,mode);
  board.classList.toggle('solved',solved);
  cells.forEach((b,i)=>{
    const gateway=!isPond&&i===gate&&locked;
    const started=given(state,i)||(!isPond&&i===gate&&resumed);
    const selectedNow=i===selected;
    const n=valueAt(state,i);
    const active=input.target===i||(!isPond&&i===gate&&selectedNow);
    const match=choosing&&n===input.digit;
    const wrong=miss?.index===i&&miss.mode===mode;
    // A wrong digit is temporary feedback, not a placement or an art reveal.
    b.className=['cell',gateway?'gateway':'',n?'filled':'',active?'selected':'',match?'number-match':'',!locked&&input.target!==null&&peers(i,input.target)?'peer':'',wrong?'wrong':''].filter(Boolean).join(' ');
    b.firstElementChild.textContent=gateway?'◈':wrong?miss.n:(n||'');
    b.tabIndex=i===selected?0:-1;
    const index='Row '+(Math.floor(i/9)+1)+', column '+(i%9+1);
    b.setAttribute('aria-label',gateway?index+', jade clue. Open the Quiet Pond to uncover this number':index+(!n?', empty':', '+n+(started?', given':'')));
    b.setAttribute('aria-pressed',String(active||match));
  });
  const counts=digitCounts(state);
  digits.forEach((b,i)=>{
    const digit=i+1, placed=counts[digit]===9;
    b.classList.toggle('number-complete',placed);
    b.disabled=solved||locked;
    b.setAttribute('aria-label',placed?`${digit}, all placed`:String(digit));
    b.setAttribute('aria-pressed',String(input.digit===digit));
  });
}
const selectionStamp=()=>[state.selected,input.digit,input.target].join(':');
const tapCue=()=>{if(sound)touchTick();};
function pick(i){
  if(card)return;
  clearTimeout(clearMiss);miss=null;
  const before=selectionStamp(), n=input.digit, move=tapCell(state,input,i);
  apply(move,n,before!==selectionStamp());
  if(!card)focus(state.selected);
}
function write(n){
  if(card||isGateLocked(state))return;
  clearTimeout(clearMiss);miss=null;
  const before=selectionStamp(), move=tapDigit(state,input,n);
  apply(move,n,before!==selectionStamp());
  if(!card&&['wrong','placed','pond-complete','garden-complete'].includes(move))focus(state.selected);
}
function apply(move,n,changed){
  if(move==='idle'){render();return;}
  if(sound){
    const cue=cueForMove(move,changed);
    if(cue==='tap')touchTick();
    if(cue==='place')playPlacement(n,state.mode);
  }
  if(move==='descend'){
    status('The Quiet Pond. Your starting five is in the first square.');
  }
  if(move==='locked')status(`Number ${input.digit} selected.`);
  if(move==='unlocked')status('Number cleared.');
  if(move==='wrong'){
    miss={mode:state.mode,index:state.selected,n};render();
    status('That number did not stay.');
    clearMiss=setTimeout(()=>{miss=null;render();},370);return;
  }
  const finished=move==='pond-complete'||move==='garden-complete';
  if(finished){
    clearSelection(input);
    state.celebrating=state.mode;
  }
  save();render();
  if(move==='descend')showCard('quote');
  if(finished)showCard('art',{reveal:true});
}
board.addEventListener('keydown',e=>{
  if(card||!e.target.matches('.cell')) return;
  const i=+e.target.dataset.index, row=Math.floor(i/9), col=i%9;
  const next={ArrowUp:row?i-9:i,ArrowDown:row<8?i+9:i,ArrowLeft:col?i-1:i,ArrowRight:col<8?i+1:i}[e.key];
  if(next!==undefined){e.preventDefault();if(next!==state.selected)tapCue();miss=null;state.selected=next;render();focus(next);save();}
  if(e.key==='Escape'){e.preventDefault();if(input.digit!==null||input.target!==null)tapCue();clearSelection(input);render();status('Selection cleared.');}
  if(/^[1-9]$/.test(e.key)){e.preventDefault();write(+e.key);}
});
$('sound').addEventListener('click',async()=>{
  if(toggling) return;toggling=true;
  if(sound){touchTick();muteSound();sound=false;}else{sound=await enableSound(state.mode);tapCue();}
  $('sound').setAttribute('aria-pressed',String(sound));
  toggling=false;
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&sound)muteSound();else if(sound)enableSound(state.mode);});
// Store the mix separately so starting a new puzzle never resets it.
const mixKey='still-garden-sound-mix-v1';
let mix=normalizeMix();
try { mix=normalizeMix(JSON.parse(localStorage.getItem(mixKey))); } catch {}
setSoundMix(mix);
for(const channel of ['ambience','effects']){
  const slider=$(channel+'-volume'), output=$(channel+'-level');
  slider.value=mix[channel];
  output.textContent=mix[channel]+'%';
  slider.addEventListener('input',()=>{
    mix=normalizeMix({...mix,[channel]:Number(slider.value)});
    output.textContent=mix[channel]+'%';
    setSoundMix(mix);
  });
  slider.addEventListener('change',()=>{
    try {localStorage.setItem(mixKey,JSON.stringify(mix));} catch {}
    tapCue();
  });
}
const settings=$('settings');
function showResetPanel(confirming){
  $('volume-panel').hidden=confirming;
  $('reset-panel').hidden=!confirming;
  $('settings-title').textContent=confirming?'Begin again?':'Garden settings';
}
$('menu').addEventListener('click',()=>{
  if(settings.open)return;
  showResetPanel(false);settings.showModal();tapCue();
});
$('close-settings').addEventListener('click',()=>{tapCue();settings.close();});
$('ask-reset').addEventListener('click',()=>{
  showResetPanel(true);$('cancel-reset').focus();tapCue();
});
$('cancel-reset').addEventListener('click',()=>{
  showResetPanel(false);$('ask-reset').focus();tapCue();
});
$('confirm-reset').addEventListener('click',()=>{
  if(!settings.open||$('reset-panel').hidden)return;
  tapCue();settings.close();
  clearTimeout(clearMiss);miss=null;clearSelection(input);state=fresh();save();render();showCard('intro');
});
render();
if(state.celebrating==='farewell')showCard('farewell');
else if(state.celebrating)showCard('art',{ring:false});
else if(!state.started)showCard('intro');
