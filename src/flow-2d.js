const mix = (a, b, weight) => a + (b - a) * weight;
const clamp = value => Math.max(0, Math.min(1, value));
const color = (light, dark, night) => light.map((value, index) => Math.round(mix(value, dark[index], night)));
const ink = (color, alpha) => 'rgba(' + color.join(',') + ',' + alpha + ')';

// Knots are [x, y, half width] in normalized artwork coordinates.
const lightPaths = [
  [[-.12,.38,.08],[.08,.22,.13],[.25,.31,.10],[.35,.43,.048],[.49,.33,.10],[.66,.41,.11],[.88,.21,.10],[1.09,.25,.09]],
  [[-.10,.71,.11],[.10,.55,.13],[.21,.34,.105],[.36,.43,.047],[.47,.36,.065],[.57,.48,.12],[.78,.50,.13],[1.12,.38,.085]],
  [[-.10,.84,.10],[.10,.75,.15],[.25,.61,.10],[.39,.52,.09],[.50,.56,.10],[.67,.67,.13],[.86,.54,.09],[1.10,.69,.10]],
  [[-.07,.85,.11],[.13,.80,.06],[.29,.72,.074],[.43,.65,.055],[.57,.81,.08],[.72,.68,.12],[.87,.59,.08],[1.06,.64,.065]],
  [[.10,1.09,.08],[.27,.76,.068],[.35,.54,.07],[.47,.52,.06],[.60,.34,.066],[.68,.065,.065],[.83,-.15,.135]],
  [[.15,-.12,.07],[.25,.03,.095],[.19,.22,.058],[.33,.44,.061],[.48,.31,.055],[.61,.10,.075],[.65,-.16,.08]],
  [[-.12,.68,.085],[.07,.58,.073],[.21,.66,.11],[.36,.42,.04],[.49,.34,.044],[.62,.52,.057],[.77,.41,.059],[.91,.29,.07],[1.10,.37,.09]]
];
const darkPaths = [
  [[-.09,.47,.055],[.04,.34,.035],[.17,.22,.054],[.31,.23,.065],[.42,.43,.086],[.53,.51,.033],[.66,.28,.065],[.79,.12,.068],[.91,-.15,.095]],
  [[-.10,.85,.095],[.078,.71,.11],[.20,.61,.091],[.37,.56,.058],[.45,.55,.027],[.57,.36,.045],[.66,.26,.054],[.82,.34,.066],[.98,.24,.075],[1.11,.09,.085]],
  [[-.14,.91,.099],[.06,.83,.111],[.24,.73,.094],[.37,.56,.044],[.46,.57,.029],[.59,.65,.054],[.71,.67,.083],[.89,.90,.114],[1.09,.90,.10]],
  [[-.08,1.12,.075],[.06,.92,.085],[.23,.81,.075],[.39,.63,.065],[.46,.56,.018],[.57,.55,.054],[.73,.42,.066],[.87,.56,.11],[1.13,.49,.097]],
  [[.22,1.11,.10],[.33,.81,.07],[.39,.64,.038],[.47,.55,.023],[.54,.41,.046],[.50,.28,.066],[.59,.12,.07],[.75,-.09,.093]],
  [[.15,-.13,.08],[.28,.06,.075],[.33,.24,.048],[.46,.32,.056],[.54,.44,.030],[.46,.55,.033],[.31,.52,.063],[.10,.44,.09],[-.10,.52,.084]],
  [[-.12,.96,.070],[.14,.86,.085],[.28,.73,.064],[.40,.56,.023],[.54,.45,.029],[.62,.34,.040],[.76,.42,.055],[.92,.43,.060],[1.1,.29,.06]]
];
const homePaths = [
  [[-.17,-.02,.14],[.09,.07,.14],[.13,.28,.12],[.08,.58,.09],[.20,.65,.09],[.35,.88,.085],[.57,1.09,.12]],
  [[-.13,.60,.18],[.06,.41,.18],[.16,.20,.10],[.32,.09,.10],[.49,-.09,.10],[.68,-.22,.15]],
  [[.44,1.09,.10],[.68,.91,.10],[.80,.69,.071],[.91,.52,.091],[1.12,.51,.16]],
  [[.64,1.15,.12],[.76,.88,.095],[.85,.59,.10],[.93,.31,.08],[1.14,.14,.12]],
  [[-.12,.78,.13],[.08,.69,.08],[.20,.72,.07],[.33,.91,.08],[.60,1.09,.10]],
  [[.10,-.10,.10],[.18,.09,.091],[.25,.13,.074],[.40,.06,.09],[.56,-.08,.10]],
  [[.52,1.1,.10],[.72,.93,.065],[.81,.66,.068],[.97,.54,.07],[1.13,.39,.1]]
];
const pigments = [
  [[81,69,187],[26,92,238]], [[108,55,170],[173,58,197]],
  [[116,57,191],[100,63,220]], [[83,158,224],[30,116,250]],
  [[211,77,164],[151,37,231]], [[150,104,198],[119,56,223]],
  [[219,91,165],[231,56,152]]
];
const pearl = [255,218,238];
const amber = [255,187,117];
const steps = 60;
const mixPigment=(pigment,night)=>pigment.map(channel=>Math.round(channel*mix(.36,.91,night)));
const wave = value => .5 + .5 * Math.sin(value);
const seed = value => {
  const number = Math.sin(value * 127.1 + 31.17) * 43758.5453;
  return number - Math.floor(number);
};

