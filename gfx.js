const T=THREE,v=(x,y,z)=>new T.Vector3(x,y,z),UP=v(0,1,0),$=i=>document.getElementById(i);
const A=220,B=170,WORLD_SIZE=1200,BOUND=540;
const R=new T.WebGLRenderer({antialias:true});R.setPixelRatio(Math.min(devicePixelRatio,2));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;document.body.prepend(R.domElement);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(65,1,.1,2600),world=new T.Group();scene.add(world);
const snowGeo=new T.BufferGeometry(),snowPos=new Float32Array(420*3);for(let i=0;i<420;i++){snowPos[i*3]=(Math.random()-.5)*BOUND*1.7;snowPos[i*3+1]=2+Math.random()*35;snowPos[i*3+2]=(Math.random()-.5)*BOUND*1.7;}snowGeo.setAttribute('position',new T.BufferAttribute(snowPos,3));const snowPoints=new T.Points(snowGeo,new T.PointsMaterial({color:0xffffff,size:.22,transparent:true,opacity:.78}));snowPoints.visible=false;scene.add(snowPoints);
const sun=new T.DirectionalLight(0xfff0d8,1.25);sun.position.set(80,120,60);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,far:380});scene.add(sun,sun.target,new T.HemisphereLight(0xcfe8ff,0x5a4a30,.85));
addEventListener('resize',rs);function rs(){R.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}rs();
R.domElement.style.touchAction='auto';
R.domElement.addEventListener('click',()=>{
  if(mode!=='play')return;
  if(!document.fullscreenElement&&document.documentElement.requestFullscreen){
    document.documentElement.requestFullscreen().catch(()=>{});
  }
});

let sd=7;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
let cameraPitch=0.12;
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const MAPS={forest:{n:'Forest',sky:0x9db8a0,g:0x4d5a2e,tr:0x7a5636,hill:3.2},dirt:{n:'Dirt Track',sky:0x88b8e8,g:0x8a6a45,tr:0x6d4a2c,hill:2.2},city:{n:'City',sky:0xa9b7c4,g:0x6b6f73,tr:0x3d3f43,hill:.3},farm:{n:'Farm Field',sky:0x9fd0f0,g:0x9cae3a,tr:0x7a5a32,hill:1.6},texas:{n:'Texas Town',sky:0xf0b88a,g:0xc4824a,tr:0xa8602f,hill:2.6},brix:{n:'Brixham, Devon',sky:0xb8d4ea,g:0x5f8a3c,tr:0x8a7a5a,hill:3.2},stunt:{n:'Stunt Park',sky:0x6ab0f0,g:0xb89868,tr:0x8a6a40,hill:.5},
desert:{n:'Desert Canyon',sky:0xf5c98a,g:0xd4a35c,tr:0x9c6f3a,hill:4.1},
snow:{n:'Snow Peaks',sky:0xd8e8f5,g:0xeef3f7,tr:0x5a6a72,hill:5.2},
swamp:{n:'Swampland',sky:0x7a8a6e,g:0x4a5a3a,tr:0x3a2e22,hill:1.1},
quarry:{n:'Quarry Pit',sky:0xb0a898,g:0x8a8070,tr:0x5a5248,hill:2.8},
beach:{n:'Beach Coast',sky:0x8ecae6,g:0xe8d9a8,tr:0x6e8a5a,hill:.8},
volcano:{n:'Volcano Ridge',sky:0x5a3a3a,g:0x2a2422,tr:0x3a2a20,hill:4.6},
tundra:{n:'Arctic Tundra',sky:0xc0d4e0,g:0xdfe8ee,tr:0x47555c,hill:.9},
jungle:{n:'Jungle Ruins',sky:0x6a8a5a,g:0x355a2a,tr:0x2a3a1e,hill:2.4},
canyon:{n:'Red Canyon',sky:0xe8a878,g:0xb5623a,tr:0x8a4a2a,hill:3.8},
industrial:{n:'Industrial Yard',sky:0x8a8a90,g:0x55555a,tr:0x3a3a3e,hill:.4},
harbor:{n:'Harbor District',sky:0x9ab8c8,g:0x6a7278,tr:0x4a5055,hill:.3},
countryside:{n:'Countryside',sky:0xa8d0f0,g:0x7a9c4a,tr:0x5a7a3a,hill:1.8},
night:{n:'Night Circuit',sky:0x1a1a2e,g:0x2a2a3a,tr:0x1a1a22,hill:1.2},
rooftop:{n:'Rooftop Park',sky:0xaed0e8,g:0x8a8a90,tr:0x5a5a5e,hill:.2},
mountain:{n:'Mountain Pass',sky:0x9ec4e0,g:0x6a7a5a,tr:0x4a5a3a,hill:5.8},
graveyard:{n:'Old Graveyard',sky:0x5a5a68,g:0x4a4a40,tr:0x2e2e28,hill:.9},
lava:{n:'Lava Flats',sky:0x4a2020,g:0x3a1a18,tr:0x2a1210,hill:1.4},
sky_island:{n:'Sky Island',sky:0x7ec8f0,g:0x9ac97a,tr:0x6a9a5a,hill:2.1},
castle:{n:'Castle Grounds',sky:0xb8c8d8,g:0x7a8a5a,tr:0x4a5a3a,hill:1.6}};
let MK='city',M=MAPS.city,RMP=[],OBS=[],BUILDINGS=[],gates=[],CARS=[],CASH_DROPS=[],eggMesh=null,eggCollected=false,mode='menu',gm='ta';
const EGG_POS={x:BOUND-24,z:BOUND-24};

let username='Jaxon',num=76,bikeStyle='mx',hatStyle='helmet',faceStyle='open',rainbowMode=false,customColors={};
let roomCode='BRIXHAM1',spectatingId=null;
let multiplayerServerUrl='https://motor-tricks-server.onrender.com';
let money=0,lapsDone=0,ownedMotors=['m1'],ownedGear=[],activeMotor='m1',permBoost=0,nitroCdBase=10;
let ownerMode=false,ownerGodMode=false,ownerSpeed=1,ownerFly=false,ownerTag=true,ownerSelected='',ownerAnnouncement='',ownerWorldColor='#6b6f73',ownerSkyColor='#a9b7c4',ownerFreeze=new Set(),ownerJailed=new Set();
let serverOwnerAuthed=false,serverOwnerStatus='Not authenticated',serverForcedFrozen=false,serverForcedJailed=false;
let lessFPS=false,screenShake=true,showHints=true,speedUnit='mph',cameraZoom=1,musicVolume=70,snowOn=false;
try{
  const s=JSON.parse(localStorage.getItem('mxbx_v7')||'null');
  if(s){
    money=s.money||0;ownedMotors=s.ownedMotors||['m1'];ownedGear=s.ownedGear||[];activeMotor=s.activeMotor||'m1';
    permBoost=s.permBoost||0;nitroCdBase=s.nitroCdBase||10;
    if(s.username)username=s.username;
    if(s.num!=null)num=s.num;
    if(s.bikeStyle)bikeStyle=s.bikeStyle;
    if(s.hatStyle)hatStyle=s.hatStyle;
    if(s.faceStyle)faceStyle=s.faceStyle;
    if(s.rainbowMode)rainbowMode=true;
    if(s.customColors)customColors=s.customColors;
    if(s.roomCode)roomCode=s.roomCode;
    if(typeof s.lessFPS==='boolean')lessFPS=s.lessFPS;if(typeof s.screenShake==='boolean')screenShake=s.screenShake;if(typeof s.showHints==='boolean')showHints=s.showHints;if(s.speedUnit)speedUnit=s.speedUnit;if(s.cameraZoom)cameraZoom=s.cameraZoom;if(s.musicVolume!=null)musicVolume=s.musicVolume;if(typeof s.snowOn==='boolean')snowOn=s.snowOn;
  }
}catch(_){}
function saveData(){
  try{localStorage.setItem('mxbx_v7',JSON.stringify({money,ownedMotors,ownedGear,activeMotor,permBoost,nitroCdBase,username,num,bikeStyle,hatStyle,faceStyle,rainbowMode,customColors,roomCode,lessFPS,screenShake,showHints,speedUnit,cameraZoom,musicVolume,snowOn}))}catch(_){}
}
function addMoney(amt,reason){
  money+=amt;saveData();
  $('topcash').textContent='$'+money.toLocaleString();
  if(reason)msg('+$'+amt.toLocaleString()+' '+reason,1.9);
}

const PAL=[0x22c722,0xff6a1a,0xe02020,0x1e5bd8,0xffd400,0xf4f4f4,0x151515,0x7a2fd0,0xff4fa0,0x00bcd4];
function randomColors(){
  const pickC=()=>PAL[Math.floor(Math.random()*PAL.length)];
  bm.body.color.set(pickC());bm.jersey.color.set(pickC());bm.pants.color.set(pickC());
  bm.helmet.color.set(pickC());bm.glove.color.set(pickC());bm.plate.color.set(pickC());
  drawNum();
}
function applySavedColors(){
  for(const [k,v] of Object.entries(customColors||{})){if(bm[k]&&v)bm[k].color.set(v);}
  drawNum();
}

function makeNameSprite(text,bg='#14224a',fg='#fff',isOwner=false){
  const c=document.createElement('canvas');c.width=512;c.height=140;
  const g=c.getContext('2d');
  g.fillStyle=bg;g.globalAlpha=0.9;g.fillRect(10,8,492,124);
  g.globalAlpha=1;g.strokeStyle=isOwner?'#ffd400':'#00d2ff';g.lineWidth=4;g.strokeRect(10,8,492,124);
  g.textAlign='center';g.textBaseline='middle';
  if(isOwner){g.fillStyle='#ffd400';g.font='italic 900 30px Arial';g.fillText('★ OWNER ★',256,39);}
  g.fillStyle=fg;g.font='italic 800 43px Arial Narrow,Arial';g.fillText(text,256,isOwner?91:70);
  const tex=new T.CanvasTexture(c);
  const sprite=new T.Sprite(new T.SpriteMaterial({map:tex,depthTest:false}));
  sprite.scale.set(3.8,isOwner?1.02:.78,1);
  return {sprite,canvas:c,ctx:g,tex,isOwner};
}
function updateNameSprite(obj,text,bg='#14224a',fg='#fff',isOwner=obj.isOwner){
  const g=obj.ctx;g.clearRect(0,0,512,140);
  g.fillStyle=bg;g.globalAlpha=.9;g.fillRect(10,8,492,124);
  g.globalAlpha=1;g.strokeStyle=isOwner?'#ffd400':'#00d2ff';g.lineWidth=4;g.strokeRect(10,8,492,124);
  g.textAlign='center';g.textBaseline='middle';
  if(isOwner){g.fillStyle='#ffd400';g.font='italic 900 30px Arial';g.fillText('★ OWNER ★',256,39);}
  g.fillStyle=fg;g.font='italic 800 43px Arial Narrow,Arial';g.fillText(text,256,isOwner?91:70);
  obj.isOwner=isOwner;obj.sprite.scale.y=isOwner?1.02:.78;obj.tex.needsUpdate=true;
}

