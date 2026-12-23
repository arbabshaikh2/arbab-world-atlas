import {model} from './models.js';
import * as T from './vendor/three.module.min.js';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
import {surface,seaMaterial,contactShadow,meadow} from './art.js';
import {zones} from './data.js';
import {iconPaths} from './icons.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
export {T};
const matCache=new Map(), geoCache=new Map();
export function mat(color,roughness=.75,metalness=0,emissive=0){let k=[color,roughness,metalness,emissive].join(',');if(!matCache.has(k))matCache.set(k,new T.MeshStandardMaterial({color,roughness,metalness,emissive,emissiveIntensity:emissive?0.65:0}));return matCache.get(k)}
function geometry(key,create){if(!geoCache.has(key))geoCache.set(key,create());return geoCache.get(key)}
export function mesh(parent,g,m,x=0,y=0,z=0,shadow=true){let o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o}
export function box(p,w,h,d,m,x=0,y=0,z=0,r=0){return mesh(p,geometry('b'+[w,h,d,r],()=>r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d)),m,x,y,z)}
export function cyl(p,r1,r2,h,m,x=0,y=0,z=0,n=24){return mesh(p,geometry('c'+[r1,r2,h,n],()=>new T.CylinderGeometry(r1,r2,h,n)),m,x,y,z)}
export function ball(p,r,m,x=0,y=0,z=0,sx=1,sy=1,sz=1){let o=mesh(p,geometry('s'+r,()=>new T.SphereGeometry(r,16,12)),m,x,y,z);o.scale.set(sx,sy,sz);return o}
export function ring(p,r,t,m,x=0,y=0,z=0){return mesh(p,geometry('r'+[r,t],()=>new T.TorusGeometry(r,t,8,48)),m,x,y,z)}
export function group(p,x=0,y=0,z=0){let g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
const M={cream:mat(0xebdcc1,.67),white:mat(0xf6edce),sand:mat(0xc9ab7c,.92),rock:mat(0x74848c,.96),basalt:mat(0x243440,.48,.14),road:mat(0x354d50),asphalt:mat(0x56616a,.95),terra:mat(0xc96b42,.62),terraDark:mat(0x8f4e38),wood:mat(0x8d6544,.78),glass:mat(0x5097b0,.13,.65),glassDark:mat(0x193b52,.17,.65),green:mat(0x5c913f,.92),green2:mat(0x315b37,.9),gold:mat(0xf0b665,.35,.55),black:mat(0x1d2728),light:mat(0xffe1a2,.3,0,0xffbd65),water:mat(0x3d9eaa,.35,.18)};
function texture(draw,w=1024,h=512){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex}
function wrap(g,text,x,y,max,width,line=44){let words=text.split(' '),s='',yy=y;for(let q of words){let t=s?s+' '+q:q;if(g.measureText(t).width>width&&s){g.fillText(s,x,yy);yy+=line;s=q;if(yy-y>max*line)return}else s=t}g.fillText(s,x,yy)}
function signTexture(title,sub,accent='#e1b575'){return texture((g,w,h)=>{g.fillStyle='#18363b';g.fillRect(0,0,w,h);g.fillStyle=accent;g.fillRect(0,0,16,h);g.fillStyle='#ecf2da';g.font='bold 66px system-ui';g.textBaseline='middle';g.fillText(title,48,110,w-84);g.font='34px system-ui';g.fillStyle='#b6d0cd';g.fillText(sub,48,200,w-84)},1024,280)}
export function sign(parent,title,sub,x,y,z,w=5,h=1.3,accent){let o=mesh(parent,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:signTexture(title,sub,accent),side:T.DoubleSide}),x,y,z,false);return o}
function billboard(p,title,x,y,z,w,accent){let tex=texture((g,W,H)=>{g.clearRect(0,0,W,H);g.fillStyle='#15333be8';g.beginPath();g.roundRect(8,8,W-16,H-16,26);g.fill();g.fillStyle=accent;g.beginPath();g.arc(48,H/2,13,0,7);g.fill();g.fillStyle='#f7f3db';g.font='bold 54px system-ui';g.textBaseline='middle';g.fillText(title,78,H/2,W-105)},1024,144);let s=new T.Sprite(new T.SpriteMaterial({map:tex,depthTest:false}));s.position.set(x,y,z);s.scale.set(w,w*.141,1);s.renderOrder=10;p.add(s);return s}
function seeded(seed){let a=seed;return()=>{a=(a*1664525+1013904223)>>>0;return a/4294967296}}
const rand=seeded(22);
function tree(p,x,z,size=1){let g=group(p,x,0,z);contactShadow(g,.15,.15,3.5*size,3.3*size,.024,.45);if(rand()<.68){let palm=model("palm",g);if(palm){palm.scale.setScalar(size);palm.rotation.y=rand()*6.28;return}}cyl(g,.09*size,.23*size,2.45*size,M.wood,0,1.23*size,0,9);const leaves=[M.green2,M.green,mat(0x80ad48,.9),mat(0x9db952,.9)];for(let i=0;i<7;i++){let a=i*2.4,rad=(i===6?.08:.62)*size,y=(1.7+i*.20)*size;let branch=cyl(g,.045*size,.095*size,.95*size,M.wood,Math.cos(a)*rad*.55,y-.31*size,Math.sin(a)*rad*.55,7);branch.rotation.z=-Math.cos(a)*.7;branch.rotation.x=Math.sin(a)*.7;let leaf=mesh(g,geometry('foliage',()=>new T.IcosahedronGeometry(1,2)),leaves[i%4],Math.cos(a)*rad,y,Math.sin(a)*rad);leaf.scale.set((.82+(i%2)*.12)*size,(.75+(i%3)*.15)*size,.88*size);leaf.rotation.set(a*.2,a*.6,.2)} }
function flowerBed(p,x,z,w=2.4){box(p,w,.3,1.1,M.cream,x,.15,z,.12);box(p,w-.2,.13,.9,M.wood,x,.32,z);for(let i=0;i<Math.floor(w*4);i++){let xx=x-w/2+.28+i*.24;ball(p,.19,M.green,xx,.55,z+(i%2-.5)*.3,1,1.4,1);ball(p,.09,i%2?M.light:M.terra,xx,.77,z+(i%2-.5)*.3)}}
function lamp(p,x,z){cyl(p,.27,.33,.18,M.basalt,x,.09,z);cyl(p,.07,.1,2.7,M.basalt,x,1.48,z,12);box(p,.7,.12,.2,M.basalt,x+.25,2.8,z,.04);box(p,.38,.18,.36,M.light,x+.52,2.7,z,.06)}
function bench(p,x,z){for(let i of [-.65,.65]){box(p,.14,.5,.55,M.basalt,x+i,.25,z);box(p,.1,.66,.1,M.basalt,x+i,.72,z-.24)}for(let i=0;i<3;i++)box(p,1.65,.1,.15,M.wood,x,.55,z-.2+i*.2,.03);for(let i=0;i<2;i++)box(p,1.65,.16,.09,M.wood,x,.88+i*.2,z-.32,.03)}
function step(p,x,z,w){for(let i=0;i<3;i++)box(p,w,.09+i*.085,.55,M.cream,x,(.09+i*.085)/2,z-i*.48,.04)}
function panelWindow(p,x,y,z,w=1.6,h=1.5){box(p,w+.16,h+.16,.18,M.basalt,x,y,z);box(p,w,h,.19,M.glass,x,y,z+.075);box(p,.07,h,.04,M.white,x,y,z+.19);box(p,w,.06,.04,M.white,x,y,z+.2)}
function awning(p,x,y,z,w=4){box(p,w,.16,.9,M.terra,x,y,z,.08);for(let i=0;i<Math.round(w/.55);i++)box(p,.22,.17,.92,M.cream,x-w/2+.27+i*.55,y+.015,z,.025)}
function door(p,z,width=2,height=2.8){let frame=group(p,0,0,z);frame.userData.dynamic=true;for(let x of [-width/2-.105,width/2+.105])box(frame,.21,height+.20,.30,M.basalt,x,height/2,0,.055);box(frame,width+.42,.23,.30,M.basalt,0,height+.10,0,.055);let left=group(frame,-width/4,height/2,.2),right=group(frame,width/4,height/2,.2);for(let d of [left,right]){box(d,width/2-.04,height-.1,.14,M.glassDark,0,0,0,.04);box(d,width/2-.25,height-.5,.15,M.glass,0,.12,.02,.04);box(d,.1,.45,.12,M.gold,d===left?width/4-.14:-width/4+.14,-.25,.15,.03)}return{left,right,width,set(t){left.position.x=-width/4-width*.53*t;right.position.x=width/4+width*.53*t}}}
function tower(p,x,z,body){cyl(p,.68,.9,3.9,body,x,1.95,z,32);for(let y=.5;y<4;y+=.6)cyl(p,.76,.76,.06,M.cream,x,y,z,32);cyl(p,.08,.91,.9,M.terra,x,4.35,z,24)}
function batchStatic(root){root.updateMatrixWorld(true);const buckets=new Map(),inverse=new T.Matrix4().copy(root.matrixWorld).invert();root.traverse(o=>{if(!o.isMesh||!o.material?.isMeshStandardMaterial||Array.isArray(o.material)||o.userData.exhibit!==undefined)return;let p=o;while(p&&p!==root){if(p.userData.dynamic)return;p=p.parent}let geo=o.geometry,key=o.material.uuid+'|'+(geo.index!==null)+'|'+Object.keys(geo.attributes).sort().join(',')+'|'+o.castShadow;let b=buckets.get(key)||[];b.push(o);buckets.set(key,b)});for(let b of buckets.values()){if(b.length<3)continue;let gs=b.map(o=>o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld)));let merged=mergeGeometries(gs,false);gs.forEach(g=>g.dispose());if(!merged)continue;let m=new T.Mesh(merged,b[0].material);m.castShadow=b[0].castShadow;m.receiveShadow=true;root.add(m);b.forEach(o=>o.removeFromParent())}}
export function makeExterior(){const scene=new T.Scene();scene.background=new T.Color('#86b8d3');scene.fog=new T.Fog(0x86b8d3,83,170);const outdoor=group(scene),animations=[],doors=new Map();
const water=mesh(outdoor,new T.PlaneGeometry(270,270),seaMaterial(),0,-1.2,0,false);water.rotation.x=-Math.PI/2;animations.push(t=>water.material.uniforms.uTime.value=t);
M.asphalt.map=surface('road');M.cream.map=surface('stone');const island=box(outdoor,56,1.9,64,M.sand,0,-1.5,-1,.7);box(outdoor,55.2,.43,63.2,M.cream,0,-.39,-1,.65);
let groundMat=new T.MeshStandardMaterial({color:0x8cae58,roughness:1,map:surface('grass')});box(outdoor,53.8,.18,61.6,groundMat,0,-.1,-1,.6);
for(let side of [-1,1]){for(let i=-28;i<29;i+=2.2){let o=ball(outdoor,.8,M.rock,side*(27.6+rand()*.7),-.7,i-1,1.4,.65,.7+rand()*.7);o.rotation.y=rand()*6}for(let i=-24;i<25;i+=2.4)ball(outdoor,.8,M.rock,i,-.68,side*31-1,1.2,.63,1)}
function road(x,z,w,d){const off=w>d?.014:0;box(outdoor,w+.8,.07,d+.8,M.cream,x,.045+off,z,.04);box(outdoor,w,.06,d,M.asphalt,x,.085+off,z,.03);if(w<d){for(let j=-d/2+2;j<d/2;j+=3.2){if([0,23,-18].some(k=>Math.abs(z+j-k)<3.2))continue;box(outdoor,.085,.012,1.4,M.sand,x,.128+off,z+j)}}else for(let j=-w/2+2;j<w/2;j+=3.2){if([-22,0,22].some(k=>Math.abs(x+j-k)<3.4))continue;box(outdoor,1.4,.012,.085,M.sand,x+j,.128+off,z)}}
road(0,1,6.2,55);road(0,0,43,5.1);road(0,23,43,5.1);road(0,-18,45,4.8);road(-22,3,4.9,39);road(22,3,4.9,39);
for(let i=-24;i<25;i+=6){lamp(outdoor,-4.4,i);lamp(outdoor,4.4,i+2)}
for(let x of [-25,25])for(let z=-27;z<30;z+=5.3)tree(outdoor,x,z,.8+rand()*.4);
for(let x of [-11,11])for(let z of [-25,24]){tree(outdoor,x,z,.95);bench(outdoor,x+2,z+1);flowerBed(outdoor,x-2,z+1)}
for(let x of [-27.5,27.5])for(let z=-28;z<29;z+=5.5){let rock=model('rocks',outdoor);if(rock){rock.position.set(x,-.9,z);rock.rotation.y=rand()*6.28;rock.scale.setScalar(.65+rand()*.45)}}
// Central plazas and distinctive architecture
for(const zone of zones){const g=group(outdoor,zone.x,0,zone.z),accent=mat(zone.c,.55),dark=mat(zone.c,.5,.2);let w=zone.id==='contact'?8:11,d=zone.id==='contact'?5:8;box(g,w+1.4,.34,d+2.5,M.cream,0,.16,.1,.11);box(g,w+.8,.10,d+1.8,M.sand,0,.38,.1,.07);let df=d/2+.2;
 let landmark=model(zone.id,g);
 if(landmark){contactShadow(g,0,0,w+5,d+5,.021,.49);if(zone.id==='arena')df=5.22;let signY=zone.id==='contact'?3.86:4.18;sign(g,zone.name.toUpperCase(),zone.subtitle,0,signY,df+.42,zone.id==='contact'?4.4:5.4,.94,zone.accent)}
 else if(zone.id==='lab'){
   box(g,w,4.6,d,M.cream,0,2.65,0,.2);box(g,w+0.6,.3,d+.5,M.basalt,0,5.04,0,.12);box(g,w-.6,.2,d-.5,accent,0,5.29,0,.1);
   box(g,w-1.2,2.85,.21,M.glassDark,0,2.58,df-.12,.16);for(let x=-4.7;x<=4.8;x+=1.05)box(g,.12,2.8,.31,M.white,x,2.58,df+.04);for(let x of [-4.7,4.7]){box(g,.6,4.3,d+.1,accent,x,2.5,0,.16);for(let j=-2.7;j<3.5;j+=1.5)box(g,.09,2.5,.9,M.glassDark,x+(x<0?-.33:.33),2.65,j,.04)}
   for(let x of [-3.1,3.1]){box(g,2.4,.36,2.3,M.basalt,x,5.65,-.8,.12);cyl(g,.97,1.08,.45,accent,x,5.95,-.8,40);let r=ring(g,1.02,.08,M.gold,x,6.28,-.8);r.rotation.x=Math.PI/2}
   let orb=mesh(g,new T.IcosahedronGeometry(.75,2),mat(0x78d8cf,.25,.4,0x247c80),0,6.38,-.8);let orbit=ring(g,1.1,.035,M.light,0,6.38,-.8);orb.userData.dynamic=orbit.userData.dynamic=true;animations.push(t=>{orb.rotation.y=t*.55;orb.position.y=6.38+.15*Math.sin(t*1.8);orbit.rotation.set(t*.6,t*.3,.4)});
   box(g,5.2,.25,1.6,accent,0,3.8,df+.65,.14);sign(g,'PROJECT LAB','Software & products',0,4.23,df+.8,5.6,1.1,zone.accent);
 } else if(zone.id==='library'){
   box(g,w,4.1,d,M.cream,0,2.44,0,.12);box(g,w+.65,.25,d+.7,M.terraDark,0,4.59,0,.08);
   let roof=mesh(g,new T.CylinderGeometry(0,1,1,4,1),M.terra,0,5.62,0);roof.scale.set(w*.75,1.85,d*.75);roof.rotation.y=Math.PI/4;
   for(let i=0;i<8;i++){let x=-4.65+i*1.33;if(Math.abs(x)<1.8)continue;cyl(g,.18,.23,3.5,M.white,x,2.2,df+.22,16);cyl(g,.3,.3,.16,M.sand,x,.48,df+.22);cyl(g,.29,.29,.16,M.sand,x,3.98,df+.22)}
   for(let x of [-4,-2.6,2.6,4])panelWindow(g,x,2.65,df-.02,.86,1.85);box(g,5.3,.28,1.4,M.terra,0,4.1,df+.46,.08);sign(g,'EXPERIENCE','The career library',0,4.56,df+.71,5.4,1.05,zone.accent);
   for(let x of [-4.4,4.4]){cyl(g,.4,.48,.4,M.sand,x,4.7,-2.3);cyl(g,.1,.46,1.25,M.terra,x,5.5,-2.3,16)}
 } else if(zone.id==='arena'){
   let r=5.25;for(let i=0;i<24;i++){let a=i*Math.PI/12,x=Math.sin(a)*r,z=Math.cos(a)*r;if(z>3.7&&Math.abs(x)<1.6)continue;let pole=box(g,.28,3.7,.55,M.cream,x,2.3,z,.09);pole.rotation.y=a;let wall=box(g,1.38,2.6,.2,M.glassDark,x*.96,2.18,z*.96,.03);wall.rotation.y=a}
   cyl(g,5.6,5.6,.42,M.basalt,0,4.46,0,48);cyl(g,5.35,5.35,.2,accent,0,4.78,0,48);let cap=ball(g,4.9,M.glass,0,4.82,0,1,.26,1);cap.material=mat(0x777f9e,.4,.28);let rr=ring(g,4.5,.13,M.gold,0,5.25,0);rr.rotation.x=Math.PI/2;let center=mesh(g,new T.TorusKnotGeometry(.86,.22,96,12),mat(0xc3a4ff,.28,.35,0x5e4ba2),0,6.55,0);center.userData.dynamic=true;animations.push(t=>{center.rotation.x=t*.27;center.rotation.y=t*.5});
   df=5.22;box(g,5.7,.36,1.45,accent,0,3.8,df+.3,.13);sign(g,'SKILLS ARENA','The technology collection',0,4.21,df+.92,5.6,1.05,zone.accent)
 } else if(zone.id==='education'){
   box(g,w,4.1,d,M.cream,0,2.45,0,.22);box(g,9.7,.3,d+.8,accent,0,4.63,0,.1);box(g,7.8,1.25,d-1.5,M.white,0,5.2,0,.1);box(g,8.5,.3,d-1,accent,0,5.97,0,.1);
   for(let x of [-4.5,-2.8,2.8,4.5]){box(g,.55,3.6,.65,M.white,x,2.23,df+.15,.06);panelWindow(g,x*.8,2.5,df-.03,.9,1.6)}for(let x=-3;x<=3;x+=1.2)panelWindow(g,x,5.14,3.28,.8,.48);
   sign(g,'EDUCATION','Learning & credentials',0,4.12,df+.55,5.3,1.05,zone.accent);let med=ring(g,.64,.105,M.gold,0,6.8,0);med.rotation.y=.4;
 } else{
   box(g,w,3.5,d,M.cream,0,2,0,.24);box(g,w+.45,.28,d+.4,accent,0,3.88,0,.12);for(let x of [-2.7,2.7])panelWindow(g,x,2.15,df+.02,1.8,1.6);tower(g,2.5,-1,accent);cyl(g,.15,.2,3.3,M.basalt,-2,5.35,-1,12);let dish=mesh(g,new T.SphereGeometry(1.15,28,14,0,Math.PI*2,0,Math.PI/2),M.white,-2,6.75,-1);dish.rotation.x=2.2;let arm=ring(g,.75,.055,M.gold,-2,6.95,-1);arm.rotation.z=.3;dish.userData.dynamic=arm.userData.dynamic=true;animations.push(t=>{dish.rotation.z=t*.4;arm.rotation.y=t*.55});sign(g,'CONTACT','Open to opportunities',0,3.64,df+.48,4.8,.92,zone.accent)
 }
 zone.doorZ=zone.z+df+.48;zone.entrance=new T.Vector3(zone.x,0,zone.doorZ+2.4);let dr=door(g,df+.25,2.15,2.65);doors.set(zone.id,dr);step(g,0,df+1.1,3.15);flowerBed(g,-w*.35,df+.62,2.15);flowerBed(g,w*.35,df+.62,2.15);box(g,3.25,.035,4.0,M.sand,0,.115,df+2.6,.04);let overhead=billboard(g,zone.name,0,zone.id==='arena'?7.7:zone.id==='contact'?8.2:7,1.6,6.6,zone.accent);zone.label=overhead;
 if(!landmark){
 // Each landmark carries a distinctive sculptural roof silhouette.
 if(zone.id==='arena'){
   let crown=ring(g,5.23,.12,M.gold,0,5.09,0);crown.rotation.x=Math.PI/2;
   for(let i=0;i<28;i++){let a=i*Math.PI/14;let fin=group(g,Math.sin(a)*4.68,4.96,Math.cos(a)*4.68);fin.rotation.y=a;let beam=box(fin,.16,.2,2.05,M.white,0,.28,-.48,.045);beam.rotation.x=-.32}
 }else if(zone.id==='lab'){
   for(let x of [-3.15,3.15]){for(let i=0;i<5;i++){let plaque=box(g,1.95,.055,.3,M.glassDark,x,5.9,1.35+i*.34,.023);plaque.rotation.x=-.12}}
 }else if(zone.id==='library'){
   for(let side of [-1,1])for(let j=0;j<6;j++){let x=side*(.6+j*.78);let o=box(g,.07,.09,3.8,M.terraDark,x,5.82-j*.18,0,.025);o.rotation.z=side*-.23}
 }else if(zone.id==='education'){
   let pedestal=cyl(g,1.25,1.4,.35,M.basalt,0,6.12,-.9,32);let arc=ring(g,.91,.12,M.gold,0,7.05,-.9);arc.rotation.y=.3;
 }else{
   let dishPole=cyl(g,.09,.12,1.2,M.gold,2.5,5.4,-1,12);let beacon=ball(g,.21,M.light,2.5,6.08,-1);beacon.userData.dynamic=true;animations.push(t=>{beacon.scale.setScalar(.9+.22*Math.sin(t*3))})
 }
 // Facade depth, paved forecourts and warm canopy lights.
 contactShadow(g,0,0,w+5,d+5,.021,.49);
 for(let side of [-1,1]){
   for(let j=0;j<5;j++){let zz=-d/2+.65+j*(d-1.3)/4;
     if(zone.id!=='arena'){box(g,.10,2.05,.85,M.basalt,side*(w/2+.055),2.48,zz,.025);box(g,.11,1.91,.72,M.glass,side*(w/2+.11),2.48,zz,.025);box(g,.15,.075,.92,M.gold,side*(w/2+.14),1.49,zz,.015)}
   }
   for(let j=0;j<4;j++)box(g,.095,.025,.53,M.white,side*(1.32),.146,df+1.5+j*.62,.008);
   box(g,.20,.20,.8,M.light,side*(w/2-.45),3.61,df+.38,.04);
 }
 if(zone.id==='lab'||zone.id==='education'){for(let side of [-1,1])for(let k=0;k<7;k++)box(g,.13,.16,1.4,M.gold,side*(2.4+k*.3),zone.id==='lab'?5.37:6.03,1.8,.02)}
 }
 // Landscape props.
 for(let signX of [-1,1]){let px=signX*(w/2+1.15);if(Math.abs(zone.x+px)<25)tree(g,px,-d*.42,.75)}
}
 // Waterfront sculpture, benches and flower gardens.
for(let x of [-9,9]){for(let z of [-4.5,5]){flowerBed(outdoor,x,z,2.8);bench(outdoor,x+2,z)}}
for(let x of [-18,18]){for(let z of [-26,27]){let pool=cyl(outdoor,1.85,2,.22,M.cream,x,.15,z,40);cyl(outdoor,1.68,1.68,.1,M.water,x,.3,z,40);cyl(outdoor,.3,.4,.68,M.sand,x,.65,z);let jet=ball(outdoor,.18,M.glass,x,1.38,z,.8,3,.8);jet.userData.dynamic=true;animations.push(t=>{jet.scale.y=2.5+.9*Math.sin(t*3+x)})}}
meadow(outdoor,zones);batchStatic(outdoor);return {scene,outdoor,animations,doors}
}
export function buildCar(parent){const root=group(parent),body=group(root),paint=new T.MeshPhysicalMaterial({color:0xe35930,roughness:.23,metalness:.55,clearcoat:1,clearcoatRoughness:.17}),trim=mat(0xf3d5a0,.36,.26),tyre=mat(0x182528,.9),rubber=mat(0x384448,.66),hub=mat(0xb4bdad,.25,.7),win=mat(0x28545f,.18,.45),wheels=[];
 contactShadow(root,0,0,3.1,4.4,.16,.58);const shell=model('car',body);if(shell){for(let x of [-.81,.81])for(let z of [-.86,.86]){let pivot=group(root,x,.39,z),wheel=group(pivot);model('wheel',wheel);wheels.push({pivot,wheel,front:z<0})}return{root,body,wheels}}box(body,1.65,.56,2.65,paint,0,.64,0,.22);box(body,1.76,.22,2.45,trim,0,.43,0,.09);box(body,1.48,.16,.88,paint,0,.99,-.83,.09);box(body,1.11,.65,1.17,win,0,1.13,.18,.18);box(body,1.24,.13,1.2,trim,0,1.49,.19,.075);box(body,1.46,.22,.81,paint,0,.89,.96,.12);
 for(let x of [-.81,.81]){box(body,.09,.2,1.48,trim,x,.79,.1,.025);box(body,.1,.31,.12,trim,x*.72,1.17,.18,.025);box(body,.21,.17,.25,paint,x*1.15,1.1,-.12,.05);box(body,.12,.07,.32,M.gold,x*.99,.93,.33,.025);for(let z of [-.86,.86]){let pivot=group(root,x,.39,z),wheel=group(pivot);let tire=cyl(wheel,.39,.39,.25,tyre,0,0,0,24);tire.rotation.z=Math.PI/2;for(let side of [-1,1]){let rim=cyl(wheel,.25,.25,.025,hub,side*.137,0,0,24);rim.rotation.z=Math.PI/2;let cap=cyl(wheel,.11,.11,.032,rubber,side*.151,0,0,16);cap.rotation.z=Math.PI/2;for(let a=0;a<6;a++){let spoke=box(wheel,.03,.06,.22,hub,side*.16,0,0,.01);spoke.rotation.x=a*Math.PI/3}}wheels.push({pivot,wheel,front:z<0})}}
 for(let x of [-.56,.56]){box(body,.36,.25,.13,M.light,x,.77,-1.32,.055);box(body,.38,.2,.13,mat(0x9e3322,.3,0,0x7b2111),x,.68,1.34,.055)}for(let x of [-.58,.58]){box(body,.055,.07,.58,M.basalt,x,1.08,-.84,.015);box(body,.12,.045,.18,M.gold,x,1.12,-.5,.015)}box(body,.7,.24,.14,M.black,0,.66,-1.34,.06);for(let i=0;i<5;i++)box(body,.055,.15,.04,hub,-.25+i*.125,.66,-1.43);box(body,1.5,.13,.15,hub,0,.46,-1.42,.07);box(body,1.5,.13,.15,hub,0,.48,1.43,.07);box(body,.52,.22,.035,M.cream,0,.67,1.43,.035);sign(body,'ARBAB','',0,.67,1.462,.48,.13,'#dfa367');return{root,body,wheels}
}
function exhibitTexture(item,zone,index){return texture((g,w,h)=>{g.fillStyle='#102a33';g.fillRect(0,0,w,h);g.fillStyle=zone.accent;g.fillRect(0,0,w,13);g.font='bold 32px system-ui';g.fillText(item[3],36,62);g.font='bold 70px system-ui';g.fillStyle='#f2f2de';wrap(g,item[0],36,155,2,w-72,79);g.strokeStyle='#648e91';g.lineWidth=2;g.strokeRect(36,365,w-72,155);for(let i=0;i<6;i++){g.fillStyle=i%2?zone.accent:'#4e797c';g.fillRect(59+i*95,485-(i%3)*27,68,14+(i%3)*27)}g.font='28px system-ui';g.fillStyle='#b6d2ca';wrap(g,item[2],36,576,2,w-72,38);},900,650)}
function book(p,x,y,z,color,thick=.16,height=.7){box(p,thick,height,.48,mat(color,.7),x,y+height/2,z,.025);box(p,thick*.77,height-.07,.44,M.cream,x,y+height/2,z+.028,.015);box(p,thick+.022,height+.04,.035,mat(color),x,y+height/2,z-.24,.009)}
function roomShell(scene,w,d,h,style){const wall=mat(style.wall,.94),floor=new T.MeshStandardMaterial({color:style.floor,roughness:.72,map:texture((g,W,H)=>{g.fillStyle='#d7d9ce';g.fillRect(0,0,W,H);g.strokeStyle='#a5a99d';g.lineWidth=3;for(let x=0;x<=W;x+=W/4){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke()}for(let y=0;y<=H;y+=H/4){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}},512,512)});floor.map.wrapS=floor.map.wrapT=T.RepeatWrapping;floor.map.repeat.set(w/8,d/8);box(scene,w,.18,d,floor,0,-.12,0);box(scene,w,h,.26,wall,0,h/2,-d/2);box(scene,.26,h,d,wall,-w/2,h/2,0);box(scene,.26,h,d,wall,w/2,h/2,0);box(scene,w,.24,d,mat(style.ceiling),0,h+.1,0);
 for(let x=-w/2+1.2;x<w/2;x+=4.5){box(scene,.12,.12,d-.4,M.light,x,h-.15,0,.05);for(let z=-d/2+2;z<d/2;z+=6)box(scene,.6,.20,1.0,M.basalt,x,h-.22,z,.04)}
 for(let z=-d/2+2;z<d/2;z+=4){for(let x of [-w/2+.17,w/2-.17])box(scene,.20,h-.3,.3,M.sand,x,h/2,z,.08)}
 box(scene,(w-3)/2,h,.24,wall,-(w+3)/4,h/2,d/2);box(scene,(w-3)/2,h,.24,wall,(w+3)/4,h/2,d/2);box(scene,3,h-3,.24,wall,0,3+(h-3)/2,d/2);let exit=door(scene,d/2+.02,2.6,2.85);return exit
}
export function makeInterior(zone){const s=new T.Scene();s.background=new T.Color(0x142f37);let exhibits=[],anims=[],ambient=new T.HemisphereLight(0xdfeaff,0x464052,1.12);s.add(ambient);let sun=new T.DirectionalLight(0xffe9c0,1.4);sun.position.set(-8,11,8);s.add(sun);let w=zone.id==='lab'?30:zone.id==='arena'?30:22,d=zone.id==='lab'?33:zone.id==='arena'?30:24,h=7;let style=zone.id==='library'?{wall:0x9c7757,floor:0x9c866a,ceiling:0x4f392e}:zone.id==='arena'?{wall:0x1e253e,floor:0x414861,ceiling:0x14192e}:{wall:0xd5d5bb,floor:0x8aaba6,ceiling:0x708e8f};const exitDoor=roomShell(s,w,d,h,style);sign(s,zone.name.toUpperCase(),zone.subtitle,0,5.0,-d/2+.17,10,2,zone.accent);
 const luminous=mat(zone.c,.25,.25,zone.c);for(let x of [-w/2+.21,w/2-.21]){box(s,.13,.09,d-.5,luminous,x,.18,0,.02);box(s,.13,.09,d-.5,luminous,x,h-.52,0,.02);for(let z=-d/2+1;z<d/2;z+=2.2)box(s,.13,h-.95,.095,M.basalt,x,h/2,z,.01)}
 for(let x of [-1,1]){box(s,.075,.025,d-2,luminous,x*2.0,.011,0,.01)}

 for(let x of [-w/2+1.2,w/2-1.2])for(let z of [-d/2+2,d/2-2]){cyl(s,.52,.65,.85,M.sand,x,.43,z);ball(s,.52,M.green,x,1.2,z,1,1.4,1);ball(s,.38,M.green2,x+.18,1.57,z)}
 function register(item,x,z,model,faceY=0){contactShadow(s,x,z,3.8,3.5,.027,.55);let id=exhibits.length,anchor=new T.Object3D();anchor.position.set(x,1.45,z);s.add(anchor);const hitbox=mesh(s,new T.BoxGeometry(2.5,3.0,2.0),new T.MeshBasicMaterial({visible:false}),x,1.5,z,false);hitbox.userData.exhibit=id;exhibits.push({item,x,z,model,hitbox,anchor});return id}
 if(zone.id==='arena'){
   cyl(s,5.45,5.45,.08,mat(0x343a55,.29,.5),0,.038,0,80);cyl(s,5.1,5.1,.18,mat(0x273747),0,.08,0,64);for(let i=0;i<3;i++){let ceilingRing=ring(s,4.6+i*2.4,.065,luminous,0,h-.45-i*.07,0);ceilingRing.rotation.x=Math.PI/2}for(let i=0;i<16;i++){let a=i*Math.PI/8;let g=group(s,Math.sin(a)*6.6,0,Math.cos(a)*6.6);g.rotation.y=a;box(g,.09,.03,1.4,luminous,0,.035,0,.006)}let central=ring(s,4.85,.075,mat(0xc9aaff,.25,.1,0x9879ff),0,.23,0);central.rotation.x=Math.PI/2;let reactor=model('reactor',s);if(reactor){reactor.userData.dynamic=true;reactor.scale.setScalar(1.28);anims.push(t=>{reactor.rotation.y=t*.15})}else{let core=mesh(s,new T.IcosahedronGeometry(1.3,2),mat(0x9995d8,.22,.55,0x424388),0,2.2,0);core.userData.dynamic=true;anims.push(t=>{core.rotation.y=t*.35;core.position.y=2.2+Math.sin(t)*.2})}sign(s,'TECHNOLOGY','Explore each platform',0,1.0,3.2,4,1.1,zone.accent);
   zone.items.forEach((item,i)=>{let a=.38+(2*Math.PI-.76)*i/(zone.items.length-1),rad=10.5,x=Math.sin(a)*rad,z=Math.cos(a)*rad;let g=group(s,x,0,z);g.rotation.y=a+Math.PI;let pedestal=model('pedestal',g);if(!pedestal){cyl(g,1.23,1.4,.35,M.basalt,0,.18,0,32);cyl(g,.78,1.0,.50,mat(0x67718b,.5,.4),0,.66,0,32)}let m=group(g,0,1.75,0),disc=cyl(m,.81,.81,.19,mat(zone.c,.3,.3),0,0,0,48);disc.rotation.x=Math.PI/2;let tex=texture((g,W,H)=>{g.fillStyle='#453f87';g.fillRect(0,0,W,H);g.fillStyle='#f5eaff';g.textAlign='center';g.textBaseline='middle';const icon=['react','nextdotjs','typescript','javascript','html5','tailwindcss','nodedotjs','laravel','codeigniter','mongodb','wordpress','shopify','woocommerce','bigcommerce','elementor','react','electron','express',null,'git'][i];if(icon&&typeof Path2D!=='undefined'){g.save();g.translate(106,106);g.scale(12.5,12.5);g.fill(new Path2D(iconPaths[icon]));g.restore()}else{g.font='bold 220px system-ui';g.fillText(item[3],W/2,H/2,W-60)}},512,512);mesh(m,new T.CircleGeometry(.75,40),new T.MeshBasicMaterial({map:tex}),0,0,.105);sign(g,item[0],item[2],0,.86,.95,2.1,.72,zone.accent);m.userData.dynamic=true;anims.push(t=>{m.rotation.y=Math.sin(t*.7+i)*.45;m.position.y=1.73+.16*Math.sin(t*1.6+i)});register(item,x,z,m)})
 }else if(zone.id==='library'){
   for(let side of [-1,1])for(let row=0;row<5;row++){let z=-d/2+3+row*4.0,x=side*(w/2-1.2);let shelf=group(s,x,0,z);shelf.rotation.y=-side*Math.PI/2;box(shelf,3.3,4.8,.72,M.wood,0,2.4,0,.05);for(let y=.4;y<4.8;y+=.85){box(shelf,3.2,.12,.95,M.sand,0,y,.32);for(let i=0;i<14;i++)book(shelf,-1.43+i*.22,y+.06,.5,[0x8c594c,0x4b7c79,0xc2a063,0x526a86][(i+row)%4],.17+.025*(i%3),.53+.12*(i%2))}}
   zone.items.forEach((item,i)=>{let x=(i%2?1:-1)*4.6,z=i<2?-6:3.8;let g=group(s,x,0,z);box(g,2.8,.18,1.8,M.wood,0,1.12,0,.1);for(let j of [-1,1])box(g,.28,1.08,1.38,M.wood,j*1.02,.54,0,.05);let cover=group(g,0,1.35,0);cover.userData.dynamic=true;box(cover,1.55,.12,1.07,mat(0xc48346,.6),0,0,0,.05);box(cover,1.39,.13,.99,M.cream,0,.10,0,.04);let hinge=group(cover,-.75,.18,0);box(hinge,1.55,.08,1.07,mat(0xc48346,.54),.75,.025,0,.035);let title=sign(hinge,item[0],item[3],.75,.074,.03,1.2,.65,zone.accent);title.rotation.x=-Math.PI/2;cover.userData.hinge=hinge;cover.userData.open=false;anims.push(t=>{cover.position.y=1.35+Math.sin(t*1.2+i)*.07+(cover.userData.open?.2:0);hinge.rotation.z=T.MathUtils.lerp(hinge.rotation.z,cover.userData.open?2.3:0,.075)});sign(g,item[0],item[2],0,2.12,0,2.8,.91,zone.accent);register(item,x,z,cover)})
   for(let z of [-9,-1,7]){box(s,1.8,.04,4.3,mat(0x9a5342),0,.008,z,.01)}
 }else{
   let count=zone.items.length,cols=count>8?4:Math.min(count,2),rows=Math.ceil(count/cols),stepX=(w-4)/cols,stepZ=(d-6)/Math.max(rows,2);
   zone.items.forEach((item,i)=>{let x=(i%cols-(cols-1)/2)*stepX,z=-d/2+4.3+Math.floor(i/cols)*stepZ;let g=group(s,x,0,z),accent=mat(zone.c,.55),display;
     if(zone.id==='education'){box(g,2.65,.26,1.45,M.sand,0,.13,0,.1);box(g,1.8,2.0,.35,M.wood,0,1.42,0,.09);display=mesh(g,new T.PlaneGeometry(1.62,1.84),new T.MeshBasicMaterial({map:exhibitTexture(item,zone,i)}),0,1.42,.19,false);cyl(g,.16,.2,.48,M.gold,.9,2.65,.1);ball(g,.23,M.gold,.9,3,.1)}
     else{let station=model('console',g);if(!station){box(g,3.25,.28,2.05,M.basalt,0,.14,0,.14);box(g,2.7,.87,1.2,accent,0,.67,0,.16);box(g,3.0,.16,1.68,M.cream,0,1.16,0,.09);box(g,.25,.8,.19,M.basalt,0,1.64,-.3,.05);box(g,2.7,1.95,.18,M.basalt,0,2.48,-.3,.08)}display=mesh(g,new T.PlaneGeometry(2.55,1.82),new T.MeshBasicMaterial({map:exhibitTexture(item,zone,i)}),0,2.48,-.15,false)}
     register(item,x,z,display)
   })
 }
 for(let i=0;i<3;i++){let light=new T.PointLight(zone.c,42,20,2);light.position.set((i-1)*w/3,4.8,-d/5);s.add(light)}
 batchStatic(s);return{scene:s,exhibits,anims,w,d,exitDoor,zone}
}
