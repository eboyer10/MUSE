const THEMES = {
  flow: {
    paper: [[251,233,228],[11,8,28]], wash: [[207,162,225],[49,26,91]],
    light: [[107,63,183],[218,90,163],[95,151,223],[192,113,198]],
    dark: [[92,130,255],[232,85,209],[65,172,255],[225,98,190]]
  },
  eden: {
    paper: [[51,54,43],[15,28,24]], wash: [[139,133,87],[66,94,61]],
    light: [[244,167,161],[231,124,163],[248,197,133],[218,153,184]],
    dark: [[246,169,176],[215,130,172],[255,199,127],[215,148,190]]
  },
  cosmos: {
    paper: [[36,31,63],[9,11,30]], wash: [[119,78,125],[41,42,98]],
    light: [[145,151,246],[228,135,202],[126,185,248],[255,185,150]],
    dark: [[120,142,255],[209,108,245],[108,188,255],[255,169,179]]
  },
  aura: {
    paper: [[58,40,62],[19,11,33]], wash: [[151,89,128],[83,38,85]],
    light: [[255,193,140],[229,150,215],[191,170,251],[249,211,171]],
    dark: [[255,191,142],[246,132,205],[187,157,255],[253,218,153]]
  }
};

const lerp = (a,b,t) => a+(b-a)*t;
const blend = (a,b,t) => a.map((value,index)=>Math.round(lerp(value,b[index],t)));
const rgba = (color,alpha) => 'rgba('+color.join(',')+','+Math.max(0,Math.min(1,alpha))+')';
const random = value => {
  const seed = Math.sin(value*127.1+33.7)*43758.5453;
  return seed-Math.floor(seed);
};
const gold = [255,198,132];
const pearl = [255,231,215];
const tau = Math.PI*2;

function softLight(ctx,x,y,rx,ry,color,alpha) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(rx,ry);
  const light=ctx.createRadialGradient(0,0,0,0,0,1);
  light.addColorStop(0,rgba(color,alpha));
  light.addColorStop(.36,rgba(color,alpha*.48));
  light.addColorStop(1,rgba(color,0));
  ctx.fillStyle=light;
  ctx.fillRect(-1,-1,2,2);
  ctx.restore();
}

export function paintPaper(ctx,width,height,world,night) {
  const theme=THEMES[world];
  const paper=blend(...theme.paper,night);
  const wash=blend(...theme.wash,night);
  ctx.fillStyle=rgba(paper,1);
  ctx.fillRect(0,0,width,height);
  softLight(ctx,width*.77,height*.18,width*.64,height*.72,wash,.48);
  softLight(ctx,width*.12,height*.80,width*.55,height*.70,wash,.64);
  softLight(ctx,width*.52,height*.48,width*.49,height*.59,
    world==='flow'?blend([255,253,248],[41,24,66],night):theme.light[1],
    world==='flow'?.47:.068);
  ctx.fillStyle=rgba(world==='flow'?wash:pearl,world==='flow'?.12:.15);
  const radius=Math.max(.5,Math.min(width,height)*.00145);
  for(let index=0;index<94;index++) {
    const x=random(index+150)*width,y=random(index+730)*height;
    const dot=radius*(.32+random(index)*.88);
    ctx.fillRect(x,y,dot,dot);
  }
}

function strokeColors(world,stroke,night) {
  const {light,dark} = THEMES[world];
  const first = Math.floor(stroke.seed*light.length);
  const second = (first+1)%light.length;
  const main = blend(light[first],dark[first],night);
  const edge = blend(light[second],dark[second],night);
  if(stroke.color)return [blend(main,stroke.color,.87),blend(edge,stroke.color,.52)];
  const selected=stroke.palette===2?[135,161,239]:stroke.palette===4?[248,149,175]:null;
  return selected?[blend(main,selected,.74),blend(edge,selected,.50)]:[main,edge];
}

function smoothPath(ctx,points,offset=null,reverse=false) {
  const at = index => {
    const sample=points[reverse?points.length-1-index:index];
    const shift=offset?offset(sample):0;
    return [sample.x+sample.nx*shift,sample.y+sample.ny*shift];
  };
  const first=at(0);
  if(reverse)ctx.lineTo(...first);
  else ctx.moveTo(...first);
  for(let index=1;index<points.length-1;index++){
    const a=at(index),b=at(index+1);
    ctx.quadraticCurveTo(a[0],a[1],(a[0]+b[0])*.5,(a[1]+b[1])*.5);
  }
  ctx.lineTo(...at(points.length-1));
}