function mkRamps(k,free){
  const r=[],big=k=='stunt',ts=big?[.6,1.7,2.8,3.9,5.1]:[.5,1.1,1.9,2.6,3.5,4.2,5,5.7];
  ts.forEach((t,i)=>{const x=A*Math.cos(t),z=B*Math.sin(t),a=Math.atan2(-A*Math.sin(t),B*Math.cos(t));r.push(big?[x,z,a,52+i*6,18,15+i*4]:[x,z,a,16+(i%3)*4,9,2.8+(i%3)*1.2])});
  if(free)for(let i=0;i<(big?18:28);i++){const x=(rnd()-.5)*(BOUND*1.7),z=(rnd()-.5)*(BOUND*1.7),s=big?2.2:1.1;r.push([x,z,rnd()*6.28,(18+rnd()*14)*s,9*s,(3.2+rnd()*4)*s])}
  return r;
}
function rampH(x,z){let h=0;for(const[rx,rz,a,L,W,H]of RMP){const dx=x-rx,dz=z-rz,u=dx*Math.sin(a)+dz*Math.cos(a),vv=dx*Math.cos(a)-dz*Math.sin(a);if(u>0&&u<L&&Math.abs(vv)<W/2)h+=H*Math.pow(u/L,1.4)*Math.min(1,(W/2-Math.abs(vv))/2)}return h}
function hgt(x,z){let h=M.hill*.5*(Math.sin(x*.032)*Math.cos(z*.028)*1.5+Math.sin(x*.08+z*.06)*.5);
if(MK=='brix'){h+=Math.max(0,z-150)*.1;h-=sm(-280,-340,x)*7}return h+rampH(x,z)}
const mat=c=>new T.MeshLambertMaterial({color:c});
function bx(w,h,d,c,x,z,y0=0,ry=0){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c));m.position.set(x,hgt(x,z)+y0+h/2,z);m.rotation.y=ry;m.castShadow=true;world.add(m);return m}
function cy(r,h,c,x,z,y0=0,rt=r){const m=new T.Mesh(new T.CylinderGeometry(rt,r,h,8),mat(c));m.position.set(x,hgt(x,z)+y0+h/2,z);m.castShadow=true;world.add(m);return m}
function label(t,x,y,z,w,h,fg='#fff',bg='#c0392b'){const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,512,128);g.fillStyle=fg;g.font='italic 800 78px Arial Narrow,Arial';g.textAlign='center';g.fillText(t,256,92);const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c)}));s.position.set(x,y,z);s.scale.set(w,h,1);world.add(s)}
function spot(min,f){for(let i=0;i<60;i++){const x=(rnd()-.5)*(BOUND*1.82),z=(rnd()-.5)*(BOUND*1.82);if(Math.abs(Math.hypot(x/A,z/B)-1)*120>min&&Math.hypot(x-EGG_POS.x,z-EGG_POS.z)>22&&(!f||f(x,z)))return[x,z]}return[320,320]}
const pick=a=>a[Math.floor(rnd()*a.length)];
function spawnDriveableCar(){return;}

function buildFloatingCash(){
  CASH_DROPS=[];
  const cashMat=new T.MeshStandardMaterial({color:0x2ecc71,emissive:0x0f5c2d,roughness:.25,metalness:.4});
  for(let i=0;i<16;i++){
    const [x,z]=spot(10),y=hgt(x,z)+1.5,g=new T.Group();
    const bill=new T.Mesh(new T.BoxGeometry(1.4,0.8,0.16),cashMat);bill.castShadow=true;g.add(bill);
    g.position.set(x,y,z);world.add(g);
    CASH_DROPS.push({mesh:g,x,z,baseY:y,amt:25+Math.floor(rnd()*3)*25,taken:false});
  }
}
function buildEasterEgg(){
  eggCollected=false;
  const g=new T.Group(),y0=hgt(EGG_POS.x,EGG_POS.z);
  g.position.set(EGG_POS.x,y0+1.5,EGG_POS.z);
  const body=new T.Mesh(new T.SphereGeometry(1.5,24,20),new T.MeshStandardMaterial({color:0xff77c8,roughness:.25,metalness:.1}));
  body.scale.set(1,1.38,1);body.castShadow=true;g.add(body);
  const band=new T.Mesh(new T.TorusGeometry(1.51,0.14,10,28),new T.MeshStandardMaterial({color:0xffd400,roughness:.3}));
  band.rotation.x=Math.PI/2;g.add(band);
  const dotMat=new T.MeshStandardMaterial({color:0x00e5ff,roughness:.3});
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2,d=new T.Mesh(new T.SphereGeometry(0.22,10,10),dotMat);d.position.set(Math.cos(a)*1.38,(i%2?0.55:-0.55),Math.sin(a)*1.38);g.add(d);}
  label('EASTER EGG · +$1,000',0,3.2,0,12,2.8,'#111','#ffd400');
  world.add(g);eggMesh=g;
}
function buildRepeatingBarrier(){
  const c=document.createElement('canvas');c.width=1024;c.height=128;const g=c.getContext('2d');
  g.fillStyle='#1b1f2a';g.fillRect(0,0,1024,128);g.strokeStyle='#ff6a1a';g.lineWidth=10;g.strokeRect(5,5,1014,118);
  g.fillStyle='#ff6a1a';g.font='italic 900 54px Arial Narrow,Arial';g.textBaseline='middle';g.fillText('BARRIER  BARRIER  BARRIER  BARRIER  BARRIER',18,66);
  const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(36,1);
  const wallMat=new T.MeshBasicMaterial({map:tex,transparent:true,opacity:0.22,side:T.DoubleSide,depthWrite:false});
  const wallH=14,len=BOUND*2;
  [{x:0,z:-BOUND,ry:0},{x:0,z:BOUND,ry:0},{x:-BOUND,z:0,ry:Math.PI/2},{x:BOUND,z:0,ry:Math.PI/2}].forEach(s=>{
    const m=new T.Mesh(new T.PlaneGeometry(len,wallH),wallMat);m.position.set(s.x,wallH/2-1,s.z);m.rotation.y=s.ry;world.add(m);
  });
  return wallMat;
}
let barrierMat=null;
function addBuildingCollider(x,z,w,d,h,ry=0){BUILDINGS.push({x,z,hw:w/2,hz:d/2,h,ry});}
function hitBuilding(x,z){
  for(const b of BUILDINGS){
    const dx=x-b.x,dz=z-b.z,c=Math.cos(b.ry),sn=Math.sin(b.ry);
    const lx=dx*c-dz*sn,lz=dx*sn+dz*c;
    if(Math.abs(lx)<b.hw+.72&&Math.abs(lz)<b.hz+.72&&P.y<b.h+2)return b;
  }
  return null;
}
function scenery(k){
  const ob=(x,z,r)=>OBS.push([x,z,r]);
  if(k=='forest')for(let i=0;i<520;i++){const[x,z]=spot(16);cy(.45,5.5,0x5a3d22,x,z);cy(2.8,8.5,0x2f6b2f,x,z,3.2,.1);ob(x,z,.85)}
  if(k=='dirt'){for(let i=0;i<70;i++){const[x,z]=spot(14);cy(1.1,1.3,0xd4b44a,x,z);ob(x,z,1.1)}for(let i=0;i<40;i++){const[x,z]=spot(14);bx(7.5,2.2,.35,pick([0x1a9e3a,0xc0392b,0x2255cc]),x,z,.6,rnd()*6)}for(let i=0;i<70;i++){const[x,z]=spot(22);cy(.45,5.5,0x5a3d22,x,z);cy(2.5,7.5,0x3d7a3d,x,z,3.2,.1)}}
  if(k=='city'){for(let i=0;i<95;i++){const[x,z]=spot(22),w=12+rnd()*18,h=12+rnd()*42;bx(w,h,w,pick([0x8a8f99,0x9b8a7a,0x6c7a89,0xa05a4a]),x,z);addBuildingCollider(x,z,w,w,h)}for(let i=0;i<65;i++){const[x,z]=spot(11);cy(.16,7.5,0x333,x,z);ob(x,z,.35)}}
  if(k=='farm'){bx(24,11,16,0xa83a2a,-220,-220);bx(26,3.5,18,0x5a3a2a,-220,-220,11);ob(-220,-220,15);cy(4.5,18,0xcccccc,-180,-230);ob(-180,-230,4.5);for(let i=0;i<120;i++){const[x,z]=spot(14);const b=cy(1.3,1.5,0xd8bd5a,x,z);b.rotation.z=1.57;ob(x,z,1.4)}for(let i=0;i<100;i++){const[x,z]=spot(16);cy(.12,1.6,0x8a5a2a,x,z)}}
  if(k=='texas'){for(let i=0;i<42;i++){const[x,z]=spot(18),w=10+rnd()*8;bx(w,7.5+rnd()*3.5,8.5,pick([0x8a5a32,0x6e4526,0xa5753f]),x,z);ob(x,z,w*.7)}label('SALOON',-140,14,-190,16,4,'#fff','#5a3a1a');bx(13,9.5,9.5,0x7a4a28,-140,-190);for(let i=0;i<100;i++){const[x,z]=spot(14);cy(.55,3.8,0x4c8a3c,x,z);cy(.3,1.2,0x4c8a3c,x+.8,z,1.4);ob(x,z,.65)}for(let i=0;i<50;i++){const[x,z]=spot(14);const m=new T.Mesh(new T.DodecahedronGeometry(1.1+rnd()*2.2),mat(0x8a6a4a));m.position.set(x,hgt(x,z)+.6,z);world.add(m);ob(x,z,1.6)}}
  if(k=='brix'){const w=new T.Mesh(new T.PlaneGeometry(2400,2400),new T.MeshLambertMaterial({color:0x2f78b8,transparent:true,opacity:.85}));w.rotation.x=-1.57;w.position.y=-2.5;world.add(w);for(let i=0;i<140;i++){const[x,z]=spot(16,(x,z)=>z>120&&x>-240);const wd=7.5+rnd()*3.5,bh=6.5+rnd()*3.5;bx(wd,bh,wd,pick([0xf2c6c6,0xf6e3a1,0xb8d8f0,0xc6e8c0,0xf0a878]),x,z);addBuildingCollider(x,z,wd,wd,bh)}bx(40,14,20,0xb5533c,110,200);addBuildingCollider(110,200,40,20,14);label('BRIXHAM COLLEGE',110,21,180,30,7.5,'#fff','#12356b');cy(3.2,24,0xffffff,-230,30);cy(3.6,3.2,0xc0392b,-230,30,24);ob(-230,30,3.6);for(let i=0;i<16;i++){const x=-310-rnd()*90,z=-180+rnd()*360;bx(3.2,1.7,9.5,pick([0xffffff,0xc0392b,0x2255cc]),x,z,-2.5)}}
  if(k=='stunt')for(let i=0;i<42;i++){const[x,z]=spot(12);cy(.55,15,pick([0xff6a1a,0xffd400,0xe02020]),x,z);const m=new T.Mesh(new T.SphereGeometry(1.3),mat(0xffffff));m.position.set(x,hgt(x,z)+16,z);world.add(m);ob(x,z,.85)}
  bx(1,9,1,0x333,A-8,0);bx(1,9,1,0x333,A+8,0);bx(17,1.8,1,0x222,A,0,9);label('FINISH',A,10,-.7,13,3.2,'#fff','#111');ob(A-8,0,1);ob(A+8,0,1);
}
function loadMap(k,free){
  MK=k;M=MAPS[k];sd=11;RMP=mkRamps(k,free);OBS=[];BUILDINGS=[];gates=[];CARS=[];world.clear();
  scene.background=new T.Color(M.sky);scene.fog=new T.FogExp2(M.sky,.0023);
  scenery(k);buildFloatingCash();buildEasterEgg();barrierMat=buildRepeatingBarrier();
  const g=new T.PlaneGeometry(WORLD_SIZE,WORLD_SIZE,280,280);g.rotateX(-1.5708);const p=g.attributes.position,col=new Float32Array(p.count*3),c=new T.Color(),cg=new T.Color(M.g),ct=new T.Color(M.tr);
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,hgt(x,z));const d=Math.abs(Math.hypot(x/A,z/B)-1)*120,rh=rampH(x,z);c.copy(cg).offsetHSL(0,0,Math.sin(x*.25)*Math.cos(z*.22)*.03);if(k=='farm'&&Math.sin(z*.35)>0)c.offsetHSL(0,0,.05);if(k=='brix'&&p.getY(i)<-.4)c.set(0xd8c48a);if(k=='city'&&(Math.abs(x%70)<6||Math.abs(z%70)<6))c.set(0x2c2c30);if(d<9)c.copy(ct);if(rh>.05)c.set(k=='stunt'?0xd2502a:0x9a7448);col.set([c.r,c.g,c.b],i*3)}
  g.setAttribute('color',new T.BufferAttribute(col,3));g.computeVertexNormals();const t=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true}));t.receiveShadow=true;world.add(t);
  for(let i=1;i<=4;i++){const a=i*Math.PI/2,x=A*Math.cos(a),z=B*Math.sin(a),h=Math.atan2(-A*Math.sin(a),B*Math.cos(a)),gp=new T.Group(),m=new T.MeshBasicMaterial({color:0xffcc00});for(const s of[-1,1]){const q=new T.Mesh(new T.CylinderGeometry(.3,.3,7),m);q.position.set(s*7,3.5,0);gp.add(q)}const tb=new T.Mesh(new T.BoxGeometry(14,.6,.6),m);tb.position.y=7;gp.add(tb);gp.position.set(x,hgt(x,z),z);gp.rotation.y=h;gp.visible=gm=='ta';world.add(gp);gates.push({x,z,gp})}
  $('mapn').textContent=M.n;
}

