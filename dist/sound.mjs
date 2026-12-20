import {ambienceFor, bedFiles} from './ambience.mjs?v=1';

let ctx, bus, ambienceGain, effectsGain;
let enabled = false, scene = 'garden', activeBed = null, bedRequest = null, failedBed = null;
let strikes = [], strikesLoading = null, strikeIndex = 0;
const strikeFiles = ['nagado-ring-a.wav', 'nagado-ring-b.wav'];
export const defaultMix = Object.freeze({ ambience: 70, effects: 75 });
let mix = defaultMix, ceremony = false;

const bedLevel = () => (ceremony ? .04 : .57) * mix.ambience / defaultMix.ambience;
export function setCeremony(active) {
  ceremony = active;
  ambienceGain?.gain.setTargetAtTime(bedLevel(), ctx.currentTime, .22);
}

// Bell modes excited by one strike. The close low modes give a little movement,
// while the brighter strike modes fall away before the body stops ringing.
const bellModes = [
  // ratio, peak gain, attack (s), decay end (s)
  [1,      .082, .038, 5.6],
  [1.008,  .023, .047, 4.8],
  [2.004,  .043, .025, 4.0],
  [2.38,   .019, .020, 3.0],
  [3.01,   .014, .017, 2.4],
  [4.18,   .010, .013, 1.6],
  [5.45,   .005, .010,  .82],
  [8.11,   .002, .007,  .40],
];
export function ringJourney(celebration = false) {
  if (!enabled || mix.effects === 0 || ctx?.state !== 'running') return;
  const t=ctx.currentTime+.015, pitch=celebration ? 146.83 : 130.81;
  for (const [ratio,level,attack,duration] of bellModes) {
    const voice=ctx.createOscillator(), envelope=ctx.createGain();
    voice.frequency.value=pitch*ratio;
    envelope.gain.setValueAtTime(.00005,t);
    envelope.gain.exponentialRampToValueAtTime(level,t+attack);
    envelope.gain.exponentialRampToValueAtTime(.00005,t+duration);
    voice.connect(envelope).connect(effectsGain);
    voice.onended=()=>{voice.disconnect();envelope.disconnect();};
    voice.start(t);
    voice.stop(t+duration+.02);
  }
}

export function normalizeMix(values) {
  const clamp = (value, fallback) => typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.min(100, Math.round(value)))
    : fallback;
  return {
    ambience: clamp(values?.ambience, defaultMix.ambience),
    effects: clamp(values?.effects, defaultMix.effects)
  };
}

export function setSoundMix(values) {
  mix = normalizeMix(values);
  if (ctx && ambienceGain && effectsGain) {
    ambienceGain.gain.setTargetAtTime(bedLevel(), ctx.currentTime, .025);
    effectsGain.gain.setTargetAtTime(mix.effects / defaultMix.effects, ctx.currentTime, .025);
    if (mix.ambience > 0) requestBed();
    else cancelBedRequest();
    if (enabled && mix.effects > 0) loadStrikes();
  }
}

async function decode(file, signal) {
  const response = await fetch(new URL('./audio/' + file, import.meta.url), { signal });
  if (!response.ok) throw new Error('Audio unavailable');
  return ctx.decodeAudioData(await response.arrayBuffer());
}

function cancelBedRequest() {
  bedRequest?.controller.abort();
  bedRequest = null;
}

// Keep the old bed only while the next scene loads and fades in. Never keep two
// decoded recordings cached or let a late download switch us back to an old scene.
function requestBed() {
  if (!enabled || mix.ambience === 0 || activeBed?.scene === scene ||
      bedRequest?.scene === scene || failedBed === scene) return;
  cancelBedRequest();
  const ticket = { scene, controller: new AbortController() };
  bedRequest = ticket;
  decode(bedFiles[scene] + '?v=scene-beds-1', ticket.controller.signal).then(buffer => {
    if (bedRequest !== ticket || !enabled || scene !== ticket.scene) return;
    const source = ctx.createBufferSource();
    const fade = ctx.createGain();
    const now = ctx.currentTime;
    source.buffer = buffer;
    source.loop = true;
    fade.gain.setValueAtTime(0, now);
    // Match the legacy brook to the garden reference without re-encoding it.
    fade.gain.linearRampToValueAtTime(scene === 'pond' ? 0.59 : 1, now + .55);
    source.connect(fade).connect(ambienceGain);
    source.onended = () => { source.disconnect(); fade.disconnect(); };
    source.start(now);
    if (activeBed) {
      const old = activeBed;
      if (typeof old.fade.gain.cancelAndHoldAtTime === 'function') old.fade.gain.cancelAndHoldAtTime(now);
      else {
        const level = old.fade.gain.value;
        old.fade.gain.cancelScheduledValues(now);
        old.fade.gain.setValueAtTime(level, now);
      }
      old.fade.gain.linearRampToValueAtTime(0, now + .55);
      old.source.stop(now + .56);
    }
    activeBed = { scene, source, fade };
  }).catch(() => {
    if (bedRequest === ticket) failedBed = ticket.scene;
  }).finally(() => {
    if (bedRequest === ticket) bedRequest = null;
  });
}

