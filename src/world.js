import {createFlow} from './flow.js';

const WORLD_ART = {
  home: {images:['scene-home.webp'], fallback:'hero-left.webp', focus:[.50,.47], tint:[255,213,173]},
  flow: {images:['scene-flow-light.webp','scene-flow-dark.webp'], fallback:'flow.webp', focus:[.50,.51], tint:[255,178,208]},
  eden: {images:['scene-eden.webp'], fallback:'eden.webp', focus:[.53,.53], tint:[255,210,131]},
  cosmos: {images:['scene-cosmos.webp'], fallback:'cosmos.webp', focus:[.50,.34], tint:[192,177,255]},
  aura: {images:['scene-aura.webp'], fallback:'aura.webp', focus:[.50,.63], tint:[255,209,166]}
};

const motionBudget = 3840 * 2160;
const exportEdge = 4096;
const quiet = [0,0,0];
const rgba = (color, alpha) => 'rgba(' + color.join(',') + ',' + alpha + ')';
const clamp = (number, low, high) => Math.max(low,Math.min(high,number));
const mix = (a,b,t) => a+(b-a)*t;
const fract = n => n-Math.floor(n);
const hash = n => fract(Math.sin(n*78.233+4.27)*43758.5453);
const motes = Array.from({length:260}, (_,id) =>
  [hash(id+1),hash(id+261),hash(id+521),hash(id+781),hash(id+1041)]
);

function loadImage(source) {
  return new Promise((resolve,reject) => {
    const image = new Image();
    image.decoding='async';
    image.onload=()=>resolve(image);
    image.onerror=()=>reject(Error('Could not load world artwork.'));
    image.src=source;
  });
}

function fit(frame, image, width, height, zoom, x, y) {
  const scale=Math.max(width/image.naturalWidth,height/image.naturalHeight)*zoom;
  const renderedWidth=image.naturalWidth*scale;
  const renderedHeight=image.naturalHeight*scale;
  const left=clamp((width-renderedWidth)*x, width-renderedWidth, 0);
  const top=clamp((height-renderedHeight)*y, height-renderedHeight, 0);
  frame.drawImage(image,left,top,renderedWidth,renderedHeight);
}

function glow(frame,x,y,radius,color,opacity) {
  const light=frame.createRadialGradient(x,y,0,x,y,radius);
  light.addColorStop(0,rgba(color,opacity));
  light.addColorStop(.29,rgba(color,opacity*.52));
  light.addColorStop(1,rgba(color,0));
  frame.fillStyle=light;
  frame.fillRect(x-radius,y-radius,radius*2,radius*2);
}

function ring(frame,x,y,radius,aspect,color,opacity,lineWidth) {
  frame.strokeStyle=rgba(color,opacity);
  frame.lineWidth=lineWidth;
  frame.beginPath();
  frame.ellipse(x,y,radius,radius*aspect,0,0,Math.PI*2);
  frame.stroke();
}