const MOTORS=[
  {id:'m1',n:'250cc Stock',cost:0,addMph:0,desc:'Factory baseline · 90 mph top speed'},
  {id:'m2',n:'450cc Racing Motor',cost:300,addMph:18,desc:'+18 mph top speed'},
  {id:'m3',n:'750cc Turbo Twin',cost:800,addMph:38,desc:'+38 mph top speed'},
  {id:'m4',n:'1200cc Hyper MX',cost:2000,addMph:65,desc:'+65 mph top speed'}
];
const BOOSTS=[
  {id:'b_nitro',n:'Speed Boost Tank',cost:150,desc:'Instant +1 Nitrous refill & shorter cooldown'},
  {id:'b_turbo',n:'Supercharger Pack',cost:450,desc:'+25 mph permanent speed upgrade'}
];
const GEAR_ITEMS=[
  {id:'g_neon',n:'Neon Rim Kit',cost:250,desc:'Brighter rim accent glow'},
  {id:'g_pipe',n:'Titanium Exhaust',cost:400,desc:'Cleaner high-RPM exhaust note'},
  {id:'g_susp',n:'Long-Travel Forks',cost:600,desc:'Softer ramp landings'},
  {id:'g_tank',n:'Twin Nitro Canisters',cost:950,desc:'Longer nitrous burn duration'},
  {id:'g_chrome',n:'Chrome Frame Pack',cost:1400,desc:'Metallic chrome frame polish'}
];
function getTopMs(){const m=MOTORS.find(x=>x.id==activeMotor)||MOTORS[0];return (90+m.addMph+permBoost)/2.23694;}

const bm={};const MC={body:0x22c722,plate:0xffffff,frame:0xd8d8d8,jersey:0xf0f0f0,pants:0x2f3542,helmet:0x5533aa,glove:0xd32f2f,boot:0xf4f4f4,seat:0x151515,tire:0x111111,metal:0x9aa0a6,skin:0xe2b08a,visor:0x2dd36f,bala:0x16191f};
for(const k in MC)bm[k]=new T.MeshStandardMaterial({color:MC[k],roughness:k=='metal'?.28:k=='helmet'?.22:k=='visor'?.1:.62,metalness:k=='metal'?.82:k=='helmet'?.25:k=='visor'?.7:.05});
const gearMat=new T.MeshStandardMaterial({color:0x16191f,roughness:.5,metalness:.15});
const accentMat=new T.MeshStandardMaterial({color:0xff6a1a,roughness:.4,metalness:.2});
const brkMat=new T.MeshBasicMaterial({color:0x550000});

const nc=document.createElement('canvas');nc.width=nc.height=128;const nTex=new T.CanvasTexture(nc);
function drawNum(){const g=nc.getContext('2d');g.fillStyle='#'+bm.plate.color.getHexString();g.fillRect(0,0,128,128);g.fillStyle='#111';g.font='800 84px Arial Narrow,Arial';g.textAlign='center';g.fillText(num,64,98);nTex.needsUpdate=true}drawNum();

const bike=new T.Group();bike.rotation.order='YXZ';scene.add(bike);
const add=(o,g,x,y,z)=>{o.position.set(x,y,z);o.castShadow=true;g.add(o);return o};
const B_=(w,h,d,m)=>new T.Mesh(new T.BoxGeometry(w,h,d),m),C_=(r,h,m,s=10)=>new T.Mesh(new T.CylinderGeometry(r,r,h,s),m),SP_=(r,m,s=12)=>new T.Mesh(new T.SphereGeometry(r,s,s),m);

function wheel(){const g=new T.Group(),t=new T.Mesh(new T.TorusGeometry(.27,.075,10,28),bm.tire);t.rotation.y=1.5708;g.add(t);for(let i=0;i<5;i++){const s=B_(.018,.52,.018,bm.metal);s.rotation.x=i*.628;g.add(s)}const h=C_(.065,.13,bm.metal);h.rotation.z=1.5708;g.add(h);for(let i=0;i<18;i++){const a=i/18*6.283,k=B_(.125,.052,.06,bm.tire);k.position.set(0,Math.sin(a)*.345,Math.cos(a)*.345);k.rotation.x=1.5708-a;g.add(k)}const d=new T.Mesh(new T.CylinderGeometry(.14,.14,.02,14),new T.MeshStandardMaterial({color:0xc03030,metalness:.75,roughness:.28}));d.rotation.z=1.5708;d.position.x=.055;g.add(d);return g}

const rw=wheel(),fw=wheel(),fork=new T.Group();
add(rw,bike,0,.34,-.62);fork.position.set(0,.85,.5);bike.add(fork);add(fw,fork,0,-.51,.12);
add(B_(.16,.32,.9,bm.frame),bike,0,.55,-.05);
add(B_(.32,.32,.42,bm.metal),bike,0,.4,.05);
const tankMesh=add(B_(.36,.32,.62,bm.body),bike,0,.84,.15);
const shrouds=[-1,1].map(s=>{const sh=add(B_(.05,.24,.46,bm.body),bike,s*.2,.76,.26);sh.rotation.x=.22;sh.rotation.y=s*.15;return sh});
const fe=add(B_(.3,.05,.66,bm.body),bike,0,.81,-.68);fe.rotation.x=.26;
const tail=add(B_(.18,.055,.04,brkMat),bike,0,.76,-.99);
add(B_(.29,.11,.74,bm.seat),bike,0,.9,-.28);
add(B_(.1,.1,.8,bm.frame),bike,0,.4,-.3).rotation.x=-.08;
const ex=add(C_(.048,.92,bm.metal),bike,.21,.56,-.4);ex.rotation.x=1.45;
add(C_(.055,.22,gearMat),bike,.21,.64,-.78).rotation.x=1.45;
for(const s of[-1,1]){add(C_(.028,.62,bm.metal),fork,s*.085,-.24,.08);add(B_(.045,.24,.06,bm.body),fork,s*.085,-.42,.11);const sp=add(new T.Mesh(new T.PlaneGeometry(.4,.3),new T.MeshBasicMaterial({map:nTex,side:2})),bike,s*.2,.66,-.55);sp.rotation.y=1.5708;}
add(C_(.02,.82,bm.metal),fork,0,.1,0).rotation.z=1.5708;
add(new T.Mesh(new T.PlaneGeometry(.3,.26),new T.MeshBasicMaterial({map:nTex,side:2})),fork,0,.05,.22);
add(B_(.14,.045,.52,bm.body),fork,0,-.27,.12);
const grips=[-1,1].map(s=>{const m=C_(.03,.16,bm.glove);m.rotation.z=1.5708;return add(m,fork,s*.39,.1,0)});

function applyBikeStyle(){
  if(bikeStyle=='mx'){tankMesh.scale.set(1,1,1);fork.position.set(0,.85,.5);fe.scale.set(1,1,1);rw.scale.set(1,1,1);fw.scale.set(1,1,1);}
  if(bikeStyle=='supermoto'){tankMesh.scale.set(1.15,.95,1.08);fork.position.set(0,.83,.54);fe.scale.set(1.1,1,.9);rw.scale.set(.95,.95,.95);fw.scale.set(.95,.95,.95);}
  if(bikeStyle=='street'){tankMesh.scale.set(1.25,1.05,1.2);fork.position.set(0,.82,.48);fe.scale.set(.95,1,.75);rw.scale.set(.92,.92,.92);fw.scale.set(.92,.92,.92);}
  if(bikeStyle=='chopper'){tankMesh.scale.set(1.05,.88,1.35);fork.position.set(0,.86,.68);fe.scale.set(1.15,1,1.15);rw.scale.set(1.12,1.12,1.12);fw.scale.set(1.05,1.05,1.05);}
}

