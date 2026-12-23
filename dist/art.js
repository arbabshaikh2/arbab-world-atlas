import * as T from './vendor/three.module.min.js';
const seeded=(seed)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const rand=seeded(8991);
export function canvasTex(w,h,draw,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
export function surface(kind){let rng=seeded(47);let tex=canvasTex(512,512,(g,w,h)=>{g.fillStyle=kind==='grass'?'#c6d8aa':kind==='road'?'#969da4':'#d2c9b5';g.fillRect(0,0,w,h);for(let i=0;i<38000;i++){let a=rng(),v=Math.round(100+rng()*140);g.fillStyle=kind==='grass'?(a>.5?'rgba(228,238,194,.24)':'rgba(52,76,34,.18)'):'rgba('+v+','+v+','+v+',.22)';let x=rng()*w,y=rng()*h;g.fillRect(x,y,1+rng()*2,kind==='grass'?2+rng()*4:1+rng()*2)}if(kind==='stone'){g.strokeStyle='rgba(72,66,58,.27)';g.lineWidth=3;for(let y=0;y<h;y+=128){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();for(let x=(y%256?64:0);x<w;x+=128){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+128);g.stroke()}}}});tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(kind==='grass'?13:6,kind==='grass'?15:6);return tex}
export function studioEnvironment(renderer){const sky=canvasTex(512,256,(g,w,h)=>{let grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#729ac2');grad.addColorStop(.38,'#c4dbeb');grad.addColorStop(.5,'#fff0d0');grad.addColorStop(.59,'#9aa6a1');grad.addColorStop(1,'#4a565a');g.fillStyle=grad;g.fillRect(0,0,w,h);for(let [x,y,r] of [[125,73,32],[360,101,68]]){let q=g.createRadialGradient(x,y,1,x,y,r);q.addColorStop(0,'#fffde8');q.addColorStop(1,'#fffde800');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)}});sky.mapping=T.EquirectangularReflectionMapping;let pmrem=new T.PMREMGenerator(renderer);let rt=pmrem.fromEquirectangular(sky);sky.dispose();pmrem.dispose();return rt}
export function seaMaterial(){return new T.ShaderMaterial({uniforms:{uTime:{value:0}},vertexShader:`
varying vec3 vWorld;
void main(){vec4 p=modelMatrix*vec4(position,1.);vWorld=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}
`,fragmentShader:`
uniform float uTime;
varying vec3 vWorld;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
void main(){
 vec2 p=vWorld.xz;vec2 q=abs(p+vec2(0,1.))-vec2(26.,30.);float shore=length(max(q,0.))+min(max(q.x,q.y),0.)-1.2;
 float waves=sin(p.x*.62+p.y*.46+uTime*.49)+.5*sin(p.y*1.55-p.x*.69-uTime*.72)+.22*sin(p.x*3.+p.y*1.2+uTime*.6);
 float n=noise(p*.21+vec2(uTime*.023,-uTime*.013));float shallows=1.-smoothstep(0.,13.,shore);
 vec3 deep=vec3(.025,.23,.42),near=vec3(.12,.62,.61);vec3 color=mix(deep,near,shallows);
 color*=.91+.1*waves+.12*n;
 float ripple=pow(max(0.,sin(p.x*1.9+p.y*.85+waves*.8+uTime*.52)),16.);color+=vec3(.13,.2,.20)*ripple*(.25+.6*n);
 float foam=(1.-smoothstep(.08,.5,abs(shore-1.1-.30*waves)))*(.45+.55*n);
 float foam2=(1.-smoothstep(.04,.24,abs(shore-2.8-.42*waves)))*.34;
 color=mix(color,vec3(.78,.95,.88),clamp(foam+foam2,0.,.9));
 float gleam=pow(max(0.,sin(p.x*1.2+p.y*.52+waves)),24.)*pow(n,5.);color+=vec3(.42,.37,.22)*gleam;
 float distanceToEye=length(cameraPosition-vWorld);color=mix(color,vec3(.32,.57,.72),smoothstep(85.,180.,distanceToEye));
 gl_FragColor=vec4(color,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`})}
let shadowTexture;
export function contactShadow(p,x,z,w,d,y=.025,opacity=.35){shadowTexture??=canvasTex(128,128,(g,W,H)=>{let a=g.createRadialGradient(W/2,H/2,8,W/2,H/2,W/2);a.addColorStop(0,'rgba(0,0,0,.9)');a.addColorStop(.5,'rgba(0,0,0,.48)');a.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=a;g.fillRect(0,0,W,H)});let m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shadowTexture,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));m.rotation.x=-Math.PI/2;m.position.set(x,y,z);p.add(m);return m}
export function meadow(p,zones){const bladeGeo=new T.PlaneGeometry(.12,.5);bladeGeo.translate(0,.25,0);const material=new T.MeshStandardMaterial({color:0xffffff,roughness:1,side:T.DoubleSide});const blades=new T.InstancedMesh(bladeGeo,material,4200);let obj=new T.Object3D(),count=0;for(let i=0;i<16000&&count<4200;i++){let x=(rand()-.5)*52,z=(rand()-.5)*59-1;if(Math.abs(x)<4.1||[0,23,-18].some(a=>Math.abs(z-a)<3.5)||[22,-22].some(a=>Math.abs(x-a)<3.5)||zones.some(a=>Math.abs(x-a.x)<7.1&&Math.abs(z-a.z)<7.8))continue;obj.position.set(x,.02,z);obj.rotation.set((rand()-.5)*.4,rand()*6.28,(rand()-.5)*.6);let h=.27+rand()*.6;obj.scale.set(.65+rand(),h,1);obj.updateMatrix();blades.setMatrixAt(count,obj.matrix);blades.setColorAt(count,new T.Color().setHSL(.22+rand()*.065,.40+rand()*.18,.27+rand()*.18));count++}blades.count=count;blades.receiveShadow=true;p.add(blades)}