function tracePoints(stroke,width,height,view,world) {
  const edge=Math.min(width,height);
  const brushWidth=stroke.width??1;
  const phase=stroke.seed*tau;
  const t=view.time;
  const points=stroke.points;
  const gesture=[];
  const isTap=points.length===1;
  for(let index=0;index<points.length;index++) {
    const p=points[index];
    const x=p.x*width, y=p.y*height;
    const drift=view.motion*(world==='flow'?1:world==='aura'?.66:.4);
    const windX=Math.sin(y/edge*3.8+t*.71+phase)+Math.sin(x/edge*4.6-t*.37+phase*.49)*.39;
    const windY=Math.cos(x/edge*4.03-t*.64+phase*.38)+Math.sin(y/edge*3.5+t*.51+phase)*.36;
    let weight=stroke.closed?1:.25+.75*(1-index/Math.max(1,points.length-1));
    if(isTap)weight=1;
    const amp=edge*(.021+view.audio[0]*.019)*drift*weight*Math.sqrt(brushWidth);
    gesture.push({x:x+windX*amp,y:y+windY*amp,p:p.pressure});
  }
  if(isTap&&world==='flow'){
    const [origin]=gesture;
    const nib=edge*brushWidth;
    for(let index=0;index<20;index++) {
      const u=index/19;
      const angle=(u-.5)*3.1;
      const radius=nib*(.060+.02*view.audio[0])*Math.sin(u*Math.PI);
      const x=Math.cos(angle+phase)*radius+(u-.5)*nib*.106*Math.cos(phase+.6);
      const y=Math.sin(angle+phase)*radius+(u-.5)*nib*.106*Math.sin(phase+.6);
      if(index===0)gesture[0]={x:origin.x+x,y:origin.y+y,p:origin.p};
      else gesture.push({x:origin.x+x,y:origin.y+y,p:origin.p});
    }
  }
  let distance=0;
  return gesture.map((point,index)=>{
    const prev=gesture[Math.max(0,index-1)];
    const next=gesture[Math.min(gesture.length-1,index+1)];
    const dx=next.x-prev.x,dy=next.y-prev.y;
    const length=Math.hypot(dx,dy);
    distance+=Math.hypot(point.x-prev.x,point.y-prev.y);
    return {...point, nx:length?-dy/length:0, ny:length?dx/length:1, distance};
  });
}

function filament(ctx,points,offset,paint,width){
  ctx.beginPath();
  smoothPath(ctx,points,offset);
  ctx.strokeStyle=paint;
  ctx.lineWidth=width;
  ctx.stroke();
}