const mkLimb=(m)=>{const g=new T.Mesh(new T.CylinderGeometry(1,1,1,12),m);g.castShadow=true;scene.add(g);return g};
const mkJoint=(r,m)=>{const s=SP_(r,m,12);s.castShadow=true;scene.add(s);return s};
const rp={
  torso:mkLimb(bm.jersey),chest:add(B_(.44,.38,.23,gearMat),scene,0,0,0),backPack:add(B_(.26,.3,.1,accentMat),scene,0,0,0),belt:add(B_(.38,.09,.24,gearMat),scene,0,0,0),
  neck:mkLimb(gearMat),collar:add(new T.Mesh(new T.TorusGeometry(.115,.038,8,16),gearMat),scene,0,0,0),pelvis:mkJoint(.22,bm.pants),headGroup:new T.Group(),
  head:new T.Mesh(new T.SphereGeometry(.195,18,16),bm.skin),helmetShell:new T.Mesh(new T.SphereGeometry(.215,18,16),bm.helmet),
  chin:B_(.195,.12,.195,bm.helmet),vent:B_(.1,.045,.04,gearMat),peak:B_(.275,.025,.255,bm.helmet),
  goggles:B_(.295,.095,.12,bm.visor),goggleFrame:B_(.315,.115,.1,gearMat),goggleStrap:B_(.385,.048,.19,gearMat),
  capDome:new T.Mesh(new T.SphereGeometry(.205,16,12,0,Math.PI*2,0,Math.PI/2),bm.helmet),capBrim:B_(.28,.025,.22,bm.helmet),
  beanie:new T.Mesh(new T.SphereGeometry(.21,16,12,0,Math.PI*2,0,Math.PI*0.6),bm.helmet),beanieRim:new T.Mesh(new T.TorusGeometry(.2,.038,8,18),bm.jersey),
  bala:new T.Mesh(new T.SphereGeometry(.202,16,14),bm.bala),eyeSlit:B_(.2,.06,.08,bm.skin),bandana:B_(.29,.12,.22,bm.jersey)
};
rp.chin.position.set(0,-.08,.165);rp.chin.rotation.x=.15;rp.vent.position.set(0,-.1,.255);rp.peak.position.set(0,.12,.195);rp.peak.rotation.x=-.12;
rp.goggles.position.set(0,.01,.17);rp.goggleFrame.position.set(0,.01,.16);rp.goggleStrap.position.set(0,.01,-.02);
rp.capDome.position.set(0,.05,0);rp.capBrim.position.set(0,.05,.18);rp.beanie.position.set(0,.04,0);rp.beanieRim.position.set(0,.06,0);rp.beanieRim.rotation.x=Math.PI/2;
rp.eyeSlit.position.set(0,.03,.17);rp.bandana.position.set(0,-.07,.1);rp.collar.rotation.x=1.5708;
rp.headGroup.add(rp.head,rp.helmetShell,rp.chin,rp.vent,rp.peak,rp.goggleFrame,rp.goggles,rp.goggleStrap,rp.capDome,rp.capBrim,rp.beanie,rp.beanieRim,rp.bala,rp.eyeSlit,rp.bandana);
scene.add(rp.headGroup);
const myTag=makeNameSprite(username,'#0b1020','#00d2ff',ownerMode);scene.add(myTag.sprite);myTag.sprite.visible=ownerTag;

function applyRiderStyle(){
  const h=hatStyle;
  rp.helmetShell.visible=rp.chin.visible=rp.vent.visible=rp.peak.visible=rp.goggles.visible=rp.goggleFrame.visible=rp.goggleStrap.visible=(h=='helmet');
  rp.capDome.visible=rp.capBrim.visible=(h=='cap');rp.beanie.visible=rp.beanieRim.visible=(h=='beanie');
  rp.bala.visible=(faceStyle=='balaclava');rp.eyeSlit.visible=(faceStyle=='balaclava');rp.bandana.visible=(faceStyle=='bandana');
}
applyBikeStyle();applyRiderStyle();

const shoulders=[0,1].map(()=>mkJoint(.13,gearMat)),elbows=[0,1].map(()=>mkJoint(.082,gearMat)),knees=[0,1].map(()=>mkJoint(.11,gearMat));
const lm=[];for(let i=0;i<4;i++)for(const s of[0,1])lm.push(mkLimb(i<2?bm.jersey:bm.pants));
const hands=[0,1].map(()=>{const g=new T.Group(),p=SP_(.064,bm.glove,10),k=B_(.098,.042,.065,gearMat);k.position.set(0,.03,.02);g.add(p,k);p.castShadow=true;scene.add(g);return g});
const boots=[0,1].map(()=>{const g=new T.Group(),sole=B_(.135,.085,.33,gearMat),shin=B_(.125,.24,.15,bm.boot),buckle=B_(.132,.038,.042,bm.metal);sole.position.set(0,-.02,.04);shin.position.set(0,.11,-.04);buckle.position.set(0,.13,.03);sole.castShadow=shin.castShadow=true;g.add(sole,shin,buckle);scene.add(g);return g});
function seg(m,a,b,r){const d=b.clone().sub(a),L=d.length();m.position.copy(a).addScaledVector(d,.5);m.scale.set(r,Math.max(.01,L),r);m.quaternion.setFromUnitVectors(UP,d.normalize())}

(function upgradeMxRider(){
  const addChild=(parent,geo,mat,pos,rot)=>{
    const m=new T.Mesh(geo,mat);
    if(pos)m.position.set(...pos);
    if(rot)m.rotation.set(...rot);
    m.castShadow=true;parent.add(m);return m;
  };
  addChild(rp.chest,new T.BoxGeometry(.48,.14,.28),bm.body,[0,.14,.01]);
  addChild(rp.chest,new T.BoxGeometry(.36,.12,.27),bm.helmet,[0,-.11,.01]);
  addChild(rp.backPack,new T.CylinderGeometry(.045,.045,.22,8),bm.metal,[-.09,0,.06]);
  addChild(rp.backPack,new T.BoxGeometry(.18,.07,.05),bm.visor,[0,.08,.05]);
  addChild(rp.headGroup,new T.BoxGeometry(.08,.06,.34),bm.helmet,[0,.19,-.02],[-.12,0,0]);
  addChild(rp.headGroup,new T.BoxGeometry(.05,.07,.12),gearMat,[.2,.01,-.03]);
  addChild(rp.headGroup,new T.BoxGeometry(.05,.07,.12),gearMat,[-.2,.01,-.03]);
  knees.forEach(k=>addChild(k,new T.BoxGeometry(.24,.09,.18),bm.visor,[0,0,0]));
  boots.forEach(b=>addChild(b,new T.BoxGeometry(.16,.08,.18),accentMat,[0,.22,-.03]));
})();

const myId='p_'+Math.random().toString(36).slice(2,9);
let bc=null,netSocket=null,netStatus='offline';
const peers=new Map();
function peerColourData(){const out={};for(const [k,m] of Object.entries(bm))if(m&&m.color)out[k]=m.color.getHex();return out;}
function makePeerMesh(name,col,colors={},isOwner=false){
  pose();bike.updateMatrixWorld(true);scene.updateMatrixWorld(true);
  const g=new T.Group(),bikeCopy=bike.clone(true),riderGroup=new T.Group();
  bikeCopy.position.set(0,0,0);bikeCopy.rotation.set(0,0,0);bikeCopy.scale.set(1,1,1);bikeCopy.matrix.identity();bikeCopy.matrixAutoUpdate=true;
  const materialKeys=new Map(Object.entries(bm).map(([k,m])=>[m,k]));
  const recolour=root=>root.traverse(o=>{if(!o.isMesh||!o.material)return;const setMat=src=>{const m=src.clone();const key=materialKeys.get(src);if(key){m.userData.peerMaterialKey=key;if(colors[key]!=null)m.color.setHex(Number(colors[key]));else if(key==='body')m.color.setHex(col);}return m;};o.material=Array.isArray(o.material)?o.material.map(setMat):setMat(o.material);});
  recolour(bikeCopy);bikeCopy.visible=true;g.add(bikeCopy);
  const inv=bike.matrixWorld.clone().invert();let headCopy=null;
  const riderSources=[rp.torso,rp.chest,rp.backPack,rp.belt,rp.neck,rp.collar,rp.pelvis,rp.headGroup,...shoulders,...elbows,...knees,...lm,...hands,...boots];
  riderSources.forEach(src=>{src.updateMatrixWorld(true);const copy=src.clone(true);if(src===rp.headGroup)headCopy=copy;const local=new T.Matrix4().multiplyMatrices(inv,src.matrixWorld);copy.matrixAutoUpdate=false;copy.matrix.copy(local);copy.matrixWorldNeedsUpdate=true;recolour(copy);copy.visible=true;riderGroup.add(copy);});
  g.add(riderGroup);
  const tag=makeNameSprite(name,'#14224a','#'+new T.Color(col).getHexString(),isOwner);tag.sprite.position.set(0,isOwner?3.65:3.25,0);g.add(tag.sprite);scene.add(g);
  return {mesh:g,tag,bike:bikeCopy,rider:riderGroup,head:headCopy};
}
function applyPeerState(peer,d){
  if(d.colors&&typeof d.colors==='object'){peer.colors=d.colors;peer.mesh.traverse(o=>{if(!o.isMesh||!o.material)return;const update=m=>{const k=m.userData.peerMaterialKey;if(k&&d.colors[k]!=null)m.color.setHex(Number(d.colors[k]));return m;};o.material=Array.isArray(o.material)?o.material.map(update):update(o.material);});}
  peer.rx=Number(d.rx)||0;peer.ragdoll=!!d.ragdoll;peer.onFoot=!!d.onFoot;peer.air=!!d.air;
  peer.ragRx=Number(d.ragRx)||0;peer.ragRy=Number(d.ragRy)||0;peer.ragRz=Number(d.ragRz)||0;peer.hatStyle=d.hatStyle||peer.hatStyle||'helmet';peer.faceStyle=d.faceStyle||peer.faceStyle||'open';
  if(peer.head){const v=peer.head.children;for(let i=1;i<=7;i++)v[i].visible=peer.hatStyle==='helmet';v[8].visible=v[9].visible=peer.hatStyle==='cap';v[10].visible=v[11].visible=peer.hatStyle==='beanie';v[12].visible=v[13].visible=peer.faceStyle==='balaclava';v[14].visible=peer.faceStyle==='bandana';}
  peer.owner=!!d.owner;
  if(peer.tag.isOwner!==peer.owner)updateNameSprite(peer.tag,peer.name,'#14224a','#'+new T.Color(peer.col).getHexString(),peer.owner);
}
function clearBots(){for(const [id,p] of peers){if(p.isBot){scene.remove(p.mesh);peers.delete(id);}}}
function removePeer(id){const p=peers.get(id);if(p){scene.remove(p.mesh);peers.delete(id);}if(spectatingId===id){spectatingId=null;$('specbar').classList.add('hide');}}
function sendNet(data){if(netSocket&&netSocket.readyState===WebSocket.OPEN){try{netSocket.send(JSON.stringify(data));return true;}catch(_){}}return false;}
function disconnectRoom(){serverOwnerAuthed=false;serverOwnerStatus='Not authenticated';if(netSocket){try{sendNet({type:'leave'});netSocket.close(1000,'left room');}catch(_){}netSocket=null;}bc=null;netStatus='offline';for(const [id,p] of peers){if(!p.isBot)removePeer(id);}netTimer=0;}
function connectRoom(code){
  const next=(code||'BRIXHAM1').toUpperCase().replace(/[^A-Z0-9_-]/g,'').slice(0,14)||'BRIXHAM1';
  disconnectRoom();roomCode=next;saveData();
  if(!window.WebSocket){msg('No WebSocket support.',4);return;}
  let url=(multiplayerServerUrl||'').trim().replace(/\/+$/,'');
  if(url.startsWith('https://'))url='wss://'+url.slice(8);else if(url.startsWith('http://'))url='ws://'+url.slice(7);
  if(!url.endsWith('/ws'))url+='/ws';
  netStatus='connecting';
  try{
    netSocket=new WebSocket(url);
    netSocket.onopen=()=>{netStatus='joining';sendNet({type:'join',id:myId,name:username,room:roomCode,map:MK,col:bm.body.color.getHex(),colors:peerColourData(),bikeStyle,hatStyle,faceStyle,owner:ownerMode});};
    netSocket.onmessage=(ev)=>{
      let d;try{d=JSON.parse(ev.data)}catch(_){return}
      if(d.type==='joined'){netStatus='online';msg('JOINED '+roomCode+' · '+MAPS[MK].n,2.5);}
      else if(d.type==='roster')(d.players||[]).forEach(q=>{if(q.id!==myId)upsertPeer(q)});
      else if(d.type==='state'&&d.id!==myId)upsertPeer(d);
      else if(d.type==='leave')removePeer(d.id);
    };
    netSocket.onerror=()=>{netStatus='error';};
    netSocket.onclose=()=>{if(netSocket){netSocket=null;netStatus='offline';}};
  }catch(_){netStatus='error';}
}
function upsertPeer(d){
  if(!d||!d.id||d.id===myId||d.map!==MK)return;
  if(!peers.has(d.id)){const pm=makePeerMesh(d.name||'Rider',d.col||0xff6a1a,d.colors||{},!!d.owner);peers.set(d.id,{id:d.id,name:d.name||'Rider',x:d.x||0,y:d.y||0,z:d.z||0,h:d.h||0,col:d.col||0xff6a1a,mesh:pm.mesh,tag:pm.tag,bike:pm.bike,rider:pm.rider,head:pm.head,isBot:false,lastSeen:Date.now(),map:d.map});}
  const peer=peers.get(d.id);peer.x=Number(d.ragdoll?d.ragX:d.x)||0;peer.y=Number(d.ragdoll?d.ragY:d.y)||0;peer.z=Number(d.ragdoll?d.ragZ:d.z)||0;peer.h=Number(d.h)||0;peer.lastSeen=Date.now();applyPeerState(peer,d);
}

