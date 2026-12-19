let ctx, bus, rain, waterFilter, waterGain, effectsGain;
export const defaultMix = Object.freeze({ ambience: 70, effects: 75 });
let mix = defaultMix;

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
  if (ctx && waterGain && effectsGain) {
    // Normalize to the previous playtest's mix at the default slider settings.
    waterGain.gain.setTargetAtTime(.16 * mix.ambience / defaultMix.ambience, ctx.currentTime, .025);
    effectsGain.gain.setTargetAtTime(mix.effects / defaultMix.effects, ctx.currentTime, .025);
  }
}
export async function enableSound() {
  try {
    if(!ctx) {
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio) return false;
      ctx=new Audio();bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination);
      const length=ctx.sampleRate*4, buffer=ctx.createBuffer(1,length,ctx.sampleRate), d=buffer.getChannelData(0);
      let last=0; for(let i=0;i<length;i++){last=(last+Math.random()*.04-.02)/1.018;d[i]=last*2.5;}
      rain=ctx.createBufferSource();rain.buffer=buffer;rain.loop=true;
      waterFilter=ctx.createBiquadFilter();waterFilter.type='lowpass';waterFilter.frequency.value=410;
      waterGain=ctx.createGain();waterGain.gain.value=.16 * mix.ambience / defaultMix.ambience;
      effectsGain=ctx.createGain();effectsGain.gain.value=mix.effects / defaultMix.effects;effectsGain.connect(bus);
      rain.connect(waterFilter).connect(waterGain).connect(bus);rain.start();
    }
    await ctx.resume();bus.gain.setTargetAtTime(.8,ctx.currentTime,.21);return ctx.state==='running';
  } catch { return false; }
}
export function muteSound() { if(ctx && bus) bus.gain.setTargetAtTime(0,ctx.currentTime,.08); }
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
  if (move === 'pond-complete' || move === 'garden-complete') return 'resolve';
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