export function setSoundScene(depth) {
  const next = ambienceFor(depth);
  if (next === scene) return;
  scene = next;
  failedBed = null;
  cancelBedRequest();
  requestBed();
}

function loadStrikes() {
  if (strikesLoading || strikes.length) return;
  strikesLoading = Promise.allSettled(strikeFiles.map(file => decode(file))).then(results => {
    strikes = results.filter(result => result.status === 'fulfilled').map(result => result.value);
  }).finally(() => { strikesLoading = null; });
}

export async function enableSound(depth) {
  try {
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return false;
      ctx = new Audio();
      bus = ctx.createGain();
      ambienceGain = ctx.createGain();
      effectsGain = ctx.createGain();
      bus.gain.value = 0;
      ambienceGain.gain.value = bedLevel();
      effectsGain.gain.value = mix.effects / defaultMix.effects;
      ambienceGain.connect(bus);
      effectsGain.connect(bus);
      bus.connect(ctx.destination);
    }
    await ctx.resume();
    if (ctx.state !== 'running') return false;
    enabled = true;
    bus.gain.setTargetAtTime(.8, ctx.currentTime, .12);
    failedBed = null;
    if (depth !== undefined) setSoundScene(depth);
    requestBed();
    if (mix.effects > 0) loadStrikes();
    return true;
  } catch { return false; }
}

export function muteSound() {
  enabled = false;
  cancelBedRequest();
  if (ctx && bus) bus.gain.setTargetAtTime(0, ctx.currentTime, .05);
}

export function playPlacement(digit, depth) {
  if (!enabled || !ctx || ctx.state !== 'running') return;
  // An optional recording must never delay input or remove the fallback cue.
  if (!strikes.length) {
    pluck(digit, depth);
    return;
  }
  const source = ctx.createBufferSource();
  source.buffer = strikes[strikeIndex++ % strikes.length];
  source.connect(effectsGain);
  source.start();
}
export function pluck(digit,depth='garden',resolve=false) {
  if(!ctx||ctx.state!=='running') return;
  const scale=[0,2,5,7,9], base=depth==='pond'?261.63:220, f=base*2**(scale[(digit-1)%5]/12);
  const t=ctx.currentTime+.008;
  for(const [m,g,span] of [[1,.067,.78],[2.013,.023,.34],[3.04,.009,.23],[4.08,.004,.13]]) {
    const o=ctx.createOscillator(), a=ctx.createGain();
    o.frequency.value=f*m;
    a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(g,t+.009);a.gain.exponentialRampToValueAtTime(.0001,t+span);
    o.connect(a).connect(effectsGain);o.start(t);o.stop(t+span+.02);
  }
  if(resolve){
    const o=ctx.createOscillator(), a=ctx.createGain(), start=t+.13;
    o.frequency.value=f*1.5;a.gain.setValueAtTime(.0001,start);a.gain.exponentialRampToValueAtTime(.031,start+.04);a.gain.exponentialRampToValueAtTime(.0001,start+1.1);
    o.connect(a).connect(effectsGain);o.start(start);o.stop(start+1.12);
  }
}

// Classify outcomes rather than physical events: a single gesture plays at most one cue.
export function cueForMove(move, changed = true) {
  if (move === 'descend') return 'descend';
  if (move === 'child-complete' || move === 'garden-complete') return 'resolve';
  if (move === 'placed') return 'place';
  if (move === 'wrong') return 'tap';
  if (changed && ['focus', 'target', 'locked', 'unlocked'].includes(move)) return 'tap';
  return null;
}

export function touchTick() {
  if (!ctx || ctx.state !== 'running') return;
  const start = ctx.currentTime;
  // A quiet, dry temporary tap. Keep it separate from the existing placement voice.
  for (const [frequency, peak, end] of [[565, .028, .063], [1080, .008, .041]]) {
    const oscillator = ctx.createOscillator();
    const envelope = ctx.createGain();
    oscillator.frequency.value = frequency;
    envelope.gain.setValueAtTime(.0001, start);
    envelope.gain.exponentialRampToValueAtTime(peak, start + .005);
    envelope.gain.exponentialRampToValueAtTime(.0001, start + end);
    oscillator.connect(envelope).connect(effectsGain);
    oscillator.start(start);
    oscillator.stop(start + end + .002);
  }
}