function pose(){
  bike.updateMatrixWorld();
  if(rainbowMode){const hue=(performance.now()*0.00045)%1;bm.body.color.setHSL(hue,1,.5);bm.jersey.color.setHSL((hue+0.25)%1,1,.5);bm.pants.color.setHSL((hue+0.5)%1,1,.45);bm.helmet.color.setHSL((hue+0.75)%1,1,.5);bm.visor.color.setHSL((hue+0.15)%1,1,.55);}
  const tagPos=P.ragdoll?v(P.ragX,P.ragY+1.6,P.ragZ):v(P.x,P.y+(P.onFoot?2.5:2.65),P.z);
  myTag.sprite.position.copy(tagPos);
  const W=(p)=>p.clone().applyMatrix4(bike.matrixWorld);
  const st=P.stand,leanB=P.lean*.6,l=.46+.28*st-Math.min(1,P.wh)*.72;
  const hip=v(leanB*.18,.95+.42*st,-.21+.12*st),sh=hip.clone().add(v(leanB*.28,.56*Math.cos(l),.56*Math.sin(l))),sy=P.steer;
  seg(rp.torso,W(hip),W(sh),.21);rp.pelvis.position.copy(W(hip));rp.chest.position.copy(W(hip.clone().lerp(sh,.64)));rp.chest.quaternion.copy(bike.quaternion);
  rp.backPack.position.copy(W(hip.clone().lerp(sh,.62).add(v(0,0,-.14))));rp.backPack.quaternion.copy(bike.quaternion);
  rp.belt.position.copy(W(hip.clone().add(v(0,.06,0))));rp.belt.quaternion.copy(bike.quaternion);
  const hd=sh.clone().add(v(0,.27,.11));seg(rp.neck,W(sh),W(hd.clone().add(v(0,-.08,-.02))),.092);rp.collar.position.copy(W(sh.clone().add(v(0,.06,0))));rp.collar.quaternion.copy(bike.quaternion);
  rp.headGroup.position.copy(W(hd));rp.headGroup.quaternion.copy(bike.quaternion);
  [-1,1].forEach((s,i)=>{
    const hx=s*.39,hand=v(hx*Math.cos(sy),.96,.5-hx*Math.sin(sy)),sho=sh.clone().add(v(s*.25,0,0)),el=sho.clone().add(hand).multiplyScalar(.5).add(v(s*.22,.11+.05*st,-.04));
    shoulders[i].position.copy(W(sho));elbows[i].position.copy(W(el));seg(lm[i*2],W(sho),W(el),.088);seg(lm[i*2+1],W(el),W(hand),.07);hands[i].position.copy(W(hand));hands[i].quaternion.copy(bike.quaternion);
    const foot=v(s*.25,.3,-.05),hs=hip.clone().add(v(s*.15,0,0)),kn=hs.clone().add(foot).multiplyScalar(.5).add(v(s*.12,.04,.37*(1-.58*st)));
    knees[i].position.copy(W(kn));seg(lm[4+i*2],W(hs),W(kn),.115);seg(lm[5+i*2],W(kn),W(foot),.09);boots[i].position.copy(W(foot.clone().add(v(0,0,.04))));boots[i].quaternion.copy(bike.quaternion);
  });
}

let ac,engMaster,engLow,engMid,engNoiseGain,engFilter;
function initAudio(){
  if(ac){if(ac.state==='suspended')ac.resume();return;}
  try{
    ac=new (window.AudioContext||window.webkitAudioContext)();
    engMaster=ac.createGain();engMaster.gain.value=0;engMaster.connect(ac.destination);
    engFilter=ac.createBiquadFilter();engFilter.type='bandpass';engFilter.frequency.value=260;engFilter.Q.value=1.2;engFilter.connect(engMaster);
    engLow=ac.createOscillator();engLow.type='sawtooth';engLow.frequency.value=42;
    const gLow=ac.createGain();gLow.gain.value=.55;engLow.connect(gLow).connect(engFilter);
    engMid=ac.createOscillator();engMid.type='triangle';engMid.frequency.value=84;
    const gMid=ac.createGain();gMid.gain.value=.35;engMid.connect(gMid).connect(engFilter);
    const bufSize=ac.sampleRate*2,noiseBuf=ac.createBuffer(1,bufSize,ac.sampleRate),out=noiseBuf.getChannelData(0);
    for(let i=0;i<bufSize;i++)out[i]=Math.random()*2-1;
    const noise=ac.createBufferSource();noise.buffer=noiseBuf;noise.loop=true;
    const nFilt=ac.createBiquadFilter();nFilt.type='lowpass';nFilt.frequency.value=480;
    engNoiseGain=ac.createGain();engNoiseGain.gain.value=.18;noise.connect(nFilt).connect(engNoiseGain).connect(engFilter);
    engLow.start();engMid.start();noise.start();
  }catch(_){}
}
function updateAudio(sp,thr,brk,nitro){
  if(!ac||!engLow)return;if(ac.state==='suspended')ac.resume();
  const moving=Math.abs(sp)>0.35,t=ac.currentTime;
  engMaster.gain.setTargetAtTime(moving?(musicVolume/100*.14):0,t,.045);
  if(!moving){engNoiseGain.gain.setTargetAtTime(0,t,.04);return;}
  const rpm=30+Math.abs(sp)*2.2+(thr?16:0)+(nitro>0?28:0)-(brk?10:0);
  engLow.frequency.setTargetAtTime(rpm,t,.05);engMid.frequency.setTargetAtTime(rpm*2.02,t,.05);
  engFilter.frequency.setTargetAtTime(160+rpm*4.8+(nitro>0?320:0),t,.06);
  engNoiseGain.gain.setTargetAtTime(brk?.06:(thr||nitro>0?.32:.10),t,.06);
}

const P={x:A,z:0,y:0,h:0,sp:0,vy:0,rx:0,steer:0,lean:0,lookBack:0,onFoot:false,walkSp:0,walkPhase:0,inCar:null,lastSpaceT:0,stand:0,standTgt:0,wh:0,whTime:0,whPayTimer:0,whEarned:0,whLegend:false,wobbleT:0,wobbleAmp:0,air:false,airT:0,flipsDone:0,flipAccum:0,trickOneH:0,trickNoH:0,trickNac:0,trickSup:0,trickPayT:0,ragdoll:false,ragX:0,ragY:0,ragZ:0,ragVx:0,ragVy:0,ragVz:0,ragRx:0,ragRy:0,ragRz:0,ragSpinX:0,ragSpinY:0,ragSpinZ:0,ragTimer:0,nitro:0,cool:0,spin:0,t:0,gi:0,best:0,msgT:0};
const keys={};
function msg(t,d=1.6){$('msg').textContent=t;P.msgT=d}
function triggerWipeout(title,sub){
  if(P.ragdoll||ownerGodMode)return;
  P.ragdoll=true;P.ragTimer=0;P.sp=0;P.wh=0;P.wobbleT=0;P.wobbleAmp=0;$('whhud').classList.add('hide');
  $('crashtitle').textContent=title||'WIPEOUT!';$('crashsub').textContent=sub||'You fell off your bike!';$('crashpop').classList.remove('hide');
}
function reset(){
  Object.assign(P,{x:A,z:0,h:0,sp:0,vy:0,rx:0,steer:0,lean:0,onFoot:false,inCar:null,stand:0,standTgt:0,wh:0,whTime:0,whPayTimer:0,whEarned:0,whLegend:false,wobbleT:0,wobbleAmp:0,air:false,airT:0,flipsDone:0,flipAccum:0,ragdoll:false,nitro:0,cool:0,t:0,gi:0});
  P.y=hgt(A,0);gates.forEach(g=>g.gp.visible=gm=='ta');$('crashpop').classList.add('hide');
}
function toggleCarOrBike(){
  if(!P.onFoot){P.onFoot=true;P.x-=Math.sin(P.h)*1.5;P.z-=Math.cos(P.h)*1.5;P.y=hgt(P.x,P.z);P.vy=5.5;P.wh=0;P.wobbleT=0;P.wobbleAmp=0;P.air=false;msg('JUMPED OFF! Press L to recall bike',2.0);}
  else recallBikeHere();
}
function recallBikeHere(){P.onFoot=false;P.sp=0;P.wh=0;P.wobbleT=0;P.wobbleAmp=0;P.air=false;P.y=hgt(P.x,P.z);bike.position.set(P.x,P.y,P.z);bike.rotation.set(0,P.h,0);msg('BIKE SPAWNED HERE!',1.4);}