function ribbon(ctx,points,edge,colors,stroke,view){
  const [main,accent]=colors;
  const length=points.at(-1).distance||1;
  const nib=edge*(stroke.width??1);
  const span=nib*(stroke.points.length===1?.019:.043)*(1+view.audio[0]*.40);
  const swell=p=> {
    const u=p.distance/length;
    const taper=.012+Math.sin(u*Math.PI)**.45;
    const fold=.77+.30*Math.sin(u*7.5+stroke.seed*8+view.time*.62)+.09*Math.cos(u*22+view.time*.71);
    return span*taper*(.49+p.p*.77)*fold;
  };
  const curl=p=>Math.sin(p.distance/edge*15-view.time*.63+stroke.seed*14)*swell(p)*.29;
  const first=points[0],last=points.at(-1);
  const shader=ctx.createLinearGradient(first.x,first.y,
    Math.hypot(first.x-last.x,first.y-last.y)<2?first.x+edge*.14:last.x,last.y);
  shader.addColorStop(0,rgba(blend(main,pearl,.36),.37));
  shader.addColorStop(.26,rgba(main,.79));
  shader.addColorStop(.51,rgba(blend(main,accent,.43),.80));
  shader.addColorStop(.72,rgba(main,.80));
  shader.addColorStop(1,rgba(accent,.48));
  for(let veil=0;veil<3;veil++){
    const curlVeil=p=>curl(p)+swell(p)*(1.27+.59*Math.sin(p.distance/edge*9.5+stroke.seed*6-view.time*.51));
    ctx.globalAlpha=.064+veil*.036;
    ctx.fillStyle=shader;
    ctx.beginPath();
    smoothPath(ctx,points,p=>curlVeil(p)-swell(p)*(.71-veil*.18));
    smoothPath(ctx,points,p=>curlVeil(p)+swell(p)*(.46-veil*.11),true);
    ctx.closePath();
    ctx.fill();
  }
  for(let band=0;band<8;band++){
    const width=1.19-band*.113;
    ctx.globalAlpha=.23+band*.053;
    ctx.fillStyle=shader;
    ctx.beginPath();
    smoothPath(ctx,points,p=>curl(p)-swell(p)*width);
    smoothPath(ctx,points,p=>curl(p)+swell(p)*width*.81,true);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha=1;
  const threads=7+Math.round(view.texture*9);
  for(let index=0;index<threads;index++){
    const shift=(index/(threads-1)-.51)*1.67;
    const halo=index%5===0;
    filament(ctx,points,p=>curl(p)+swell(p)*(shift+.20*Math.sin(p.distance/edge*23+index*.38-view.time*.68)),
      rgba(halo?gold:pearl,halo?.60:.18+random(index+6)*.21),Math.max(.25,nib*(halo?.00144:.00067)));
  }
  filament(ctx,points,p=>curl(p)+swell(p)*(1.43+.62*Math.sin(p.distance/edge*9.5+stroke.seed*6-view.time*.51)),
    rgba(pearl,.29),Math.max(.28,nib*.001));
  const count=Math.min(50,Math.round(length/edge*24*(.32+view.texture)+view.audio[2]*26));
  for(let index=0;index<count;index++){
    const u=random(index+stroke.seed*111);
    const p=points[Math.min(points.length-1,Math.floor(u*points.length))];
    const shift=(random(index+422)-.5)*swell(p)*2.65;
    const dot=nib*(.0008+random(index+153)**5*.002);
    const flicker=.59+.41*Math.sin(view.time*(.65+random(index)*1.5)+index);
    ctx.fillStyle=rgba(index%3===0?pearl:gold,.68*flicker);
    ctx.fillRect(p.x+p.nx*shift,p.y+p.ny*shift,dot,dot);
  }
}

function petal(ctx,x,y,angle,length,width,color,accent,curve=0) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  const shading=ctx.createLinearGradient(0,0,length,0);
  shading.addColorStop(0,rgba(accent,.39));
  shading.addColorStop(.35,rgba(color,.77));
  shading.addColorStop(.76,rgba(color,.64));
  shading.addColorStop(1,rgba(pearl,.36));
  ctx.fillStyle=shading;
  ctx.beginPath();
  ctx.moveTo(0,0);
  ctx.bezierCurveTo(length*.24,-width*.73,length*.72,-width,length,width*curve);
  ctx.bezierCurveTo(length*.77,width*.57,length*.25,width*.42,0,0);
  ctx.fill();
  ctx.strokeStyle=rgba(pearl,.55);
  ctx.lineWidth=Math.max(.35,length*.014);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0,0);
  ctx.quadraticCurveTo(length*.52,-width*.10,length*.95,width*curve);
  ctx.strokeStyle=rgba(accent,.52);
  ctx.lineWidth=Math.max(.29,length*.010);
  ctx.stroke();
  ctx.restore();
}

function flower(ctx,x,y,radius,angle,colors,seed,time,isLight=false) {
  const [main,accent]=colors;
  softLight(ctx,x,y,radius*1.16,radius*.96,isLight?gold:main,.22);
  for(let layer=0;layer<3;layer++){
    const number=layer===0?8:layer===1?7:5;
    for(let index=0;index<number;index++){
      const variation=random(index+layer*31+seed*47);
      const turn=(index/number)*tau+angle+layer*.34;
      const length=radius*(1-layer*.23)*(.81+variation*.24);
      const sway=.055*Math.sin(time*.87+index+seed);
      petal(ctx,x,y,turn+sway,length,length*(isLight?.29:.45),
        blend(main,pearl,layer*.19+variation*.17),accent,(variation-.5)*.51);
    }
  }
  for(let index=0;index<17;index++){
    const offset=radius*(.035+.13*random(index+99));
    const angle=index*2.39996;
    const dot=Math.max(.40,radius*(.012+random(index+31)*.035));
    ctx.fillStyle=rgba(index%2?gold:pearl,.85);
    ctx.fillRect(x+Math.cos(angle)*offset,y+Math.sin(angle)*offset,dot,dot);
  }
}