function drawAtmosphere(frame,width,height,world,options,view) {
  const {time,night,brush,pulses,audio,tint} = view;
  const [low,mid,high] = audio;
  const [focusX,focusY] = options.focus;
  const edge=Math.min(width,height);
  const x=focusX*width;
  const y=focusY*height;
  const breathing=.5+.5*Math.sin(time*.69);
  const detail=options.state.texture;
  frame.globalCompositeOperation='lighter';

  if(world==='eden') {
    glow(frame,x*.80,y*.70,edge*.55,[255,204,132],(.065+.09*low)*detail);
    glow(frame,x,y,edge*(.12+.04*low),tint,(.13+.2*low+.025*breathing)*detail);
  }
  if(world==='cosmos') {
    glow(frame,x,y,edge*(.20+.06*low),tint,(.12+.11*low)*detail);
    glow(frame,width*.73,height*.75,edge*.62,[221,148,207],(.035+.075*mid)*detail);
  }
  if(world==='aura') {
    glow(frame,x,y,edge*(.21+.08*low),tint,(.13+.22*low+.035*breathing)*detail);
    for(let index=0;index<5;index++) {
      const phase=fract(index/5+time*.047);
      ring(frame,x,y-edge*.075,edge*(.11+phase*.47),.74,tint,
        Math.sin(phase*Math.PI)*(.09+.16*mid)*detail,Math.max(.5,edge*.00065));
    }
  }
  if(world==='flow') {
    const knotX=width*mix(.37,.50,night);
    const knotY=height*mix(.47,.54,night);
    glow(frame,knotX,knotY,edge*.14,tint,(.03+.14*low)*detail);
  }

  const count=Math.floor((world==='home'?42:85)*detail+high*145);
  for(let index=0;index<count;index++) {
    const [u,v,phase,size,drift] = motes[index];
    const twinkle=.55+.45*Math.sin(time*(.6+drift*1.8)+phase*27);
    let px,py;
    if(world==='eden') {
      px=x+(u-.5)*width*.95+Math.sin(time*.24+v*14)*edge*.033;
      py=height*fract(v-time*(.018+drift*.018));
    } else if(world==='cosmos') {
      px=width*fract(u+time*(.003+drift*.003));
      py=height*(v<.66?v*.82: .4+v*.59)+Math.sin(time*.19+u*10)*edge*.007;
    } else if(world==='aura') {
      const angle=u*Math.PI*2+time*(.08+drift*.12);
      const orbit=edge*(.08+v*.58);
      px=x+Math.cos(angle)*orbit;
      py=y+Math.sin(angle)*orbit*.61;
    } else if(world==='home') {
      px=width*(u<.5?u*.60:.7+(u-.5)*.60);
      py=height*fract(v-time*(.008+drift*.008));
    } else {
      px=width*fract(u+time*(.010+drift*.010));
      py=height*(.51+Math.sin(px/width*8+phase*.9)*.12+(v-.5)*.34);
    }
    const radius=edge*(.00048+size*size*.00125);
    frame.fillStyle=rgba(tint,(.13+.60*twinkle)*(world==='flow'&&night<.5?.66:1));
    frame.fillRect(px-radius/2,py-radius/2,radius,radius);
    if(size>.97) glow(frame,px,py,radius*4,tint,.16*twinkle);
  }

  if(brush.strength>.025 && world!=='flow') {
    glow(frame,brush.x*width,brush.y*height,edge*(.13+.01*brush.strength),tint,.045*brush.strength);
  }
  for(const pulse of pulses) {
    const elapsed=pulse.age;
    const strength=pulse.strength;
    const px=pulse.x*width, py=pulse.y*height;
    const radius=edge*(.044+elapsed*.12);
    glow(frame,px,py,radius*1.38,tint,strength*.16);
    if(world==='aura'||world==='cosmos') {
      ring(frame,px,py,radius,world==='aura'?.78:.97,tint,strength*.28,Math.max(.6,edge*.0012));
      ring(frame,px,py,radius*.69,.95,tint,strength*.15,Math.max(.6,edge*.0007));
    }
    for(let index=0;index<23;index++) {
      const direction=index*2.39996+pulse.x*8;
      const distance=radius*(.28+hash(index*19)*1.29);
      const sx=px+Math.cos(direction)*distance;
      const sy=py+Math.sin(direction)*distance*(world==='eden'?.61:.91)
        -(world==='eden'?edge*elapsed*.065:0);
      const size=edge*(.0012+hash(index*9)*.0019);
      frame.fillStyle=rgba(tint,strength*(.29+hash(index*13)*.52));
      frame.fillRect(sx,sy,size,size);
    }
  }
  frame.globalCompositeOperation='source-over';
}