$('btnRespawn').onclick=()=>{reset();msg('RESPAWNED!',1.2);};
$('btnMainMenu').onclick=()=>{toMenu();};
$('specNext').onclick=()=>{const ids=[...peers.keys()];if(!ids.length)return;spectatePeer(ids[(ids.indexOf(spectatingId)+1)%ids.length]);};
$('specExit').onclick=()=>{spectatingId=null;$('specbar').classList.add('hide');};

function handleSpaceAction(){
  if(mode!='play'||P.ragdoll)return;
  const now=performance.now();
  if(now-P.lastSpaceT<340){P.lastSpaceT=0;toggleCarOrBike();}
  else{P.lastSpaceT=now;if(!P.onFoot&&!P.air){P.vy=8.5;P.air=true;P.flipAccum=0;P.flipsDone=0;}}
}

function setupRobloxStick(){
  const base=$('joyBase'),stick=$('joyStick');
  if(!base||!stick)return;
  let activeId=null;const maxR=38;
  const resetStick=()=>{activeId=null;stick.style.transform='translate(0px,0px)';keys.KeyA=keys.KeyD=keys.KeyW=keys.KeyS=0;};
  const moveStick=e=>{
    if(e.pointerId!==activeId)return;
    const r=base.getBoundingClientRect();let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);
    const dist=Math.hypot(dx,dy);if(dist>maxR){dx=dx/dist*maxR;dy=dy/dist*maxR;}
    stick.style.transform=`translate(${dx}px,${dy}px)`;
    const nx=dx/maxR,ny=dy/maxR;
    keys.KeyA=nx<-.25?1:0;keys.KeyD=nx>.25?1:0;keys.KeyW=ny<-.28?1:0;keys.KeyS=ny>.28?1:0;
  };
  base.addEventListener('pointerdown',e=>{e.preventDefault();initAudio();activeId=e.pointerId;base.setPointerCapture(e.pointerId);moveStick(e);});
  base.addEventListener('pointermove',moveStick);
  base.addEventListener('pointerup',resetStick);base.addEventListener('pointercancel',resetStick);base.addEventListener('lostpointercapture',resetStick);
}
setupRobloxStick();

function setupTouchControls(){
  document.querySelectorAll('#touchControls [data-key]').forEach(btn=>{
    const code=btn.dataset.key,release=()=>{keys[code]=0;btn.classList.remove('down');};
    btn.addEventListener('pointerdown',e=>{e.preventDefault();keys[code]=1;btn.classList.add('down');btn.setPointerCapture(e.pointerId);initAudio();});
    btn.addEventListener('pointerup',release);btn.addEventListener('pointercancel',release);btn.addEventListener('lostpointercapture',release);
  });
  document.querySelectorAll('#touchControls [data-action]').forEach(btn=>{
    const act=btn.dataset.action;
    const release=()=>{if(act==='wheelie')keys.ShiftLeft=0;btn.classList.remove('down');};
    btn.addEventListener('pointerdown',e=>{
      e.preventDefault();initAudio();btn.classList.add('down');btn.setPointerCapture(e.pointerId);
      if(act==='wheelie'){keys.ShiftLeft=1;if(!P.air&&!P.onFoot&&P.sp>1)P.wh=Math.max(P.wh,.36);}
      if(act==='jump')handleSpaceAction();
      if(act==='interact')toggleCarOrBike();
      if(act==='nitro'&&P.cool<=0){P.nitro=ownedGear.includes('g_tank')?5.5:4;P.cool=nitroCdBase;msg('NITROUS BOOST!');}
      if(act==='recall')recallBikeHere();
      if(act==='shop'){nav(4);panel('shop');}
    });
    btn.addEventListener('pointerup',release);btn.addEventListener('pointercancel',release);btn.addEventListener('lostpointercapture',release);
  });
}
setupTouchControls();

const burger=$('burgerMenu');
$('topMenuBtn').onclick=()=>burger.classList.toggle('hide');
$('topShopBtn').onclick=()=>{burger.classList.add('hide');nav(4);panel('shop');};
$('mMenu').onclick=()=>{burger.classList.add('hide');toMenu();};
$('mResume').onclick=()=>{burger.classList.add('hide');if(mode!=='play')start(gm||'free');};
$('mShop').onclick=()=>{burger.classList.add('hide');panel('shop');};
$('mGarage').onclick=()=>{burger.classList.add('hide');panel('rider');};
$('mMaps').onclick=()=>{burger.classList.add('hide');panel('maps');};
$('mSettings').onclick=()=>{burger.classList.add('hide');panel('settings');};

addEventListener('keydown',e=>{
  if(e.target&&(e.target.tagName==='INPUT'))return;if(e.repeat)return;
  keys[e.code]=1;initAudio();
  if(e.code==='Enter'&&mode==='play'&&!$('chatbox').classList.contains('hide'))return;
  if(e.code==='Enter'&&mode==='play'){e.preventDefault();$('chatbox').classList.remove('hide');$('chatinput').focus();return;}
  if(e.code==='Escape'&&mode==='play'&&!$('chatbox').classList.contains('hide')){$('chatbox').classList.add('hide');return;}
  if(e.code==='Escape'&&mode==='play'){e.preventDefault();$('padmenu').classList.toggle('hide');return;}
  if(mode=='play'&&!P.ragdoll){
    if(e.code=='KeyL'&&P.onFoot){recallBikeHere();return;}
    if(e.code=='Space')handleSpaceAction();
    if(e.code=='KeyF'&&P.onFoot)toggleCarOrBike();
    if(e.code=='KeyQ'&&!P.onFoot){P.standTgt=P.standTgt>.5?0:1;}
    if(e.code=='KeyR'&&P.cool<=0){P.nitro=ownedGear.includes('g_tank')?5.5:4;P.cool=nitroCdBase;msg('NITROUS BOOST!');}
    if(e.code=='KeyB')panel('shop');
    if(e.code=='KeyO')panel('settings');
    if(e.code=='KeyT'&&ownerMode)panel('owner');
  }
});
addEventListener('keyup',e=>keys[e.code]=0);
addEventListener('blur',()=>{for(const k in keys)keys[k]=0;});

const N=340,pp=new Float32Array(N*3),pv=new Float32Array(N*3),ps=new Float32Array(N),pa=new Float32Array(N),pc=new Float32Array(N*3),pl=new Float32Array(N),pm=new Float32Array(N);let pi=0;
const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3));pg.setAttribute('s',new T.BufferAttribute(ps,1));pg.setAttribute('a',new T.BufferAttribute(pa,1));pg.setAttribute('c',new T.BufferAttribute(pc,3));
const pts=new T.Points(pg,new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'attribute float s;attribute float a;attribute vec3 c;varying float va;varying vec3 vc;void main(){va=a;vc=c;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=s*260./-m.z;gl_Position=projectionMatrix*m;}',fragmentShader:'varying float va;varying vec3 vc;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(vc,va*(1.-d*d));}'}));pts.frustumCulled=false;scene.add(pts);
function emit(x,y,z,vx,vy,vz,life,col,sz){const i=pi++%N;pp.set([x,y,z],i*3);pv.set([vx,vy,vz],i*3);pl[i]=pm[i]=life;pc.set([col.r,col.g,col.b],i*3);ps[i]=sz}
const tmp=new T.Color();
function parts(dt){for(let i=0;i<N;i++){if(pl[i]<=0){pa[i]=0;continue}pl[i]-=dt;pp[i*3]+=pv[i*3]*dt;pp[i*3+1]+=pv[i*3+1]*dt;pp[i*3+2]+=pv[i*3+2]*dt;pv[i*3+1]+=.6*dt;pa[i]=Math.max(0,pl[i]/pm[i])*.6;ps[i]+=dt*1.2}for(const a of['position','s','a','c'])pg.attributes[a].needsUpdate=true}

function emitTailSparks(intensity){
  bike.updateMatrixWorld();
  const tip=v(0,.72,-1.02).applyMatrix4(bike.matrixWorld);
  const count=Math.min(12,Math.ceil(3+intensity*9));
  for(let i=0;i<count;i++){
    const spread=(Math.random()-.5)*6.5;
    emit(
      tip.x+(Math.random()-.5)*.25,
      Math.max(hgt(tip.x,tip.z)+.08,tip.y),
      tip.z+(Math.random()-.5)*.25,
      -Math.sin(P.h)*4+spread,
      1.8+Math.random()*4.2*intensity,
      -Math.cos(P.h)*4+(Math.random()-.5)*6.5,
      .28+Math.random()*.25,
      tmp.set(i%3===0?0xffffff:(i%2?0xffd400:0xff6a1a)),
      .85+Math.random()*.6
    );
  }
}

