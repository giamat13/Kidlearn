import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
const L_ALL=0,L_FX=1,L_MIR=2,L_GLASS=3; // solid things / fire, smoke, drops / simple glass for the bench mirror / traced glass
// ---------- small helpers ----------
const {PI,sin,cos,abs,min,max,sqrt,random,exp,hypot,atan2,floor}=Math;
const rnd=(a=1,b)=>b===undefined?random()*a:a+random()*(b-a), clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const $=id=>document.getElementById(id);
const CALM=matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- renderer ----------
const cv=$('gl');
const R=new THREE.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance'});
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.75;R.shadowMap.autoUpdate=false;
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(32,1,.1,200);
const ctl=new OrbitControls(cam,cv);
Object.assign(ctl,{enablePan:false,enableDamping:true,dampingFactor:.08,minPolarAngle:.75,maxPolarAngle:1.53,minAzimuthAngle:-1.05,maxAzimuthAngle:1.05,rotateSpeed:.6,zoomSpeed:.7});
let PR=min(devicePixelRatio||1,1.5);
const comp=new EffectComposer(R,new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4}));
const bloom=new UnrealBloomPass(new THREE.Vector2(4,4),.55,.55,1.05);
comp.addPass(new RenderPass(scene,cam));comp.addPass(bloom);comp.addPass(new OutputPass());
const film=new ShaderPass({uniforms:{tDiffuse:{value:null},t:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 u;uniform sampler2D tDiffuse;uniform float t;float h(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
  void main(){vec2 c=u-.5;float r=dot(c,c);vec2 o=c*r*.0045;vec3 k=vec3(texture2D(tDiffuse,u+o).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-o).b);k*=1.-.62*r;float l=dot(k,vec3(.3,.6,.1));k+=(h(gl_FragCoord.xy+fract(t)*91.)-.5)*.045*(1.-.6*l);gl_FragColor=vec4(k,1.);}`});comp.addPass(film);

// ---------- the room: rendered panorama for light and backdrop ----------
const loadImg=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src});
async function room(){
  const [e,b,tp,ca]=await Promise.all([ENV_IMG,BG_IMG,TOP_IMG,CAU_IMG].map(loadImg));
  const c=document.createElement('canvas');c.width=e.width;c.height=e.height;const x=c.getContext('2d');x.drawImage(e,0,0);
  const d=x.getImageData(0,0,c.width,c.height).data,f=new Uint16Array(d.length),w=c.width,h=c.height;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)for(let k=0;k<4;k++){const s=((h-1-j)*w+i)*4+k;f[(j*w+i)*4+k]=THREE.DataUtils.toHalfFloat(k==3?1:(d[s]/255)**4*64)}
  const t=new THREE.DataTexture(f,w,h,THREE.RGBAFormat,THREE.HalfFloatType);t.mapping=THREE.EquirectangularReflectionMapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;
  const pm=new THREE.PMREMGenerator(R);scene.environment=pm.fromEquirectangular(t).texture;scene.environmentIntensity=1.25;
  const bt=new THREE.Texture(b);bt.minFilter=THREE.LinearFilter;bt.generateMipmaps=false;bt.wrapS=THREE.RepeatWrapping;bt.needsUpdate=true;G0.bg.value=bt;
  const tt=new THREE.Texture(tp);tt.wrapS=tt.wrapT=THREE.RepeatWrapping;tt.anisotropy=8;tt.needsUpdate=true;benchU.top.value=tt;const ct=new THREE.Texture(ca);ct.minFilter=THREE.LinearFilter;ct.generateMipmaps=false;ct.needsUpdate=true;benchU.ca.value=ct;
  const m=new THREE.Mesh(new THREE.SphereGeometry(70,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{t:{value:bt},k:{value:1}},
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;uniform sampler2D t;uniform float k;void main(){vec3 n=normalize(d);vec2 u=vec2(.25+atan(n.x,-n.z)*1.6/6.2831853,.5+clamp(asin(n.y)*1.5,-1.5,1.5)/3.14159265);
      vec3 c=pow(textureLod(t,u,0.).rgb,vec3(2.2));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*(.85+3.*smoothstep(.85,1.,l))*k,1.);}`}));
  m.renderOrder=-10;m.frustumCulled=false;m.position.y=3;scene.add(m);return m;
}

// ---------- lights ----------
const key=new THREE.SpotLight(0xffd9ae,210,30,.62,.7,1.7);key.position.set(-4,9.5,4.5);key.target.position.set(0,0,0);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=7;key.shadow.bias=-.0004;key.shadow.camera.near=3;key.shadow.camera.far=18;scene.add(key,key.target);
const rim=new THREE.DirectionalLight(0x9cc6ff,1.1);rim.position.set(-6,4,-5);scene.add(rim);for(const l of [key,rim])l.layers.enableAll();
const hot=new THREE.PointLight(0xffaa55,0,16,1.6);hot.position.set(0,2,0);scene.add(hot);hot.layers.enableAll(); // fire and flashes
let hotV=0;const flash=(p,c,i)=>{hot.position.copy(p);hot.position.y+=.35;hot.color.set(c);hotV=max(hotV,i)};

// ---------- noise texture ----------
const NT=(()=>{const n=256,a=new Float32Array(n*n);
  for(let o=0,f=4,g=.5;o<6;o++,f*=2,g*=.5){const r=Float32Array.from({length:f*f},()=>random());
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n*f,v=y/n*f,i=floor(u),j=floor(v);let p=u-i,q=v-j;p=p*p*(3-2*p);q=q*q*(3-2*q);
      const A=r[(j%f)*f+i%f],B=r[(j%f)*f+(i+1)%f],C=r[((j+1)%f)*f+i%f],D=r[((j+1)%f)*f+(i+1)%f];a[y*n+x]+=g*lerp(lerp(A,B,p),lerp(C,D,p),q)}}
  const d=new Uint8Array(n*n*4);for(let i=0;i<n*n;i++){const v=clamp((a[i]-.2)/.6)*255;d.set([v,v,v,255],i*4)}
  const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t})();

// ---------- materials ----------
const M={};
M.steel=new THREE.MeshStandardMaterial({color:0xc4c8cc,metalness:1,roughness:.24});
M.brush=new THREE.MeshStandardMaterial({color:0xa9b0b4,metalness:1,roughness:.38,side:THREE.DoubleSide});
M.black=new THREE.MeshStandardMaterial({color:0x14181b,roughness:.45});
M.wood=new THREE.MeshStandardMaterial({color:0x6b3b1c,roughness:.5});
M.ceram=new THREE.MeshPhysicalMaterial({color:0xe9e6dd,roughness:.35,clearcoat:.6,clearcoatRoughness:.15});
M.glass=new THREE.MeshPhysicalMaterial({color:0,roughness:.035,envMapIntensity:1.5,transparent:true,premultipliedAlpha:true,depthWrite:false,side:THREE.DoubleSide});
M.glass.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <dithering_fragment>',`
  float fr=pow(1.-abs(dot(normalize(vViewPosition),normalize(normal))),2.6);
  gl_FragColor=vec4(min(gl_FragColor.rgb,vec3(6.))+vec3(.42,.62,.6)*(.004+.085*fr),.02+.34*fr);`)};

// metal that can lose its shine (u 0..1) and glow
function metalMat(crust=.3){
  const m=new THREE.MeshStandardMaterial({color:0xd2d5d9,metalness:1,roughness:.3}),u=m.userData.u={uT:{value:0},uC:{value:crust},uN:{value:NT},uH:{value:0},uB:{value:1}};m.envMap=scene.environment;m.envMapIntensity=2.4;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aF;varying vec3 vO;varying float vF;varying mat3 vNM;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;vF=aF;vNM=mat3(normalize(normalMatrix[0]),normalize(normalMatrix[1]),normalize(normalMatrix[2]));');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vO;varying float vF;varying mat3 vNM;uniform float uT,uC,uH,uB;uniform sampler2D uN;float tn,n0,fr;
float trp(vec3 v,float s,vec3 o){vec3 w=pow(abs(normalize(v)),vec3(4.));w/=w.x+w.y+w.z;vec3 q=v*s+o;return texture2D(uN,q.zy).r*w.x+texture2D(uN,q.xz).r*w.y+texture2D(uN,q.xy).r*w.z;}
float tri(float s,vec3 o){return trp(vO,s,o);}
float bh(vec3 v){return (trp(v,.42,vec3(.2))*.10+trp(v,1.3,vec3(.9))*.012)*(1.-.88*fr)+fr*texture2D(uN,vec2(v.z*.16+v.x*.1,v.y*1.6)).r*.007;}`)
     .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
       fr=smoothstep(.35,.65,vF);n0=tri(.45,vec3(.1))*.6+tri(1.7,vec3(.4))*.4;float n1=tri(4.6,vec3(.7));
       float st=texture2D(uN,vec2(vO.z*.16+vO.x*.1,vO.y*3.4)).r;
       float lv=mix(uC,uT,fr);tn=smoothstep(n0-.24,n0+.24,lv*1.5-.25);
       roughnessFactor=mix(mix(.3+.22*n0,.2+.08*st,fr),.95,tn);roughnessFactor=mix(.12,roughnessFactor,uB);
       diffuseColor.rgb=mix(diffuseColor.rgb*mix(.78+.25*n1,1.75+.1*st,fr),mix(vec3(.30,.30,.295),vec3(.42,.42,.41),n1)*(.45+.5*n0),tn);`)
     .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.04,tn);')
     .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
       {float e=.02,b0=bh(vO);vec3 g=vec3(bh(vO+vec3(e,0.,0.)),bh(vO+vec3(0.,e,0.)),bh(vO+vec3(0.,0.,e)))-b0;normal=normalize(normal-normalize(vNM*vec3(1.))*0.-(vNM*(g/e))*uB*1.5);}`)
     .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(3.2,1.1,.25)*uH*(.3+n0);');};
  m.customProgramCacheKey=()=>'metal';return m;
}

// ---------- billboards: bubbles, smoke, sparks, drops ----------
const FR={
 smoke:`float r=length(q);float n=texture2D(nt,q*.23+vec2(vS*7.3,vS*3.1)+vR*.02).r;float a=smoothstep(1.,.15,r+(n-.5)*.9)*smoothstep(1.,.6,r)*vA;gl_FragColor=vec4(vC*(.6+.55*n+.18*q.y)*a,a);`,
 bubble:`float r=length(q);if(r>1.)discard;float e=pow(r,7.);float h=smoothstep(.34,.0,length(q-vec2(-.38,.42)));float h2=smoothstep(.3,.0,length(q-vec2(.36,-.42)))*.35;float ed=smoothstep(1.,.9,r);gl_FragColor=vec4(vC*(e*.42+h*h*1.6+h2*.7),.03+smoothstep(.62,.93,r)*.5*(1.-.5*e))*vA*ed;`,
 spark:`float r=length(q);float a=pow(max(0.,1.-r),2.2)*vA;gl_FragColor=vec4(vC*a,0.);`,
 foam:`float r=length(q);if(r>1.)discard;float h=smoothstep(.5,.0,length(q-vec2(-.3,.38)));float lo=smoothstep(.75,.1,length(q-vec2(.25,-.4)));gl_FragColor=vec4(vC*(h*h*1.7+lo*.42+.05),.32+.2*r)*vA*smoothstep(1.,.8,r);`};
