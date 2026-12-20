import {doorAt,doorReturned,entryDoor,given,valueAt,digitCounts,fresh,hydrate,complete,isGateLocked,isFreeOrder,returnToGarden,peers} from './puzzles.mjs?v=82';
import {compareAndSave,startingClueMessage} from './progress.mjs?v=82';
import {backupSummary,makeBackup,maxBackupBytes,parseBackup} from './backup.mjs';
import {fullScenes} from './full-scenes.mjs?v=82';
import {selection,tapCell,tapDigit,clearSelection} from './selection.mjs?v=82';
import {enableSound,muteSound,cueForMove,touchTick,normalizeMix,setSoundMix,setSoundScene,playPlacement,setCeremony,ringJourney} from './sound.mjs?v=yo-vibes-3';

const $=id=>document.getElementById(id), board=$('board'), pad=$('keypad');
// Keep the 82-board campaign independent of both short playtests.
const params=new URLSearchParams(location.search);
const fullJourney=params.get('journey')==='full'||!['pace','short'].includes(params.get('playtest'));
const pacingTrial=params.get('playtest')==='pace'&&!fullJourney;
const journeyType=fullJourney?'full':pacingTrial?'pace':'short';
const initialPuzzle=fullJourney?'full':pacingTrial?'pace':'sparse';
const key=fullJourney?'still-garden-full-v1':pacingTrial?'still-garden-pacing-v1':'still-garden-journey-v1';
let state,knownSnapshot;
try {
  knownSnapshot=localStorage.getItem(key);
  state=hydrate(knownSnapshot,initialPuzzle);
} catch {state=fresh(initialPuzzle);}
let sound=false, miss=null, clearMiss=0, toggling=false, card=null;
const cells=[], digits=[], input=selection();
const track=n=>n+1+Math.floor(n/3);
for(let i=0;i<81;i++){
  const b=document.createElement('button');b.type='button';b.className='cell';b.dataset.index=i;
  // Leave a sand seam between groups without stretching the art samples.
  b.style.gridArea=track(Math.floor(i/9))+' / '+track(i%9);
  b.style.setProperty('--art-x', (i % 9) * 12.5 + '%');
  b.style.setProperty('--art-y', Math.floor(i / 9) * 12.5 + '%');
  b.append(document.createElement('span'));b.addEventListener('click',()=>pick(i));
  board.append(b);cells.push(b);
}
for(let i=1;i<=9;i++){
  const b=document.createElement('button');b.type='button';b.className='number';b.textContent=i;b.style.setProperty('--grain',i*12+'%');b.addEventListener('click',()=>write(i));pad.append(b);digits.push(b);
}
const wrap=board.parentElement;
let updateTiles,traveling=false,paintingReady=false,cardVersion=0;
let quoteBoardReady=Promise.resolve();
const notice=$('save-notice');
function showSaveStatus(outcome){
  const message=outcome==='conflict'
    ?'A different tab saved this journey. Reload to continue from that save.'
    :outcome==='failed'?'Progress isn’t saving on this device. Keep this tab open to continue.':'';
  if(notice.textContent!==message)notice.textContent=message;
}
function save(){
  const result=compareAndSave(()=>localStorage,key,knownSnapshot,state);
  if(result.outcome==='saved')knownSnapshot=result.raw;
  showSaveStatus(result.outcome);
}
function checkForOtherSave(){
  try {
    if(localStorage.getItem(key)!==(knownSnapshot??null))showSaveStatus('conflict');
  } catch {showSaveStatus('failed');}
}
window.addEventListener('storage',event=>{
  if(event.key===key||event.key===null)checkForOtherSave();
});
window.addEventListener('focus',checkForOtherSave);
const focus=i=>cells[i].focus({preventScroll:true});
const status=message=>{$('status').textContent=message;};
const scenes={
  ...fullScenes,
  garden:{title:'Still Garden',quote:'“You do not have to earn this moment. It is already yours.”'},
  pond:{title:'Quiet Pond',quote:'“There is a world in the pause between one thing and the next.”'},
  rain:{title:'Night Rain',quote:'“Even in the dark, the rain finds somewhere to fall.”'},
  snow:{title:'Evening Snow',quote:'“In the quiet, there is room for what is already here.”'},
  geese:{title:'Returning Geese',quote:'“There is more than one way to come home.”'}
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
  },
  rain:{
    standard:'karasaki-full.webp', desktop:'karasaki-full.webp',
    alt:'Night rain falls over an ancient pine and small boats on Lake Biwa',
    action:'Night Rain at Karasaki. Return to the garden',
    credit:'Utagawa Hiroshige · ca. 1835 · The Metropolitan Museum of Art'
  },
  snow:{
    standard:'hira-full.webp', desktop:'hira-full.webp',
    alt:'White slopes and dark trees overlooking Lake Biwa at evening',
    action:'Evening Snow on Hira. Return to the garden',
    credit:'Utagawa Hiroshige · ca. 1835 · The Metropolitan Museum of Art'
  },
  geese:{
    standard:'katada-full.webp', desktop:'katada-full.webp',
    alt:'A line of geese approaches the lake above a waterside temple',
    action:'Geese Alighting at Katada. Return to the garden',
    credit:'Utagawa Hiroshige · ca. 1835 · The Metropolitan Museum of Art'
  }
};