let netTimer=0;
function update(dt){
  const nowS=performance.now()*0.003;
  for(const cd of CASH_DROPS){if(cd.taken)continue;cd.mesh.rotation.y+=2.2*dt;cd.mesh.position.y=cd.baseY+Math.sin(nowS+cd.x)*0.28;if(Math.hypot(P.x-cd.x,P.z-cd.z)<3.6){cd.taken=true;cd.mesh.visible=false;addMoney(cd.amt,'FOUND CASH!');}}
  if(eggMesh&&!eggCollected){eggMesh.rotation.y+=1.5*dt;eggMesh.position.y=hgt(EGG_POS.x,EGG_POS.z)+1.6+Math.sin(performance.now()*0.004)*0.35;if(Math.hypot(P.x-EGG_POS.x,P.z-EGG_POS.z)<5.5){eggCollected=true;eggMesh.visible=false;addMoney(1000,'EASTER EGG UNWRAPPED!');}}
  const distEdge=BOUND-Math.max(Math.abs(P.x),Math.abs(P.z));
  if(barrierMat)barrierMat.opacity=distEdge<45?Math.min(0.75,0.18+(45-distEdge)/55):0.14;

  netTimer+=dt;
  if(netSocket&&netSocket.readyState===WebSocket.OPEN&&netStatus==='online'&&mode==='play'&&gm==='online'&&netTimer>0.05){
    netTimer=0;sendNet({type:'state',id:myId,name:username,map:MK,x:P.x,y:P.y,z:P.z,h:P.h,col:bm.body.color.getHex(),colors:peerColourData(),bikeStyle,hatStyle,faceStyle,owner:ownerMode,rx:P.rx,air:P.air,onFoot:P.onFoot});
  }
  const nowMs=Date.now();
  for(const [id,p] of peers){if(nowMs-p.lastSeen>6000){removePeer(id);continue;}p.mesh.position.set(p.x,p.y,p.z);p.mesh.rotation.y=p.h;}

  const k=keys,thr=k.KeyW||k.ArrowUp,rev=k.KeyS||k.ArrowDown,brk=k.ControlLeft||k.ControlRight,st=(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0),whKey=k.ShiftLeft||k.ShiftRight;
  P.t+=dt;if(P.msgT>0&&(P.msgT-=dt)<=0)$('msg').textContent='';if(P.nitro>0)P.nitro-=dt;if(P.cool>0)P.cool-=dt;

  if(P.onFoot){
    const wMax=(P.nitro>0?18:9.5)*(ownerMode?ownerSpeed:1),moveF=(thr?1:0)-(rev?1:0);
    if(st!==0)P.h-=st*dt*2.6;
    P.walkSp=moveF*wMax;P.x=Math.max(-BOUND+3,Math.min(BOUND-3,P.x+Math.sin(P.h)*P.walkSp*dt));P.z=Math.max(-BOUND+3,Math.min(BOUND-3,P.z+Math.cos(P.h)*P.walkSp*dt));P.y=hgt(P.x,P.z);
    $('prompt').classList.remove('hide');$('prompt').textContent='ON FOOT · Joystick/WASD Walk · L = Spawn Bike';
    $('spd').innerHTML=Math.round(Math.abs(P.walkSp)*(speedUnit==='mph'?2.23694:3.6))+'<small> '+speedUnit+'</small>';
    updateAudio(0,false,false,0);return;
  }

  $('prompt').classList.add('hide');
  const fx=Math.sin(P.h),fz=Math.cos(P.h),gh0=hgt(P.x,P.z),topMs=getTopMs()*(ownerMode?ownerSpeed:1),mx=P.nitro>0?topMs*1.45:topMs;
  brkMat.color.setHex(brk?0xff1a1a:0x550000);P.stand+=(P.standTgt-P.stand)*Math.min(1,9*dt);

  if(!P.air){
    if(brk){P.sp*=Math.max(0,1-5.5*dt);if(Math.abs(P.sp)<0.12)P.sp=0;}
    else if(thr){if(P.sp<0)P.sp*=Math.max(0,1-5.5*dt);P.sp+=(mx-P.sp)*Math.min(1,2.8*dt)+11*dt;if(P.sp>mx)P.sp=mx;}
    else if(rev){if(P.sp>0)P.sp*=Math.max(0,1-5.5*dt);P.sp+=(-18-P.sp)*Math.min(1,2.8*dt)-7*dt;if(P.sp<-18)P.sp=-18;}
    else{P.sp*=Math.max(0,1-1.6*dt);if(Math.abs(P.sp)<0.12)P.sp=0;}
    if(gh0<-.6)P.sp*=1-2.0*dt;
    const turnRate=2.05-Math.min(1.0,Math.abs(P.sp)/60),revSign=P.sp<-0.2?-1:1;
    P.h-=st*dt*turnRate*(Math.abs(P.sp)>0.2?Math.min(1,Math.abs(P.sp)/6):0)*revSign;
  } else P.h-=st*dt*.95;

  if(!P.air&&(P.sp>1||whKey)){
    if(whKey)P.wh+=1.55*dt;else P.wh-=0.95*dt;
    P.wh=Math.max(0,Math.min(1.12,P.wh));

    if(P.wh>=0.92){
      P.wobbleT+=dt;
      const prog=Math.min(1,P.wobbleT/2.0);
      P.wobbleAmp=(0.05+prog*0.42)*Math.sin(P.wobbleT*38);
      P.h+=P.wobbleAmp*dt*14;
      P.lean=P.wobbleAmp*1.4;
      emitTailSparks(0.35+prog*0.95);
      if(P.wobbleT>=2.0){
        P.wobbleT=0;P.wobbleAmp=0;
        triggerWipeout('DEATH WOBBLE!','You pulled back too far and lost control!');
        return;
      }
    } else {
      P.wobbleT=Math.max(0,P.wobbleT-dt*2.5);
      P.wobbleAmp=0;
    }

    if(P.wh>0.28){
      P.whTime+=dt;P.whPayTimer+=dt;
      if(P.whPayTimer>=0.5){P.whPayTimer-=0.5;const pay=P.whTime>=30?2:1;money+=pay;P.whEarned+=pay;saveData();}
      if(P.whTime>=30&&!P.whLegend){P.whLegend=true;addMoney(500,'30s WHEELIE LEGEND!');}
    } else{P.whTime=0;P.whPayTimer=0;P.whEarned=0;P.whLegend=false;}
  } else if(!P.air){
    P.wh=Math.max(0,P.wh-1.5*dt);P.whTime=0;P.whPayTimer=0;P.whEarned=0;P.whLegend=false;P.wobbleT=0;P.wobbleAmp=0;
  }

  if(P.wh>0.2&&!P.air){
    $('whhud').classList.remove('hide');$('whf').style.width=Math.min(100,(P.wh/1.08)*100)+'%';
    $('whf').style.background=P.wh>0.9?'#ff3b30':(P.wh>0.34?'#2ecc71':'#ffd400');
    $('wht').textContent=P.wobbleT>0?('WOBBLE '+(2-P.wobbleT).toFixed(1)+'s!'):('WHEELIE '+P.whTime.toFixed(1)+'s · +$'+P.whEarned);
  } else $('whhud').classList.add('hide');

  P.x=Math.max(-BOUND+3,Math.min(BOUND-3,P.x+fx*P.sp*dt));
  P.z=Math.max(-BOUND+3,Math.min(BOUND-3,P.z+fz*P.sp*dt));
  if(hitBuilding(P.x,P.z)){triggerWipeout('BUILDING CRASH!','You hit a building!');return;}
  for(const[ox,oz,r]of OBS){const dx=P.x-ox,dz=P.z-oz,d=Math.hypot(dx,dz);if(d<r+.7&&P.y<hgt(ox,oz)+8){P.sp*=.3;P.x=ox+(d>0?dx/d:1)*(r+.75);P.z=oz+(d>0?dz/d:0)*(r+.75)}}
  const gh=hgt(P.x,P.z),free=P.y+P.vy*dt-12*dt*dt;
  if(P.air){
    P.airT+=dt;const flipSpeed=(Math.PI*2)/1.5;
    if(k.KeyW||k.ArrowUp){const dRot=flipSpeed*dt;P.rx+=dRot;P.flipAccum+=dRot;if(P.flipAccum>=Math.PI*2){P.flipAccum-=Math.PI*2;P.flipsDone++;addMoney(120*P.flipsDone,'FRONT FLIP x'+P.flipsDone+'!');}}
    else if(k.KeyS||k.ArrowDown){const dRot=flipSpeed*dt;P.rx-=dRot;P.flipAccum+=dRot;if(P.flipAccum>=Math.PI*2){P.flipAccum-=Math.PI*2;P.flipsDone++;addMoney(120*P.flipsDone,'BACKFLIP x'+P.flipsDone+'!');}}
    if(free<=gh){P.y=gh;P.vy=0;P.air=false;P.rx=0;P.airT=0;P.flipAccum=0;P.flipsDone=0;}
    else{P.y=free;P.vy-=24*dt;}
  } else if(free>gh+.12&&P.vy>1.5){P.air=true;P.y=free;P.vy-=24*dt;P.airT=0;P.flipAccum=0;P.flipsDone=0;}
  else{P.vy=Math.max(-30,Math.min(30,(gh-P.y)/dt));P.y=gh;const tr=-Math.atan((hgt(P.x+fx*.62,P.z+fz*.62)-hgt(P.x-fx*.62,P.z-fz*.62))/1.24);P.rx+=(tr-P.rx)*Math.min(1,14*dt);}

  P.steer+=(st*.5-P.steer)*Math.min(1,10*dt);
  if(P.wobbleT<=0)P.lean+=(st*Math.min(Math.abs(P.sp)/30,1)*.52-P.lean)*Math.min(1,6*dt);
  P.spin+=P.sp/.34*dt*(brk&&!P.air?.3:1);
  if(P.nitro>0)for(let i=0;i<3;i++)emit(P.x-fx*1.1,P.y+.5,P.z-fz*1.1,-fx*8+(Math.random()-.5),(Math.random()-.5),-fz*8+(Math.random()-.5),.3,tmp.set(i%2?0xff7a1a:0xffd23a),.7);

  if(mode=='play'&&gm=='ta'){
    const g=gates[P.gi];gates.forEach((q,i)=>q.gp.children.forEach(c=>c.material.color.set(i==P.gi?0x33ff77:0xffcc00)));
    if(g&&Math.hypot(P.x-g.x,P.z-g.z)<9){P.gi++;if(P.gi>=4){const lt=P.t;P.best=P.best?Math.min(P.best,lt):lt;const lapReward=100*Math.pow(2,lapsDone);lapsDone++;addMoney(lapReward,'LAP '+lapsDone+' ('+lt.toFixed(1)+'s)!');P.gi=0;P.t=0;}}
    $('lap').textContent='Lap '+(lapsDone+1)+' · '+P.t.toFixed(1)+'s · Best '+(P.best?P.best.toFixed(2)+'s':'--');
  } else $('lap').textContent=(gm=='online'?'Online Room: '+roomCode+' · ':'')+(eggCollected?'Egg Found! ':'SE Corner = $1,000 Egg');
  $('cash').textContent='$'+money.toLocaleString();$('topcash').textContent='$'+money.toLocaleString();
  $('spd').innerHTML=Math.round(Math.abs(P.sp)*(speedUnit==='mph'?2.23694:3.6))+'<small> '+speedUnit+'</small>';
  $('nf').style.width=(P.nitro>0?P.nitro/4*100:Math.max(0,100-P.cool/nitroCdBase*100))+'%';
  $('nt').textContent=P.nitro>0?'NITROUS ACTIVE':P.cool>0?'Nitrous ready in '+Math.ceil(P.cool)+'s':'Nitrous ready (R)';
  updateAudio(P.sp,thr,brk,P.nitro);
}