class Pool{
  constructor(n,kind,order=5,stretch=0){this.n=n;this.a=[];const g=this.g=new THREE.InstancedBufferGeometry();const q=new THREE.PlaneGeometry(2,2);g.index=q.index;g.setAttribute('position',q.attributes.position);
    this.P=new Float32Array(n*3);this.S=new Float32Array(n*4);this.C=new Float32Array(n*3);this.W=new Float32Array(n*3);
    for(const [k,a,s] of [['iP',this.P,3],['iS',this.S,4],['iC',this.C,3],['iW',this.W,3]]){const b=new THREE.InstancedBufferAttribute(a,s);b.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,b)}
    g.instanceCount=0;
    this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,premultipliedAlpha:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{nt:{value:NT}},
      vertexShader:`attribute vec3 iP,iC,iW;attribute vec4 iS;varying vec2 q;varying vec3 vC;varying float vA,vS,vR;void main(){q=position.xy;vC=iC;vA=iS.z;vS=iS.w;vR=iS.y;
        vec4 m=viewMatrix*vec4(iP,1.);vec2 p=position.xy;${stretch?`vec2 d=(viewMatrix*vec4(iW,0.)).xy;float l=length(d);vec2 t=l>.001?d/l:vec2(0.,1.);p=(t*p.y*(1.+l*${stretch.toFixed(2)})+vec2(t.y,-t.x)*p.x);`:`float c=cos(iS.y),s=sin(iS.y);p=mat2(c,s,-s,c)*p;`}m.xy+=p*iS.x;gl_Position=projectionMatrix*m;}`,
      fragmentShader:`varying vec2 q;varying vec3 vC;varying float vA,vS,vR;uniform sampler2D nt;void main(){${FR[kind]}}`}));
    this.m.frustumCulled=false;this.m.renderOrder=order;this.m.layers.set(L_FX);scene.add(this.m)}
  add(o){if(this.a.length>=this.n)this.a.shift();const c=new THREE.Color(o.c??0xffffff);this.a.push({x:o.p.x,y:o.p.y,z:o.p.z,vx:o.v?.x||0,vy:o.v?.y||0,vz:o.v?.z||0,s:o.s,s1:o.s1??o.s,t:0,L:o.L,a:o.a??1,g:o.g||0,k:o.k||0,r:rnd(6.28),w:o.w??rnd(-.5,.5),sd:random(),c:[c.r*(o.i||1),c.g*(o.i||1),c.b*(o.i||1)],f:o.f,fi:o.fi??.1})}
  clear(){this.a.length=0}
  step(dt){let j=0;for(const p of this.a){p.t+=dt;if(p.t>=p.L||p.dead)continue;const d=exp(-p.k*dt);p.vx*=d;p.vy=p.vy*d-p.g*dt;p.vz*=d;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.r+=p.w*dt;p.f&&p.f(p,dt);
      const u=p.t/p.L,i=j*3,k=j*4;this.P[i]=p.x;this.P[i+1]=p.y;this.P[i+2]=p.z;this.W[i]=p.vx;this.W[i+1]=p.vy;this.W[i+2]=p.vz;this.C.set(p.c,i);this.S[k]=lerp(p.s,p.s1,sqrt(u));this.S[k+1]=p.r;this.S[k+2]=p.a*min(1,u/p.fi)*(1-smooth(.55,1,u));this.S[k+3]=p.sd;this.a[j++]=p}
    this.a.length=j;this.g.instanceCount=j;for(const k of ['iP','iS','iC','iW'])this.g.attributes[k].needsUpdate=true;this.m.visible=j>0}
}
const P={bub:new Pool(700,'bubble',4),foam:new Pool(500,'foam',5),drop:new Pool(700,'foam',6,.09),smoke:new Pool(420,'smoke',7),spark:new Pool(700,'spark',9,.12)};

// ---------- vessels ----------
M.tube=M.glass.clone();M.tube.onBeforeCompile=M.glass.onBeforeCompile;M.tube.depthWrite=true;
const lathe=(pts,mat,seg=72)=>new THREE.Mesh(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),seg),mat);
const blobT=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(0,0,0,.85)');g.addColorStop(.55,'rgba(0,0,0,.6)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
const glowT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.35,'#777');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
function contact(s){const m=new THREE.Mesh(new THREE.PlaneGeometry(s*2,s*2),new THREE.MeshBasicMaterial({map:blobT,transparent:true,opacity:.55,depthWrite:false}));m.rotation.x=-PI/2;m.position.y=.006;m.renderOrder=-1;return m}
function tag(sym,name,z){const c=document.createElement('canvas');c.width=360;c.height=256;const x=c.getContext('2d');x.fillStyle='#f3efe4';x.fillRect(0,0,360,256);x.fillStyle='#0d5a5a';x.fillRect(0,0,360,14);
  x.fillStyle='#16211f';x.textAlign='center';x.direction='ltr';x.font='700 128px "IBM Plex Sans Hebrew",Arial,sans-serif';x.fillText(sym,180,142);if(z){x.font='500 40px "IBM Plex Sans Hebrew",Arial,sans-serif';x.textAlign='left';x.fillText(z,22,60)}
  x.direction='rtl';x.textAlign='center';x.font='600 58px "IBM Plex Sans Hebrew",Arial,sans-serif';x.fillText(name,180,220);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  const m=new THREE.Mesh(new RoundedBoxGeometry(.9,.64,.03,2,.012),[0,0,0,0,1,0].map(k=>new THREE.MeshStandardMaterial(k?{map:t,roughness:.8}:{color:0xe8e3d6,roughness:.8})));m.castShadow=true;m.rotation.x=-.28;m.position.y=.31;const g=new THREE.Group();g.add(m,contact(.6));return g}

// ---------- water with real ripples ----------
class Water{ // height of the surface (r) and foam (g) on a grid, sent to the glass shader as a texture
  constructor(r,h){Object.assign(this,{r,h,n:96});const n=this.n;this.u=new Float32Array(n*n);this.v=new Float32Array(n*n);this.f=new Float32Array(n*n);this.in=new Uint8Array(n*n);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++)this.in[j*n+i]=hypot(i/(n-1)*2-1,j/(n-1)*2-1)<=1?1:0;
    this.fx=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(!this.in[j*n+i]){const x=i/(n-1)*2-1,z=j/(n-1)*2-1,l=.97/hypot(x,z);this.fx.push(j*n+i,Math.round((z*l+1)/2*(n-1))*n+Math.round((x*l+1)/2*(n-1)))}
    this.d=new Uint16Array(n*n*4);this.tex=new THREE.DataTexture(this.d,n,n,THREE.RGBAFormat,THREE.HalfFloatType);this.tex.magFilter=this.tex.minFilter=THREE.LinearFilter;this.acc=0;this.step(.02)}
  at(x,z){const n=this.n,a=clamp((x/this.r+1)/2)*(n-1.001),b=clamp((z/this.r+1)/2)*(n-1.001),i=floor(a),j=floor(b),p=a-i,q=b-j,u=this.u,k=j*n+i;return lerp(lerp(u[k],u[k+1],p),lerp(u[k+n],u[k+n+1],p),q)}
  hit(x,z,rad,amp,foam=0){const n=this.n,cx=(x/this.r+1)/2*(n-1),cz=(z/this.r+1)/2*(n-1),R0=max(1.4,rad/this.r*(n-1)/2),R2=Math.ceil(R0*2.2);
    for(let j=max(0,floor(cz-R2));j<=min(n-1,cz+R2);j++)for(let i=max(0,floor(cx-R2));i<=min(n-1,cx+R2);i++){const d=hypot(i-cx,j-cz)/R0,k=j*n+i;if(this.in[k]){this.v[k]+=amp*exp(-d*d)*(1-.35*d*d);if(foam)this.f[k]=min(1.15,this.f[k]+foam*exp(-d*d*.8))}}}
  step(dt){this.acc+=dt;let did=0;const {n,u,v,f}=this,I=this.in;while(this.acc>1/90&&did<5){this.acc-=1/90;did++;
      for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){const k=j*n+i;if(!I[k])continue;const c=u[k],a=(I[k-1]?u[k-1]:c)+(I[k+1]?u[k+1]:c)+(I[k-n]?u[k-n]:c)+(I[k+n]?u[k+n]:c);v[k]=(v[k]+(a*.25-c)*.82)*.989;
        if(f[k]>.002){const m=((I[k-1]?f[k-1]:f[k])+(I[k+1]?f[k+1]:f[k])+(I[k-n]?f[k-n]:f[k])+(I[k+n]?f[k+n]:f[k]))*.25;f[k]=(f[k]+(m-f[k])*.18)*.9885}else if(f[k-1]>.05||f[k+1]>.05||f[k-n]>.05||f[k+n]>.05)f[k]=.004}
      for(let k=0;k<n*n;k++)if(I[k])u[k]=clamp(u[k]+v[k],-.2,.26)*.9988}
    if(did==5)this.acc=0;const T=S.time,H=THREE.DataUtils.toHalfFloat,r=this.r;
    for(let i=0;i<this.fx.length;i+=2){u[this.fx[i]]=u[this.fx[i+1]];f[this.fx[i]]=f[this.fx[i+1]]}
    for(let j=0,k=0;j<n;j++){const z=(j/(n-1)*2-1)*r;for(let i=0;i<n;i++,k++){const x=(i/(n-1)*2-1)*r;this.d[k*4]=H(u[k]+.0022*sin(x*5+T*1.7)*cos(z*4.3-T*1.3)+.0012*sin(x*9-z*7+T*2.3));this.d[k*4+1]=H(f[k])}}
    this.tex.needsUpdate=true}
}

// ---------- flame ----------
function flame(){const u={t:{value:0},a:{value:0},c:{value:new THREE.Color()},nt:{value:NT},s:{value:1}};
  const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1).translate(0,.5,0),new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,premultipliedAlpha:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,side:THREE.DoubleSide,
    vertexShader:'varying vec2 u;uniform float s;void main(){u=uv;vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;m.xyz+=vec3(1.,0.,0.)*position.x*s*.95+up*position.y*s*1.7;gl_Position=projectionMatrix*m;}',
    fragmentShader:`varying vec2 u;uniform float t,a;uniform vec3 c;uniform sampler2D nt;void main(){vec2 p=vec2(u.x*2.-1.,u.y);float n=texture2D(nt,vec2(p.x*.28,p.y*.36-t*.62)).r,n2=texture2D(nt,vec2(p.x*.6+.4,p.y*.7-t*1.15)).r;
     p.x+=(n-.5)*1.1*p.y;float w=.8*pow(max(0.,1.-p.y),.75)*smoothstep(-.06,.16,p.y);float b=smoothstep(w,w*.15,abs(p.x)+(n2-.5)*.45*(.25+p.y));b*=smoothstep(1.,.55,p.y+(n-.5)*.5);
     vec3 k=mix(c*1.7,mix(c,vec3(1.),.45)*2.4,smoothstep(.35,.95,b)*(1.-p.y));gl_FragColor=vec4(k*b*a,b*a*.25);}`}));
  m.renderOrder=8;m.frustumCulled=false;m.u=u;m.visible=false;m.layers.set(L_FX);return m}

// ---------- a lump of metal ----------
const ICO=mergeVertices(new THREE.IcosahedronGeometry(1,22).deleteAttribute('uv').deleteAttribute('normal'));
class Lump{ // a hand-cut chunk: the space between random planes, with softened edges. cut = one clean, fresh face
  constructor(s,o={}){this.s=s;const g=this.g=ICO.clone(),d=this.d=g.attributes.position.array.slice(),n=d.length/3,[X,Y,Z]=o.dims||[1.05,.7,.85],pl=[[1,0,0,X],[-1,0,0,X],[0,1,0,Y],[0,-1,0,Y],[0,0,1,Z],[0,0,-1,Z]].map(p=>[p[0]+rnd(-.16,.16),p[1]+(p[1]?0:rnd(-.16,.16)),p[2]+rnd(-.16,.16),p[3]*rnd(.92,1.04)]);
    for(let i=0;i<(o.chips??9);i++){const v=V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize(),h=abs(v.x)*X+abs(v.y)*Y+abs(v.z)*Z;pl.push([v.x,v.y,v.z,h*rnd(.72,.9)])}
    if(o.flat)pl[3]=[0,-1,0,Y];if(o.cut)pl.push([...o.cut,1]);for(const p of pl){const l=hypot(p[0],p[1],p[2]);p[0]/=l;p[1]/=l;p[2]/=l}
    this.q=new Float32Array(n);const F=new Float32Array(n);for(let i=0;i<n;i++){let a=0,c=0;for(const p of pl){const k=max(0,(d[i*3]*p[0]+d[i*3+1]*p[1]+d[i*3+2]*p[2])/p[3]),w=k**30;a+=w;if(p[4])c=w}this.q[i]=a**(-1/30);F[i]=c/a}
    g.setAttribute('aF',new THREE.BufferAttribute(F,1));this.mat=metalMat(o.crust);this.m=new THREE.Mesh(g,this.mat);this.m.castShadow=this.m.receiveShadow=true;this.shape(0);this.size(1)}
  shape(k){this.k=k;const a=this.g.attributes.position.array,d=this.d;for(let i=0;i<this.q.length;i++){const r=lerp(this.q[i],.92,k),j=i*3;a[j]=d[j]*r;a[j+1]=d[j+1]*r*lerp(1,.86,k);a[j+2]=d[j+2]*r}this.g.attributes.position.needsUpdate=true;this.g.computeVertexNormals();this.mat.userData.u.uB.value=1-k;this.mat.userData.u.uC.value*=1-k*.1}
  size(s){this.m.scale.setScalar(this.s*s)}}

// ---------- tools ----------
function tweezers(){const g=new THREE.Group(),arms=[];for(const k of [1,-1]){const b=new THREE.BoxGeometry(.05,4.2,.2,1,30,1).translate(0,2.1,0),p=b.attributes.position;
    for(let i=0;i<p.count;i++){const y=p.getY(i)/4.2;p.setZ(i,p.getZ(i)*(.22+.78*smooth(0,.45,y))*(1-.25*smooth(.7,1,y)));p.setX(i,p.getX(i)*(.7+.3*y)+k*(.30*sin(min(1,y*1.05)*PI)*.75))}
    b.computeVertexNormals();const m=new THREE.Mesh(b,M.steel);m.castShadow=true;const a=new THREE.Group();a.position.y=4.2;m.position.y=-4.2;a.add(m);g.add(a);arms.push([a,k])}
  g.open=o=>arms.forEach(([a,k])=>a.rotation.z=k*(.035+o*.075));g.open(.35);g.rotation.z=-.42;g.rotation.x=.2;return g}
