(()=>{
  if(window.__GFX_PATCHED__)return;
  window.__GFX_PATCHED__=true;

  const hemi=scene.children.find(o=>o.isHemisphereLight)||null;
  if(hemi){hemi.intensity=.2;}
  if(typeof sun!=='undefined'&&sun){
    sun.intensity=1;
    if(sun.shadow&&sun.shadow.camera){
      Object.assign(sun.shadow.camera,{left:-42,right:42,top:42,bottom:-42});
      sun.shadow.camera.updateProjectionMatrix();
    }
    if(sun.shadow){sun.shadow.bias=-.0002;sun.shadow.normalBias=.025;}
  }

  for(const k of['body','helmet']){
    if(!bm||!bm[k])continue;
    const a=bm[k],b=new T.MeshPhysicalMaterial({color:a.color,roughness:.28,metalness:.25});
    scene.traverse(o=>{if(o.material===a)o.material=b});
    bm[k]=b;
  }

  const gone=(g,x,y,z)=>{if(!g)return;g.children.filter(o=>o.isMesh&&o.position.distanceTo(v(x,y,z))<.001).forEach(o=>g.remove(o))};
  [[0,.55,-.05],[0,.4,.05],[0,.4,-.3],[.21,.56,-.4],[.21,.64,-.78]].forEach(p=>gone(bike,...p));
  gone(fork,0,-.27,.12);
  [rw,fw].forEach(w=>{
    if(!w||!bm||!bm.metal)return;
    const r=new T.Mesh(new T.TorusGeometry(.205,.022,8,36),bm.metal);
    r.rotation.y=1.5708;w.add(r);
  });

  // ===== GRAPHICS UPGRADE =====
  function nmap(str,rep_){
    const n=256,a=new Float32Array(n*n),d=new Uint8Array(n*n*4),id=(x,y)=>((y+n)%n)*n+(x+n)%n;
    for(let i=0;i<n*n;i++)a[i]=Math.random()*.7;
    for(let s=0;s<800;s++){
      const px=Math.random()*n|0,py=Math.random()*n|0,r=2+Math.random()*4|0;
      for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){const q=1-(x*x+y*y)/(r*r);if(q>0)a[id(px+x,py+y)]+=q}
    }
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const nx=(a[id(x-1,y)]-a[id(x+1,y)])*str,ny=(a[id(x,y-1)]-a[id(x,y+1)])*str,l=Math.hypot(nx,ny,1);
      d.set([nx/l*127+128,ny/l*127+128,127/l+128,255],id(x,y)*4);
    }
    const t=new T.DataTexture(d,n,n,T.RGBAFormat);
    t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep_,rep_);
    t.magFilter=t.LinearFilter;t.minFilter=t.LinearMipmapLinearFilter;
    t.generateMipmaps=true;t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());
    t.needsUpdate=true;return t;
  }

  const GN=nmap(1,220),RN=nmap(1.6,1),WN=nmap(.6,2);
  const gfxWorldGroup=new T.Group();gfxWorldGroup.name='gfxWorldGroup';

  function clearGfxWorld(){
    while(gfxWorldGroup.children.length){
      const child=gfxWorldGroup.children.pop();
      if(child.geometry)child.geometry.dispose();
      if(Array.isArray(child.material))child.material.forEach(m=>m&&m.dispose());
      else if(child.material)child.material.dispose();
    }
    if(gfxWorldGroup.parent!==world)world.add(gfxWorldGroup);
  }

  function buildRoad(){
    const S=720,C=10,p=[],uv=[],ix=[];
    for(let i=0;i<=S;i++){
      const a=i/S*Math.PI*2;
      for(let j=0;j<=C;j++){
        const k=.925+.15*j/C,x=A*Math.cos(a)*k,z=B*Math.sin(a)*k;
        p.push(x,hgt(x,z)-rampH(x,z)+.05,z);
        uv.push(j/C*5,i/S*205);
        if(i<S&&j<C){const q=i*(C+1)+j,r=q+C+1;ix.push(q,q+1,r,q+1,r+1,r)}
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(ix);g.computeVertexNormals();
    const m=new T.Mesh(g,new T.MeshStandardMaterial({
      color:M.tr,roughness:.82,normalMap:RN,normalScale:new T.Vector2(1.4,1.4),
      side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2
    }));
    m.receiveShadow=true;gfxWorldGroup.add(m);
  }

  const dm=new T.Object3D(),unit=new T.BoxGeometry(1,1,1);
  function inst(n,o){
    const count=Math.max(1,n);
    const m=new T.InstancedMesh(unit,new T.MeshStandardMaterial(o),count);
    m.count=0;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;
    gfxWorldGroup.add(m);return m;
  }
  function put(m,x,y,z,sx,sy,sz,rx,ry,rz,c){
    if(m.count>=m.instanceMatrix.count)return;
    dm.position.set(x,y,z);dm.rotation.set(rx,ry,rz,'YXZ');dm.scale.set(sx,sy,sz);dm.updateMatrix();
    m.setMatrixAt(m.count,dm.matrix);m.setColorAt(m.count,tmp.set(c));m.count++;
    m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;
  }

  function buildRamps(){
    if(!Array.isArray(RMP)||!RMP.length)return;
    const n=RMP.reduce((s,r)=>s+Math.ceil(r[3]/1.1),0);
    const deck=inst(n,{roughness:.75,normalMap:WN});
    const kerb=inst(n*2,{roughness:.5});
    const steel=inst(RMP.length*6,{roughness:.35,metalness:.8});
    for(const[rx,rz,a,L,W,H]of RMP){
      const s=Math.sin(a),c=Math.cos(a),num_=Math.ceil(L/1.1),d=L/num_;
      const at=(u,w)=>{const x=rx+u*s+w*c,z=rz+u*c-w*s;return[x,hgt(x,z)-rampH(x,z),z]};
      const f=u=>H*Math.pow(u/L,1.4),top=u=>at(u,0)[1]+f(u);
      for(let i=0;i<num_;i++){
        const u=(i+.5)*d,rise=top((i+1)*d)-top(i*d),p=at(u,0),pit=-Math.atan2(rise,d),len=Math.hypot(d,rise);
        put(deck,p[0],(top(i*d)+top((i+1)*d))/2-.06,p[2],W-4,.14,len*.94,pit,a,0,i%2?0xc08a4c:0xa9743c);
        for(const k of[-1,1]){
          const q=at(u,k*(W/2-1)),y=f(u);
          put(kerb,q[0],q[1]+y/2-.05,q[2],Math.hypot(2,y),.12,len,pit/2,a,-k*Math.atan2(y,2),(i>>1)%2?0xf2f2f2:0xd62828);
        }
      }
      const w=W/2-2;
      for(const o of[-w,-w/3,w/3,w]){const q=at(L-.2,o);put(steel,q[0],q[1]+H/2,q[2],.3,H,.3,0,a,0,0x777f88)}
      const e=at(L-.1,0);
      put(steel,e[0],e[1]+H,e[2],W-4,.2,.2,0,a,0,0xd0d4da);
      put(steel,e[0],e[1]+H/2,e[2],W-4,.14,.14,0,a,0,0x777f88);
    }
  }

  // PBR bike
  const CT=(()=>{
    const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
    for(let y=0;y<8;y++)for(let x=0;x<8;x++){
      const q=(x+y)%4<2,l=g.createLinearGradient(x*8,y*8,x*8+(q?8:0),y*8+(q?0:8));
      l.addColorStop(0,'#0b0c0e');l.addColorStop(.5,'#4a4f57');l.addColorStop(1,'#0b0c0e');
      g.fillStyle=l;g.fillRect(x*8,y*8,8,8);
    }
    const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(8,8);return t;
  })();
  const carbon=new T.MeshPhysicalMaterial({map:CT,roughness:.35,metalness:.4,clearcoat:1});
  if(bm&&bm.body)Object.assign(bm.body,{roughness:.3,metalness:.25,clearcoat:1,clearcoatRoughness:.05});
  if(bm&&bm.helmet)bm.helmet.clearcoat=1;
  if(bm&&bm.tire){bm.tire.roughness=.95;bm.tire.metalness=0;}

  function prof(pts,w,b=.02){
    const g=new T.ExtrudeGeometry(new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1]))),{depth:w-b*2,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:4});
    g.rotateY(-Math.PI/2);g.translate(w/2-b,0,0);return g;
  }
  const tube=(pts,r,m)=>add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>v(...p))),pts.length*8,r,10),m),bike,0,0,0);
  if(typeof tankMesh!=='undefined'&&tankMesh)tankMesh.geometry=prof([[-.3,-.08],[-.18,.08],[-.02,.19],[.16,.19],[.31,.04],[.22,-.1],[.04,-.15]],.34,.06);
  const seatMesh=bike&&bike.children?bike.children.find(o=>o.material===bm.seat):null;
  if(seatMesh)seatMesh.geometry=prof([[-.45,.02],[-.4,.07],[-.1,.03],[.18,.04],[.36,.11],[.38,.03],[.1,-.05],[-.3,-.04]],.22,.035);
  if(typeof fe!=='undefined'&&fe)fe.geometry=prof([[-.38,-.02],[-.3,.04],[.05,.05],[.32,0],[.28,-.06],[0,-.01]],.24);
  if(typeof shrouds!=='undefined'&&Array.isArray(shrouds)){
    const sg=prof([[-.2,.04],[.06,.14],[.26,.09],[.12,-.16],[-.02,-.1]],.055);
    shrouds.forEach(m=>{if(m)m.geometry=sg});
  }
  for(const s of[-1,1]){
    tube([[s*.05,.9,.42],[s*.13,.62,.32],[s*.13,.3,.16],[s*.12,.3,-.14],[s*.1,.6,-.26],[s*.08,.8,-.7]],.026,bm.frame);
    tube([[s*.1,.42,-.12],[s*.11,.34,-.62]],.035,bm.metal);
  }
  add(C_(.15,.25,bm.metal,24),bike,0,.38,.04).rotation.z=1.5708;
  add(C_(.095,.04,carbon,24),bike,.15,.38,.04).rotation.z=1.5708;
  add(C_(.08,.22,gearMat),bike,0,.56,.1);
  for(let i=0;i<6;i++)add(C_(.125,.016,bm.metal,20),bike,0,.49+i*.032,.1);
  add(new T.Mesh(prof([[-.2,0],[.2,0],[.27,.1],[.22,.12],[.17,.04],[-.18,.04]],.24,.01),carbon),bike,0,.2,.04);
  tube([[.05,.55,.2],[.17,.44,.25],[.19,.36,0],[.2,.54,-.34],[.2,.66,-.6]],.032,bm.metal);
  tube([[.2,.66,-.56],[.2,.75,-.94]],.064,carbon);
  tube(Array.from({length:50},(_,i)=>[Math.cos(i*.9)*.05,.44+i*.007,-.22+Math.sin(i*.9)*.05]),.011,accentMat);
  const arc=r=>Array.from({length:12},(_,i)=>[Math.cos(.65+i*.17)*r,Math.sin(.65+i*.17)*r]);
  add(new T.Mesh(prof([...arc(.47),...arc(.44).reverse()],.17,.01),bm.body),fork,0,-.51,.12);
  if(typeof rp!=='undefined'){
    [[rp.chest,.46,.44,.3],[rp.backPack,.28,.34,.16],[rp.belt,.4,.11,.27]].forEach(([m,x,y,z])=>{if(m)m.geometry=new T.SphereGeometry(.5,20,14).scale(x,y,z)});
  }

  // bounce light from sky and ground
  const PMR=new T.PMREMGenerator(R);let ENV;
  function bounce(){
    const es=new T.Scene(),g=new T.SphereGeometry(10,32,16),p=g.attributes.position,col=[],k=new T.Color();
    for(let i=0;i<p.count;i++){
      const y=p.getY(i)/10;
      if(y>0)k.set(M.sky).lerp(new T.Color(1,1,1),.35*(1-y));
      else k.set(M.g).multiplyScalar(.75);
      col.push(k.r,k.g,k.b);
    }
    g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    es.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})));
    const d=new T.Mesh(new T.SphereGeometry(1,12,8),new T.MeshBasicMaterial({color:new T.Color(5,4.4,3.6)}));
    d.position.set(4,6,3);es.add(d);
    if(ENV)ENV.dispose();
    ENV=PMR.fromScene(es,.04);
    scene.environment=ENV.texture;
    if(hemi){hemi.color.set(M.sky);hemi.groundColor.set(M.g);}
  }

  // volumetric clouds
  const nzT=(()=>{
    const n=256,r=new Uint8Array(n*n),d=new Uint8Array(n*n*4);
    for(let i=0;i<n*n;i++)r[i]=Math.random()*256;
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x;d.set([r[i],r[((y+17)%n)*n+(x+37)%n],0,255],i*4)}
    const t=new T.DataTexture(d,n,n,T.RGBAFormat);
    t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t;
  })();
  const dome=new T.Mesh(new T.SphereGeometry(2000,32,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,defines:{STEPS:matchMedia('(pointer:coarse)').matches?12:24},
    uniforms:{nz:{value:nzT},sky:{value:new T.Color()},sunD:{value:v(80,120,60).normalize()},time:{value:0},eye:{value:v(0,0,0)}},
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;uniform sampler2D nz;uniform vec3 sky,sunD,eye;uniform float time;
float N(vec3 x){vec3 p=floor(x),f=fract(x);f=f*f*(3.-2.*f);vec2 c=texture2D(nz,(p.xy+vec2(37.,17.)*p.z+f.xy+.5)/256.).rg;return mix(c.x,c.y,f.z);}
float D(vec3 p){float h=(p.y-120.)/60.;vec3 q=p*.018+vec3(time*.05,0.,0.);float f=N(q)*.53+N(q*2.1)*.27+N(q*4.3)*.13+N(q*8.7)*.07;return clamp((f-.52)*4.,0.,1.)*clamp(h*4.,0.,1.)*clamp((1.-h)*1.6,0.,1.);}
void main(){vec3 r=normalize(d);vec3 col=mix(sky,sky*vec3(.65,.76,1.),clamp(r.y*1.6,0.,1.));float s=max(dot(r,sunD),0.);col+=vec3(1.,.85,.6)*(pow(s,800.)+pow(s,12.)*.15);
if(r.y>.02){float dt=min(60./r.y,400.)/float(STEPS);float t=(120.-eye.y)/r.y+dt*fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5);vec4 a=vec4(0.);
for(int i=0;i<STEPS;i++){vec3 p=eye+r*t;float n=D(p);if(n>.01){float lit=clamp((n-D(p+sunD*12.))*1.5+.5,0.,1.);float al=n*(1.-exp(-dt*.09));a+=vec4(mix(sky*.65,vec3(1.,.97,.93),lit)*al,al)*(1.-a.a);if(a.a>.97)break;}t+=dt;}
float k=smoothstep(.02,.16,r.y);col=col*(1.-a.a*k)+a.rgb*k;}gl_FragColor=vec4(col,1.);}`
  }));
  dome.renderOrder=1;dome.frustumCulled=false;scene.add(dome);

  // soft contact shadow
  const blob=(()=>{
    const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
    const l=g.createRadialGradient(32,32,2,32,32,32);l.addColorStop(0,'rgba(0,0,0,.6)');l.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=l;g.fillRect(0,0,64,64);
    const m=new T.Mesh(new T.PlaneGeometry(.9,2).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6}));
    scene.add(m);return m;
  })();

  function gfxTick(){
    const u=dome.material.uniforms;
    dome.visible=!lessFPS;
    dome.position.copy(cam.position);
    u.eye.value.copy(cam.position);
    u.time.value=performance.now()/1000;
    if(scene.fog)u.sky.value.copy(scene.fog.color);
    const x=bike.position.x,z=bike.position.z,g=hgt(x,z);
    blob.visible=!lessFPS&&!P.onFoot&&P.inCar===null;
    blob.position.set(x,g+.08,z);
    blob.rotation.set(P.air?0:P.rx,bike.rotation.y,0,'YXZ');
    blob.material.opacity=Math.max(0,1-(bike.position.y-g)/3);
  }

  const MATS=new Map();
  function upgrade(){
    clearGfxWorld();
    world.traverse(o=>{
      const s=o.material;
      if(!o.isMesh||!s||!s.isMeshLambertMaterial)return;
      if(s.vertexColors){
        const p=o.geometry.attributes.position,c=o.geometry.attributes.color,base=new T.Color(M.g),tr=new T.Color(M.tr);
        for(let i=0;i<p.count;i++){
          const x=p.getX(i),z=p.getZ(i),h=rampH(x,z);
          if(h>0){p.setY(i,p.getY(i)-h);if(h>.05){const q=Math.abs(Math.hypot(x/A,z/B)-1)*120<9?tr:base;c.setXYZ(i,q.r,q.g,q.b)}}
        }
        p.needsUpdate=c.needsUpdate=true;o.geometry.computeVertexNormals();
        o.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,normalMap:GN,normalScale:new T.Vector2(.6,.6)});
        return;
      }
      const key=s.color.getHex()+'_'+s.opacity;
      if(!MATS.has(key))MATS.set(key,new T.MeshStandardMaterial({color:s.color,roughness:.8,transparent:s.transparent,opacity:s.opacity}));
      o.material=MATS.get(key);
    });
    buildRamps();buildRoad();bounce();
  }

  const oldLoad=loadMap,oldCams=cams;
  loadMap=(k,free)=>{oldLoad(k,free);upgrade()};
  cams=(dt,t)=>{oldCams(dt,t);gfxTick()};
  upgrade();
})();