const clusters=[.24,.49,.67,.84];
const particles=pigments.map((_,layer)=>Array.from({length:280},(_,index)=>{
  const id=index+layer*991;
  const u=clamp(clusters[index%4]+(seed(id+1)+seed(id+200)-1)*.37);
  return {
    step:Math.floor(u*steps), strength:seed(id+41),
    offset:(seed(id+23)+seed(id+103)-1)*2.6-.21
  };
}));

function interpolate(points, step, channel) {
  const offset = step * (points.length - 1);
  const i = Math.floor(offset);
  const t = offset - i;
  const a = points[Math.max(i - 1, 0)][channel];
  const b = points[i][channel];
  const c = points[Math.min(i + 1, points.length - 1)][channel];
  const d = points[Math.min(i + 2, points.length - 1)][channel];
  return b + .5 * t * (c - a + t * (2*a - 5*b + 4*c - d + t * (3*(b-c) + d-a)));
}

function sampleRibbon(layer, {home,night}, aspect) {
  const points = [];
  for (let step = 0; step <= steps; step++) {
    const u = step/steps;
    const light = home ? homePaths[layer] : lightPaths[layer];
    const dark = home ? light : darkPaths[layer];
    const x = mix(interpolate(light,u,0),interpolate(dark,u,0),night);
    const y = mix(interpolate(light,u,1),interpolate(dark,u,1),night);
    const width = mix(interpolate(light,u,2),interpolate(dark,u,2),night);
    const taper = Math.min(1,.16+Math.min(u,1-u)*14);
    const spread = Math.max(.008,width)*taper*(.84 + .16 * wave(u*18+layer));
    points.push({x:x*aspect,y,spread});
  }
  return points.map((point, index) => {
    const before = points[Math.max(0,index-1)], after = points[Math.min(steps,index+1)];
    const dx=after.x-before.x, dy=after.y-before.y;
    const length=Math.hypot(dx,dy)||1;
    return {...point, nx:-dy/length, ny:dx/length};
  });
}

function trace(pen, points, position, start = 0, end = steps, reverse = false) {
  for (let index = start; index <= end; index++) {
    const step = reverse ? end - (index - start) : index;
    const {x,y,spread,nx,ny} = points[step];
    const offset = position(step / steps)*spread;
    const px=x+nx*offset, py=y+ny*offset;
    if (index === start && !reverse) pen.moveTo(px,py);
    else pen.lineTo(px,py);
  }
}

function atmosphere(pen, aspect, x, y, radius, tint, amount) {
  const light = pen.createRadialGradient(x*aspect,y,0,x*aspect,y,radius);
  light.addColorStop(0,ink(tint,amount));
  light.addColorStop(.35,ink(tint,amount*.55));
  light.addColorStop(1,ink(tint,0));
  pen.fillStyle=light;
  const left=x*aspect-radius, top=y-radius;
  pen.fillRect(left,top,radius*2,radius*2);
}