function knife(){const g=new THREE.Group(),s=new THREE.Shape();s.moveTo(-1.4,0);s.lineTo(1.05,0);s.quadraticCurveTo(1.5,.12,1.62,.42);s.lineTo(-1.4,.42);const b=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:.02,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:2}),M.steel);b.position.z=-.01;b.castShadow=true;
  const h=new THREE.Mesh(new RoundedBoxGeometry(1.7,.36,.2,4,.08),M.wood);h.position.set(-2.2,.24,0);h.castShadow=true;g.add(b,h);return g}

// ---------- floating labels ----------
const labs=new Set();
function label(html,pos,cls=''){const e=document.createElement('div');e.className='lab '+cls;e.innerHTML=html;$('labs').append(e);const o={e,p:pos.clone?pos.clone():pos,on:1,set(h){e.innerHTML=h},kill(){e.remove();labs.delete(o)}};labs.add(o);requestAnimationFrame(()=>e.classList.add('in'));return o}
const tv=V();function placeLabels(){for(const l of labs){tv.copy(l.p).project(cam);l.e.style.transform=`translate(-50%,-50%) translate(${(tv.x*.5+.5)*view.w}px,${(-tv.y*.5+.5)*view.h}px)`}}

// ---------- sound, all synthesised ----------
const snd={on:1,c:null,init(){if(this.c)return;try{const c=this.c=new (window.AudioContext||webkitAudioContext)();this.out=c.createGain();this.out.gain.value=this.on?.55:0;this.out.connect(c.destination);const b=this.b=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=random()*2-1;
    this.f=c.createGain();this.f.gain.value=0;const s=c.createBufferSource();s.buffer=b;s.loop=true;const h=c.createBiquadFilter();h.type='highpass';h.frequency.value=2600;s.connect(h).connect(this.f).connect(this.out);s.start()}catch{this.c=null}},
  n(f0,f1,d,g,type='lowpass',q=.7){const c=this.c;if(!c)return;const t=c.currentTime,s=c.createBufferSource();s.buffer=this.b;s.loop=true;const f=c.createBiquadFilter();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);const a=c.createGain();a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(f).connect(a).connect(this.out);s.start(t,rnd(1.5));s.stop(t+d)},
  o(f0,f1,d,g,type='sine',w=0){const c=this.c;if(!c)return;const t=c.currentTime+w,s=c.createOscillator();s.type=type;s.frequency.setValueAtTime(f0,t);s.frequency.exponentialRampToValueAtTime(f1,t+d);const a=c.createGain();a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(g,t+.008);a.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(a).connect(this.out);s.start(t);s.stop(t+d)},
  plop(){this.o(320,90,.16,.35);this.n(1400,400,.22,.25)},fizz(v){if(this.c)this.f.gain.setTargetAtTime(v,this.c.currentTime,.08)},
  boom(p){this.n(2400*p+600,60,.5+p*.5,.5+p*.3);this.o(130,34,.45+p*.35,.6)},pop(){this.n(3000,700,.09,.35,'bandpass')},clink(){this.o(2300,2250,.35,.08);this.o(3710,3650,.25,.05)},hiss(){this.n(5200,2600,.9,.12,'highpass')},cut(){this.n(1800,500,.4,.12,'bandpass',2)},blub(){this.o(rnd(180,300),rnd(420,600),.09,.12)},
  zip(){this.o(500,1500,.18,.07,'triangle')},ok(){this.o(660,660,.14,.1,'triangle');this.o(990,990,.24,.1,'triangle',.1)},no(){this.o(240,190,.26,.12,'triangle')}};

// ---------- vessels: glass and liquid traced ray by ray, with real refraction ----------
const RT0=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:0,depthTexture:new THREE.DepthTexture(4,4,THREE.UnsignedIntType)});
const RTM=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:0,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
const G0={sc:{value:RT0.texture},sd:{value:RT0.depthTexture},bg:{value:null},nt:{value:NT},PV:{value:new THREE.Matrix4()},nf:{value:new THREE.Vector2(.1,200)},cam:{value:V()},tm:{value:0},it:{value:[11,16,10]}};
const SKY=`vec3 sky(vec3 d){vec3 n=normalize(d);vec2 u=vec2(.25+atan(n.x,-n.z)*1.6/6.2831853,.5+clamp(asin(clamp(n.y,-1.,1.))*1.5,-1.5,1.5)/3.14159265);vec3 c=pow(textureLod(bg,u,0.).rgb,vec3(2.2));float l=max(c.r,max(c.g,c.b));return c*(.85+3.*smoothstep(.85,1.,l));}`;
const vesselMat=o=>new THREE.ShaderMaterial({uniforms:{...G0,hm:{value:o.hm||NT},org:{value:V()},A:{value:new THREE.Vector4(o.R,o.R-.055,o.H,.09)},h:{value:o.h||0},sig:{value:new THREE.Vector3(...(o.sig||[0,0,0]))},
   fp:{value:V(0,-9,0)},fc:{value:V()},gc:{value:new THREE.Color(o.gas||0)},gd:{value:0},gf:{value:1},wd:{value:0},mk:{value:o.marks?1:0},ob:{value:o.solid===false?0:1}},
  depthWrite:false,transparent:true,blending:THREE.NoBlending,
  vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`varying vec3 vW;uniform sampler2D sc,sd,bg,nt,hm;uniform mat4 PV;uniform vec2 nf;uniform vec3 cam,org,sig,fp,fc,gc;uniform vec4 A;uniform float h,gd,gf,wd,mk,ob,tm;uniform ivec3 it;
float R,r,H,Y;
${SKY}
vec4 HM(vec2 p){return textureLod(hm,p/r*.5+.5,0.);}
float hg(vec2 p){return h>0.?HM(p).r:-1.;}
vec3 pj(vec3 p){vec4 c=PV*vec4(p+org,1.);return vec3(c.xy/c.w*.5+.5,c.w);}
float ld(vec2 u){float d=textureLod(sd,u,0.).r;return nf.x*nf.y/(nf.y-(nf.y-nf.x)*d);}
float med(vec3 p){float q=length(p.xz);if(q>R||p.y<0.||p.y>H)return 1.;if(q>r||p.y<Y)return 1.5;return h>0.&&p.y<h+hg(p.xz)?1.333:1.;}
vec3 glow(vec3 o,vec3 d){if(fp.y<-5.)return vec3(0.);vec3 a=fp+vec3(0.,.28,0.)-o;float t=max(dot(a,d),0.);vec3 q=o+d*t-fp-vec3(0.,.28,0.);q.y*=.5;return fc*exp(-dot(q,q)*26.);}
vec3 world(vec3 o,vec3 d){
  if(d.y<-.002){vec3 P=o+d*(max(o.y,0.)/-d.y);vec3 W=P+org;if(abs(W.x)<9.5&&W.z>-4.5&&W.z<12.5){vec3 q=pj(P);vec3 c=textureLod(sc,clamp(q.xy,.004,.996),0.).rgb;
     if(h>0.&&length(P.xz)<R){vec2 s=P.xz+vec2(-.42,.47)*.7*h;float e=r*.045;float l=(hg(s+vec2(e,0.))+hg(s-vec2(e,0.))+hg(s+vec2(0.,e))+hg(s-vec2(0.,e))-4.*hg(s))/(e*e);c*=clamp(1./max(.22,1.+.3*h*l),.45,3.2);}
     return c;}}
  return sky(d)+glow(o,d);}
bool solid(vec3 a,vec3 b,out vec3 c){if(ob<.5)return false;vec3 d=b-a;float L=length(d),s=1./16.;for(int i=0;i<it.y;i++){float f=(float(i)+.5)*s;vec3 q=pj(a+d*f);if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)continue;float dz=q.z-ld(q.xy);if(dz>0.&&dz<L*s*1.7+.12){float lo=f-s,hi=f;for(int k=0;k<5;k++){float m=(lo+hi)*.5;vec3 w=pj(a+d*m);if(w.z-ld(w.xy)>0.)hi=m;else lo=m;}vec3 w=pj(a+d*hi);if(abs(w.z-ld(w.xy))<.14){c=textureLod(sc,w.xy,0.).rgb;return true;}}}return false;}
float NN(vec3 q){return textureLod(nt,q.xz*.19+vec2(q.y*.13,-tm*.02),0.).r*.55+textureLod(nt,vec2(q.x*.8+q.z*.6,q.y-tm*.11)*.33,0.).r*.35+textureLod(nt,vec2(q.x-q.z,q.y*1.3-tm*.2)*.9,0.).r*.2;}
void gas(vec3 a,vec3 b,inout vec3 T,inout vec3 C){if(gd+wd<.004)return;vec3 d=b-a;float L=length(d)/10.;for(int i=0;i<it.z;i++){vec3 q=a+d*(float(i)+.5)/10.;float y=(q.y-Y)/(H-Y),n=NN(q);float k=smoothstep(gf+.14,gf-.2,y+(n-.5)*.4)*(.3+1.4*n);float ga=gd*k,wa=wd*k;float al=1.-exp(-(ga+wa)*L);vec3 c=(gc*ga+vec3(.62,.61,.58)*wa)/max(ga+wa,1e-4);C+=T*al*c*(.42+.6*y+.5*(n-.5)-.25*q.x);T*=1.-al;}}
void main(){R=A.x;r=A.y;H=A.z;Y=A.w;
  vec3 p=cam-org,d=normalize(vW-cam),T=vec3(1.),C=vec3(0.);bool done=false;int ev=0;
  for(int i=0;i<it.x;i++){
    ev=i;float na=med(p+d*.003),t=1e9;vec3 N=vec3(0.,1.,0.);int k=0;
    float a=dot(d.xz,d.xz),b=dot(p.xz,d.xz),pp=dot(p.xz,p.xz);
    if(a>1e-7){for(int j=0;j<2;j++){float rr=j==0?R:r,D=b*b-a*(pp-rr*rr);if(D>0.){D=sqrt(D);for(int m=0;m<2;m++){float s=(-b+(m==0?-D:D))/a;float y=p.y+d.y*s;if(s>.0015&&s<t&&y>(j==0?0.:Y)&&y<H){t=s;k=j+1;}}}}}
    for(int j=0;j<3;j++){float y=j==0?0.:j==1?Y:H,s=(y-p.y)/d.y;if(s>.0015&&s<t){float q=length(p.xz+d.xz*s);if(j==0?q<R:j==1?q<r:(q>r&&q<R)){t=s;k=3;}}}
    if(h>0.){float s=(h-p.y)/d.y;for(int m=0;m<3;m++){vec2 g=p.xz+d.xz*s;if(length(g)<r*1.05)s=(h+hg(g)-p.y)/d.y;}if(s>.0025&&s<t&&length(p.xz+d.xz*s)<r){t=s;k=4;}}
    if(k==0){break;}
    vec3 x=p+d*t;float qx=length(x.xz);
    if(k==1){N=vec3(x.xz/R,0.).xzy;N=normalize(mix(N,vec3(0.,-1.,0.),.45*smoothstep(.10,0.,x.y)));}else if(k==2){N=vec3(x.xz/r,0.).xzy;N=normalize(mix(N,vec3(0.,-1.,0.),.35*smoothstep(Y+.08,Y,x.y)));}
    else if(k==4){float e=r*.022;vec2 g=vec2(hg(x.xz+vec2(e,0.))-hg(x.xz-vec2(e,0.)),hg(x.xz+vec2(0.,e))-hg(x.xz-vec2(0.,e)))/(2.*e);float ed=smoothstep(r-.09,r,qx);g-=x.xz/r*ed*ed*-.9;N=normalize(vec3(-g.x,1.,-g.y));}
    // what lies between here and the next surface
    vec3 s0=p;if(i==0){if(p.y>H&&qx<r+.01&&x.y>=Y-.001&&(k==2||k==4||k==3))s0=p+d*((H-p.y)/d.y);else s0=x;}
    if(na<1.4&&distance(s0,x)>.01){vec3 c;if(solid(s0,x,c)){if(na>1.1)T*=exp(-sig*distance(s0,x)*.6);else gas(s0,x,T,C);C+=T*c;done=true;break;}if(na<1.1){gas(s0,x,T,C);C+=T*glow(s0,d)*.0;}}
    if(na>1.1&&na<1.4){T*=exp(-sig*t);C+=T*vec3(.0025,.0065,.0065)*min(t,2.)*step(sig.y,.2);}else if(na>1.4)T*=exp(-vec3(.20,.05,.10)*t);
    if(k==1&&mk>.5&&d.x*x.x+d.z*x.z<0.){float an=atan(x.x,x.z)-.42,v=(x.y-.32)/.115;float f=abs(fract(v)-.5);float big=step(mod(floor(v),5.),.5);float ln=smoothstep(.5-.07,.5-.03,f)*0.+smoothstep(.10,.05,f)*step(0.,an)*step(an,big>.5?.2:.11)*step(0.,v)*step(v,10.);C+=T*ln*vec3(.5,.49,.46);T*=1.-ln*.8;}
    if(k==4){vec4 m=HM(x.xz);if(m.g>.01){float n=textureLod(nt,x.xz*1.9+tm*.03,0.).r*.45+textureLod(nt,x.xz*3.7-tm*.05,0.).r*.55;float f=smoothstep(.34,.86,m.g*.8+(n-.5)*1.05)*min(1.,m.g*3.);C+=T*f*vec3(.56,.57,.56)*(.62+.6*n);T*=1.-f*.93;}}
    float nb=med(x+d*.004);if(abs(na-nb)<.01){p=x+d*.0016;continue;}
    if(dot(d,N)>0.)N=-N;float ci=-dot(d,N),e=na/nb,k2=1.-e*e*(1.-ci*ci);
    if(k2<=0.){d=reflect(d,N);p=x;continue;}
    float ct=sqrt(k2),rs=(na*ci-nb*ct)/(na*ci+nb*ct),rp=(nb*ci-na*ct)/(nb*ci+na*ct),F=.5*(rs*rs+rp*rp);
    if(i<5&&F>.004){vec3 rd=reflect(d,N);C+=T*F*min(world(x,rd)+(k==4?glow(x,rd)*3.:vec3(0.)),vec3(2.6));}
    T*=1.-F;d=normalize(e*d+(e*ci-ct)*N);p=x;
    if(max(T.r,max(T.g,T.b))<.01){done=true;break;}
  }
  if(!done)C+=T*min(world(p,d),vec3(ev>6?.6:ev>4?2.:30.));
  gl_FragColor=vec4(C,1.);}`});