function stamps(points,interval,callback) {
  let at=0, sequence=0;
  for(const point of points){
    if(point.distance+interval*.14<at)continue;
    callback(point,sequence++);
    at=point.distance+interval;
  }
}

function garden(ctx,points,edge,colors,stroke,view) {
  const nib=edge*(stroke.width??1);
  const mature=(.72+.28*Math.min(1,view.age*.73))*(1+view.audio[0]*.18);
  const sway=view.time*.56;
  const [main,accent]=colors;
  const origin=points[0];
  if(points.length===1){
    flower(ctx,origin.x,origin.y,nib*.073*mature*(.72+origin.p*.66),
      stroke.seed*tau,colors,stroke.seed,sway);
    return;
  }
  filament(ctx,points,null,rgba([108,145,92],.88),Math.max(.42,nib*.0034));
  filament(ctx,points,point=>nib*.0015*point.p,rgba([214,219,138],.64),Math.max(.28,nib*.0011));
  stamps(points,edge*.037,(point,index)=>{
    const side=index%2===0?1:-1;
    const tangent=Math.atan2(-point.nx,point.ny);
    const rustle=Math.sin(sway+index*.84+stroke.seed*7)*(.23+view.audio[1]*.28);
    const length=nib*(.030+random(index+stroke.seed*51)*.023)*(.67+point.p*.65)*mature;
    petal(ctx,point.x,point.y,tangent+side*(.95+rustle),length,length*.38,
      blend([154,184,119],accent,.33),[86,128,85],side*.28);
    if(index%3===0) {
      const nx=point.x+point.nx*side*length*.67,ny=point.y+point.ny*side*length*.67;
      const bud=nib*(.025+random(index+23)*.027)*mature;
      ctx.beginPath();
      ctx.moveTo(point.x,point.y);
      ctx.quadraticCurveTo(point.x+point.nx*side*length*.23,point.y+point.ny*side*length*.46,nx,ny);
      ctx.strokeStyle=rgba([155,176,110],.71);
      ctx.lineWidth=Math.max(.32,nib*.0018);
      ctx.stroke();
      flower(ctx,nx,ny,bud,tangent+side*.71,colors,stroke.seed+index*.33,sway);
    }
    if(index%2===0&&view.texture>.13){
      ctx.fillStyle=rgba(gold,.31+view.texture*.4);
      const drift=nib*(.017+view.audio[2]*.030)*Math.sin(index*2.4+sway);
      const dot=Math.max(.38,nib*.00185);
      ctx.fillRect(point.x+point.nx*drift,point.y+point.ny*drift,dot,dot);
    }
  });
}

function star(ctx,x,y,radius,color,alpha){
  ctx.fillStyle=rgba(color,alpha);
  ctx.beginPath();
  for(let index=0;index<8;index++){
    const angle=index*Math.PI/4;
    const r=index%2?radius*.21:radius;
    const px=x+Math.cos(angle)*r,py=y+Math.sin(angle)*r;
    if(index===0)ctx.moveTo(px,py);
    else ctx.lineTo(px,py);
  }
  ctx.closePath();
  ctx.fill();
}

