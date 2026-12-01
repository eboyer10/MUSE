export function synthesizeDemo(seconds = 48, sampleRate = 22050) {
  const frames = seconds * sampleRate;
  const wav = new DataView(new ArrayBuffer(44+frames*2));
  const tag = (offset, value) => [...value].forEach((c,i)=>wav.setUint8(offset+i,c.charCodeAt(0)));
  tag(0,'RIFF'); wav.setUint32(4,wav.byteLength-8,true); tag(8,'WAVE');
  tag(12,'fmt '); wav.setUint32(16,16,true); wav.setUint16(20,1,true);
  wav.setUint16(22,1,true); wav.setUint32(24,sampleRate,true);
  wav.setUint32(28,sampleRate*2,true); wav.setUint16(32,2,true);
  wav.setUint16(34,16,true); tag(36,'data'); wav.setUint32(40,frames*2,true);
  const tau=2*Math.PI;
  const chords=[[110,164.81,261.63],[87.31,130.81,220],[98,146.83,246.94],[82.41,123.47,196]];
  const notes=[440,0,523.25,659.25,587.33,0,392,493.88,440,0,329.63,0];
  for(let i=0;i<frames;i++) {
    const t=i/sampleRate;
    const chordTime=t/(seconds/4);
    const chord=chords[Math.floor(chordTime)];
    const padEnvelope=Math.sin(Math.PI*(chordTime%1))**.75;
    const beat=t/(seconds/notes.length);
    const note=notes[Math.floor(beat)];
    const age=(beat%1)*seconds/notes.length;
    let sound=0;
    for(const hz of chord) {
      const phase=tau*hz*t;
      sound+=(Math.sin(phase)+.26*Math.sin(phase*2)+.10*Math.sin(phase*3))*padEnvelope*.042;
    }
    if(note) {
      const phase=tau*note*age;
      const bell=(Math.sin(phase)+.22*Math.sin(phase*2.01)+.15*Math.sin(phase*3.002))*Math.min(1,age*16)*Math.exp(-age*1.08);
      sound+=bell*.11;
    }
    sound*=Math.min(1,t*1.3,(seconds-t)*1.3);
    wav.setInt16(44+i*2,Math.round(sound*32767),true);
  }
  return new Blob([wav],{type:'audio/wav'});
}

export function createPlayer() {
  const element = new Audio();
  element.volume=.68;
  element.preload='metadata';
  let sourceUrl, context, analyser, frequencies, samples, error='';
  const values=new Float32Array(3);
  const ranges=[[35,250],[250,2100],[2100,7800]];
  let title='Ambient demo', local=false;
  function use(blob,name,isLocal) {
    element.pause();
    if(sourceUrl) URL.revokeObjectURL(sourceUrl);
    sourceUrl=URL.createObjectURL(blob);
    title=name;
    local=isLocal;
    error='';
    element.src=sourceUrl;
    element.loop=!isLocal;
  }
  function demo() {use(synthesizeDemo(),'Ambient demo',false);}
  element.addEventListener('error',()=>{error='Audio could not be decoded. Choose another file or use the ambient demo.';});
  function prepare() {
    if(context) return;
    context=new AudioContext();
    analyser=context.createAnalyser();
    analyser.fftSize=2048;
    analyser.smoothingTimeConstant=.78;
    context.createMediaElementSource(element).connect(analyser);
    analyser.connect(context.destination);
    frequencies=new Uint8Array(analyser.frequencyBinCount);
    samples=new Uint8Array(analyser.fftSize);
  }
  return {
    element,
    get title(){return title;},
    get error(){return error;},
    demo,
    choose(file){use(file,file.name,true);},
    async toggle() {
      if(!element.paused) {element.pause();return;}
      if(error && local) return;
      try {
        if(!sourceUrl) demo();
        prepare();
        await context.resume();
        await element.play();
        error='';
      } catch {
        error='Audio could not play. Try again or choose another file.';
      }
    },
    read() {
      const active=analyser && !element.paused && !element.muted && element.volume>0;
      if(active) analyser.getByteFrequencyData(frequencies);
      for(const [index,[low,high]] of ranges.entries()) {
        let sum=0,count=0;
        if(active) {
          const step=context.sampleRate/analyser.fftSize;
          for(let i=Math.ceil(low/step);i<Math.min(frequencies.length,high/step);i++) {
            sum+=frequencies[i]**2;
            count++;
          }
        }
        const target=count?Math.min(1,Math.sqrt(sum/count)/165)*element.volume:0;
        values[index]+=(target-values[index])*.19;
      }
      if(active) analyser.getByteTimeDomainData(samples);
      return {values,samples:active?samples:null};
    }
  };
}