function Vessel(o){const g=new THREE.Group(),{R,H,h}=o,mat=vesselMat(o);
  const m=new THREE.Mesh(new THREE.CylinderGeometry(R,R,H-.001,96).translate(0,H/2,0),mat);m.layers.set(L_GLASS);m.renderOrder=1;g.add(m);g.u=mat.uniforms;m.onBeforeRender=()=>{mat.uniforms.org.value.setFromMatrixPosition(g.matrixWorld)};
  const lip=new THREE.Mesh(new THREE.TorusGeometry(R-.012,.036,14,110),M.glass);lip.rotation.x=PI/2;lip.position.y=H;lip.layers.set(L_FX);lip.renderOrder=3;g.add(lip);
  const s=lathe([[R-.1,.01],[R,.1],[R,H]],M.glass);s.layers.set(L_MIR);g.add(s);
  if(h){const w=new THREE.Mesh(new THREE.CylinderGeometry(R-.06,R-.06,h-.1,48).translate(0,h/2+.05,0),new THREE.MeshBasicMaterial({color:new THREE.Color(exp(-o.sig[0]*2)*.12,exp(-o.sig[1]*2)*.14,exp(-o.sig[2]*2)*.14),transparent:true,opacity:.6}));w.layers.set(L_MIR);g.add(w)}
  g.kind=o.kind;return g}

// ---------- the bench top: scratched resin, mirror reflection, light that passed through the glass ----------
const benchU={mir:{value:RTM.texture},MM:{value:new THREE.Matrix4()},top:{value:null},ca:{value:null},vs:{value:[V(0,0,-1),V(0,0,-1),V(0,0,-1)]}};
const bench=new THREE.Mesh(new RoundedBoxGeometry(19,.5,17,4,.08),new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0}));
bench.position.set(0,-.25,4);bench.receiveShadow=true;scene.add(bench);
bench.material.onBeforeCompile=s=>{Object.assign(s.uniforms,benchU);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>','#include <begin_vertex>\nvB=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vB;uniform sampler2D mir,top,ca;uniform mat4 MM;uniform vec3 vs[3];')
   .replace('#include <map_fragment>',`vec4 tp=texture2D(top,vB.xz/6.5);vec4 t2=texture2D(top,vB.zx/2.3+.37);float al=tp.r*.7+t2.r*.3;diffuseColor.rgb=vec3(.052,.060,.064)*pow(al*2.,2.2);`)
   .replace('#include <opaque_fragment>',`vec3 cm=vec3(1.);for(int i=0;i<3;i++)if(vs[i].z>=0.){vec2 q=(vB.xz-vs[i].xy)/8.+.5;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)cm*=texture2D(ca,vec2((q.x+vs[i].z)/3.,1.-q.y)).rgb*1.7;}
     outgoingLight=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)*pow(cm,vec3(1.25));
     vec3 vd=normalize(cameraPosition-vB);float ro=clamp(tp.g*.75+t2.g*.25,0.,1.);vec4 q=MM*vec4(vB,1.);vec2 uv=q.xy/q.w+(vec2(tp.g,t2.g)-.42)*.012;
     float F=.04+.96*pow(1.-clamp(vd.y,0.,1.),5.);float lod=1.2+ro*4.2;vec3 rf=(textureLod(mir,uv,lod).rgb*.6+textureLod(mir,uv,lod+1.3).rgb*.4);
     outgoingLight+=min(rf,vec3(3.))*F*(1.12-ro)*.95*step(.5,vNormal.y*0.+1.);
     #include <opaque_fragment>`)};
const mcam=new THREE.PerspectiveCamera();mcam.layers.enable(L_FX);mcam.layers.enable(L_MIR);
function preRender(){
  scene.updateMatrixWorld();cam.updateMatrixWorld();G0.PV.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);G0.cam.value.copy(cam.position);G0.tm.value=S.time;
  // mirrored view for the bench
  const p=cam.position,f=V(0,0,-1).applyQuaternion(cam.quaternion);mcam.position.set(p.x,-p.y,p.z);mcam.up.set(0,-1,0).applyAxisAngle(V(0,1,0),0);const u=V(0,1,0).applyQuaternion(cam.quaternion);mcam.up.set(u.x,-u.y,u.z).multiplyScalar(-1);
  mcam.lookAt(p.x+f.x,-(p.y+f.y),p.z+f.z);mcam.updateMatrixWorld();mcam.projectionMatrix.copy(cam.projectionMatrix);mcam.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
  benchU.MM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse);
  const tm=R.toneMapping;R.toneMapping=THREE.NoToneMapping;bench.visible=false;R.setRenderTarget(RTM);R.clear();R.render(scene,mcam);bench.visible=true;
  cam.layers.set(L_ALL);R.setRenderTarget(RT0);R.clear();R.render(scene,cam);cam.layers.enable(L_FX);cam.layers.enable(L_GLASS);R.setRenderTarget(null);R.toneMapping=tm}

// ---------- the elements ----------
const EL={
 Li:{n:'ליתיום',z:3,r:2,c:1,life:11,sp:.55,fz:60,fl:0,end:0},
 Na:{n:'נתרן',z:11,r:3,c:1,life:6.5,sp:1.5,fz:130,fl:0,end:.32},
 K:{n:'אשלגן',z:19,r:4,c:1,life:4.2,sp:2.1,fz:170,fl:.8,fc:[.75,.28,1],end:.5},
 Rb:{n:'רובידיום',z:37,r:5,c:1,life:1.35,sp:2.4,fz:240,fl:1.15,fc:[1,.22,.45],end:.8},
 Cs:{n:'צזיום',z:55,r:6,c:1,life:.16,sp:0,fz:300,fl:1.3,fc:[.4,.45,1],end:1.25},
 Mg:{n:'מגנזיום',z:12,r:3,c:2},Ca:{n:'סידן',z:20,r:4,c:2},Al:{n:'אלומיניום',z:13,r:3,c:3},
 F:{n:'פלואור',z:9,r:2,c:7,gas:0xe6d85a,den:.55},Cl:{n:'כלור',z:17,r:3,c:7,gas:0x8fa036,den:.9},Br:{n:'ברום',z:35,r:4,c:7,gas:0x7d2a0c,den:1.15},I:{n:'יוד',z:53,r:5,c:7,gas:0x5e2c80,den:1.0},
 He:{n:'הליום',z:2,r:1,c:8},Ne:{n:'ניאון',z:10,r:2,c:8},Ar:{n:'ארגון',z:18,r:3,c:8},Kr:{n:'קריפטון',z:36,r:4,c:8}};
const noble=e=>EL[e].c==8;
const tint=(c,a)=>new THREE.Color(c).lerp(new THREE.Color(1,1,1),a);

// ---------- effects used by several experiments ----------
function splash(p,pw,n=60){for(let i=0;i<n;i++){const a=rnd(6.28),s=rnd(.4,1.7)*pw;P.drop.add({p:V(p.x+cos(a)*.12*pw,p.y+.02,p.z+sin(a)*.12*pw),v:V(cos(a)*s,rnd(1.2,4.4)*sqrt(pw),sin(a)*s),s:rnd(.012,.034),L:rnd(.5,1.1),g:9,a:.75,c:0xd9f3f2})}}
function sparks(p,n,pw,c=0xffb14a){for(let i=0;i<n;i++){const a=rnd(6.28),u=rnd(.15,1),s=rnd(1.5,6)*pw;P.spark.add({p,v:V(cos(a)*s*sqrt(1-u*u),u*s,sin(a)*s*sqrt(1-u*u)),s:rnd(.018,.05),L:rnd(.35,1.1),g:6,k:1.1,c,i:rnd(4,11),fi:.01})}}
function boom(p,pw,c=0xffc890){flash(p,c,48*pw);S.shake=max(S.shake,.13*pw);snd.boom(pw);sparks(p,floor(170*pw),pw);splash(p,1.15*pw,floor(230*pw));
  P.spark.add({p:V(p.x,p.y+.1,p.z),v:V(0,.001,0),s:.4*pw,s1:1.35*pw,L:.17,c,i:5,fi:.01});
  for(let i=0;i<26*pw;i++){const a=rnd(6.28),s=rnd(.3,2.2)*pw;P.smoke.add({p:V(p.x,p.y+.15,p.z),v:V(cos(a)*s,rnd(.6,2.8)*pw,sin(a)*s),s:.2*pw,s1:rnd(.7,1.3)*pw,L:rnd(1.4,3.2),k:1.9,a:.2,c:0xc9c8c5})}}