function place(){
  if(!P.onFoot){bike.position.set(P.x,P.y+(P.air?0:.62*Math.sin(Math.min(1.05,P.wh))),P.z);bike.rotation.set(P.rx-Math.min(1.05,P.wh),P.h,P.lean);}
  else bike.position.y=hgt(bike.position.x,bike.position.z);
  fork.rotation.y=P.steer+(P.wobbleAmp||0);rw.rotation.x=fw.rotation.x=P.spin;grips[1].rotation.x=(keys.KeyW?.5:0);pose();
}
let cy_=0;
function cams(dt,t){
  if(mode=='play'){
    cy_+=(Math.atan2(Math.sin(P.h-cy_),Math.cos(P.h-cy_)))*Math.min(1,10*dt);
    const d=(P.onFoot?5.2:7.1)/Math.max(.7,Math.min(1.5,cameraZoom));
    const shake=(screenShake&&P.wobbleT>0)?(Math.random()-.5)*P.wobbleAmp*.9:0;
    const pos=v(P.x-Math.sin(cy_)*d+shake,P.y+(P.onFoot?2.4:3.05)+cameraPitch*5+shake,P.z-Math.cos(cy_)*d);
    pos.y=Math.max(pos.y,hgt(pos.x,pos.z)+1);cam.position.lerp(pos,Math.min(1,10*dt));
    cam.lookAt(P.x+Math.sin(cy_)*4.2,P.y+(P.onFoot?1.35:1.45)-cameraPitch*3.5,P.z+Math.cos(cy_)*4.2);
  } else{
    const a=t*.0003+.8;cam.position.set(P.x+Math.cos(a)*4.6,P.y+1.55,P.z+Math.sin(a)*4.6);cam.lookAt(P.x,P.y+1.15,P.z);
  }
  sun.position.set(P.x+80,P.y+120,P.z+60);sun.target.position.set(P.x,P.y,P.z);
}
let last=performance.now();
setInterval(()=>{const now=performance.now(),dt=Math.min(.05,(now-last)/1000||.016);last=now;if(mode=='play')update(dt);place();parts(dt);cams(dt,now);R.render(scene,cam);},16);

const ROWS=[['body','Bike colour'],['frame','Bike frame'],['seat','Bike seat'],['tire','Tyres'],['plate','Number plate'],['jersey','Jersey'],['pants','Pants'],['helmet','Helmet / Hat'],['visor','Visor'],['glove','Gloves']];
function panel(t){
  const p=$('panel');p.classList.remove('hide');p.innerHTML='';
  const hdr=document.createElement('h2');
  const titles={maps:'Choose Map',shop:'Shop · $'+money.toLocaleString(),rider:'Garage',online:'Online Multiplayer',settings:'Settings',owner:'Owner Panel'};
  hdr.innerHTML='<span>'+titles[t]+'</span><button class="optbtn" id="pclose">X</button>';
  p.appendChild(hdr);$('pclose').onclick=()=>p.classList.add('hide');

  if(t==='shop'){
    const hM=document.createElement('h3');hM.textContent='Engines';p.appendChild(hM);
    MOTORS.forEach(m=>{
      const owned=ownedMotors.includes(m.id),active=activeMotor==m.id,d=document.createElement('div');d.className='shop-item';
      d.innerHTML='<div><b>'+m.n+'</b><small>'+m.desc+'</small></div>';
      const btn=document.createElement('button');btn.className='buybtn'+(active?' owned':'');btn.textContent=active?'EQUIPPED':owned?'EQUIP':'$'+m.cost;btn.disabled=!owned&&money<m.cost;
      btn.onclick=()=>{if(owned)activeMotor=m.id;else if(money>=m.cost){money-=m.cost;ownedMotors.push(m.id);activeMotor=m.id;}saveData();$('topcash').textContent='$'+money.toLocaleString();panel('shop');};
      d.appendChild(btn);p.appendChild(d);
    });
    const hB=document.createElement('h3');hB.textContent='Speed Boosts';p.appendChild(hB);
    BOOSTS.forEach(b=>{
      const d=document.createElement('div');d.className='shop-item';
      d.innerHTML='<div><b>'+b.n+'</b><small>'+b.desc+'</small></div>';
      const btn=document.createElement('button');btn.className='buybtn';btn.textContent='$'+b.cost;btn.disabled=money<b.cost;
      btn.onclick=()=>{if(money>=b.cost){money-=b.cost;if(b.id=='b_nitro'){P.cool=0;nitroCdBase=Math.max(3,nitroCdBase-2);}if(b.id=='b_turbo')permBoost+=25;saveData();$('topcash').textContent='$'+money.toLocaleString();panel('shop');}};
      d.appendChild(btn);p.appendChild(d);
    });
    const hG=document.createElement('h3');hG.textContent='Gear & Upgrades';p.appendChild(hG);
    GEAR_ITEMS.forEach(g=>{
      const owned=ownedGear.includes(g.id),d=document.createElement('div');d.className='shop-item';
      d.innerHTML='<div><b>'+g.n+'</b><small>'+g.desc+'</small></div>';
      const btn=document.createElement('button');btn.className='buybtn'+(owned?' owned':'');btn.textContent=owned?'OWNED':'$'+g.cost;btn.disabled=owned||money<g.cost;
      btn.onclick=()=>{if(!owned&&money>=g.cost){money-=g.cost;ownedGear.push(g.id);if(g.id==='g_chrome')bm.frame.metalness=.95;saveData();$('topcash').textContent='$'+money.toLocaleString();panel('shop');}};
      d.appendChild(btn);p.appendChild(d);
    });
  } else if(t=='maps'){
    for(const k in MAPS){const b=document.createElement('button');b.className='map'+(k==MK?' on':'');b.textContent=MAPS[k].n;b.onclick=()=>{loadMap(k,gm!='ta');reset();place();panel('maps')};p.appendChild(b)}
  } else if(t=='online'){
    const r=document.createElement('div');r.className='row';r.innerHTML='<p>Room Code</p><div class="code-box"><input type="text" id="rcin" value="'+roomCode+'"><button class="buybtn" id="rcjoin">Join</button></div>';p.appendChild(r);
    $('rcjoin').onclick=()=>{connectRoom($('rcin').value);start('online');p.classList.add('hide');};
  } else if(t=='settings'){
    const b=document.createElement('button');b.className='map'+(lessFPS?' on':'');b.textContent='Less FPS Mode: '+(lessFPS?'ON':'OFF');
    b.onclick=()=>{lessFPS=!lessFPS;R.setPixelRatio(lessFPS?Math.min(devicePixelRatio,.75):Math.min(devicePixelRatio,2));R.shadowMap.enabled=!lessFPS;saveData();panel('settings');};p.appendChild(b);
    const codeRow=document.createElement('div');codeRow.className='code-box';codeRow.innerHTML='<input type="password" id="ownerCodeInput" placeholder="Owner code"><button class="buybtn" id="ownerUnlockBtn">UNLOCK</button>';p.appendChild(codeRow);
    $('ownerUnlockBtn').onclick=()=>{const val=($('ownerCodeInput').value||'').trim().toLowerCase();if(val==='jaxon2026webs'||val==='jaxonownsthegame'){ownerMode=true;updateNameSprite(myTag,username,'#0b1020','#00d2ff',true);msg('OWNER UNLOCKED');}else msg('Wrong code');};
  } else {
    const rName=document.createElement('div');rName.className='row';rName.innerHTML='<p>Username & Number</p><div style="display:flex;gap:8px"><input type="text" id="un" maxlength="16" value="'+username+'"><input type="number" id="nn" min="1" max="999" value="'+num+'"></div>';p.appendChild(rName);
    $('un').oninput=e=>{username=e.target.value||'RIDER';$('chipname').textContent=username;saveData();};
    $('nn').oninput=e=>{num=e.target.value||0;$('cn').textContent=num;drawNum();saveData();};
    ROWS.forEach(([k,l])=>{const r=document.createElement('div');r.className='row';r.innerHTML='<p>'+l+'</p>';const w=document.createElement('div');w.className='sws';PAL.forEach(c=>{const i=document.createElement('i');i.style.background='#'+c.toString(16).padStart(6,'0');i.onclick=()=>{rainbowMode=false;bm[k].color.set(c);customColors[k]='#'+c.toString(16).padStart(6,'0');if(k=='plate')drawNum();saveData();};w.appendChild(i)});r.appendChild(w);p.appendChild(r);});
  }
}

function spectatePeer(id){if(!peers.has(id))return;if(mode!='play')start('online');spectatingId=id;$('specbar').classList.remove('hide');}
function nav(i){['b1','b2','b6','b3','b5','b7'].forEach((b,j)=>$(b).classList.toggle('on',j==i))}
function start(g){
  if(g!=='online')disconnectRoom();gm=g;mode='play';cameraPitch=0.12;initAudio();spectatingId=null;$('padmenu').classList.add('hide');$('tutorialpop').classList.add('hide');
  clearBots();loadMap(MK,g!='ta');reset();cy_=P.h;$('nav').classList.add('hide');$('chip').classList.add('hide');$('panel').classList.add('hide');$('hud').classList.remove('hide');
}
function toMenu(){
  disconnectRoom();mode='menu';spectatingId=null;clearBots();$('padmenu').classList.add('hide');$('tutorialpop').classList.add('hide');
  $('nav').classList.remove('hide');$('chip').classList.remove('hide');$('hud').classList.add('hide');$('whhud').classList.add('hide');$('crashpop').classList.add('hide');$('prompt').classList.add('hide');$('specbar').classList.add('hide');
  P.sp=0;loadMap(MK,false);reset();$('panel').classList.add('hide');
}
$('b1').onclick=()=>start('ta');$('b2').onclick=()=>start('free');$('b6').onclick=()=>{nav(2);panel('online')};$('b3').onclick=()=>{nav(3);panel('maps')};$('b5').onclick=()=>{nav(4);panel('shop')};$('b7').onclick=()=>{nav(5);panel('settings')};
$('chipname').textContent=username;$('cn').textContent=num;$('topcash').textContent='$'+money.toLocaleString();
randomColors();applySavedColors();loadMap('city',false);reset();
$('help').style.display=showHints?'':'none';
R.setPixelRatio(lessFPS?Math.min(devicePixelRatio,.75):Math.min(devicePixelRatio,2));
R.shadowMap.enabled=!lessFPS;snowPoints.visible=snowOn;