const legacyRatios={pond:1500/1037,rain:1500/976,snow:1500/991,geese:1500/979};
function setArtwork(scene){
  const authored=fullScenes[scene];
  const art=authored||artworkByScene[scene];
  cardEl.dataset.art=authored?'campaign':scene;
  const ratio=authored?art.width/art.height:legacyRatios[scene]||1;
  cardEl.style.setProperty('--print-ratio',String(ratio));
  desktopArt.srcset='./art/'+art.desktop;
  picture.src='./art/'+art.standard;
  picture.alt=art.alt;
  credit.textContent=art.creditShort||art.credit||'';
  credit.hidden=!art.credit;
  if(art.credit)next.setAttribute('aria-describedby','journey-credit');
  else next.removeAttribute('aria-describedby');
  return art.action;
}

function showCard(kind,{ring=true,reveal=false}={}){
  const version=++cardVersion;
  card=kind;
  paintingReady=false;
  cardEl.classList.remove('art-reveal','loading-art');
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
    $('journey-title').hidden=artwork;
    $('journey-title').textContent=scenes[state.mode].title;
    quote.hidden=artwork;
    picture.hidden=!artwork;
    quote.textContent=kind==='quote'?scenes[state.mode].quote:'';
    if(!artwork){
      credit.hidden=true;
      next.removeAttribute('aria-describedby');
    }
    next.setAttribute('aria-label',artwork
      ?setArtwork(state.mode)
      :scenes[state.mode].quote+' Continue to the puzzle');
  }
  if(artwork){
    // Never start the dissolve with an undecoded or previous level's print.
    cardEl.classList.add('loading-art');
    picture.decode().catch(async()=>{
      // A failed high-resolution request can fall back to the board painting.
      if(version!==cardVersion||picture.naturalWidth)return;
      desktopArt.removeAttribute('srcset');
      picture.src=tileURL(state.mode);
      cardEl.style.setProperty('--print-ratio','1');
      await picture.decode().catch(()=>{});
    }).then(()=>{
      if(version!==cardVersion)return;
      cardEl.classList.remove('loading-art');
      if(reveal){
        cardEl.classList.add('art-reveal');
        const fade=cardEl.getAnimations().find(a=>a.animationName==='reveal-artwork');
        if(fade){
          fade.finished.then(()=>{if(version===cardVersion)paintingReady=true;},()=>{});
          return;
        }
      }
      paintingReady=true;
    });
  }
  cardEl.classList.toggle('visible',visible);
  if(visible){
    const target=kind==='intro'?$('begin-journey'):kind==='farewell'?farewell:next;
    target.focus({preventScroll:true});
    if(ring&&sound&&(kind==='quote'||artwork))ringJourney(artwork);
  }else focus(state.selected);
}