// a beaker of water with an alkali metal above it, or a tube that blows a noble gas in
class Tank{
  constructor(G,el,x=0,r=1.25,h=1.75){Object.assign(this,{el,E:EL[el],r,t:0,go:0,x});const g=this.g=new THREE.Group();g.position.x=x;G.add(g);
    this.lv=h*.68;this.w=new Water(r-.055,this.lv);const v=this.v=Vessel({R:r,H:h,h:this.lv,hm:this.w.tex,sig:[.13,.03,.02],marks:1});g.add(v);onBench(x,0,r<1.2?1:0);
    const t=tag(el,this.E.n,this.E.z);t.position.set(r<1.2?0:-r-.75,0,r<1.2?r+.6:.75);t.rotation.y=r<1.2?0:.25;g.add(t);
    if(noble(el)){const c=new THREE.CatmullRomCurve3([V(.35,.32,0),V(.36,.6,0),V(.5,2.3,-.05),V(.85,3.6,-.1),V(1.6,5.6,-.2)]);const tu=new THREE.Mesh(new THREE.TubeGeometry(c,60,.07,20),M.tube);g.add(tu)}
    else{this.L=new Lump(r*.2);this.tw=tweezers();this.tw.position.set(0,2.75,0);this.L.m.position.set(0,2.7,0);g.add(this.tw,this.L.m);this.fl=flame();if(this.E.fc)this.fl.u.c.value.setRGB(...this.E.fc);g.add(this.fl);this.p=V(0,2.7,0);this.vv=V();this.dir=rnd(6.28)}}
  wp(v){return V(v.x+this.x,v.y,v.z)}
  drop(){this.go=1;this.t=0;if(this.tw)snd.clink()}
  step(dt){this.w.step(dt);this.t+=dt;const E=this.E,w=this.w;
    if(!this.go)return;
    if(noble(this.el)){this.b=(this.b||0)+dt*(this.t<6?20:this.t<10?8:0);while(this.b>1){this.b--;const s=rnd(.022,.085),W=this;if(random()<.35)snd.blub();
        P.bub.add({p:this.wp(V(.35+rnd(-.04,.04),.3,rnd(-.04,.04))),v:V(rnd(-.15,.15),.3,rnd(-.15,.15)),s,s1:s*1.12,L:6,a:.95,c:0xeafcff,w:0,f(p,dt){p.vy=min(p.vy+3*dt,1.15+s*2);p.vx+=(sin(p.t*9+p.sd*9)*.9-(p.x-W.x)*.3)*dt;p.vz+=(cos(p.t*8+p.sd*7)*.9-p.z*.3)*dt;if(p.y>w.h+w.at(p.x-W.x,p.z)-.02){p.dead=1;w.hit(p.x-W.x,p.z,s*1.3,.12*s/.07,.12);for(let i=0;i<4;i++)P.drop.add({p:{x:p.x,y:p.y+.03,z:p.z},v:V(rnd(-.4,.4),rnd(.6,1.5),rnd(-.4,.4)),s:rnd(.005,.011),L:.35,g:8,a:.7,c:0xd9f3f2})}}})}return}
    // tweezers open and pull away
    const tw=this.tw;tw.open(lerp(.35,1.6,smooth(0,.12,this.t)));tw.position.y=2.75+4.2*smooth(.25,1.1,this.t);tw.position.x=1.6*smooth(.25,1.1,this.t);
    if(this.lab){this.lab.p.lerp(this.wp(V(this.p.x+.1,w.h+(E.fl?1.65:1.15),this.p.z)),1-exp(-dt*2.5));if(this.done&&(this.dt2=(this.dt2||0)+dt)>2.6){this.lab.kill();this.lab=null}}
    if(this.t<.1)return;const p=this.p,L=this.L;
    if(!this.wet){this.vv.y-=9*dt;p.y+=this.vv.y*dt;L.m.rotation.z+=dt*1.4;L.m.rotation.x+=dt*.8;if(p.y<w.h+.04){this.wet=1;this.q=0;snd.plop();splash(this.wp(V(0,w.h,0)),.62,70);w.hit(0,0,.3,-.13,.25);this.vv.set(rnd(-.6,.6),0,rnd(-.4,.4));this.by=-.16}L.m.position.copy(p);return}
    this.q+=dt;const u=clamp(this.q/E.life);this.by*=exp(-dt*3);if(this.done)return;
    const act=smooth(0,.35,this.q)*(1-.35*u),R0=this.r-.34;this.dir+=rnd(-1,1)*dt*14;
    this.vv.x+=cos(this.dir)*E.sp*4.5*dt*act;this.vv.z+=sin(this.dir)*E.sp*4.5*dt*act;const d=hypot(p.x,p.z);if(d>R0){const nx=p.x/d,nz=p.z/d,vn=this.vv.x*nx+this.vv.z*nz;if(vn>0){this.vv.x-=1.8*vn*nx;this.vv.z-=1.8*vn*nz}p.x=nx*R0;p.z=nz*R0;this.dir=atan2(-nz,-nx)+rnd(-.8,.8)}
    const k=exp(-dt*1.6);this.vv.x*=k;this.vv.z*=k;p.x+=this.vv.x*dt;p.z+=this.vv.z*dt;const sz=1-.82*u**1.4,s=L.s*sz;
    p.y=w.h+w.at(p.x,p.z)+s*.26+this.by*cos(this.q*9);if(E.sp>1&&L.k<1)L.shape(min(1,L.k+dt*1.3));L.size(sz);L.m.position.copy(p);L.m.rotation.set(sin(this.q*5)*.12,L.m.rotation.y+dt*E.sp*1.6,cos(this.q*4)*.12);
    w.hit(p.x,p.z,s*1.25,rnd(-1,.75)*.02*(.5+E.sp)*act);w.hit(p.x+rnd(-s,s),p.z+rnd(-s,s),s*rnd(.9,1.7),rnd(-1,1)*.012*(1+E.sp)*act,dt*(1.5+2.2*E.sp)*act);const W=this.wp(p),WY=w.h+w.at(p.x,p.z);
    this.b=(this.b||0)+E.fz*act*dt*S.q;while(this.b>1){this.b--;const a=rnd(6.28),c=cos(a),z=sin(a),rr=s*rnd(.85,1.35);
      if(random()<.8)P.drop.add({p:{x:W.x+c*rr,y:WY+.02,z:W.z+z*rr},v:V(c*rnd(.2,.9),rnd(.6,1.5+E.sp*.7),z*rnd(.2,.9)),s:rnd(.003,.011),L:rnd(.3,.6),g:8,a:.85,c:0xf0fbfa});
      if(random()<.5)P.bub.add({p:{x:W.x+c*rr*.9,y:WY-rnd(.02,.16),z:W.z+z*rr*.9},v:V(c*.35,.3,z*.35),s:rnd(.006,.02),L:rnd(.25,.6),a:.9,c:0xffffff,k:1});
      if(random()<.2)P.smoke.add({p:{x:W.x+c*rr*.5,y:WY+.08,z:W.z+z*rr*.5},v:V(rnd(-.18,.18),rnd(.35,.95),rnd(-.18,.18)),s:.06,s1:rnd(.3,.75),L:rnd(1.1,2.6),k:.6,a:.075,c:0xdfe5e5})}
    if(S.lab&&!this.lab&&this.q>.45&&!this.done)this.lab=label('<b dir="ltr">H₂</b> מימן',this.wp(V(p.x+.1,w.h+(E.fl?1.65:1.15),p.z)),'ptr');
    const f=this.fl;if(E.fl){const a=smooth(.12,.4,this.q)*(1-smooth(.95,1,u));f.visible=a>0;f.u.a.value=a;f.u.t.value=S.time;f.u.s.value=E.fl*(.55+.45*sz)*(1+.12*sin(S.time*23));f.position.set(p.x,p.y-.02,p.z);const fv=this.v.u;if(a>0){hot.position.set(W.x,W.y+.5,W.z);hot.color.setRGB(...E.fc);hotV=max(hotV,6.5*E.fl*a*(.8+.3*sin(S.time*31)));fv.fp.value.copy(f.position);fv.fc.value.set(...E.fc).addScalar(.35).multiplyScalar(1.5*a)}else fv.fp.value.y=-9;L.mat.userData.u.uH.value=a*.5;if(random()<dt*22*a)sparks(W,2,.35)}
    else if(E.end){L.mat.userData.u.uH.value=.012*act;if(random()<dt*3)sparks(W,2,.3)}
    S.fz=max(S.fz,(.03+.05*E.sp)*act);
    if(u>=1){this.done=1;L.m.visible=f.visible=false;this.v.u.fp.value.y=-9;
      if(E.end>.7){boom(W,E.end,E.fl?new THREE.Color(...E.fc).lerp(new THREE.Color(1,.85,.6),.55).getHex():0xffd0a0);w.hit(p.x,p.z,.5,-.32*E.end,.9);for(let i=0;i<7;i++)w.hit(rnd(-.8,.8),rnd(-.8,.8),.25,-.12*E.end,.4)}
      else if(E.end){snd.pop();flash(W,0xffc890,30*E.end);sparks(W,floor(90*E.end),E.end*1.3);splash(W,E.end*1.4,60);w.hit(p.x,p.z,.3,-.16,.5)}}
  }
}

// ---------- atoms, drawn in the panel: an electron really moves from one to the other ----------
class AtomView{
  constructor(m,x,ok){Object.assign(this,{m,x,ok,t:0,a:rnd(6)});this.k=EL[m].c;this.N=ok?this.k:1;const c=this.c=$('ac');c.hidden=false;this.w=c.clientWidth||340;this.h=this.N==3?214:150;const p=min(2,devicePixelRatio||1);c.style.height=this.h+'px';c.width=this.w*p;c.height=this.h*p;this.g=c.getContext('2d');this.p=p;
    const w=this.w,s=this.s=min(1.12,w/330);this.M=this.N==1?[w*.72,64]:this.N==2?[w/2,64]:[w/2,40];this.B=this.N==1?[[w*.28,64]]:this.N==2?[[w*.16,64],[w*.84,64]]:[[w*.17,146],[w*.5,146],[w*.83,146]];this.snd=0}
  R(e,i){const E=EL[e],o=(34+E.r*3.2)*(this.N==3?.86:1)*this.s;return 13*this.s+(o-13*this.s)*i/E.r}
  slot(e,c,i,n){const a=this.a*(e==this.m?1:-1)+i/n*2*PI,r=this.R(e,EL[e].r);return [c[0]+cos(a)*r,c[1]+sin(a)*r]}
  atom(e,c,el,n,ion,cap){const g=this.g,E=EL[e],met=E.c<4;for(let i=1;i<=E.r;i++){const last=i==E.r;if(last&&met&&!el.length)break;g.beginPath();g.arc(c[0],c[1],this.R(e,i),0,7);g.strokeStyle=last?'#d9f1ee':'#50787b';g.lineWidth=last?1.6:1;g.stroke()}
    g.beginPath();g.arc(c[0],c[1],15*this.s,0,7);g.fillStyle=ion>0?'#ffd2c6':ion<0?'#c6e6ff':met?'#b4492f':'#24719e';g.fill();g.fillStyle=ion?(ion>0?'#7a1505':'#07406b'):'#fff';g.textAlign='center';g.textBaseline='middle';g.direction='ltr';g.font=`700 ${15*this.s}px "IBM Plex Sans Hebrew",Arial`;g.fillText(e,c[0],c[1]+1);
    if(ion){const s=(abs(ion)>1?abs(ion):'')+(ion>0?'+':'−');g.font=`700 ${15*this.s}px "IBM Plex Sans Hebrew",Arial`;g.lineWidth=4;g.strokeStyle='#0c1a1c';g.strokeText(s,c[0]+17*this.s,c[1]-15*this.s);g.fillStyle=ion>0?'#ff9b84':'#8fd0ff';g.fillText(s,c[0]+17*this.s,c[1]-15*this.s)}
    for(const i of el)this.dot(...this.slot(e,c,i,n));if(cap){g.direction='rtl';g.font=`600 14px "IBM Plex Sans Hebrew",Arial`;g.fillStyle='#d5e4e1';g.fillText(cap,c[0],c[1]+this.R(e,E.r)+16)}}
  dot(x,y){const g=this.g,h=g.createRadialGradient(x,y,0,x,y,9);h.addColorStop(0,'#ffd873');h.addColorStop(.35,'#ffc845aa');h.addColorStop(1,'#ffc84500');g.fillStyle=h;g.fillRect(x-9,y-9,18,18);g.beginPath();g.arc(x,y,3.4,0,7);g.fillStyle='#fff0bf';g.fill()}
  step(dt){this.t+=dt;this.a+=dt*.3;const g=this.g,{m,x,ok,k,N}=this;g.setTransform(this.p,0,0,this.p,0,0);g.clearRect(0,0,this.w,this.h);const nm=max(k,1),mine=[],got=Array(N).fill(0);let given=0,full=0;const fly=[];
    for(let i=0;i<k;i++){const j=k-1-i;const u=i<N?(this.t-.7-i*.6)/.85:-1;if(u<=0)mine.push(j);else if(ok&&u>=1){given++;got[i]=1}else if(!ok&&u>=1.9)mine.push(j),full=1;else{fly.push([j,i,u]);if(this.snd<=i){this.snd=i+1;snd.zip()}}if(!ok&&u>.95)full=1}
    if(given>(this.gv||0)){this.gv=given;snd.o(880,880,.12,.07,'triangle')}
    this.atom(m,this.M,mine,nm,given,given==N&&ok&&N<3?'נותן':'');this.B.forEach((b,i)=>{const e=[];const c=EL[x].c;for(let q=0;q<c;q++)e.push(q);if(got[i])e.push(7);this.atom(x,b,e,8,got[i]?-1:0,got[i]?'מקבל':full?'הרמה מלאה':'')});
    for(const [j,i,u] of fly){const A=this.slot(m,this.M,j,nm),B=ok?this.slot(x,this.B[i],7,8):this.slot(x,this.B[i],0,8);const v=ok?smooth(0,1,u):u<1?smooth(0,1,u)*.62:.62*(1-smooth(1,1.9,u));this.dot(lerp(A[0],B[0],v),lerp(A[1],B[1],v)-sin(v*PI)*16)}}
}

// ---------- experiments ----------
const onBench=(x,z,k)=>{const v=benchU.vs.value.find(v=>v.z<0);v&&v.set(x,z,k)};
class Exp{constructor(){benchU.vs.value.forEach(v=>v.z=-1);this.G=new THREE.Group();scene.add(this.G);this.t=0;this.rt=0;this.run=0;this.ev=[];this.view={y:1.15,w:2.2,h:1.75,d:0}}
  at(t,f){this.ev.push([t,f])}
  start(){this.run=1;this.rt=0;this.go?.()}
  tick(dt){this.t+=dt;if(this.run){this.rt+=dt;for(const e of this.ev)if(!e[2]&&this.rt>=e[0]){e[2]=1;e[1]()}}this.step?.(dt)}
  kill(){scene.remove(this.G);this.G.traverse(o=>o.geometry&&o.geometry!==ICO&&o.geometry.dispose())}}

class WaterX extends Exp{constructor(e){super();this.T=new Tank(this.G,e);this.view={y:1.4,w:2.75,h:2.05};this.vt=noble(e)?1.1:EL[e].end>1?1.3:1.5}go(){this.T.drop()}step(dt){this.T.step(dt)}}

class OrderX extends Exp{constructor(a){super();this.T=a.map((e,i)=>new Tank(this.G,e,(i-1)*2.35,.98,1.5));this.view={y:1.3,w:3.75,h:2.0};this.vt=1.6}go(){this.T.forEach(t=>t.drop())}step(dt){this.T.forEach(t=>t.step(dt))}}