export function drawRibbons(pen,width,height,frame) {
  const {home, night, state} = frame;
  const aspect=width/height;
  pen.setTransform(height,0,0,height,0,0);
  pen.fillStyle=ink(color([250,228,223],[8,6,20],night),1);
  pen.fillRect(0,0,aspect,1);
  atmosphere(pen,aspect,.48,.54,.84,color([255,247,240],[43,12,76],night),.92);
  atmosphere(pen,aspect,.16,.26,.51,color([217,204,242],[21,37,83],night),.53);
  atmosphere(pen,aspect,.78,.26,.54,color([255,212,227],[68,13,66],night),.42);
  const order = home ? [1,5,0,2,4,3,6] : [5,0,3,2,1,4,6];
  for (const layer of order) {
    const points=sampleRibbon(layer,frame,aspect);
    const selection=(layer+Math.round(state.palette))%pigments.length;
    const pigment=state.custom[0]<0 ? color(...pigments[selection],night) : state.custom.map(channel=>Math.round(channel*255));
    const silk=color([237,177,213],[176,114,255],night);
    const weave=pen.createLinearGradient(0,0,aspect,0);
    weave.addColorStop(0,ink(pigment,.31));
    weave.addColorStop(.22,ink(pigment,.64));
    weave.addColorStop(.44,ink(silk,.61));
    weave.addColorStop(.60,ink(pigment,.73));
    weave.addColorStop(.78,ink(layer===3?pigment:silk,.52));
    weave.addColorStop(1,ink(pigment,.25));
    const crest = u => .16*Math.sin(u*12 + layer*.75) + .12*Math.sin(u*24 + layer);
      pen.fillStyle=weave;
    for (let band=0;band<24;band++) {
      const radius=1.45-band*.052;
      pen.globalAlpha=(home?.030:.038)+band*.0042;
      pen.beginPath();
      trace(pen,points,u=>crest(u)-radius);
      trace(pen,points,u=>crest(u)+radius*.88,0,steps,true);
      pen.closePath();
      pen.fill();
    }
    pen.globalAlpha=1;
    const fold=pen.createLinearGradient(0,0,aspect,0);
    for(let index=0;index<=6;index++) {
      const u=index/6;
      fold.addColorStop(u,ink(mixPigment(pigment,night),.02+.52*wave(u*10+layer*.94)**2));
    }
    pen.fillStyle=fold;
    for(let index=0;index<5;index++) {
      const radius=.42-index*.064;
      pen.globalAlpha=(home?.04:.13)*(1-night*.59);
      pen.beginPath();
      trace(pen,points,u=>crest(u)+.34-radius+Math.sin(u*11+layer)*.17);
      trace(pen,points,u=>crest(u)+.34+radius+Math.sin(u*11+layer)*.17,0,steps,true);
      pen.closePath();
      pen.fill();
    }
    pen.globalAlpha=1;
      const highlights=pen.createLinearGradient(0,0,aspect,0);
    for (let stop=0;stop<=8;stop++) {
      const u=stop/8;
      const glow=Math.pow(wave(u*24+layer*2.13),2);
      highlights.addColorStop(u,ink(stop%3===0?pearl:amber, .035+glow*.91));
    }
    pen.strokeStyle=highlights;
    for (let streak=0;streak<3;streak++) {
      pen.globalAlpha=[.15,.46,.95][streak];
      pen.lineWidth=[.022,.007,.0019][streak];
      pen.beginPath();
      trace(pen,points,u=>crest(u)-.43+Math.sin(u*16+layer)*.14);
      pen.stroke();
    }
    const glints = 10;
    for(let index=0;index<glints;index++) {
      const id=index+layer*glints;
      const start=Math.floor(seed(id+902)*(steps-6));
      const end=Math.min(steps,start+2+Math.floor(seed(id+53)*10));
      const shift=(seed(id+351)-.5)*1.3;
      pen.globalAlpha=.20+seed(id+81)*.45;
      pen.strokeStyle=index%3===0?ink(pearl,.85):ink(amber,.84);
      pen.lineWidth=.0009+seed(id+11)**3*.0021;
      pen.beginPath();
      trace(pen,points,u=>crest(u)+shift+.064*Math.sin(u*61+id),start,end);
      pen.stroke();
    }
    const threads=Math.round(10 + state.texture*17);
    for (let index=0;index<threads;index++) {
      const fraction=index/(threads-1)-.5;
      const strand=u=>crest(u)+fraction*2.15+Math.sin(u*19+index*.34+layer)*.14;
      pen.beginPath();
      trace(pen,points,strand,Math.floor(seed(index+layer*31)*15),steps-Math.floor(seed(index*13+layer)*15));
      pen.globalAlpha=(.11 + state.texture*.14)*wave(index*2.3+layer);
      pen.lineWidth=index%7===0?.002:.00072;
      pen.strokeStyle=index%3===0?highlights:ink(pearl,.65);
      pen.stroke();
    }
    pen.globalAlpha=1;
    const count=Math.round(state.texture*280);

      pen.fillStyle=ink(layer%3===0?pearl:amber,1);
    for (let index=0;index<count;index++) {
      const id=index+layer*991;
      const particle=particles[layer][index];
      const point=points[particle.step];
      const offset=point.spread*particle.offset;
      const strength=particle.strength;
      pen.globalAlpha=(.10+strength*.63)*(.72+.28*wave(id))*(home?.78:1);
      const size=.00085+strength**7*.0028;
      pen.fillRect(point.x+point.nx*offset,point.y+point.ny*offset,size,size);
    }
    pen.globalAlpha=1;
  }
  if(!home) {
    const flare=color([255,234,198],[255,187,162],night);
    atmosphere(pen,aspect,mix(.35,.45,night),mix(.43,.56,night),.115,flare,.32+night*.14);
    atmosphere(pen,aspect,mix(.58,.56,night),mix(.46,.45,night),.16,flare,.19+night*.22);
  }
  if (home) atmosphere(pen,aspect,.5,.47,.53,[255,238,232],.91);
  pen.resetTransform();
}