function enterPuzzleQuote(){
  showCard('quote');
  setSoundScene(state.mode);
  const version=cardVersion;
  // Keep the old board intact while the quote fades in. Once opaque, prepare
  // the child underneath it so the first visible child frame is on Continue.
  const fade=cardEl.getAnimations().find(animation=>animation.transitionProperty==='opacity');
  quoteBoardReady=(fade ? fade.finished.catch(()=>{}) : Promise.resolve()).then(()=>{
    if(card==='quote'&&cardVersion===version)render();
  });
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
next.addEventListener('click',async()=>{
  if(card==='quote'){
    const version=cardVersion;
    await quoteBoardReady;
    if(card!=='quote'||cardVersion!==version)return;
    state.started=true;save();showCard(null);
  }else if(card==='art'&&paintingReady){
    const door=entryDoor(state);
    if(door){
      if(!returnToGarden(state))return;
      if(state.finished)state.celebrating='garden';
      save();
      render({index:door.cell,jade:door.trigger==='clue',delay:380});
      showCard(null);
      status('Back at the garden square. '+valueAt(state,door.cell)+' is now in place.');
      if(state.finished){
        traveling=true;
        setTimeout(()=>{
          traveling=false;
          showCard('art',{reveal:true});
        },1080);
      }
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

const legacyPrints={pond:'lake-biwa-board.webp',rain:'karasaki-board.webp',snow:'hira-board.webp',geese:'katada-board.webp'};
function tileURL(mode){
  const file=fullScenes[mode]?.board||legacyPrints[mode]||
    (innerWidth*devicePixelRatio>1200?'quiet-pond-desktop.webp':'quiet-pond.webp');
  return './art/'+file;
}
function refreshTiles(url,flip){
  if(flip){
    const cell=cells[flip.index];
    cell.getAnimations().forEach(a=>a.cancel());
    cell.animate([
      {boxShadow:'var(--rest)'},
      {boxShadow:'var(--lift)',offset:.5},
      {boxShadow:'var(--rest)'}
    ],{duration:590,delay:flip.delay||0});
    if(!wrap.classList.contains('is-3d')){
      cell.animate([{transform:'rotateY(-180deg)'},{transform:'rotateY(0)'}],
        {duration:590,delay:flip.delay||0,easing:'ease-in-out',fill:'backwards'});
    }
  }
  updateTiles?.(url,flip);
}
function render(flip){
  const {mode,selected,finished}=state, locked=isGateLocked(state);
  const choosing=input.digit!==null;
  const title=scenes[mode].title;
  board.dataset.scene=fullScenes[mode]?'campaign':mode;
  const url=tileURL(mode);
  board.style.setProperty('--tile-art','url("'+url+'")');
  $('heading').textContent=title;
  setSoundScene(mode);
  board.setAttribute('aria-label',title+' Sudoku board');
  const solved=finished||complete(state,mode);
  board.classList.toggle('solved',entryDoor(state)?solved:finished);
  cells.forEach((b,i)=>{
    const door=doorAt(state,i);
    const returned=door&&doorReturned(state,door);
    const gateway=door?.trigger==='clue'&&!returned;
    const placementDoor=!isFreeOrder(state)&&door?.trigger==='placement'&&!locked&&!returned;
    const started=given(state,i)||(door?.trigger==='clue'&&returned);
    const selectedNow=i===selected;
    const n=valueAt(state,i);
    const active=input.target===i||Boolean(door&&selectedNow&&returned);
    const match=choosing&&n===input.digit;
    const wrong=miss?.index===i&&miss.mode===mode;
    // A wrong digit is temporary feedback, not a placement or an art reveal.
    b.className=['cell',gateway?'gateway':'',placementDoor?'placement-door':'',n?'filled':'',active?'selected':'',match?'number-match':'',!locked&&input.target!==null&&peers(i,input.target)?'peer':'',wrong?'wrong':''].filter(Boolean).join(' ');
    b.firstElementChild.textContent=gateway?'◈':wrong?miss.n:(n||'');
    b.tabIndex=i===selected?0:-1;
    const index='Row '+(Math.floor(i/9)+1)+', column '+(i%9+1);
    const label=gateway?index+', jade clue. Open '+scenes[door.child].title+' to uncover this number'
      :placementDoor?index+', empty jade doorway. Place the correct number to enter '+scenes[door.child].title
      :index+(!n?', empty':', '+n+(started?', given':''));
    b.setAttribute('aria-label',label);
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
  refreshTiles(url,flip);
}
const selectionStamp=()=>[state.selected,input.digit,input.target].join(':');
const tapCue=()=>{if(sound)touchTick();};
function pick(i){
  if(card||traveling)return;
  clearTimeout(clearMiss);miss=null;
  const before=selectionStamp(), n=input.digit, move=tapCell(state,input,i);
  apply(move,n,before!==selectionStamp());
  if(!card&&!traveling)focus(state.selected);
}
function write(n){
  if(card||traveling||isGateLocked(state))return;
  clearTimeout(clearMiss);miss=null;
  const before=selectionStamp(), move=tapDigit(state,input,n);
  apply(move,n,before!==selectionStamp());
  if(!card&&['wrong','placed','child-complete','garden-complete'].includes(move))focus(state.selected);
}
function apply(move,n,changed){
  if(move==='idle'){render();return;}
  if(sound){
    const cue=cueForMove(move,changed);
    if(cue==='tap')touchTick();
    if(cue==='place')playPlacement();
  }
  if(move==='descend'){
    const door=entryDoor(state);
    status(startingClueMessage(scenes[state.mode].title,valueAt(state,door.seed),door.seed));
  }
  if(move==='locked')status(`Number ${input.digit} selected.`);
  if(move==='unlocked')status('Number cleared.');
  if(move==='wrong'){
    miss={mode:state.mode,index:state.selected,n};render();
    status('That number did not stay.');
    clearMiss=setTimeout(()=>{miss=null;render();},370);return;
  }
  const finished=move==='child-complete'||move==='garden-complete';
  if(finished){
    clearSelection(input);
    state.celebrating=state.mode;
  }
  save();
  if(move==='descend'){
    // Save the destination immediately. Leave the parent on screen for the
    // placement flip, and keep clue numbers secret until the return trip.
    const door=entryDoor(state);
    const placed=door.trigger==='placement';
    traveling=true;
    if(placed){
      const cell=cells[door.cell];
      cell.className='cell filled';
      cell.firstElementChild.textContent=n;
      refreshTiles(tileURL('garden'),{index:door.cell});
    }
    setTimeout(()=>{
      traveling=false;
      enterPuzzleQuote();
    },placed?640:0);
    return;
  }
  render(move==='placed'||finished?{index:state.selected}:null);
  if(finished)showCard('art',{reveal:true});
}
board.addEventListener('keydown',e=>{
  if(card||traveling||!e.target.matches('.cell')) return;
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
const settings=$('settings'), backupFile=$('progress-file'), backupStatus=$('backup-status');
let pendingRestore=null, readRequest=0, backupFromIntro=false;
const panels={
  settings:['volume-panel','Garden settings'],
  reset:['reset-panel','Begin again?'],
  backup:['backup-panel','Progress backup'],
  restore:['restore-panel','Restore this journey?']
};
function showPanel(panel){
  for(const [name,[id]] of Object.entries(panels))$(id).hidden=name!==panel;
  $('settings-title').textContent=panels[panel][1];
  backupStatus.textContent='';
}
function openSettings(panel){
  if(settings.open||traveling||toggling)return;
  backupFromIntro=card==='intro';
  showPanel(panel);settings.showModal();tapCue();
  if(panel==='backup')$('choose-progress').focus();
}
$('menu').addEventListener('click',()=>openSettings('settings'));
$('intro-restore').addEventListener('click',()=>openSettings('backup'));
$('close-settings').addEventListener('click',()=>{tapCue();settings.close();});
settings.addEventListener('close',()=>{
  ++readRequest;pendingRestore=null;backupFile.value='';
  backupStatus.textContent='';
});
$('ask-reset').addEventListener('click',()=>{
  showPanel('reset');$('cancel-reset').focus();tapCue();
});
$('cancel-reset').addEventListener('click',()=>{
  showPanel('settings');$('ask-reset').focus();tapCue();
});
$('confirm-reset').addEventListener('click',()=>{
  if(!settings.open||$('reset-panel').hidden)return;
  tapCue();settings.close();
  clearTimeout(clearMiss);miss=null;clearSelection(input);state=fresh(initialPuzzle);save();render();showCard('intro');
});

$('open-backups').addEventListener('click',()=>{
  showPanel('backup');$('download-progress').focus();tapCue();
});
$('close-backups').addEventListener('click',()=>{
  ++readRequest;pendingRestore=null;tapCue();
  if(backupFromIntro){settings.close();return;}
  showPanel('settings');$('open-backups').focus();
});
$('download-progress').addEventListener('click',()=>{
  tapCue();
  const file=new Blob([makeBackup(state,journeyType)],{type:'application/json'});
  const url=URL.createObjectURL(file), link=document.createElement('a');
  link.hidden=true;link.href=url;
  link.download='still-garden-'+journeyType+'-'+new Date().toISOString().slice(0,10)+'.json';
  document.body.append(link);link.click();link.remove();
  // Some browsers finish resolving an external download after this click.
  setTimeout(()=>URL.revokeObjectURL(url),60000);
  backupStatus.textContent='Backup prepared. Check your downloads.';
});
$('choose-progress').addEventListener('click',()=>{
  backupStatus.textContent='';backupFile.value='';backupFile.click();tapCue();
});
backupFile.addEventListener('change',async()=>{
  const file=backupFile.files?.[0], request=++readRequest;
  backupFile.value='';pendingRestore=null;
  if(!file)return;
  if(file.size>maxBackupBytes){backupStatus.textContent='This file is too large to be a Still Garden backup.';return;}
  let text;
  try {text=await file.text();}
  catch {if(settings.open&&request===readRequest)backupStatus.textContent='Could not read that backup file.';return;}
  if(!settings.open||request!==readRequest||$('backup-panel').hidden)return;
  try{
    pendingRestore=parseBackup(text,journeyType);
    $('restore-summary').textContent=backupSummary(pendingRestore);
    showPanel('restore');$('cancel-restore').focus();
  } catch(error){backupStatus.textContent=error.message;}
});
$('cancel-restore').addEventListener('click',()=>{
  pendingRestore=null;showPanel('backup');$('choose-progress').focus();tapCue();
});
$('confirm-restore').addEventListener('click',()=>{
  if(!settings.open||$('restore-panel').hidden||!pendingRestore)return;
  const result=compareAndSave(()=>localStorage,key,knownSnapshot,pendingRestore);
  if(result.outcome!=='saved'){
    backupStatus.textContent=result.outcome==='conflict'
      ?'Another tab saved this journey. Reload and try again.'
      :'The device would not save this backup. Your current journey was not changed.';
    return;
  }
  state=pendingRestore;pendingRestore=null;knownSnapshot=result.raw;
  clearTimeout(clearMiss);miss=null;clearSelection(input);
  tapCue();settings.close();
  showSaveStatus('saved');
  render();
  showCard(state.celebrating==='farewell'?'farewell':state.celebrating?'art':state.started?null:'intro',{ring:false});
  notice.textContent='Journey restored.';
  setTimeout(()=>{if(notice.textContent==='Journey restored.')notice.textContent='';},3500);
});
render();
if(state.celebrating==='farewell')showCard('farewell');
else if(state.celebrating)showCard('art',{ring:false});
else if(!state.started)showCard('intro');
// Native buttons are also the playable fallback on devices without WebGL 2.
import('./tiles.mjs?v=3d2').then(({createTiles})=>{
  updateTiles=createTiles(wrap,[...cells,...digits]);
  if(updateTiles)updateTiles(tileURL(state.mode));
}).catch(error=>console.warn('Using the lightweight garden renderer.',error));
