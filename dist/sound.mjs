import {ambienceFor, bedFiles} from './ambience.mjs?v=1';

let ctx, bus, ambienceGain, effectsGain;
let enabled = false, scene = 'garden', activeBed = null, bedRequest = null, failedBed = null;
const cueFiles = { vibes: 'vibraphone-c5.mp3', taiko: 'deep-taiko.mp3' };
const cueBuffers = new Map(), cueLoads = new Set();
// B♭4 → C5 → E♭5 → G5 → F5. The tempo comes from the player.
const phrase = [466.16, 523.25, 622.25, 783.99, 698.46];
const samplePitch = 524.5;
const phraseGap = 1.7;
let phraseIndex = 0, lastPlacement = -Infinity, ringingNotes = 0;

function resetPhrase() {
  phraseIndex = 0;
  lastPlacement = -Infinity;
}

function playRecording(buffer, rate = 1, gain = 1, onEnd = () => {}) {
  const source = ctx.createBufferSource(), voiceGain = ctx.createGain();
  voiceGain.gain.value = gain;
  source.buffer = buffer;
  source.playbackRate.value = rate;
  source.connect(voiceGain).connect(effectsGain);
  source.onended = () => { source.disconnect(); voiceGain.disconnect(); onEnd(); };
  source.start();
}

export const defaultMix = Object.freeze({ ambience: 70, effects: 75 });
let mix = defaultMix, ceremony = false;

const bedLevel = () => (ceremony ? .04 : .57) * mix.ambience / defaultMix.ambience;
export function setCeremony(active) {
  ceremony = active;
  if (active) resetPhrase();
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
  if (celebration && cueBuffers.has('taiko')) {
    playRecording(cueBuffers.get('taiko'));
    return;
  }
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
    if (enabled && mix.effects > 0) loadCues();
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

function loadCues() {
  for (const [name, file] of Object.entries(cueFiles)) {
    if (cueLoads.has(name) || cueBuffers.has(name)) continue;
    cueLoads.add(name);
    decode(file).then(buffer => cueBuffers.set(name, buffer))
      .catch(() => { /* Optional audio: generated cues cover a missing sample. */ })
      .finally(() => cueLoads.delete(name));
  }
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
    if (mix.effects > 0) loadCues();
    return true;
  } catch { return false; }
}

export function muteSound() {
  enabled = false;
  resetPhrase();
  cancelBedRequest();
  if (ctx && bus) bus.gain.setTargetAtTime(0, ctx.currentTime, .05);
}

export function playPlacement() {
  if (!enabled || mix.effects === 0 || ctx?.state !== 'running') return;
  if (ctx.currentTime - lastPlacement > phraseGap) resetPhrase();
  const pitch = phrase[phraseIndex];
  phraseIndex = (phraseIndex + 1) % phrase.length;
  lastPlacement = ctx.currentTime;
  if (cueBuffers.has('vibes')) {
    // Don't choke a previous note. Give each additional attack a little less
    // energy so a burst doesn't turn into a sudden change in volume.
    const gain = 1 / Math.sqrt(1 + .4 * ringingNotes++);
    playRecording(cueBuffers.get('vibes'), pitch / samplePitch, gain, () => ringingNotes--);
    return;
  }
  // Match the pitch and gesture while the optional sample is still loading.
  const t = ctx.currentTime + .008;
  for (const [ratio, gain, decay] of [[1, .046, 1.3], [4.01, .006, .24]]) {
    const voice = ctx.createOscillator(), envelope = ctx.createGain();
    voice.frequency.value = pitch * ratio;
    envelope.gain.setValueAtTime(.00005, t);
    envelope.gain.exponentialRampToValueAtTime(gain, t + .012);
    envelope.gain.exponentialRampToValueAtTime(.00005, t + decay);
    voice.connect(envelope).connect(effectsGain);
    voice.onended = () => { voice.disconnect(); envelope.disconnect(); };
    voice.start(t); voice.stop(t + decay + .02);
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
  // A quiet, dry temporary tap. Keep it separate from the melodic placement voice.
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