// what is in the jar? the cover lifts, then the lid
class JarX extends Exp{constructor(e){super();this.e=e;const E=EL[e],G=this.G;this.view={y:1.2,w:2.6,h:1.9};this.vt=1.15;const r=.9,h=1.78,br=e=='Br';
    if(br)this.w=new Water(r-.055,.52);const v=this.v=Vessel({R:r,H:h,h:br?.52:0,hm:br?this.w.tex:null,sig:[.55,6,10],gas:E.gas,solid:e=='I'});G.add(v);onBench(0,0,2);this.den=E.gas?br?.55:e=='I'?.13:E.den*.8:0;v.u.gd.value=this.den;
    const lid=this.lid=new THREE.Group();const d=lathe([[0,.02],[r+.05,.02],[r+.06,.05],[r+.04,.09],[0,.1]],M.glass);const k=lathe([[0,.08],[.1,.1],[.07,.2],[.16,.3],[.12,.4],[0,.42]],M.glass);for(const q of [d,k]){q.renderOrder=9;q.layers.set(L_FX)}lid.add(d,k);lid.position.y=h;G.add(lid);
    this.cov=lathe([[r+.16,.01],[r+.16,h+.16],[r+.05,h+.3],[.2,h+.42],[.07,h+.46],[.06,h+.55],[.15,h+.62],[.14,h+.74],[0,h+.8]],M.brush);this.cov.castShadow=true;G.add(this.cov);
    const t=tag(e,E.n,E.z);t.position.set(-1.75,0,.7);t.rotation.y=.25;G.add(t);
    if(e=='I'){const g=new THREE.OctahedronGeometry(1,0),m=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({color:0x1d1226,metalness:.7,roughness:.24,flatShading:true}),900),o=new THREE.Object3D(),c=new THREE.Color();for(let i=0;i<900;i++){const a=rnd(6.28),q=sqrt(random())*.74;o.position.set(cos(a)*q,.1+random()*.36*(1-q*q*1.5),sin(a)*q);o.rotation.set(rnd(6),rnd(6),rnd(6));const s=rnd(.018,.075);o.scale.set(s,s*.22,s*rnd(.5,1));o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.setScalar(rnd(.6,1.9)))}m.castShadow=true;G.add(m)}
    this.at(1.0,()=>{snd.clink();EL[e].gas||snd.hiss()})}
  step(dt){const t=this.rt,c=this.cov,l=this.lid,E=EL[this.e];this.w?.step(dt);if(!this.run)return;c.position.y=6.5*smooth(0,1.0,t);c.position.x=.6*smooth(.2,1,t);c.visible=t<1.1;const k=smooth(1.05,1.9,t);l.position.set(1.72*k,1.78+.5*sin(k*PI)-1.77*smooth(.45,1,k),.55*k);l.rotation.z=-.25*sin(k*PI);
    if(E.gas&&t>1.3&&t<16){this.b=(this.b||0)+dt*20*S.q*E.den;while(this.b>1){this.b--;const a=rnd(6.28);P.smoke.add({p:V(cos(a)*.72,1.72,sin(a)*.72),v:V(cos(a)*rnd(.1,.42),this.e=='F'?rnd(.2,.5):rnd(.0,.28),sin(a)*rnd(.1,.42)),s:.14,s1:rnd(.4,.85),L:rnd(1.8,3.6),g:this.e=='F'?0:.3,k:.6,a:(this.e=='I'?.035:.085)*E.den,c:E.gas})}
      this.den=lerp(this.den,E.den*(this.e=='I'?.12:.42),dt*.1);this.v.u.gd.value=this.den}}}

// metal lowered into a jar of gas; the panel shows the same thing with atoms
class SaltX extends Exp{constructor(m,x){super();Object.assign(this,{m,x});const G=this.G,E=EL[x],r=.98,h=1.82;this.view={y:1.4,w:2.65,h:2.05};this.vt=1.6;this.ok=!noble(x);
    const v=this.v=Vessel({R:r,H:h,h:0,gas:E.gas});G.add(v);onBench(0,0,2);this.den=E.gas?E.den*.75:0;v.u.gd.value=this.den;
    const a=tag(m,EL[m].n,EL[m].z),b=tag(x,E.n,E.z);a.position.set(1.8,0,.75);a.rotation.y=-.25;b.position.set(-1.8,0,.75);b.rotation.y=.25;G.add(a,b);
    const s=this.sp=new THREE.Group();const rod=new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,5,14),M.steel);rod.position.set(.31,2.6,0);const cup=lathe([[0,0],[.16,.015],[.26,.07],[.31,.16],[.32,.2],[.3,.2],[.24,.09],[.14,.04],[0,.03]],M.brush);s.add(rod,cup);this.L=new Lump(.2,{crust:.4});this.L.m.position.y=.18;s.add(this.L.m);s.traverse(o=>o.castShadow=true);s.position.y=2.3;G.add(s);
    if(this.ok){const n=this.n=2200,I=this.I=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshPhysicalMaterial({color:0xe9ecee,roughness:.22,emissive:0x40464a,emissiveIntensity:.3}),n),o=new THREE.Object3D(),c=new THREE.Color();for(let i=0;i<n;i++){const a=rnd(6.28),q=sqrt(random())*.83;o.position.set(cos(a)*q,.1+random()*.2*(1.05-q*q),sin(a)*q);o.rotation.set(rnd(.7),rnd(6),rnd(.7));o.scale.setScalar(rnd(.014,.05)*(random()<.12?1.5:1));o.updateMatrix();I.setMatrixAt(i,o.matrix);I.setColorAt(i,c.setScalar(rnd(.7,1.05)))}I.count=0;I.castShadow=I.receiveShadow=true;G.add(I);this.at(1.05,()=>this.burn())}}
  burn(){const p=V(0,.95,0);flash(p,0xffe0a0,42);snd.boom(.55);S.shake=.05;sparks(p,120,.55,0xffc04a);this.b1=1}
  step(dt){const t=this.rt,s=this.sp;if(!this.run)return;s.position.y=lerp(2.3,.75,smooth(0,.95,t))+3.6*smooth(2.4,3.1,t)*(this.ok?1:0);if(this.ok&&t>3.1)s.visible=false;
    if(t>1.6){this.av??=new AtomView(this.m,this.x,this.ok);this.av.step(dt)}
    if(this.b1){const q=t-1.05,f=this.v.u,L=this.L;L.mat.userData.u.uH.value=(1-smooth(.6,1.6,q))*2.2;L.size(1-smooth(.2,1.5,q));L.m.visible=q<1.5;if(q<1.3){hot.position.set(0,1.3,0);hot.color.set(0xffd9a0);hotV=max(hotV,17*(1-q/1.3)*(.8+.3*sin(S.time*37)));f.fp.value.set(0,.75,0);f.fc.value.set(7,4.6,2.2).multiplyScalar((1-q/1.3)*(.8+.3*sin(S.time*41)));if(random()<dt*60)sparks(V(0,1,0),3,.35,0xffc04a);S.fz=max(S.fz,.12)}else f.fp.value.y=-9;
      f.gd.value=this.den*(1-smooth(.1,1.7,q));f.wd.value=2.3*smooth(0,.5,q)*(1-.95*smooth(.9,3.6,q));this.I.count=floor(this.n*smooth(.5,2.8,q))}}}

// a fresh cut in the air, with or without oil
const haze=(p,w)=>P.smoke.add({p:V(p.x+rnd(-w,w),p.y+rnd(.5,1.1),p.z+rnd(-w,w)*.6),v:V(rnd(-.1,.1),-rnd(.25,.45),rnd(-.1,.1)),s:.12,s1:.4,L:rnd(1.4,2.2),a:.035,c:0xcfe0e8,fi:.4});
class AirX extends Exp{constructor(e){super();this.e=e;const G=this.G;this.view={y:.85,w:2.6,h:1.5};this.vt=1.4;const pl=lathe([[0,.02],[1.45,.02],[1.6,.07],[1.72,.2],[1.7,.225],[1.67,.21],[1.55,.11],[1.4,.085],[0,.08]],M.ceram,128);pl.receiveShadow=pl.castShadow=true;G.add(pl,contact(2.1));
    const C=this.C=new THREE.Group();C.rotation.y=-.72;C.position.set(-.05,0,.05);G.add(C);
    this.a=new Lump(1,{dims:[.62,.33,.42],cut:[1,0,0,.52],flat:1,chips:12,crust:.62});this.a.m.position.set(-.36,.41,0);const pv=this.pv=new THREE.Group();pv.position.set(.17,.09,0);this.b=new Lump(1,{dims:[.24,.33,.41],cut:[-1,0,0,.17],flat:1,chips:7,crust:.62});this.b.m.position.set(.18,.32,0);pv.add(this.b.m);C.add(this.a.m,pv);
    this.k=knife();this.k.rotation.y=PI/2;this.k.position.set(.16,2.6,.3);C.add(this.k);const t=tag(e,EL[e].n,EL[e].z);t.position.set(-1.75,0,1.35);t.rotation.y=.2;G.add(t)}
  step(dt){const t=this.t,k=this.k;const d=smooth(.25,.6,t)*1.85+smooth(.6,1.5,t)*.66;k.position.y=2.62-d+3.4*smooth(1.6,2.3,t);k.position.z=.55-.5*smooth(.6,1.5,t)+.06*sin(t*16)*smooth(.6,.7,t)*(1-smooth(1.4,1.5,t));k.visible=t<2.4;if(t>.62&&!this.c1){this.c1=1;snd.cut()}
    const f=smooth(1.5,2.1,t);this.pv.rotation.z=-PI/2*f;this.pv.position.x=.17+.14*f;this.pv.position.y=.09+.36*f;
    if(this.run){const u=smooth(.5,7,this.rt);this.a.mat.userData.u.uT.value=this.b.mat.userData.u.uT.value=u;if(random()<dt*7)haze(V(.4,.6,.4),.5);if(!this.l&&this.rt>.4)this.l=label('חמצן ואדי מים מהאוויר',V(.42,1.45,.3),'ptr')}}}
class OilX extends Exp{constructor(e){super();const G=this.G;this.view={y:1.0,w:2.75,h:1.55};this.vt=1.5;const mk=(x,oil)=>{const g=new THREE.Group();g.position.x=x;G.add(g);const w=oil?this.w=new Water(1.0-.055,.98):null;g.add(Vessel({R:1.0,H:1.35,h:oil?.98:0,hm:w?.tex,sig:[.10,.34,1.35]}));onBench(x,0,2);
      const b=new Lump(1,{dims:[.44,.27,.33],cut:[.25,.35,.9,.27],flat:1,chips:10,crust:.35});b.m.position.set(0,.37,0);b.m.rotation.y=.12;g.add(b.m);label(oil?'בשמן':'באוויר',V(x,-.02,1.75),'cap');return b};
    this.A=mk(-1.4,1);this.B=mk(1.4,0);const t=tag(e,EL[e].n,EL[e].z);t.position.set(0,0,1.75);G.add(t)}
  step(dt){this.w.step(dt);if(this.run){const u=smooth(.4,6.5,this.rt),b=this.B.mat.userData.u;b.uT.value=u;b.uC.value=.35+.5*u;if(random()<dt*9){haze(V(1.4,.7,0),.5);haze(V(-1.4,1.05,0),.6)}if(!this.l&&this.rt>.3)this.l=[label('חמצן ואדי מים לא עוברים',V(-1.4,1.75,0),'ptr'),label('חמצן ואדי מים מגיעים',V(1.4,1.75,0),'ptr')]}}}

