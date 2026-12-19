let ctx, bus, rain, waterFilter, waterGain;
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
      waterGain=ctx.createGain();waterGain.gain.value=.16;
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
    o.connect(a).connect(bus);o.start(t);o.stop(t+span+.02);
  }
  if(resolve){
    const o=ctx.createOscillator(), a=ctx.createGain(), start=t+.13;
    o.frequency.value=f*1.5;a.gain.setValueAtTime(.0001,start);a.gain.exponentialRampToValueAtTime(.031,start+.04);a.gain.exponentialRampToValueAtTime(.0001,start+1.1);
    o.connect(a).connect(bus);o.start(start);o.stop(start+1.12);
  }
}