function nightSky(ctx,points,edge,colors,stroke,view){
  const [main,accent]=colors;
  const t=view.time;
  const nib=edge*(stroke.width??1);
  if(points.length>1) {
    for(let layer=0;layer<14;layer++){
      const width=nib*(.157-layer*.010+view.audio[0]*.026);
      filament(ctx,points,p=>nib*.015*Math.sin(p.distance/edge*12+layer*.14+t*.66),
        rgba(blend(main,accent,layer/16),.022+layer*.0034),width);
    }
    filament(ctx,points,p=>nib*.015*Math.sin(p.distance/edge*16+t*.64),
      rgba(blend(main,pearl,.47),.39),Math.max(.35,nib*.0013));
  }
  stamps(points,edge*.044,(point,index)=>{
    const rhythm=Math.sin(t*.84+index*1.71+stroke.seed*9);
    const radius=nib*(.025+.029*point.p+view.audio[1]*.013)*(.71+random(index+77)*.64);
    const side=Math.sin(index*2.12+stroke.seed*tau)*radius*.63;
    softLight(ctx,point.x+point.nx*side,point.y+point.ny*side,radius*1.83,radius*1.18,
      blend(main,accent,random(index+31)),.41+rhythm*.11);
    const count=points.length===1?22:4+Math.round(view.texture*5+view.audio[2]*6);
    for(let spark=0;spark<count;spark++){
      const id=spark+index*17+stroke.seed*41;
      const angle=random(id+61)*tau+t*.19;
      const distance=radius*Math.sqrt(random(id+7))*(points.length===1?1.58:1);
      const x=point.x+Math.cos(angle)*distance,y=point.y+Math.sin(angle)*distance;
      const dot=nib*(.0010+random(id+2)**4*.0034);
      const pulse=.54+.46*Math.cos(t*(.62+random(id+115))+id*2.3);
      if(spark===0||dot>nib*.0036)star(ctx,x,y,dot*1.65,pearl,.65+pulse*.32);
      else{
        ctx.fillStyle=rgba(blend(main,pearl,.50),.24+pulse*.60);
        ctx.fillRect(x,y,dot,dot);
      }
    }
  });
}

function orbitLoop(ctx,x,y,major,minor,angle,color,alpha,width){
  ctx.beginPath();
  ctx.ellipse(x,y,major,minor,angle,0,tau);
  ctx.strokeStyle=rgba(color,alpha);
  ctx.lineWidth=width;
  ctx.stroke();
}

function aura(ctx,points,edge,colors,stroke,view) {
  const [main,accent]=colors;
  const t=view.time;
  const nib=edge*(stroke.width??1);
  if(points.length===1) {
    const [point]=points;
    const radius=nib*.082*(.61+.39*Math.min(1,view.age))*(.81+point.p*.42);
    flower(ctx,point.x,point.y,radius,-Math.PI/2+t*.052,colors,stroke.seed,t,true);
    for(let index=0;index<3;index++) {
      const size=radius*(.76+index*.26+.051*Math.sin(t*.9+index));
      orbitLoop(ctx,point.x,point.y,size,size*(.93-index*.14),t*.12,
        index===1?accent:gold,.60-index*.11,Math.max(.25,nib*.00099));
    }
    return;
  }
  for(let layer=0;layer<4;layer++){
    filament(ctx,points,p=>Math.sin(p.distance/edge*19+layer*.68-t*.7)*nib*.014,
      rgba(layer<2?main:pearl,layer===0?.16:layer===1?.28:.66),
      Math.max(.30,nib*[.014,.006,.00145,.00076][layer]));
  }
  stamps(points,edge*.034,(point,index)=>{
    const rhythm=Math.sin(t*.82+index*.81);
    const tangent=Math.atan2(-point.nx,point.ny);
    const size=nib*(.018+.013*point.p+.008*rhythm+view.audio[0]*.011)*(.75+random(index+71)*.53);
    for(let arc=0;arc<2;arc++){
      const twist=t*.28+index*.54+arc*Math.PI/2+view.audio[1]*.47;
      const x=point.x+point.nx*size*.22*Math.sin(twist);
      const y=point.y+point.ny*size*.22*Math.sin(twist);
      orbitLoop(ctx,x,y,size,size*(.28+Math.abs(Math.sin(twist))*.28),
        tangent+Math.sin(twist)*.97,arc?accent:gold,.74-arc*.26,Math.max(.25,nib*.0011));
    }
    if(index%4===0) {
      softLight(ctx,point.x,point.y,size*1.18,size*.96,main,.38);
      star(ctx,point.x,point.y,Math.max(.56,nib*.003),pearl,.79);
    }
  });
}

export function paintStroke(ctx,width,height,world,stroke,view) {
  const edge=Math.min(width,height);
  const colors=strokeColors(world,stroke,view.night);
  const points=tracePoints(stroke,width,height,view,world);
  ctx.save();
  ctx.lineCap='round';
  ctx.lineJoin='round';
  if(world==='flow')ribbon(ctx,points,edge,colors,stroke,view);
  if(world==='eden')garden(ctx,points,edge,colors,stroke,view);
  if(world==='cosmos')nightSky(ctx,points,edge,colors,stroke,view);
  if(world==='aura')aura(ctx,points,edge,colors,stroke,view);
  ctx.restore();
}