// ---------- questions. every fact here is from the class PDFs unless `x` says otherwise ----------
const ion=(e,n)=>`<bdi dir="ltr">${e}<sup>${abs(n)>1?abs(n):''}${n>0?'+':'−'}</sup></bdi>`;
const N=e=>EL[e].n, HE=['אפס','אחד','שניים','שלושה'];
const Q={
 w(e){const nb=noble(e);return {mk:()=>new WaterX(e),ttl:nb?`מזרימים ${N(e)} לתוך מים. מה יקרה?`:`מפילים ${N(e)} למים. מה יקרה?`,
   o:[[!nb,'הוא צף, מגיב, ונפלט מימן'],[0,'הוא שוקע, מגיב, ונפלט מימן',nb?0:`${N(e)} צף, לא שוקע.`],[0,'הוא צף, מגיב, ונפלט חמצן',nb?0:'הגז שנפלט הוא מימן, לא חמצן.'],[nb,'שום תגובה']],
   why:nb?`${N(e)} הוא גז אציל. הרמה האחרונה שלו מלאה, אז הוא לא מגיב. ראית רק בועות של ${N(e)}.`:e=='Na'?'נתרן הוא מתכת אלקלית. כולן צפות במים, מגיבות איתם, ופולטות מימן.':e=='Li'?'ליתיום הוא מתכת אלקלית. המספר האטומי שלו הכי קטן במשפחה (3), אז התגובה הכי חלשה.':`מתכת אלקלית, מספר אטומי ${EL[e].z}. ככל שהמספר גדול יותר, התגובה חריפה יותר.`,
   x:nb||e=='Li'?'':e=='Na'?'הניצוצות':e=='Rb'||e=='Cs'?`הלהבה והצבע שלה. ובמציאות ${N(e)} כבד מהמים ומתחיל לשקוע, אבל מגיב כל כך מהר שכמעט לא רואים. בבית הספר לומדים שכולן צפות`:'הלהבה והצבע שלה'}},
 a(e){return {mk:()=>new AirX(e),ttl:`חתכו ${N(e)} בסכין, והפנים מבריק. עם מה הוא יגיב באוויר?`,o:[[1,'עם החמצן וגם עם אדי המים'],[0,'רק עם החמצן','הוא מגיב גם עם אדי המים.'],[0,'רק עם אדי המים','הוא מגיב גם עם החמצן.'],[0,'עם שום דבר']],
   why:'מתכות אלקליות מגיבות עם החמצן ועם אדי המים שבאוויר. לכן שומרים אותן בשמן או בנפט.',x:'איך נראית השכבה שנוצרת'}},
 o(e){return {mk:()=>new OilX(e),ttl:`${N(e)} בשמן ו${N(e)} באוויר. מה השמן עושה?`,o:[[1,'מפריד בינו לבין החמצן ואדי המים'],[0,'מגיב איתו לאט, במקום המים','השמן לא מגיב איתו. הוא רק מפריד.'],[0,'מקרר אותו, שלא יהפוך לנוזל','הוא מוצק בטמפרטורת החדר גם בלי שמן.'],[0,'שומר שלא יברח ממנו מימן','מימן נפלט כשהוא מגיב עם מים, וכאן אין מים.']],
   why:'בלי אוויר ובלי מים אין לו עם מי להגיב, אז הוא נשאר כמו שהוא.',x:'איך נראית השכבה שנוצרת'}},
 j(e){const k=EL[e].c==8?'n':e;return {mk:()=>new JarX(e),ttl:`מתחת למכסה יש ${N(e)}, בטמפרטורת החדר. מה תראה?`,o:[[k=='Cl','גז ירקרק'],[k=='F','גז צהבהב'],[k=='Br','נוזל אדום'],[k=='I','מוצק סגול כהה'],[k=='n','כלום. הוא חסר צבע']],
   why:{Cl:'כלור הוא גז ירקרק, רעיל, עם ריח חריף.',F:'פלואור הוא גז צהבהב, רעיל ופעיל מאוד.',Br:'ברום הוא ההלוגן הנוזלי. הוא נדיף מאוד, לכן רואים מעליו אדים.',I:'יוד הוא מוצק שהופך ישר לגז. לזה קוראים המראה.',n:`${N(e)} הוא גז אציל: גז חסר צבע וחסר ריח.`}[k],x:k=='I'?'הצבע המדויק של האדים':''}},
 s(m,g){const c=EL[m].c,nb=noble(g);return {mk:()=>new SaltX(m,g),ttl:`מכניסים ${N(m)} לכלי עם ${N(g)}. אילו יונים ייווצרו?`,ions:1,
   o:[[!nb,ion(m,c)+' עם '+ion(g,-1)],[0,ion(m,-c)+' עם '+ion(g,1),nb?0:'הפוך: המתכת נותנת אלקטרונים, אז היא הפלוס.'],[0,c>1?ion(m,1)+' עם '+ion(g,-1):ion(m,1)+' עם '+ion(g,nb?-8:-7),nb?0:c>1?`${N(m)} בטור ${c}, אז הוא נותן ${c} אלקטרונים.`:`ל${N(g)} יש 7 ברמה האחרונה. חסר לו רק 1.`],[nb,'לא ייווצרו יונים']],
   why:nb?`${N(g)} הוא גז אציל. הרמה האחרונה שלו מלאה, אז הוא לא מקבל אלקטרון ולא נוצר מלח.`:c==1?`${N(m)} בטור 1 נותן אלקטרון אחד. ${N(g)} בטור 7 מקבל אחד. יחד הם מלח.`:`${N(m)} בטור ${c} נותן ${c} אלקטרונים. כל ${N(g)} מקבל רק אחד, אז צריך ${HE[c]} כאלה.`,
   x:nb?'':m=='Na'&&g=='Cl'?'ההבזק והעשן':'ההבזק'}},
 r(a){const s=[...a].sort((p,q)=>(noble(q)-noble(p))||EL[p].z-EL[q].z);return {mk:()=>new OrderX(a),ttl:'מפילים את שלושתם למים. סדר מהתגובה הכי חלשה להכי חריפה.',ord:a,ans:s,
   why:noble(s[0])?`${N(s[0])} הוא גז אציל ולא מגיב בכלל. אצל המתכות האלקליות, מספר אטומי גדול יותר = תגובה חריפה יותר.`:`ככל שהמספר האטומי גדול יותר, התגובה חריפה יותר: ${s.map(e=>EL[e].z).join(', ')}.`,x:'הלהבות והצבעים שלהן'}}};
const mkQ=id=>{const [k,...a]=id.split('-');return {id,...(k=='r'?Q.r(a):Q[k](...a))}};
const ROUNDS=[['w-Na','s-Na-Cl','j-Br','w-Ne','a-K','r-K-Li-Na','s-Mg-Cl','o-Na','j-I','s-K-Ar','w-Cs','j-Ar'],
 ['s-K-Br','w-Li','j-F','r-Na-Ne-Cs','s-Ca-F','w-He','j-Cl','a-Na','s-Al-Br','w-Rb','s-Na-Ne','o-K'],
 ['s-Li-F','w-K','j-Kr','r-Rb-Na-K','s-Mg-Br','w-Ar','a-Li','s-K-I','j-Ne','r-Li-Ar-K','s-Al-Cl','s-Li-Ar']];
const NAMES={w:'במים',a:'באוויר',o:'בשמן',j:'בצנצנת'};
const shortName=id=>{const [k,...a]=id.split('-');return k=='s'?`${N(a[0])} עם ${N(a[1])}`:k=='r'?`סדר: ${a.map(N).join(', ')}`:`${N(a[0])} ${NAMES[k]}`};

