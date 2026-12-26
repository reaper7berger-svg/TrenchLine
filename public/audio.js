let ac,noise;export const audio={vol:.6};
export function play(kind,dist=0){ac??=new AudioContext();ac.resume();
 if(!noise){noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const[freq,len,v]={shot:[1800,.25,.6],boom:[300,1.6,1],whistle:[2500,1.3,.12],click:[4000,.05,.3]}[kind];
 const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;
 s.buffer=noise;f.type=kind==='whistle'?'bandpass':'lowpass';f.Q.value=kind==='whistle'?30:1;f.frequency.setValueAtTime(freq,t);f.frequency.exponentialRampToValueAtTime(freq*.25,t+len);
 g.gain.setValueAtTime(v*audio.vol*(kind==='whistle'?4:1)/(1+dist/12),t);g.gain.exponentialRampToValueAtTime(.001,t+len);
 s.connect(f).connect(g).connect(ac.destination);s.start(t);s.stop(t+len)}