export function createWorld(canvas, {world='flow',bands=()=>quiet,fallback,asset=name=>'/assets/'+name} = {}) {
  const artwork=WORLD_ART[world]??WORLD_ART.flow;
  const frame=canvas.getContext('2d',{alpha:false});
  if(!frame) return createFlow(canvas,{home:world==='home',bands,fallback});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const state={dark:false,speed:1,texture:.75,palette:0,custom:[-1,0,0]};
  const material={...artwork,state};
  const brush={x:.5,y:.5,strength:0,target:0};
  const pulses=[];
  let images, preview, animation, last=0, elapsed=0, night=0, dirty=true, disposed=false;
  let signal=quiet, slowTime=0, scale=1;

  if(world!=='home') loadImage(asset(artwork.fallback)).then(image=>{
    if(!disposed) {
      preview=image;
      dirty=true;
      fallback?.(false);
    }
  }).catch(()=>{});
  Promise.all(artwork.images.map(name=>loadImage(asset(name)).catch(()=>null))).then(loaded=>{
    if(disposed)return;
    images=loaded;
    fallback?.(!images[0]&&!preview);
    dirty=true;
  });

  function scene(frame,width,height) {
    const [low,mid] = signal;
    const image = images?.[0]??preview;
    const nightLayer = images?.[1];
    const edge=Math.min(width,height);
    const t=elapsed*.41;
    const influence=brush.strength;
    const naturalZoom=1.018 + low*.031 + .012*(.5+.5*Math.sin(t));
    const x=clamp(.50+.18*Math.sin(t*.39)+(brush.x-.5)*influence*.28,0,1);
    const y=clamp(.47+.16*Math.sin(t*.47+.8)+(brush.y-.5)*influence*.25,0,1);
    frame.fillStyle=world==='home'||(world==='flow'&&night<.5)?'#efe0e2':'#160f23';
    frame.fillRect(0,0,width,height);

    if(image) {
      if(world==='flow' && nightLayer && night>.997) {
        fit(frame,nightLayer,width,height,naturalZoom,x,y);
      } else {
        fit(frame,image,width,height,naturalZoom,x,y);
        if(nightLayer && night>.001) {
          frame.globalAlpha=night;
          fit(frame,nightLayer,width,height,naturalZoom,x,y);
          frame.globalAlpha=1;
        }
      }

      if(world==='flow' && !reduced.matches) {
        const base=nightLayer&&night>=.997?nightLayer:image;
        if(!nightLayer || night<=.002 || night>=.997) {
          const scale=Math.max(width/base.naturalWidth,height/base.naturalHeight)*naturalZoom;
          const nativeHeight=base.naturalHeight*scale;
          const nativeWidth=base.naturalWidth*scale;
          const drawX=(width-nativeWidth)*x;
          const drawY=(height-nativeHeight)*y;
          const rows=52;
          function displacement(row) {
            const brushDistance=row-brush.y;
            let offset=Math.sin(row*14+t*1.4)*edge*(.006+mid*.028)
              +Math.exp(-brushDistance*brushDistance*89)*edge*.014*influence*Math.sin(brushDistance*23+t);
            for(const pulse of pulses) {
              const dy=row-pulse.y;
              offset+=Math.exp(-dy*dy*68)*Math.sin(dy*28-pulse.age*9)*pulse.strength*edge*.019;
            }
            return offset;
          }
          const stripe=height/rows;
          let prior=displacement(0);
          for(let index=0;index<rows;index++) {
            const pixelY=index*stripe;
            const next=displacement((index+1)/rows);
            const shear=(next-prior)/stripe;
            frame.setTransform(1,0,shear,1,drawX+prior-shear*pixelY,0);
            frame.drawImage(base,0,(pixelY-drawY)/scale,base.naturalWidth,(stripe+.65)/scale,
              0,pixelY,nativeWidth,stripe+.65);
            prior=next;
          }
          frame.resetTransform();
        }
      }
    } else {
      const [focalX,focalY]=artwork.focus;
      glow(frame,width*focalX,height*focalY,edge*.67,artwork.tint,.44);
      glow(frame,width*focalX,height*focalY,edge*.24,artwork.tint,.47);
    }

    if(world!=='flow'||!nightLayer) {
      const shade=frame.createLinearGradient(0,0,0,height);
      shade.addColorStop(0,rgba([16,11,29],night*.20));
      shade.addColorStop(.56,rgba([26,15,37],night*.10));
      shade.addColorStop(1,rgba([11,8,21],night*.28));
      frame.fillStyle=shade;
      frame.fillRect(0,0,width,height);
    }

    const selected = state.custom[0]>=0
      ? state.custom.map(channel=>Math.round(channel*255))
      : state.palette===2 ? [155,187,255] : state.palette===4 ? [255,165,206] : artwork.tint;
    if(state.custom[0]>=0||state.palette!==0) {
      const [focalX,focalY]=artwork.focus;
      glow(frame,width*focalX,height*focalY,edge*.64,selected,.25);
    }
    drawAtmosphere(frame,width,height,world,material,{time:elapsed,night,brush,pulses,audio:signal,tint:selected});
  }

  function tick(now) {
    if(disposed)return;
    animation=requestAnimationFrame(tick);
    const delay=last?now-last:16;
    last=now;
    if(document.hidden)return;
    if(world==='home'&&!dirty&&(canvas.getBoundingClientRect().bottom<0))return;
    const delta=Math.min(delay/1000,.05);
    const area=Math.max(1,canvas.clientWidth*canvas.clientHeight);
    const density=Math.min(2,devicePixelRatio,Math.sqrt(motionBudget/area))*scale;
    const width=Math.max(1,Math.round(canvas.clientWidth*density));
    const height=Math.max(1,Math.round(canvas.clientHeight*density));
    const resized=canvas.width!==width||canvas.height!==height;
    if(reduced.matches&&!dirty&&!resized)return;
    signal=reduced.matches?quiet:bands();
    if(reduced.matches) {
      night=Number(state.dark);
      brush.strength=brush.target;
    } else {
      elapsed+=delta*state.speed;
      night=mix(night,Number(state.dark),Math.min(1,delta*9));
      brush.strength=mix(brush.strength,brush.target,Math.min(1,delta*10));
      for(const pulse of pulses) {
        pulse.age+=delta;
        pulse.strength*=Math.exp(-delta*1.45);
      }
      while(pulses.length&&pulses[0].strength<.018) pulses.shift();
      slowTime=delay>25?slowTime+delta:Math.max(0,slowTime-delta*2);
      if(slowTime>1.1&&scale>.62) {scale*=.86;slowTime=0;}
    }
    if(resized){canvas.width=width;canvas.height=height;}
    scene(frame,width,height);
    dirty=false;
  }

  function refresh(){dirty=true;}
  reduced.addEventListener('change',refresh);
  animation=requestAnimationFrame(tick);
  return {
    state, refresh,
    move(x,y,strength){
      Object.assign(brush,{x,y,target:strength});
      refresh();
    },
    pulse(x,y,strength=1){
      pulses.push({x,y,strength,age:0});
      if(pulses.length>7)pulses.shift();
      refresh();
    },
    async capture(){
      if(!images?.[0]&&!preview)throw Error('Wait for the artwork to load before saving.');
      const output=document.createElement('canvas');
      const width=canvas.clientWidth||canvas.width;
      const height=canvas.clientHeight||canvas.height;
      const scale=exportEdge/Math.max(width,height);
      output.width=Math.max(1,Math.round(width*scale));
      output.height=Math.max(1,Math.round(height*scale));
      const context=output.getContext('2d',{alpha:false});
      if(!context)throw Error('Artwork export is unavailable in this browser.');
      scene(context,output.width,output.height);
      return new Promise((resolve,reject)=>output.toBlob(
        blob=>blob?resolve(blob):reject(Error('Could not save this artwork.')),'image/png'));
    },
    dispose(){
      disposed=true;
      cancelAnimationFrame(animation);
      reduced.removeEventListener('change',refresh);
    }
  };
}