// ---------- state ----------
const S={time:0,scale:1,shake:0,fz:0,q:1,lab:1};
const view={w:1,h:1};
let X=null,Z=null,phase='load',round=0,queue=[],pos=0,miss=[],good=[],pick=[],free=0;
const Study=KidLearnStudy;
let CFG=null,POOL=[],seen=[],moving=false,fresh=[];
const pull=()=>{const s=Study.state('reaction-lab','sci')||{};round=s.round|0;snd.on=s.snd??1;miss=(s.miss||[]).filter(i=>/^[wajosr]-/.test(i));seen=s.seen||[]};pull();
const save=()=>Study.state('reaction-lab','sci',{round,snd:snd.on,miss,seen:seen.slice(-60)});
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=floor(rnd(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

function layout(){const w=innerWidth,h=innerHeight,pr=PR;view.w=w;view.h=h;R.setPixelRatio(pr);R.setSize(w,h,false);comp.setPixelRatio(pr);comp.setSize(w,h);RT0.setSize(w*pr|0,h*pr|0);RTM.setSize(w*pr/2|0,h*pr/2|0);bloom.setSize(w*pr,h*pr);
  const wide=w>=820,b=$('panel').getBoundingClientRect();view.px=wide?b.width+24:0;view.py=wide?0:min(h*.52,b.height);cam.aspect=w/h;cam.setViewOffset(w,h,view.px/2,view.py/2,w,h);cam.updateProjectionMatrix();}
const want={y:1.2,d:9};
function frame(v){const f=Math.tan(cam.fov*PI/360),aw=(view.w-view.px)/view.h,ah=(view.h-view.py)/view.h;want.y=v.y;want.d=max(v.h/(f*ah),v.w/(f*aw))*1.04}

const veil=$('veil');
async function show(id,again=0){phase='swap';$('panel').hidden=false;veil.classList.add('on');await new Promise(r=>setTimeout(r,X?230:0));
  X?.kill();[...labs].forEach(l=>l.kill());Object.values(P).forEach(p=>p.clear());hotV=0;S.shake=0;S.scale=1;S.lab=!/^r/.test(id);
  if(!again)Z=mkQ(id);X=Z.mk();X.fv=X.view;frame(X.view);
  if(!again){cam.position.set(0,want.y+want.d*.24,want.d);ctl.target.set(0,want.y,0);dist=want.d}
  try{R.compile(scene,cam)}catch{}
  veil.classList.remove('on');if(again){phase='seen';if(X instanceof AirX)X.t=2.4;S.scale=$('slow').getAttribute('aria-pressed')=='true'?.3:1;X.start()}else{phase='ask';ask()}}
let dist=9;

function ask(){pick=[];$('ac').hidden=true;$('slow').setAttribute('aria-pressed','false');const q=Z;$('t').textContent=q.ttl;$('res').hidden=true;$('opts').hidden=false;
  if(q.ord){$('opts').innerHTML=q.ord.map(e=>`<button class="opt el" data-e="${e}"><i></i><b dir="ltr">${e}</b><span>${N(e)}</span></button>`).join('')+'<p class="hint">לוחצים עליהם לפי הסדר</p>'}
  else{const o=q.o.map((x,i)=>i);const last=q.id[0]=='j'?null:o.length-1;const a=last===null?shuf(o):[...shuf(o.slice(0,-1)),last];$('opts').innerHTML=a.map((i,k)=>`<button class="opt" data-i="${i}"><i>${k+1}</i><span>${q.o[i][1]}</span></button>`).join('')}
  head();requestAnimationFrame(()=>{layout();frame(X.view)})}
function head(){$('prog').textContent=free?'בחרתם לבד':`${min(pos+1,queue.length)} מתוך ${queue.length}`;$('bar').style.width=free?'0':pos/queue.length*100+'%'}

$('opts').onclick=e=>{const b=e.target.closest('button');if(!b||phase!='ask')return;snd.init();snd.c?.resume?.();
  if(Z.ord){const el=b.dataset.e,i=pick.indexOf(el);if(i>=0)pick.splice(i);else pick.push(el);for(const c of $('opts').querySelectorAll('.el')){const k=pick.indexOf(c.dataset.e);c.classList.toggle('sel',k>=0);c.firstChild.textContent=k>=0?k+1:''}
    if(pick.length<Z.ord.length)return;return answer(pick.join()==Z.ans.join(),0,pick.map(e=>`<bdi dir="ltr">${e}</bdi>`).join(' ← '))}
  const o=Z.o[b.dataset.i];b.classList.add('sel');answer(!!o[0],o[2],o[1])};
function answer(ok,note,said){$('note').classList.add('off');phase='run';for(const b of $('opts').children)b.disabled=true;X.start();
  const id=Z.id,z=Z;setTimeout(()=>{if(Z===z)verdict(ok,note,said)},X.vt*1000);
  const m=miss.indexOf(id);if(ok){if(m>=0&&!queue.slice(pos+1).includes(id))miss.splice(m,1);if(!good.includes(id))good.push(id)}else{if(m<0)miss.push(id);if(!free&&queue.filter(q=>q==id).length<3)queue.splice(min(queue.length,pos+4),0,id)}save()}
function verdict(ok,note,said){phase='seen';ok?snd.ok():snd.no();const right=Z.ord?Z.ans.map(e=>`<bdi dir="ltr">${e}</bdi>`).join(' ← '):Z.o.find(o=>o[0])[1];
  $('opts').hidden=true;$('res').hidden=false;$('res').className=ok?'ok':'no';
  $('v').innerHTML=ok?'נכון':'לא נכון';$('r').innerHTML=right;$('y').textContent=(ok||!note?'':note+' ')+Z.why;$('x').hidden=!Z.x;$('x').textContent=Z.x?`מעבר לחומר בבית הספר: ${Z.x}.`:'';
  $('said').hidden=ok||!said;$('said').innerHTML=said?`עניתם: ${said}`:'';$('next').textContent=!free&&pos>=queue.length-1?'סיום הסבב':free?'לבחור ניסוי אחר':'הניסוי הבא';$('next').focus({preventScroll:true});
  requestAnimationFrame(()=>{layout();frame(X.view)})}
function next(){if(phase!='seen')return;if(free)return openPick();pos++;pos>=queue.length?finish():show(queue[pos])}
function begin(r,list){round=r%ROUNDS.length;free=0;pos=0;good=[];document.body.classList.remove('kst-money');
  const base=list||newRound(),old=list?[]:miss.filter(i=>!base.includes(i)&&POOL.includes(i)).slice(0,4);queue=[...base];old.forEach((m,i)=>queue.splice(3+i*3,0,m));fresh=[...new Set(queue)];
  seen=[...seen.filter(i=>!fresh.includes(i)),...fresh];$('end').hidden=true;$('note').classList.remove('off');save();show(queue[0])}
function finish(){phase='end';document.body.classList.add('kst-money');const all=[...new Set(queue)],bad=all.filter(i=>miss.includes(i)),hard=all.filter(i=>queue.filter(q=>q==i).length>1);$('eh').textContent=hard.length?`${all.length-hard.length} מתוך ${all.length} נכון כבר בפעם הראשונה`:'הכול נכון כבר בפעם הראשונה';
  $('el').innerHTML=hard.length?'<p>כדאי לחזור על אלה:</p><ul>'+hard.map(i=>`<li>${shortName(i)}</li>`).join('')+'</ul>':'';$('again').hidden=!hard.length;$('again').onclick=()=>begin(round,hard);$('more').onclick=()=>begin(round+1);$('end').hidden=false;if(all.length>4&&hard.length<all.length*.4)Study.reward(CFG.mat,min(5,1+floor(all.length/4)),'מעבדת התגובות');$(hard.length?'again':'more').focus();round=(round+1)%ROUNDS.length;save();round=(round+ROUNDS.length-1)%ROUNDS.length}

// ---------- choose your own ----------
let held=null;
const COLS=[['Li','Na','K','Rb','Cs'],['Mg','Ca'],['Al'],['F','Cl','Br','I'],['He','Ne','Ar','Kr']];
const HEAD=['טור 1<br>מתכות אלקליות','טור 2','טור 3','טור 7<br>הלוגנים','טור 8<br>גזים אצילים'];
let chosen='K';
const TB=[['H','מימן',1,1,1],['He','הליום',2,1,8],['Li','ליתיום',3,2,1],['Be','בריליום',4,2,2],['B','בור',5,2,3],['C','פחמן',6,2,4],['N','חנקן',7,2,5],['O','חמצן',8,2,6],['F','פלואור',9,2,7],['Ne','ניאון',10,2,8],['Na','נתרן',11,3,1],['Mg','מגנזיום',12,3,2],['Al','אלומיניום',13,3,3],['Si','צורן',14,3,4],['P','זרחן',15,3,5],['S','גופרית',16,3,6],['Cl','כלור',17,3,7],['Ar','ארגון',18,3,8],['K','אשלגן',19,4,1],['Ca','סידן',20,4,2],['Br','ברום',35,4,7],['Kr','קריפטון',36,4,8],['Rb','רובידיום',37,5,1],['I','יוד',53,5,7],['Xe','קסנון',54,5,8],['Cs','צזיום',55,6,1],['At','אסטטין',85,6,7],['Rn','רדון',86,6,8],['Fr','פרנציום',87,7,1]];
$('tg').innerHTML='<i class="c" style="grid-area:1/1">שורה</i>'+[1,2,3,4,5,6,7,8].map(c=>`<i style="grid-area:1/${c+1}">${c}</i>`).join('')+[1,2,3,4,5,6,7].map(r=>`<i style="grid-area:${r+1}/1">${r}</i>`).join('')+TB.map(([s,n,z,r,c])=>`<div style="grid-area:${r+1}/${c+1}"><small>${z}</small><b>${s}</b><span>${n}</span></div>`).join('');
const table=on=>{$('table').hidden=!on;$(on?'tc':'tbl').focus()};$('tbl').onclick=()=>table(1);$('tc').onclick=()=>table(0);$('table').onclick=e=>e.target==$('table')&&table(0);
const listFor=e=>{const c=EL[e].c;return c==1?[...(['w-','a-','o-'].map(k=>k+e)),...['F','Cl','Br','I','Ar'].map(g=>`s-${e}-${g}`)]:c<4?['F','Cl','Br','I','Ne'].map(g=>`s-${e}-${g}`):c==7?['j-'+e,...['Na','K','Mg','Al'].map(m=>`s-${m}-${e}`)]:['w-'+e,'j-'+e,...(e=='He'?[]:['Na','K'].map(m=>`s-${m}-${e}`))]};
function openPick(){$('pick').hidden=false;$('cols').innerHTML=COLS.map((c,i)=>`<div><small>${HEAD[i]}</small>${c.map(e=>`<button data-e="${e}" aria-pressed="${e==chosen}"><b dir="ltr">${e}</b>${N(e)}</button>`).join('')}</div>`).join('');chips()}
const chips=()=>$('chips').innerHTML=listFor(chosen).map(i=>`<button data-id="${i}">${shortName(i)}</button>`).join('');
$('cols').onclick=e=>{const b=e.target.closest('button');if(!b)return;chosen=b.dataset.e;for(const x of $('cols').querySelectorAll('button'))x.setAttribute('aria-pressed',x==b);chips()};
$('chips').onclick=e=>{const b=e.target.closest('button');if(!b)return;snd.init();if(!free&&phase!='end'&&queue.length)held=1;free=1;$('pick').hidden=true;$('end').hidden=true;$('back').hidden=!queue.length;document.body.classList.remove('kst-money');show(b.dataset.id)};
$('own').onclick=openPick;$('pc').onclick=()=>{$('pick').hidden=true;if(!X)menu()};
$('back').onclick=()=>{free=0;$('back').hidden=true;pos<queue.length&&held?show(queue[pos]):begin(round+1);held=null};
$('next').onclick=next;$('replay').onclick=()=>phase=='seen'&&show(Z.id,1);
$('slow').onclick=()=>{const on=$('slow').getAttribute('aria-pressed')!='true';$('slow').setAttribute('aria-pressed',on);if(phase=='seen')show(Z.id,1)};
const sndUI=()=>{$('snd').setAttribute('aria-pressed',!!snd.on);$('snd').textContent=snd.on?'קול פועל':'קול כבוי'};
$('snd').onclick=()=>{snd.on=snd.on?0:1;snd.init();if(snd.out)snd.out.gain.value=snd.on?.55:0;sndUI();save()};sndUI();
addEventListener('keydown',e=>{if(e.code=='KeyT'&&!e.metaKey&&!e.ctrlKey&&$('pick').hidden)return table($('table').hidden);if(!$('table').hidden){if(e.key=='Escape')table(0);return}if(e.metaKey||e.ctrlKey||!$('pick').hidden){if(e.key=='Escape')$('pick').hidden=true;return}if(phase=='ask'&&/^[1-5]$/.test(e.key)){[...$('opts').querySelectorAll('button')][e.key-1]?.click()}else if(phase=='seen'&&e.key=='Enter'&&e.target.tagName!='BUTTON')next()});
addEventListener('resize',()=>{layout();X&&frame(X.view)});

// ---------- loop ----------
let last=0,slowN=0,cnt=0,user=0;ctl.addEventListener('start',()=>{user=1;cv.classList.add('drag')});ctl.addEventListener('end',()=>cv.classList.remove('drag'));
const sh=V();
function loop(now){requestAnimationFrame(loop);if(!X||document.body.classList.contains('kst-open'))return;const raw=min(.05,(now-last)/1000||.016);last=now;advance(raw);render();
  if(raw>.03)slowN++;if(++cnt==30){if(slowN>15&&PR>.6){PR=max(.6,PR*.8);S.q=.7;layout()}cnt=slowN=0}}
function advance(raw){const dt=raw*S.scale;S.time+=dt;S.fz=0;
  if(X&&phase!='swap'){X.tick(dt);if(X.fv!==X.view){X.fv=X.view;frame(X.view)}}
  for(const k in P)P[k].step(dt);snd.fizz(S.fz*S.scale**.5);
  hot.intensity=hotV;hotV*=exp(-dt*9);if(hotV<.02)hotV=0;
  const k=1-exp(-raw*3.2);ctl.target.y+=(want.y-ctl.target.y)*k;const o=cam.position.clone().sub(ctl.target);const nd=dist+(want.d-dist)*k;o.multiplyScalar(nd/dist);dist=nd;cam.position.copy(ctl.target).add(o);ctl.minDistance=want.d*.45;ctl.maxDistance=want.d*1.5;ctl.update();dist=dist;
  S.shake*=exp(-raw*5)}
function render(){const a=CALM?0:S.shake;sh.set(rnd(-a,a),rnd(-a,a),0);cam.position.add(sh);film.uniforms.t.value=S.time;R.shadowMap.needsUpdate=true;preRender();comp.render();cam.position.sub(sh);placeLabels()}

// ---------- choosing what to practise ----------
const KINDS=[['w','מה קורה במים'],['a','באוויר'],['o','למה שומרים בשמן'],['j','מה יש בצנצנת'],['s','מתכת פוגשת גז: אילו יונים'],['r','לסדר לפי חוזק התגובה']];
const GRP=[['alk','מתכות אלקליות',['Li','Na','K','Rb','Cs']],['met','מתכות נוספות',['Mg','Ca','Al']],['hal','הלוגנים',['F','Cl','Br','I']],['nob','גזים אצילים',['He','Ne','Ar','Kr']]];
function poolOf(c){const E=c.pick.el,K=c.pick.k,has=k=>K.includes(k),of=i=>GRP[i][2].filter(e=>E.includes(e)),[A,Me,H,No]=[0,1,2,3].map(of),out=[];
  if(has('w'))out.push(...[...A,...No].map(e=>'w-'+e));if(has('a'))out.push(...A.map(e=>'a-'+e));if(has('o'))out.push(...A.map(e=>'o-'+e));if(has('j'))out.push(...[...H,...No].map(e=>'j-'+e));
  if(has('s'))for(const m of [...A,...Me])for(const x of [...H,...No.filter(e=>e!='He')])out.push(`s-${m}-${x}`);
  if(has('r')){const T=[...A,...No];for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++)for(let k=j+1;k<T.length;k++){const t=[T[i],T[j],T[k]];if(t.filter(noble).length<2)out.push('r-'+t.join('-'))}}
  return out}
function newRound(){const n=+CFG.opts.n,full=CFG.pick.k.length==KINDS.length&&CFG.pick.el.length==16;
  if(CFG.weak){const w=miss.filter(i=>POOL.includes(i));if(w.length)return shuf([...w])}
  if(full&&n==12&&!ROUNDS[round].every(i=>seen.includes(i)))return [...ROUNDS[round]];
  const by={};for(const id of shuf([...POOL]))(by[id[0]]??=[]).push(id);for(const k in by)by[k].sort((a,b)=>seen.indexOf(a)-seen.indexOf(b)); // not seen yet, or seen longest ago, come first
  const out=[];while(out.length<min(n,POOL.length))for(const k of shuf(Object.keys(by)))if(by[k].length&&out.length<n){let id=by[k].shift();if(k=='r')id='r-'+shuf(id.split('-').slice(1)).join('-');out.push(id)}
  return out}
const isRoom=Promise.all([room(),document.fonts?.load?.('700 40px "IBM Plex Sans Hebrew"').catch(()=>{})]);
async function menu(){phase='menu';document.body.classList.remove('kst-money');$('pick').hidden=$('end').hidden=true;
  Study.setup({game:'reaction-lab',only:'sci',title:'מעבדת התגובות',sub:'קודם מנחשים מה יקרה, ואז רואים את זה קורה בתלת־ממד. המעבדה היא רק על כימיה, אז כאן בוחרים ניסויים ויסודות.',go:'למעבדה',
    topics:()=>[{id:'k',label:'אילו ניסויים?',items:KINDS},{id:'el',label:'אילו יסודות?',items:GRP.flatMap(g=>g[2].map(e=>[e,N(e)]))}],
    opts:[{id:'n',label:'כמה ניסויים בסבב',values:[['6','6'],['12','12'],['20','20']],def:'12'}],
    count:c=>{const n=poolOf(c).length;return{n,err:n?'':'עם הבחירה הזו אין ניסוי. מוסיפים יסודות או סוג ניסוי',label:k=>k==1?'ניסוי אחד אפשרי':`${k} ניסויים אפשריים`}},
    weakCount:c=>{const p=poolOf(c);return miss.filter(i=>p.includes(i)).length},resume:()=>'רק לבחור ניסויים לבד',
    start:async(c,own)=>{pull();sndUI();CFG=c;POOL=poolOf(c);const w=$('load');if(w)await isRoom;layout();
      if(own){queue=[];held=null;X?.kill();X=null;[...labs].forEach(l=>l.kill());$('panel').hidden=true;openPick()}else{$('back').hidden=true;$('panel').hidden=false;begin(round)}
      if(w){await new Promise(r=>setTimeout(r,60));if(X)render();w.remove();if(location.hash!='#test')requestAnimationFrame(loop)}}})}
$('mn').onclick=menu;
isRoom.catch(e=>{$('load').innerHTML=FAIL;console.error(e);document.querySelector('.kst')?.remove()});
const FAIL=window.LAB_FAIL;
layout();menu();
if(location.hash=='#test')Object.assign(window,{T:{S,show,answer,verdict,advance,render,P,get X(){return X},get phase(){return phase},get queue(){return queue},get pool(){return POOL},R,cam,mkQ,ROUNDS,EL,finish,openPick,poolOf,labs}});
