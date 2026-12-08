window.createProbeRig=function(T,scene,kit){
 const root=new T.Group();scene.add(root);
 const material=(color,metalness=0,roughness=.45)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const copper=material(0xb67c51,.72),steel=material(0x9da59d,.78),black=material(0x242e2d),red=material(0xb35433),blue=material(0x377f95),gold=material(0xcfad70,.62);
 const boxGeo=new T.BoxGeometry(1,1,1),round=new T.CylinderGeometry(1,1,1,24),geos=new Set([boxGeo,round]),mats=new Set([copper,steel,black,red,blue,gold]),textures=[];
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 function mesh(parent,g,m,x,y,z,sx,sy,sz){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);o.castShadow=true;return o}
 const box=(p,m,x,y,z,w,h,d)=>mesh(p,boxGeo,m,x,y,z,w,h,d);
 const finishGauge=(c,m,r)=>{const x=material(c,m,r);mats.add(x);return x};
 // Nevidno območje za ogled s tipko I (opis komponente, brez dejanja).
 const hitMat=material(0xffffff);hitMat.transparent=true;hitMat.opacity=0;hitMat.depthWrite=false;mats.add(hitMat);
 function infoHit(parent,id,x,y,z,w,h,d){const m=box(parent,hitMat,x,y,z,w,h,d);m.castShadow=m.receiveShadow=false;m.userData.fieldId=id;return m}
 // Raztezna posoda: valj z obokanima dnoma, varjenima šivoma, ventilčkom s kapico zgoraj, objemko in tipsko nalepko.
 const domeGeo=new T.SphereGeometry(1,28,14,0,Math.PI*2,0,Math.PI/2);geos.add(domeGeo);
 const vesselSteel=material(0x9da59d,.78,.3);mats.add(vesselSteel);const capBlack=material(0x141819,.05,.6);mats.add(capBlack);
 function vesselDetail(parent,x,y0,y1,z,r,mat,label=true){
  const top=new T.Mesh(domeGeo,mat);top.position.set(x,y1,z);top.scale.set(r,r*.38,r);top.castShadow=true;parent.add(top);
  const bottom=new T.Mesh(domeGeo,mat);bottom.position.set(x,y0,z);bottom.scale.set(r,-r*.38,r);bottom.castShadow=true;parent.add(bottom);
  for(const y of [y0+.012,y1-.012])pipe(parent,mat,V(x,y-.004,z),V(x,y+.004,z),r+.003);
  pipe(parent,vesselSteel,V(x,y1+r*.36,z),V(x,y1+r*.36+.02,z),.01);pipe(parent,capBlack,V(x,y1+r*.36+.02,z),V(x,y1+r*.36+.04,z),.013);
  pipe(parent,vesselSteel,V(x,(y0+y1)/2-.015,z),V(x,(y0+y1)/2+.015,z),r+.006);
  if(label){const c=document.createElement('canvas');c.width=256;c.height=200;const g=c.getContext('2d');g.fillStyle='#eeeeea';g.fillRect(0,0,256,200);g.fillStyle='#b8322a';g.fillRect(0,0,256,40);
   g.fillStyle='#fff';g.font='bold 26px Arial';g.textAlign='center';g.fillText('RAZTEZNA POSODA',128,29);g.fillStyle='#222';g.font='22px Arial';
   ['Prostornina: 18 L','Predtlak: 1,0 bar','Max. tlak: 3 bar','Max. temp.: 70 °C'].forEach((t,i)=>g.fillText(t,128,72+i*34));
   const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;textures.push(tx);const m=new T.MeshBasicMaterial({map:tx,toneMapped:false});mats.add(m);
   const pg=new T.PlaneGeometry(r*.95,r*.75);geos.add(pg);const pl=new T.Mesh(pg,m);pl.position.set(x,(y0+y1)/2+(y1-y0)*.22,z+r+.002);parent.add(pl)}
 }
 // Varnostni ventil: medeninasto telo, rdeč vrtljiv gumb z rebri zgoraj (ročni preizkus) in iztok s strani.
 function safetyValve(parent,x,y,z,outlet){
  pipe(parent,gold,V(x,y-.03,z),V(x,y+.02,z),.017);for(let k=0;k<6;k++){const a=k/6*Math.PI*2;pipe(parent,gold,V(x+Math.cos(a)*.018,y-.03,z+Math.sin(a)*.018),V(x+Math.cos(a)*.018,y-.018,z+Math.sin(a)*.018),.004)}
  pipe(parent,red,V(x,y+.02,z),V(x,y+.05,z),.021);for(let k=0;k<10;k++){const a=k/10*Math.PI*2;pipe(parent,red,V(x+Math.cos(a)*.021,y+.022,z+Math.sin(a)*.021),V(x+Math.cos(a)*.021,y+.048,z+Math.sin(a)*.021),.004)}
  pipe(parent,gold,V(x,y,z),V(x+outlet.x*.04,y+outlet.y*.04,z+outlet.z*.04),.019);
 }
 function pipe(p,m,a,b,r){const delta=b.clone().sub(a),mid=a.clone().lerp(b,.5);const o=mesh(p,round,m,mid.x,mid.y,mid.z,r,delta.length(),r);o.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize());return o}
 function route(parent,material,points,r){
  const path=new T.CurvePath();let last=V(...points[0]);
  for(let i=1;i<points.length-1;i++){
   const a=V(...points[i-1]),b=V(...points[i]),c=V(...points[i+1]);
   const trim=Math.min(.12,a.distanceTo(b)*.34,c.distanceTo(b)*.34);
   const before=b.clone().addScaledVector(a.clone().sub(b).normalize(),trim);
   const after=b.clone().addScaledVector(c.clone().sub(b).normalize(),trim);
   path.add(new T.LineCurve3(last,before));path.add(new T.QuadraticBezierCurve3(before,b,after));last=after;
  }
  path.add(new T.LineCurve3(last,V(...points[points.length-1])));
  const geometry=new T.TubeGeometry(path,Math.max(20,points.length*14),r,10,false);geos.add(geometry);
  return mesh(parent,geometry,material,0,0,0,1,1,1);
 }
 function tag(p,text,x,y,z,width){
  const c=document.createElement('canvas');c.width=512;c.height=80;const g=c.getContext('2d');g.fillStyle='#172c31';g.fillRect(0,0,512,80);g.fillStyle='#f1ead3';g.font='600 51px Segoe UI';g.textAlign='center';g.fillText(text,256,59,492);
  const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;textures.push(tx);const mat=new T.MeshBasicMaterial({map:tx,toneMapped:false});mats.add(mat);const geo=new T.PlaneGeometry(width,width*80/512);geos.add(geo);const o=new T.Mesh(geo,mat);o.position.set(x,y,z);p.add(o);return o
 }
 const ports=new Map(),heads=new Map();let field=null,active=null;

 // Kotlovnica: prizidek desno od enote. Cevi pridejo iz enote ob fasadi, v kotlovnici tečejo ob steni.
 const annex=new T.Group();root.add(annex);
 const AZ=-1.9,SUP=1.134,RET=.605,X0=3.6,X1=5.95,ZF=.02,H=2.35;
 // Notranji omet: topla siva z rahlo neenakomerno strukturo, ne bela.
 const plaster=material(0xa0988a,0,.96);{
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),im=g.createImageData(256,256);let seed=7;
  for(let i=0;i<im.data.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const n=226+(seed%30)-((i>>2)%256>200?6:0);im.data.set([n,n-2,n-6,255],i)}
  g.putImageData(im,0,0);for(let k=0;k<14;k++){g.fillStyle='rgba(90,80,64,.05)';g.fillRect(Math.random()*256,0,3+Math.random()*10,256)}
  const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.repeat.set(3,3);textures.push(tx);plaster.map=tx;plaster.bumpMap=tx;plaster.bumpScale=.004}
 // Zunanjost kot hiša: lesen opaž, betonski sokl, pločevinasta obroba.
 const clad=(w,h)=>{const m=material(0x9a8f84,0,.9);mats.add(m);new T.TextureLoader().load('weathered_brown_planks.jpg',t=>{t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(w/1.94,h/1.97);textures.push(t);m.map=t;m.color.setHex(0xffffff);m.needsUpdate=true},undefined,()=>{});return m};
 const wall=(faces,x,y,z,w,h,d)=>box(annex,faces,x,y,z,w,h,d);
 const concrete=material(0x7a766e,0,.97),flashing=material(0x3a3f40,.45,.55),doorMat=material(0x3d4446,.35,.5);[concrete,flashing,doorMat].forEach(m=>mats.add(m));
 const roofMat=material(0x3c4142,.2,.8),tile=material(0x9a9c95,0,.95),insul=material(0x1f2526,.02,.9),boilerMat=material(0xe9ebe6,.25,.35);
 [plaster,roofMat,tile,insul,boilerMat].forEach(m=>mats.add(m));
 const D=ZF-AZ+.42,ZC=(AZ+ZF)/2-.1,P=plaster;
 wall([P,clad(D,H),P,P,flashing,P],X0,H/2,ZC,.12,H,D);                                  // leva stena (zunaj opaž)
 wall([P,P,P,P,clad(3.95-X0,H),P],(X0+3.95)/2,H/2,ZF,3.95-X0,H,.12);             // sprednja stena levo od vrat
 wall([P,P,P,P,clad(X1-4.85,H),P],(4.85+X1)/2,H/2,ZF,X1-4.85,H,.12);             // sprednja stena desno od vrat
 wall([P,P,P,P,clad(.9,.36),P],4.4,H-.18,ZF,.9,.36,.12);                         // nadvratnik
 wall([clad(D,H),P,P,P,flashing,P],X1,H/2,ZC,.12,H,D);                                  // desna stena
 // sokl, obroba strehe, žleb in odtok
 box(annex,concrete,X0-.075,.16,ZC,.03,.32,D);box(annex,concrete,X1+.075,.16,ZC,.03,.32,D);
 box(annex,concrete,(X0+3.95)/2,.16,ZF+.075,3.95-X0+.12,.32,.03);box(annex,concrete,(4.85+X1)/2,.16,ZF+.075,X1-4.85+.12,.32,.03);
 box(annex,flashing,(X0+X1)/2,H+.1,ZF+.21,X1-X0+.32,.06,.03);
 pipe(annex,flashing,V(X0-.14,H-.02,ZF+.27),V(X1+.14,H-.02,ZF+.27),.045);
 pipe(annex,flashing,V(X1+.1,H-.02,ZF+.27),V(X1+.1,.08,ZF+.27),.034);
 box(annex,concrete,X1+.1,.03,ZF+.36,.16,.05,.24);
 // odprta kovinska vrata, prislonjena ob fasado, in prezračevalna rešetka (kotlovnica jo mora imeti)
 box(annex,doorMat,4.85+.46,.995,ZF+.095,.88,1.95,.04);box(annex,steel,4.85+.82,1.02,ZF+.13,.12,.022,.03);
 box(annex,flashing,4.4,H-.37,ZF+.07,.94,.04,.02);box(annex,flashing,3.93,(H-.36)/2,ZF+.07,.04,H-.36,.02);box(annex,flashing,4.87,(H-.36)/2,ZF+.07,.04,H-.36,.02);
 box(annex,flashing,3.78,1.78,ZF+.065,.28,.18,.015);for(let k=0;k<5;k++)box(annex,black,3.78,1.71+k*.035,ZF+.075,.25,.012,.01);
 box(annex,roofMat,(X0+X1)/2,H+.05,(AZ+ZF)/2-.1,X1-X0+.3,.1,ZF-AZ+.6);           // streha
 box(annex,tile,(X0+X1)/2,.012,(AZ+ZF)/2-.1,X1-X0,.02,ZF-AZ+.4);                 // tla
 box(annex,plaster,(X0+X1)/2,H/2,-2.13,X1-X0,H,.08);                              // zadnja stena (hiša se konča pri x = 4)
 tag(annex,'KOTLOVNICA',4.4,H-.18,ZF+.065,.62);
 const lamp=new T.PointLight(0xfff1d8,2.2,5.5,1.6);lamp.position.set(4.6,H-.25,-1.0);annex.add(lamp);
 box(annex,material(0xfff6e0,0,.3),4.6,H-.03,-1.0,.5,.03,.12);
 // dvižni (zgoraj) in povratni (spodaj) vod ob zadnji steni
 const supA=pipe(annex,copper,V(X0,SUP,AZ),V(4.6,SUP,AZ),.039);
 pipe(annex,copper,V(4.6,SUP,AZ),V(5.12,SUP,AZ),.039);
 pipe(annex,copper,V(5.12,SUP,AZ),V(5.12,SUP,-2.08),.039);                       // proti radiatorjem v hišo
 const retA=pipe(annex,copper,V(X0,RET,AZ),V(5.3,RET,AZ),.039);
 pipe(annex,copper,V(5.3,RET,AZ),V(5.3,RET,-2.08),.039);                          // povratek iz hiše
 pipe(annex,copper,V(4.6,SUP,AZ),V(4.6,1.62,AZ),.039);                            // veja bojlerja navzgor
 pipe(annex,copper,V(4.6,1.62,AZ),V(5.32,1.62,AZ),.039);
 pipe(annex,copper,V(5.42,.42,AZ),V(5.3,.42,AZ),.03);pipe(annex,copper,V(5.3,.42,AZ),V(5.3,RET,AZ),.03);
 const insA=[];for(const [a,b,y] of [[X0,3.72,SUP],[X0,3.72,RET],[4.2,4.28,SUP],[4.97,5.04,SUP],[4.5,4.53,RET]]){const o=pipe(annex,insul,V(a,y,AZ),V(b,y,AZ),.06);if(a===X0)insA.push(o)}
 // bojler v desnem kotu
 pipe(annex,boilerMat,V(5.6,.12,-1.68),V(5.6,1.86,-1.68),.3);
 // Bojler: obokan vrh z anodo in iztokom tople vode, nogice, termometer, potopno tipalo TČ, prirobnica električnega grelca, dotok hladne vode, tipska ploščica.
 {const BX=5.6,BZ=-1.68,BR=.3,FZ=BZ+BR;
  const dome=new T.Mesh(domeGeo,boilerMat);dome.position.set(BX,1.86,BZ);dome.scale.set(BR,.11,BR);dome.castShadow=true;annex.add(dome);
  const base=new T.Mesh(domeGeo,boilerMat);base.position.set(BX,.12,BZ);base.scale.set(BR,-.06,BR);annex.add(base);
  for(let k=0;k<3;k++){const a=k/3*Math.PI*2+.5;pipe(annex,steel,V(BX+Math.cos(a)*.2,.0,BZ+Math.sin(a)*.2),V(BX+Math.cos(a)*.2,.09,BZ+Math.sin(a)*.2),.018)}
  for(const y of [.5,1.5])pipe(annex,boilerMat,V(BX,y-.006,BZ),V(BX,y+.006,BZ),BR+.004);
  // vrh: magnezijeva anoda (šestroba glava) in iztok tople vode z rdečim obročem proti stropu
  pipe(annex,gold,V(BX+.08,1.96,BZ+.05),V(BX+.08,1.99,BZ+.05),.022);
  pipe(annex,copper,V(BX-.08,1.95,BZ),V(BX-.08,2.33,BZ),.016);pipe(annex,red,V(BX-.08,2.06,BZ),V(BX-.08,2.08,BZ),.019);
  // termometer na čelu
  const th=document.createElement('canvas');th.width=th.height=128;{const g=th.getContext('2d');g.fillStyle='#f4f2ea';g.beginPath();g.arc(64,64,64,0,7);g.fill();g.strokeStyle='#222';g.lineWidth=3;
   for(let k=0;k<=8;k++){const a=(-135+k*33.75)*Math.PI/180;g.beginPath();g.moveTo(64+44*Math.sin(a),64-44*Math.cos(a));g.lineTo(64+54*Math.sin(a),64-54*Math.cos(a));g.stroke()}
   g.fillStyle='#222';g.font='bold 15px Arial';g.textAlign='center';g.fillText('0',30,100);g.fillText('120',100,100);g.fillText('°C',64,96);
   g.strokeStyle='#c0261c';g.lineWidth=4;g.beginPath();g.moveTo(64,64);const a=(-135+48/120*270)*Math.PI/180;g.lineTo(64+40*Math.sin(a),64-40*Math.cos(a));g.stroke()}
  const thx=new T.CanvasTexture(th);thx.colorSpace=T.SRGBColorSpace;textures.push(thx);const thm=new T.MeshBasicMaterial({map:thx,toneMapped:false});mats.add(thm);
  pipe(annex,steel,V(BX,1.22,FZ-.01),V(BX,1.22,FZ+.012),.045);const tg=new T.CircleGeometry(.04,32);geos.add(tg);const tf=new T.Mesh(tg,thm);tf.position.set(BX,1.22,FZ+.013);annex.add(tf);
  // potopno tipalo toplotne črpalke v tulki, s kablom
  pipe(annex,gold,V(BX+.16,.95,FZ-.04),V(BX+.16,.95,FZ+.03),.012);pipe(annex,black,V(BX+.16,.95,FZ+.03),V(BX+.16,.95,FZ+.05),.008);
  pipe(annex,black,V(BX+.16,.95,FZ+.05),V(BX+.16,.75,FZ+.05),.004);
  // prirobnica električnega grelca s pokrovom in uvodnico
  pipe(annex,steel,V(BX,.42,FZ-.01),V(BX,.42,FZ+.03),.1);pipe(annex,material(0xd3d6d2,.1,.5),V(BX,.42,FZ+.03),V(BX,.42,FZ+.07),.085);
  for(let k=0;k<8;k++){const a=k/8*Math.PI*2;pipe(annex,steel,V(BX+Math.cos(a)*.09,.42+Math.sin(a)*.09,FZ+.03),V(BX+Math.cos(a)*.09,.42+Math.sin(a)*.09,FZ+.04),.006)}
  pipe(annex,black,V(BX+.06,.36,FZ+.06),V(BX+.06,.33,FZ+.06),.012);
  // dotok hladne vode spodaj z modrim obročem
  pipe(annex,copper,V(BX-.25,.24,BZ+.14),V(BX-.42,.24,BZ+.14),.016);pipe(annex,blue,V(BX-.33,.24,BZ+.14),V(BX-.35,.24,BZ+.14),.019);
  pipe(annex,copper,V(BX-.42,.24,BZ+.14),V(BX-.42,.02,BZ+.14),.016);
  // tipska ploščica
  {const c=document.createElement('canvas');c.width=256;c.height=180;const g=c.getContext('2d');g.fillStyle='#e6e8e3';g.fillRect(0,0,256,180);g.fillStyle='#24495a';g.fillRect(0,0,256,36);g.fillStyle='#fff';g.font='bold 22px Arial';g.textAlign='center';g.fillText('BOJLER 200 L',128,26);
   g.fillStyle='#222';g.font='18px Arial';['Max. tlak: 6 bar','Max. temp.: 95 °C','Izmenjevalnik TČ: 3,2 m²','Grelec: 3 kW, 230 V'].forEach((t,i)=>g.fillText(t,128,64+i*30));
   const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;textures.push(tx);const m=new T.MeshBasicMaterial({map:tx,toneMapped:false});mats.add(m);const pg=new T.PlaneGeometry(.17,.12);geos.add(pg);const pl=new T.Mesh(pg,m);pl.position.set(BX,.72,FZ+.002);annex.add(pl)}
  infoHit(annex,'info:boiler',BX,1.0,BZ,.62,1.8,.62);
 }
 tag(annex,'BOJLER',5.6,1.45,-1.37,.34);
 // nalepke smeri, kot jih nalepi monter
 const supplyTag=tag(annex,'DVIŽNI VOD  ›',3.95,SUP-.12,AZ+.03,.34);
 tag(annex,'‹  POVRATNI VOD',4.1,RET-.12,AZ+.03,.34);
 tag(annex,'› RADIATORJI',4.95,SUP+.13,AZ+.03,.36);
 tag(annex,'› BOJLER',4.98,1.75,AZ+.03,.3);
 tag(annex,'RAVNI ODSEK · PRETOK',5.0,RET-.13,AZ+.03,.5);
 // raztezna posoda, varnostni ventil in manometer na steni nad dvižnim vodom
 const wsg=new T.Group();annex.add(wsg); // pri splitu sta raztezna posoda in varnostni ventil v hidroboksu
 const vesselMat=material(0xb53e2c,.25,.42);mats.add(vesselMat);
 pipe(wsg,vesselMat,V(3.95,1.45,-1.95),V(3.95,1.8,-1.95),.13);vesselDetail(wsg,3.95,1.45,1.8,-1.95,.13,vesselMat);
 pipe(wsg,copper,V(3.95,1.45,AZ),V(3.95,SUP,AZ),.016);
 pipe(wsg,gold,V(3.84,SUP,AZ),V(3.84,1.28,AZ),.018);safetyValve(wsg,3.84,1.31,AZ,V(0,0,1));
 // iztok varnostnega ventila: cev naprej in navzdol v odprt lijak s sifonom, da se kapljanje vidi
 pipe(wsg,gold,V(3.84,1.31,AZ+.04),V(3.84,1.31,AZ+.09),.012);pipe(wsg,gold,V(3.84,1.31,AZ+.09),V(3.76,1.31,AZ+.09),.012);pipe(wsg,gold,V(3.76,1.31,AZ+.09),V(3.76,.56,AZ+.09),.012);
 {const fg=new T.CylinderGeometry(.035,.013,.06,20,1,true);geos.add(fg);const fun=new T.Mesh(fg,steel);fun.position.set(3.76,.5,AZ+.09);wsg.add(fun);
  pipe(wsg,steel,V(3.76,.47,AZ+.09),V(3.76,.44,AZ+.09),.013);pipe(wsg,steel,V(3.76,.44,AZ+.09),V(3.76,.44,AZ-.17),.013)}
 tag(wsg,'VARNOSTNI VENTIL',4.02,1.218,AZ+.03,.24);
 // Manometer 0–4 bar: krom obroč, bela številčnica z rdečim poljem nad 3 bar, kazalec in steklo; priključen od spodaj prek medeninastega ventila.
 const GX=4.18,GY=1.44,GZ=AZ+.035,GR=.055;
 pipe(annex,copper,V(GX,SUP,AZ),V(GX,1.3,AZ),.012);
 pipe(annex,gold,V(GX,1.3,AZ),V(GX,1.34,AZ),.017);box(annex,gold,GX,1.32,AZ,.04,.022,.04);
 pipe(annex,gold,V(GX,1.34,AZ),V(GX,GY-GR,AZ+.012),.009);
 const gaugeCase=finishGauge(0x2b3133,.5,.4),chrome=finishGauge(0xd7dcdc,.95,.18);
 pipe(annex,gaugeCase,V(GX,GY,AZ+.008),V(GX,GY,GZ),GR);
 const rimGeo=new T.TorusGeometry(GR,.006,10,40);geos.add(rimGeo);const rim=new T.Mesh(rimGeo,chrome);rim.position.set(GX,GY,GZ+.002);annex.add(rim);
 const dialTex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),cx=128,cy=128;
  g.fillStyle='#f4f2ea';g.beginPath();g.arc(cx,cy,128,0,7);g.fill();
  const ang=v=>(-135+v/4*270)*Math.PI/180,pt=(v,r)=>[cx+r*Math.sin(ang(v)),cy-r*Math.cos(ang(v))];
  const arc=(a,b,color,w)=>{g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.arc(cx,cy,100,ang(a)-Math.PI/2,ang(b)-Math.PI/2);g.stroke()};
  arc(1,2.5,'#3f9b5a',12);arc(3,4,'#c8352b',12);
  for(let v=0;v<=4.0001;v+=.1){const major=Math.abs(v-Math.round(v))<.01,half=Math.abs(v*2-Math.round(v*2))<.01;const [x1,y1]=pt(v,major?82:half?88:93),[x2,y2]=pt(v,108);g.strokeStyle='#1c1f20';g.lineWidth=major?5:half?3:1.6;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()}
  g.fillStyle='#1c1f20';g.font='700 30px Segoe UI, Arial';g.textAlign='center';g.textBaseline='middle';for(let v=0;v<=4;v++){const [x,y]=pt(v,60);g.fillText(String(v),x,y)}
  g.font='700 26px Segoe UI, Arial';g.fillText('bar',cx,cy+50);g.font='500 15px Segoe UI, Arial';g.fillStyle='#555';g.fillText('OGREVANJE',cx,cy+74);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;textures.push(t);return t})();
 const dialMat=new T.MeshBasicMaterial({map:dialTex,toneMapped:false});mats.add(dialMat);
 const dialGeo=new T.CircleGeometry(GR-.002,40);geos.add(dialGeo);const dial=new T.Mesh(dialGeo,dialMat);dial.position.set(GX,GY,GZ+.001);annex.add(dial);
 const gaugeNeedle=new T.Group();gaugeNeedle.position.set(GX,GY,GZ+.004);annex.add(gaugeNeedle);
 const needleMat=finishGauge(0xc0261c,.1,.5);box(gaugeNeedle,needleMat,0,.019,0,.0035,.05,.0015);box(gaugeNeedle,needleMat,0,-.008,0,.006,.014,.0015);
 const capGeo=new T.CylinderGeometry(.006,.006,.004,16);geos.add(capGeo);const cap=new T.Mesh(capGeo,black);cap.rotation.x=Math.PI/2;cap.position.set(GX,GY,GZ+.006);annex.add(cap);
 const glassMat=new T.MeshStandardMaterial({color:0xffffff,metalness:0,roughness:.05,transparent:true,opacity:.14,depthWrite:false});mats.add(glassMat);
 const glass=new T.Mesh(dialGeo,glassMat);glass.position.set(GX,GY,GZ+.009);glass.castShadow=false;annex.add(glass);
 const setGauge=bar=>{gaugeNeedle.rotation.z=-(-135+Math.max(0,Math.min(4,bar))/4*270)*Math.PI/180};setGauge(1.7);
 tag(annex,'TLAK VODE',GX,GY+GR+.05,AZ+.03,.22);
 tag(wsg,'RAZTEZNA POSODA',3.95,1.9,AZ+.03,.4);
 infoHit(wsg,'info:vessel',3.95,1.62,-1.95,.3,.42,.3);infoHit(wsg,'info:safety',3.84,1.31,AZ,.09,.11,.09);infoHit(annex,'info:gauge',GX,GY,GZ-.005,.13,.13,.06);
 function mount(id,parent,x,y,where,kind,channel){
  const g=new T.Group();g.position.set(x,y,where);g.userData.fieldId='probe:'+id;parent.add(g);ports.set(id,g);
  pipe(g,id==='air'?steel:copper,V(-.097,0,0),V(.097,0,0),.0405);
  const color=channel===0?red:blue;
  for(const off of [-.073,.073])pipe(g,color,V(off-.007,0,0),V(off+.007,0,0),.042);
  const h=new T.Group();g.add(h);h.userData.fieldId=g.userData.fieldId;heads.set(id,h);
  if(kind==='air'){pipe(h,steel,V(0,.01,.054),V(0,.145,.054),.007);box(h,black,0,0,.051,.062,.045,.055)}
  else{
   const ring=new T.TorusGeometry(.044,.006,8,36);geos.add(ring);for(const xx of [-.035,.035]){const o=new T.Mesh(ring,steel);o.position.x=xx;o.rotation.y=Math.PI/2;h.add(o)}
   box(h,black,0,.018,.044,.107,.041,.034);box(h,color,0,.018,.065,.089,.043,.025);
   if(kind==='temp'){box(h,steel,0,.057,.058,.025,.047,.018);box(h,black,0,.083,.06,.035,.023,.027)}
   pipe(h,black,V(.031,.01,.071),V(.056,-.018,.079),.008)
  }
  h.visible=false;
 }
 mount('up',annex,4.88,RET,AZ,'flow',0);mount('down',annex,5.12,RET,AZ,'flow',1);
 mount('supply',annex,4.08,SUP,AZ,'temp',0);mount('return',annex,4.08,RET,AZ,'temp',1);
 mount('boiler',annex,4.95,1.62,AZ,'temp',0);mount('radiator',annex,4.86,SUP,AZ,'temp',1);
 // Referenčna sonda za zrak: v senci na zahodni steni kotlovnice, ob zunanjem tipalu – ne za enoto, kjer enota sesa hladen zrak.
 mount('air',annex,X0-.105,1.9,-.82,'air',0);ports.get('air').rotation.y=-Math.PI/2;
 // SPLIT · hidroboks (notranja enota) na levi steni kotlovnice, kot ga srečaš na terenu: belo ohišje s sprednjim pokrovom na dveh
 // vijakih spodaj (na pokrovu zaslon). Pod pokrovom: zaprta elektro omarica, kondenzator (ploščni prenosnik v izolaciji), posoda
 // rezervnega grelnika z avtomatskim odzračevalnikom in varnostnim ventilom, obtočna črpalka, merilnik pretoka, raztezna posoda na
 // desni stranici, manometer, tipalo tekočine hladiva na cevi. Spodaj: holandca hladiva, dvižni in povratni vod z zapornima
 // ventiloma in filtrom, prozorna cev varnostnega ventila v lijak. Cevi hladiva pridejo skozi steno v belem kanalu.
 const hydrobox=new T.Group();hydrobox.userData.fieldId='hydrobox';annex.add(hydrobox);
 const M=(c,m=0,r=.5)=>{const x=material(c,m,r);mats.add(x);return x};
 const hexGeo=new T.CylinderGeometry(1,1,1,6);geos.add(hexGeo);
 const sub=id=>{const g=new T.Group();g.userData.fieldId=id;hydrobox.add(g);return g};
 const sticker=(p,w,h,draw,x,y,z,ry=Math.PI/2)=>{const c=document.createElement('canvas');c.width=512;c.height=Math.max(32,Math.round(512*h/w));draw(c.getContext('2d'),c.width,c.height);
  const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;textures.push(tx);const mm=new T.MeshBasicMaterial({map:tx,toneMapped:false});mats.add(mm);const pg=new T.PlaneGeometry(w,h);geos.add(pg);
  const o=new T.Mesh(pg,mm);o.position.set(x,y,z);o.rotation.y=ry;p.add(o);return o};
 const textLines=(bg,fg,lines,size=40)=>(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';lines.forEach((t,i)=>{g.font=(i?'':'bold ')+(i?size*.78:size)+'px Arial';g.fillText(t,w/2,h*(i+.5)/lines.length,w-20)})};
 const HX0=3.66,HX1=4.0,HY0=1.25,HY1=2.15,HZ0=-1.78,HZ1=-1.30,HZ=(HZ0+HZ1)/2,HYC=(HY0+HY1)/2;
 const shell=M(0xeef0ec,.08,.42),trim=M(0x5b6265,.2,.6),galv=M(0xb9bdb8,.6,.42),insBlack=M(0x1a1e1f,.02,.85),pvcIn=M(0xe9ebe6,.05,.55),cableGrey=M(0x8a9092,.05,.6);
 const hoseMat=M(0xe4eef0,0,.15);hoseMat.transparent=true;hoseMat.opacity=.55;
 // ohišje brez sprednje stranice: pocinkana zadnja plošča, stranici, vrh in dno
 box(hydrobox,galv,HX0+.005,HYC,HZ,.01,HY1-HY0,HZ1-HZ0);
 for(const z of [HZ0+.005,HZ1-.005])box(hydrobox,shell,(HX0+HX1)/2,HYC,z,HX1-HX0,HY1-HY0,.01);
 for(const y of [HY0+.005,HY1-.005])box(hydrobox,shell,(HX0+HX1)/2,y,HZ,HX1-HX0,.01,HZ1-HZ0);
 // sprednji pokrov z zaslonom: zaprt je na ohišju, odprt je prislonjen ob steno na tleh
 const hbPanel=new T.Group();hbPanel.userData.fieldId='hydrobox';hydrobox.add(hbPanel);
 box(hbPanel,shell,-.006,0,0,.012,HY1-HY0,HZ1-HZ0+.004);
 box(hbPanel,trim,.001,-.36,0,.004,.1,.4);for(let k=0;k<6;k++)box(hbPanel,black,.004,-.395+k*.013,0,.004,.004,.36);
 const scrCanvas=document.createElement('canvas');scrCanvas.width=512;scrCanvas.height=280;const scrTex=new T.CanvasTexture(scrCanvas);scrTex.colorSpace=T.SRGBColorSpace;textures.push(scrTex);
 {const mm=new T.MeshBasicMaterial({map:scrTex,toneMapped:false});mats.add(mm);const pg=new T.PlaneGeometry(.22,.12);geos.add(pg);const o=new T.Mesh(pg,mm);o.position.set(.0048,.12,0);o.rotation.y=Math.PI/2;hbPanel.add(o)}
 box(hbPanel,trim,.001,.12,0,.004,.14,.24);
 let scrKey='';
 function drawScreen(kind,bar){const key=kind+bar;if(key===scrKey)return;scrKey=key;const g=scrCanvas.getContext('2d'),w=512;g.fillStyle='#0f1416';g.fillRect(0,0,w,280);
  const err=['cable','vent','filter','sensor'].includes(kind);
  if(err){g.fillStyle='#ff6b5e';g.font='bold 54px monospace';g.fillText(kind==='sensor'?'⚠ E-R2':'⚠ NAPAKA',24,90);g.font='30px monospace';g.fillStyle='#ffd0c9';
   g.fillText(kind==='cable'?'KOMUNIKACIJA S':kind==='sensor'?'TIPALO TEKOČINE':'PRETOK VODE',24,150);g.fillText(kind==='cable'?'ZUNANJO ENOTO':kind==='sensor'?'HLADIVA · ZAPIS':'PREMAJHEN',24,192)}
  else{g.fillStyle='#7fe0a2';g.font='bold 54px monospace';g.fillText('38 °C',24,90);g.font='28px monospace';g.fillStyle='#bfe9d0';g.fillText('DVIŽNI VOD',24,146);g.fillText('ZUNAJ 2 °C',24,188);
   if(kind==='heater'){g.fillStyle='#f2a54e';g.font='bold 30px monospace';g.fillText('⚡ REZ. GRELNIK',230,90)}}
  g.fillStyle='#8fb4c2';g.font='26px monospace';g.fillText('TLAK '+String(bar.toFixed(1)).replace('.',',')+' bar',24,250);g.fillStyle='#f2c14e';g.fillText('⚙ SERVIS',330,250);scrTex.needsUpdate=true}
 const leds=[[-.09,0x3ee07a],[-.06,0xf2c14e],[-.03,0xff8a2a]].map(([dz,col])=>{const led=material(col,0,.4);led.emissive=new T.Color(col);mats.add(led);box(hbPanel,led,.004,.02,dz,.006,.012,.012);return led});
 sticker(hbPanel,.3,.06,(g,w,h)=>{g.fillStyle='#24495a';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='bold 46px Arial';g.textAlign='center';g.fillText('NOTRANJA ENOTA · SPLIT',w/2,68,w-24)},.003,.33,0);
 // dva vijaka spodaj na pokrovu: tu se pokrov sname
 const hbScrews=new T.Group();hbScrews.userData.fieldId='hbCover';hbPanel.add(hbScrews);
 for(const dz of [-.2,.2]){const s=mesh(hbScrews,round,steel,.004,-.43,dz,.009,.008,.009);s.rotation.z=Math.PI/2;box(hbScrews,black,.0085,-.43,dz,.002,.012,.002)}
 infoHit(hbScrews,'hbCover',.01,-.43,0,.03,.04,.46);
 // elektro omarica – zaprta, odpira jo elektro usposobljena oseba
 const sw=sub('info:hbSwitch');box(sw,M(0x9aa09e,.3,.5),3.74,1.965,-1.415,.14,.29,.2);
 for(const [y,z] of [[2.1,-1.33],[2.1,-1.5],[1.83,-1.33],[1.83,-1.5]])mesh(sw,round,steel,3.811,y,z,.006,.004,.006).rotation.z=Math.PI/2;
 sticker(sw,.15,.085,(g,w,h)=>{g.fillStyle='#f5c400';g.fillRect(0,0,w,h);g.fillStyle='#111';g.font='bold 92px Arial';g.textAlign='center';g.fillText('⚡',70,h*.68);
  g.textAlign='left';g.font='bold 58px Arial';g.fillText('230 V',140,h*.4);g.font='34px Arial';g.fillText('odpira elektro',140,h*.66);g.fillText('usposobljena oseba',140,h*.86)},3.811,2.0,-1.415);
 for(const z of [-1.35,-1.4,-1.46])pipe(sw,black,V(3.72,1.82,z),V(3.72,1.8,z),.009);
 // kondenzator: ploščni prenosnik v črni izolaciji, štirje priključki spredaj
 const phe=sub('info:hbPlate');box(phe,insBlack,3.76,1.56,-1.44,.12,.34,.11);
 sticker(phe,.1,.05,textLines('#e9ece8','#1d2b30',['KONDENZATOR','ploščni prenosnik'],46),3.821,1.62,-1.44);
 for(const [y,z] of [[1.43,-1.465],[1.69,-1.465],[1.43,-1.41],[1.69,-1.41]])pipe(phe,steel,V(3.82,y,z),V(3.88,y,z),.0085);
 // cevi hladiva v hidroboksu: debelejša (vroči plin) od spodaj na vrh prenosnika, tanjša (tekočina) od spodaj iz prenosnika
 const ref=sub('info:hbRef');
 route(ref,copper,[[3.88,1.69,-1.41],[3.95,1.69,-1.41],[3.95,1.25,-1.41]],.008);
 route(ref,copper,[[3.88,1.43,-1.41],[3.9,1.42,-1.35],[3.9,1.25,-1.35]],.0055);
 // tipalo tekočine hladiva v objemki (pri nalogu »Odčitki se ne ujemajo« visi ob cevi na kablu)
 const sens=sub('hbSensor'),sensOn=new T.Group(),sensOff=new T.Group();sens.add(sensOn,sensOff);
 pipe(sens,M(0xb8bdb9,.7,.3),V(3.9,1.31,-1.35),V(3.9,1.345,-1.35),.0085); // objemka ostane na cevi
 pipe(sensOn,black,V(3.91,1.3,-1.35),V(3.91,1.34,-1.35),.0055);pipe(sensOn,steel,V(3.91,1.296,-1.35),V(3.91,1.302,-1.35),.004);
 route(sensOn,black,[[3.91,1.34,-1.35],[3.925,1.4,-1.335],[3.93,1.5,-1.33],[3.79,1.78,-1.35],[3.75,1.81,-1.35]],.0024);
 pipe(sensOff,black,V(3.965,1.33,-1.335),V(3.965,1.37,-1.335),.0055);pipe(sensOff,steel,V(3.965,1.326,-1.335),V(3.965,1.332,-1.335),.004);
 route(sensOff,black,[[3.965,1.37,-1.335],[3.962,1.47,-1.332],[3.94,1.58,-1.33],[3.79,1.78,-1.35],[3.75,1.81,-1.35]],.0024);
 infoHit(sens,'hbSensor',3.93,1.34,-1.34,.08,.1,.06);
 // obtočna črpalka na povratku: litoželezno ohišje, motor in glava z lučko
 const hbPump=sub('info:hbPump');
 pipe(hbPump,copper,V(3.86,HY0,-1.6),V(3.86,1.3,-1.6),.012);pipe(hbPump,M(0x2a2f31,.4,.5),V(3.86,1.3,-1.6),V(3.86,1.385,-1.6),.026);
 pipe(hbPump,M(0x2f6d55,.3,.45),V(3.86,1.34,-1.6),V(3.935,1.34,-1.6),.032);box(hbPump,black,3.95,1.34,-1.6,.03,.062,.062);
 {const l=material(0x3ee07a,0,.4);l.emissive=new T.Color(0x3ee07a);l.emissiveIntensity=.8;mats.add(l);box(hbPump,l,3.966,1.358,-1.6,.004,.008,.008)}
 // merilnik pretoka (vrtinčni) na cevi od črpalke do kondenzatorja
 const flowS=sub('info:hbFlow');route(flowS,copper,[[3.86,1.38,-1.6],[3.86,1.43,-1.6],[3.88,1.43,-1.465]],.011);
 box(flowS,black,3.872,1.43,-1.535,.034,.034,.036);pipe(flowS,gold,V(3.872,1.43,-1.556),V(3.872,1.43,-1.514),.013);
 route(flowS,black,[[3.89,1.44,-1.535],[3.9,1.5,-1.53],[3.8,1.79,-1.47]],.002);
 // posoda rezervnega grelnika: voda iz kondenzatorja gre skozi njo v dvižni vod; spredaj termična varovalka z gumbom
 const heater=sub('hbHeater');const heaterMat=M(0xd5d8d4,.15,.5);
 pipe(heater,heaterMat,V(3.82,1.48,-1.6),V(3.82,1.94,-1.6),.055);for(const y of [1.48,1.94])pipe(heater,heaterMat,V(3.82,y-.006,-1.6),V(3.82,y+.006,-1.6),.058);
 sticker(heater,.07,.1,textLines('#f1f2ef','#7a2a1c',['REZERVNI','GRELNIK','3 kW · 230 V'],56),3.8755,1.76,-1.6);
 box(heater,M(0x30383a,.2,.5),3.879,1.6,-1.6,.014,.042,.042);pipe(heater,red,V(3.886,1.6,-1.6),V(3.896,1.6,-1.6),.008);
 route(heater,black,[[3.82,1.94,-1.62],[3.79,1.99,-1.6],[3.76,1.98,-1.52]],.004);
 route(heater,copper,[[3.88,1.69,-1.465],[3.9,1.69,-1.5],[3.9,1.84,-1.5],[3.85,1.84,-1.555]],.011);
 route(heater,copper,[[3.8,1.9,-1.655],[3.74,1.9,-1.685],[3.74,HY0,-1.685]],.012);
 // avtomatski odzračevalnik na vrhu posode grelnika (kapica mora biti odvita)
 const vent=sub('hbVent');pipe(vent,gold,V(3.82,1.94,-1.6),V(3.82,1.99,-1.6),.013);pipe(vent,gold,V(3.82,1.99,-1.6),V(3.82,2.03,-1.6),.02);
 const ventCap=pipe(vent,black,V(3.82,2.03,-1.6),V(3.82,2.05,-1.6),.011),capY=ventCap.position.y;
 // varnostni ventil 3 bar s prozorno cevjo do lijaka pod enoto
 const sv=sub('info:hbSafety');pipe(sv,copper,V(3.84,1.93,-1.578),V(3.86,1.955,-1.555),.007);safetyValve(sv,3.86,1.975,-1.555,V(1,0,0));
 route(sv,hoseMat,[[3.9,1.975,-1.555],[3.935,1.975,-1.555],[3.935,1.7,-1.53],[3.935,.53,-1.53]],.006);
 {const fg=new T.CylinderGeometry(.035,.013,.06,20,1,true);geos.add(fg);const fun=new T.Mesh(fg,steel);fun.position.set(3.935,.5,-1.53);sv.add(fun)}
 pipe(sv,steel,V(3.935,.47,-1.53),V(3.935,.02,-1.53),.013);
 // raztezna posoda 8 L na desni stranici
 const ev=sub('info:hbVessel');pipe(ev,vesselMat,V(3.84,1.92,-1.768),V(3.84,1.92,-1.716),.115);
 {const rg=new T.TorusGeometry(.115,.006,8,40);geos.add(rg);const rr=new T.Mesh(rg,vesselMat);rr.position.set(3.84,1.92,-1.742);ev.add(rr)}
 pipe(ev,steel,V(3.955,1.92,-1.742),V(3.972,1.92,-1.742),.006);pipe(ev,capBlack,V(3.972,1.92,-1.742),V(3.982,1.92,-1.742),.008);
 route(ev,copper,[[3.8,1.805,-1.742],[3.8,1.77,-1.742],[3.745,1.77,-1.694]],.006);
 sticker(ev,.1,.06,textLines('#eeeeea','#b8322a',['RAZTEZNA POSODA','8 L · predtlak 1 bar'],40),3.84,1.95,-1.7155,0);
 // manometer vodnega kroga spodaj spredaj
 const hbGauge=sub('info:hbGauge');let hbNeedle;
 {const g=new T.Group();g.position.set(3.958,1.31,-1.49);g.rotation.y=Math.PI/2;hbGauge.add(g);const r=.028;
  pipe(g,gaugeCase,V(0,0,-.014),V(0,0,0),r);const rg=new T.TorusGeometry(r,.0035,8,30);geos.add(rg);const rim=new T.Mesh(rg,chrome);rim.position.z=.001;g.add(rim);
  const dg=new T.CircleGeometry(r-.001,32);geos.add(dg);const d=new T.Mesh(dg,dialMat);d.position.z=.0015;g.add(d);
  hbNeedle=new T.Group();hbNeedle.position.z=.003;g.add(hbNeedle);box(hbNeedle,needleMat,0,.01,0,.002,.026,.001);
  pipe(hbGauge,copper,V(3.944,1.31,-1.49),V(3.875,1.31,-1.585),.003)}
 // pod enoto: zaporna ventila (rdeč dvižni, moder povratni), filter na povratku, priključitev na vode ob zadnji steni
 const ball=(p,x,y,z,col)=>{pipe(p,gold,V(x,y-.024,z),V(x,y+.024,z),.021);mesh(p,hexGeo,gold,x,y-.03,z,.024,.012,.024);mesh(p,hexGeo,gold,x,y+.03,z,.024,.012,.024);
  pipe(p,gold,V(x,y,z),V(x+.032,y,z),.007);box(p,col,x+.036,y-.028,z,.01,.075,.016)};
 const hbValves=sub('info:hbValves');
 pipe(hbValves,copper,V(3.74,HY0,-1.685),V(3.74,SUP,-1.685),.016);ball(hbValves,3.74,1.205,-1.685,red);
 pipe(hbValves,copper,V(3.74,SUP,-1.685),V(3.74,SUP,AZ),.03);
 pipe(hbValves,copper,V(3.86,HY0,-1.6),V(3.86,RET,-1.6),.016);ball(hbValves,3.86,1.2,-1.6,blue);
 pipe(hbValves,copper,V(3.86,RET,-1.6),V(3.86,RET,AZ),.03);
 for(const [y,z] of [[SUP,-1.685],[RET,-1.6]])mesh(hbValves,new T.SphereGeometry(1,12,8),copper,y===SUP?3.74:3.86,y,z,.031,.031,.031);
 // filter (lovilec nesnage) z mrežico: medeninasto Y ohišje s pokrovom pod kotom
 const hbFilter=sub('hbFilter');pipe(hbFilter,gold,V(3.86,1.04,-1.6),V(3.86,1.12,-1.6),.024);
 pipe(hbFilter,gold,V(3.86,1.08,-1.6),V(3.905,1.035,-1.6),.018);mesh(hbFilter,hexGeo,gold,3.912,1.028,-1.6,.024,.016,.024).rotation.z=Math.PI/4;
 sticker(hbFilter,.07,.022,textLines('#22343a','#f1ead3',['FILTER'],60),3.888,1.1,-1.6);
 // glavni vod ob zadnji steni se pri splitu začne pod hidroboksom
 const splitMains=[pipe(hydrobox,copper,V(3.74,SUP,AZ),V(4.6,SUP,AZ),.039),pipe(hydrobox,copper,V(3.86,RET,AZ),V(5.3,RET,AZ),.039),
  pipe(hydrobox,insul,V(3.74,SUP,AZ),V(3.98,SUP,AZ),.06),pipe(hydrobox,insul,V(3.86,RET,AZ),V(4.05,RET,AZ),.06)];
 // holandca hladiva spodaj in izolirani cevi do kanala ob steni
 const hbFlare=sub('info:hbFlare');
 for(const [x,z,r,ri] of [[3.95,-1.41,.008,.02],[3.9,-1.35,.0055,.015]]){mesh(hbFlare,hexGeo,gold,x,HY0-.017,z,r+.011,.024,r+.011);
  route(hbFlare,insBlack,[[x,HY0-.03,z],[x,ri===.02?1.12:1.155,z],[3.71,ri===.02?1.12:1.155,z],[3.71,1.04,z]],ri)}
 sticker(hbFlare,.08,.02,textLines('#22343a','#f1ead3',['HLADIVO'],60),3.82,1.19,-1.32,0);
 // kanal za cevi hladiva od preboja stene (spodaj) do hidroboksa, s kabli
 const duct=sub('lineset');box(duct,pvcIn,3.71,.55,-1.38,.09,.98,.15);box(duct,M(0xd5d8d3,.05,.6),3.757,.55,-1.38,.004,.96,.14);
 route(duct,cableGrey,[[3.72,1.04,-1.325],[3.72,HY0,-1.325]],.005);mesh(duct,round,black,3.72,HY0-.008,-1.325,.01,.016,.01);
 tag(hydrobox,'HIDROBOKS',4.003,2.25,HZ,.3).rotation.y=Math.PI/2;
 const hbBase=V(HX1,HYC,HZ),hbAside=V(3.73,.47,-.95);
 function syncHydrobox(f,split,look,fixed){
  const open=!!f.hbOpen;hbPanel.position.copy(open?hbAside:hbBase);hbPanel.rotation.z=open?.12:0;hbPanel.userData.fieldId=open?'hbCover':'hydrobox';
  const bar=look==='vent'&&!fixed?1.1:1.6;hbNeedle.rotation.z=-(-135+bar/4*270)*Math.PI/180;
  drawScreen(fixed?'ok':look||'ok',bar);
  leds[2].emissiveIntensity=look==='heater'&&!fixed?1.2:0;leds[2].color.setHex(look==='heater'&&!fixed?0xff8a2a:0x4a3a2a);
  sensOn.visible=!(look==='sensor'&&!fixed);sensOff.visible=!sensOn.visible;
  ventCap.position.y=capY-(look==='vent'&&!fixed?.006:0);
  return bar;
 }
 // merilni mesti na ceveh hladiva ob zunanji enoti (izolacija je na mestu meritve odrezana)
 mount('liquid',root,1.6,.36,.16,'temp',0);mount('gas',root,1.6,.4,.26,'temp',1);
 // navpični odsek, tanjša cev: merilno mesto zasukano in pomanjšano na premer cevi hladiva
 for(const [id,k] of [['liquid',.62],['gas',.82]]){const g=ports.get(id);g.rotation.z=Math.PI/2;g.scale.set(1,k,k)}
 tag(annex,'SONDA · SENCA',X0-.065,2.06,-.82,.32).rotation.y=-Math.PI/2;
 const standardPorts=new Map(ports),standardHeads=new Map(heads);let bufferPorts=null,bufferHeads=null;
 let radiatorBay,bufferBay;
 function createBufferBay(){
  const bay=new T.Group();bay.position.set(2.9,0,-1.65);root.add(bay);
  const network=new T.Group();root.add(network);
  const jacket=material(0x727f80,.36,.51),insulation=material(0x333d3d,.03,.85);
  mats.add(jacket);mats.add(insulation);
  const tankX=-.25,tankZ=-.04;
  for(const dx of [-.22,.22]){
   box(bay,steel,tankX+dx,.085,tankZ,.075,.17,.335);
   box(bay,black,tankX+dx,.015,tankZ,.14,.03,.40);
  }
  pipe(bay,jacket,V(tankX,.15,tankZ),V(tankX,1.58,tankZ),.33);
  for(const y of [.17,.51,1.27,1.57]){
   pipe(bay,y===.17||y===1.57?insulation:steel,V(tankX,y-.013,tankZ),V(tankX,y+.013,tankZ),.336);
  }
  pipe(bay,gold,V(tankX,1.58,tankZ),V(tankX,1.69,tankZ),.025);
  pipe(bay,steel,V(tankX,1.64,tankZ),V(tankX,1.72,tankZ),.04);
  tag(bay,'ZALOGOVNIK',tankX,.98,.30,.49);
  const pipeZ=.058,serviceZ=bay.position.z+pipeZ,top=1.31,low=.53,left=tankX-.33,right=tankX+.33,primaryEnd=-1.18,secondaryEnd=1.29;
  // Primary circuit: heat pump flow enters the upper-left buffer connection and
  // the lower-left connection returns cooled water to the monobloc.
  pipe(bay,red,V(left,top,pipeZ),V(primaryEnd,top,pipeZ),.044);
  pipe(bay,blue,V(left,low,pipeZ),V(primaryEnd,low,pipeZ),.044);
  pipe(bay,gold,V(left+.035,top,pipeZ),V(left+.105,top,pipeZ),.057);
  pipe(bay,gold,V(left+.035,low,pipeZ),V(left+.105,low,pipeZ),.057);
  route(network,red,[[1.48,1.134,-2.085],[1.48,1.134,-1.91],[1.48,top,-1.78],[2.9+primaryEnd,top,serviceZ]],.047);
  route(network,blue,[[2.9+primaryEnd,low,serviceZ],[1.48,low,-1.78],[1.48,.605,-1.91],[1.48,.605,-2.085]],.047);
  // Secondary circuit: hot water leaves the buffer, crosses the circulator,
  // serves the radiator and returns through the lower-right buffer connection.
  pipe(bay,red,V(right,top,pipeZ),V(.49,top,pipeZ),.044);
  pipe(bay,red,V(.81,top,pipeZ),V(secondaryEnd,top,pipeZ),.044);
  pipe(bay,blue,V(right,low,pipeZ),V(secondaryEnd,low,pipeZ),.044);
  for(const x of [right,secondaryEnd]){
   pipe(bay,gold,V(x-.035,top,pipeZ),V(x+.035,top,pipeZ),.057);
   pipe(bay,gold,V(x-.035,low,pipeZ),V(x+.035,low,pipeZ),.057);
  }
  route(network,red,[[2.9+secondaryEnd,top,serviceZ],[4.45,top,serviceZ],[5.16,1.24,-1.65],[5.28,1.143,-1.65]],.047);
  route(network,blue,[[3.594,.221,-1.65],[3.594,.43,-1.65],[3.84,low,serviceZ],[2.9+secondaryEnd,low,serviceZ]],.047);
  mount('up',network,1.84,top,serviceZ,'flow',0);mount('down',network,2.12,top,serviceZ,'flow',1);
  mount('bufferIn',network,2.20,top,serviceZ,'temp',0);
  mount('bufferOut',network,3.17,top,serviceZ,'temp',1);
  mount('secUp',network,3.84,top,serviceZ,'flow',0);mount('secDown',network,4.06,top,serviceZ,'flow',1);
  bufferPorts=new Map(['up','down','bufferIn','bufferOut','secUp','secDown'].map(id=>[id,ports.get(id)]));
  bufferHeads=new Map(['up','down','bufferIn','bufferOut','secUp','secDown'].map(id=>[id,heads.get(id)]));
  tag(bay,'PRIMARNI KROG · TČ',-.82,top+.17,.25,.66);
  tag(bay,'SEKUNDARNI KROG · RADIATORJI',.66,top+.17,.25,.90);
  tag(bay,'POVRATEK · TČ',-.86,low-.13,.25,.49);
  tag(bay,'POVRATEK · RADIATORJI',.67,low-.18,.25,.70);
  tag(network,'DVIŽNI VOD · RADIATORJI',4.67,1.51,-1.54,.62);
  const pump=new T.Group();pump.position.set(.65,top,pipeZ);pump.userData.fieldId='secondaryPump';bay.add(pump);
  for(const side of [-1,1]){
   pipe(pump,gold,V(side*.115,0,0),V(side*.16,0,0),.067);
   pipe(pump,red,V(side*.08,0,0),V(side*.117,0,0),.061);
  }
  pipe(pump,red,V(0,0,-.08),V(0,0,.078),.115);
  pipe(pump,steel,V(0,0,.078),V(0,0,.106),.098);
  pipe(pump,black,V(0,0,.107),V(0,0,.145),.091);
  box(pump,black,0,.13,.048,.2,.145,.145);
  tag(pump,'I     II     III',0,.159,.124,.16);
  pipe(pump,steel,V(0,.108,.119),V(0,.108,.147),.035);
  const knob=new T.Group();knob.position.set(0,.108,.152);pump.add(knob);
  box(knob,gold,0,.014,.004,.012,.039,.009);
  tag(bay,'OBTOČNA ČRPALKA',.65,top+.315,pipeZ+.13,.60);
  function sync(f){bay.visible=network.visible=f.caseIndex===9;knob.rotation.z=f.fixed?0:-.82;}
  function reach(p){return {id:'secondaryPump',point:knob.localToWorld(V(0,.01,.017)),weight:T.MathUtils.smoothstep(p,0,.25),normal:V(0,0,1),twist:0};}
  return {sync,reach};
 }
 function createRadiatorBay(){
  const bay=new T.Group();root.add(bay);bay.position.set(-4.55,0,-1.92);
  const finish=(color,metal=0,rough=.55)=>{const m=material(color,metal,rough);mats.add(m);return m};
  const enamel=finish(0xf3eee2,.24,.34),joint=finish(0xb9b5a7,.25,.47),plaster=finish(0xc8c4b3,0,.95);
  const oak=finish(0x82745b,.02,.8),cloth=finish(0x6d7974,0,.95),water=finish(0x77b6bb,.16,.19);
  const activeLed=finish(0x74bb88),restLed=finish(0xe3b771);
  const objects={};
  const group=(parent,x,y,depth,id)=>{const g=new T.Group();g.position.set(x,y,depth);parent.add(g);if(id){g.userData.fieldId=id;objects[id]=g}return g};
  box(bay,plaster,0,1.10,-.11,2.92,2.2,.16);
  box(bay,oak,0,.056,-.004,2.92,.11,.075);
  for(const x of [-1.46,1.46])box(bay,oak,x,1.10,-.06,.055,2.2,.22);
  box(bay,oak,0,.016,.49,2.96,.033,1.2);
  tag(bay,'OGREVALNI KROG   /   RADIATOR',0,1.96,.32,1.32);
  // The two stamped-steel panels, top grille and convector fins sit off the plaster on wall brackets.
  for(const x of [-.53,.45]){box(bay,steel,x,.86,.035,.069,.59,.10);box(bay,steel,x,.84,.102,.090,.045,.17)}
  box(bay,joint,-.07,.82,.099,1.51,.79,.048);
  box(bay,enamel,-.07,.82,.229,1.56,.8,.044);
  for(let i=0;i<28;i++){
   const x=-.798+i*.054;
   box(bay,enamel,x,.82,.263,.033,.749,.032);
   box(bay,joint,x,1.212,.172,.018,.018,.118);
  }
  for(const y of [.422,1.216])box(bay,enamel,-.07,y,.175,1.57,.026,.158);
  for(const x of [-.846,.706])box(bay,enamel,x,.82,.174,.026,.794,.169);
  // Small flat contact shoes conduct the surface temperature into the clamps.
  for(const [name,y,ch] of [['top',1.119,0],['bottom',.527,1]]){
   box(bay,steel,-.13,y,.292,.208,.055,.026);
   mount(name,bay,-.13,y,.316,'temp',ch);
   tag(bay,ch?'T2 · SPODAJ':'T1 · ZGORAJ',.166,y,.293,.31);
  }
  const head=group(bay,.818,1.144,.239,'radHead');
  pipe(bay,copper,V(.83,.129,.30),V(.83,1.143,.30),.021);
  pipe(bay,copper,V(.83,.129,.30),V(1.425,.129,.30),.021);
  pipe(bay,copper,V(-.855,.221,.30),V(1.425,.221,.30),.022);
  pipe(bay,copper,V(-.856,.221,.30),V(-.856,.475,.30),.022);
  for(const [x,y] of [[.82,1.143],[-.856,.475]]){
   pipe(bay,gold,V(x-.062,y,.30),V(x+.055,y,.30),.048);
   pipe(bay,steel,V(x,y,.30),V(x,y,.386),.044);
  }
  tag(bay,'TERMOSTAT',.6,1.411,.005,.43);
  const headRest=V(.99,.516,.26),headHome=head.position.clone();
  box(bay,oak,1.00,.383,.21,.435,.033,.34);
  pipe(head,steel,V(0,0,-.045),V(0,0,.012),.066);
  pipe(head,enamel,V(0,0,.011),V(0,0,.181),.082);
  for(let i=0;i<18;i++){
   const a=i*Math.PI/9;
   pipe(head,joint,V(Math.cos(a)*.08,Math.sin(a)*.08,.066),V(Math.cos(a)*.08,Math.sin(a)*.08,.16),.0035);
  }
  // čelo glave in lestvica nastavitev (❄ 1–5) na zgornji strani, kot na pravi termostatski glavi
  pipe(head,enamel,V(0,0,.181),V(0,0,.19),.07);
  {const c=document.createElement('canvas');c.width=512;c.height=96;const g=c.getContext('2d');g.fillStyle='#f3eee2';g.fillRect(0,0,512,96);g.fillStyle='#2b2b2b';g.font='bold 54px Arial';g.textAlign='center';['❄','1','2','3','4','5'].forEach((t,i)=>g.fillText(t,46+i*84,68));g.fillStyle='#c0392b';g.fillRect(46+3*84-4,4,8,14);
   const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;textures.push(tx);const m=new T.MeshBasicMaterial({map:tx,toneMapped:false});mats.add(m);const pg=new T.PlaneGeometry(.15,.028);geos.add(pg);const sc=new T.Mesh(pg,m);sc.rotation.x=-Math.PI/2;sc.position.set(0,.087,.12);head.add(sc)}
  box(bay,black,.818,1.144+.069,.232,.008,.008,.012);
  const pin=group(bay,.818,1.144,.235,'radPin');
  pipe(pin,gold,V(0,0,-.04),V(0,0,.001),.054);
  const stem=pipe(pin,steel,V(0,0,.001),V(0,0,.032),.013);
  const vent=group(bay,-.842,1.144,.264,'radVent');
  pipe(vent,steel,V(0,0,-.071),V(0,0,.025),.054);
  const screw=group(vent,0,0,.028);
  pipe(screw,gold,V(0,0,0),V(0,0,.03),.027);
  box(screw,black,0,0,.0305,.043,.005,.002);
  pipe(vent,gold,V(-.015,-.028,.008),V(-.037,-.067,.036),.011);
  tag(bay,'ODZRAČEVALNIK',-.851,1.412,.005,.62);
  const vessel=group(bay,-1.22,1.75,.13,'radVessel');
  const vesselRed=finish(0xb3412f,.25,.42);
  pipe(vessel,vesselRed,V(0,-.15,0),V(0,.15,0),.11);vesselDetail(vessel,0,-.15,.15,0,.11,vesselRed);
  pipe(vessel,steel,V(0,-.15,0),V(0,-.21,0),.03);
  pipe(vessel,gold,V(0,.15,0),V(0,.19,0),.018);
  pipe(bay,copper,V(-1.22,1.54,.13),V(-1.22,.475,.13),.016);
  tag(bay,'RAZTEZNA POSODA',-1.13,2.02,.005,.5);
  // Varnostni ventil 3 bar na dvižnem vodu z odtokom navzdol; pri nalogu 12 iz njega kaplja in polica pod njim je mokra.
  const safetyRed=finish(0xc0392b,.2,.45);
  pipe(bay,gold,V(-1.22,1.06,.13),V(-1.15,1.06,.13),.017);
  safetyValve(bay,-1.13,1.07,.13,V(0,-1,0));
  pipe(bay,steel,V(-1.13,1.03,.13),V(-1.13,.96,.13),.012);
  infoHit(bay,'info:safety',-1.13,1.06,.13,.11,.14,.09);
  tag(bay,'VARNOSTNI VENTIL',-1.02,1.2,.005,.26);
  const leak=new T.Group();bay.add(leak);
  const wet=finish(0x2e3b3c,.05,.18);wet.transparent=true;wet.opacity=.45;wet.depthWrite=false;
  const stain=new T.Mesh(new T.CircleGeometry(1,24),wet);geos.add(stain.geometry);stain.rotation.x=-Math.PI/2;stain.position.set(-1.16,.43,.12);stain.scale.set(.09,.07,1);leak.add(stain);
  const hang=new T.Mesh(new T.SphereGeometry(1,10,8),water);geos.add(hang.geometry);hang.position.set(-1.13,.948,.13);hang.scale.set(.007,.011,.007);leak.add(hang);
  const fall=new T.Mesh(hang.geometry,water);fall.position.set(-1.13,.7,.13);fall.scale.set(.005,.01,.005);leak.add(fall);
  // Voda prelije polico in kaplja z njenega roba na tla: temen moker madež na podestu in nekaj svetlečih lužic.
  const edgeDrop=new T.Mesh(hang.geometry,water);edgeDrop.position.set(-1.2,.395,.385);edgeDrop.scale.set(.006,.01,.006);leak.add(edgeDrop);
  const blob=(n,seedA)=>{const sh=new T.Shape();for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,r=1+.22*Math.sin(a*3+seedA)+.12*Math.sin(a*5+seedA*2),p=[Math.cos(a)*r,Math.sin(a)*r];i?sh.lineTo(...p):sh.moveTo(...p)}const g=new T.ShapeGeometry(sh);geos.add(g);return g};
  const wetGround=finish(0x2a2a24,0,.35);wetGround.transparent=true;wetGround.opacity=.55;wetGround.depthWrite=false;wetGround.polygonOffset=true;wetGround.polygonOffsetFactor=-2;
  const sheen=finish(0x8fb4bd,.1,.06);sheen.transparent=true;sheen.opacity=.5;sheen.depthWrite=false;sheen.polygonOffset=true;sheen.polygonOffsetFactor=-4;
  const patch=new T.Mesh(blob(28,.7),wetGround);patch.rotation.x=-Math.PI/2;patch.position.set(-1.02,.035,.62);patch.scale.set(.35,.3,1);leak.add(patch);
  for(const [x,z,w,d,k] of [[-1.2,.5,.12,.07,1.3],[-.98,.7,.16,.08,2.1],[-1.3,.78,.09,.06,.4]]){const m=new T.Mesh(blob(18,k),sheen);m.rotation.x=-Math.PI/2;m.position.set(x,.037,z);m.scale.set(w,d,1);leak.add(m)}
  const cup=group(bay,-1.103,.478,.259,'radCup');
  box(bay,oak,-1.11,.414,.202,.46,.028,.351);
  box(cup,cloth,-.012,-.047,.009,.235,.018,.154);
  // An open catch cup with a visible rolled lip.
  const cupGeo=new T.CylinderGeometry(.084,.057,.136,28,1,true);geos.add(cupGeo);
  mesh(cup,cupGeo,steel,0,.025,0,1,1,1);
  pipe(cup,black,V(0,-.045,0),V(0,-.038,0),.058);
  const rimGeo=new T.TorusGeometry(.084,.006,8,36);geos.add(rimGeo);
  const lip=new T.Mesh(rimGeo,steel);lip.rotation.x=Math.PI/2;lip.position.y=.093;cup.add(lip);
  const cupHome=cup.position.clone(),cupWork=V(-.884,.926,.294);
  const waterInside=pipe(cup,water,V(0,.014,0),V(0,.017,0),.068);
  const drops=group(vent,-.037,-.071,.036);
  const dropGeo=new T.SphereGeometry(1,8,6);geos.add(dropGeo);
  for(let i=0;i<3;i++)mesh(drops,dropGeo,water,0,0,0,.004,.009,.004);
  const panel=group(bay,1.126,1.62,.023);
  box(panel,black,0,0,0,.454,.441,.096);
  const gauge=group(panel,-.095,.027,.070,'radGauge'),control=group(panel,.112,.033,.070,'radControl');
  pipe(gauge,steel,V(0,0,0),V(0,0,.041),.102);
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
  g.fillStyle='#e9e5d8';g.beginPath();g.arc(128,128,124,0,2*Math.PI);g.fill();
  g.strokeStyle='#313b39';g.fillStyle='#293331';g.textAlign='center';g.textBaseline='middle';g.font='bold 25px Segoe UI';
  for(let k=0;k<=24;k++){
   const a=(135+k*270/24)*Math.PI/180,dx=Math.cos(a),dy=Math.sin(a),major=k%4===0;
   g.lineWidth=major?4:2;g.beginPath();g.moveTo(128+dx*(major?83:96),128+dy*(major?83:96));
   g.lineTo(128+dx*108,128+dy*108);g.stroke();
   if(k%8===0)g.fillText(String(k/8),128+dx*67,128+dy*67);
  }
  g.font='bold 25px Segoe UI';g.fillText('bar',128,181);
  // The cold-fill reference is the midpoint of the simulated 0–3 bar dial.
  g.strokeStyle='#963e30';g.lineWidth=6;g.beginPath();g.moveTo(128,135);g.lineTo(128,36);g.stroke();
  const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;textures.push(tx);
  const faceMat=new T.MeshBasicMaterial({map:tx,transparent:true,toneMapped:false});mats.add(faceMat);
  const square=new T.PlaneGeometry(.198,.198);geos.add(square);const face=new T.Mesh(square,faceMat);face.position.z=.042;gauge.add(face);
  tag(gauge,'TLAK',0,-.142,0,.159);
  pipe(control,steel,V(0,0,0),V(0,0,.042),.067);
  const rocker=box(control,black,0,0,.054,.076,.109,.038);
  const lamp=box(control,activeLed,0,.103,.023,.05,.018,.015);
  tag(control,'OBTOK',0,-.149,0,.176);
  function sync(f){
   bay.visible=(f.caseIndex>=6&&f.caseIndex<=9)||f.caseIndex===10||f.caseIndex===11;
   bay.position.x=f.caseIndex===9?4.45:-4.55;bay.position.z=f.caseIndex===9?-1.95:-1.92;
   if(!bay.visible)return;
   const step=f.radStep||0,off=step>=1&&step<=4&&f.phase==='procedure';
   const removed=f.caseIndex===7&&step>=2&&step<=3;
   head.position.copy(removed?headRest:headHome);head.rotation.z=0;
   stem.position.z=f.caseIndex===7&&step<3?.003:.022;
   const catching=f.caseIndex===6&&step>=2&&step<=3&&f.phase==='procedure';
   cup.position.copy(catching?cupWork:cupHome);waterInside.visible=f.caseIndex===6&&step>=3;
   rocker.rotation.x=off?-.52:.52;lamp.material=off?restLed:activeLed;
   screw.rotation.z=0;drops.visible=false;
   leak.visible=f.caseIndex===11&&!f.fixed;
  }
  function interact(id,p){
   const item=objects[id];if(!item)return null;
   const t=T.MathUtils.smoothstep(p,.20,.83),step=field.radStep||0,work=field.phase==='procedure';
   if(work&&id==='radCup'&&step===1)cup.position.lerpVectors(cupHome,cupWork,t);
   if(work&&id==='radVent'&&step===2){
    screw.rotation.z=-Math.PI*.86*Math.sin(t*Math.PI);
    drops.visible=p>.52&&p<.90;
    drops.children.forEach((drop,i)=>{drop.position.y=-.066*((p*10+i/3)%1)});
   }
   if(work&&id==='radHead'&&(step===1||step===3)){
    const u=step===1?t:1-t;head.rotation.z=u*Math.PI*1.35;
    head.position.lerpVectors(headHome,headRest,u);head.position.z+=.136*Math.sin(u*Math.PI);
   }
   if(work&&id==='radPin'&&step===2)stem.position.z=.012+.012*Math.cos(t*4*Math.PI);
   if(work&&id==='radControl')rocker.rotation.x=(step===0?1-2*t:2*t-1)*.52;
   const offset=id==='radHead'?.17:id==='radCup'?.07:id==='radVent'?.0585:.045;
   return {id,point:item.localToWorld(V(0,0,offset)),weight:Math.sin(Math.PI*Math.min(1,p/.2)/2)*(1-T.MathUtils.smoothstep(p,.85,1)),normal:V(0,0,1),twist:screw.rotation.z};
  }
  return {sync,interact};
 }
 function cable(){
  const geo=new T.BufferGeometry(),pos=new Float32Array(15*6*3),idx=[];for(let k=0;k<14;k++)for(let n=0;n<6;n++){const a=k*6+n,b=k*6+(n+1)%6;idx.push(a,b,a+6,b,b+6,a+6)}
  geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));geo.setIndex(idx);geos.add(geo);
  const mat=new T.MeshBasicMaterial({color:0x262c2c,side:T.DoubleSide});mats.add(mat);const o=new T.Mesh(geo,mat);root.add(o);o.userData.nonBlocking=true;o.frustumCulled=false;
  return {draw(start,end){
   o.visible=!!start;if(!start)return;const sag=Math.min(.34,start.distanceTo(end)*.25);
   const tangent=V(),a=V(),b=V(),center=V(),up=V(0,1,0);
   for(let k=0;k<15;k++){
    const t=k/14;center.copy(start).lerp(end,t);center.y-=4*t*(1-t)*sag;
    tangent.subVectors(end,start);tangent.y-=4*(1-2*t)*sag;tangent.normalize();a.crossVectors(tangent,up);if(a.lengthSq()<.001)a.set(1,0,0);a.normalize();b.crossVectors(tangent,a);
    for(let n=0;n<6;n++){const u=n*Math.PI/3,cs=.004*Math.cos(u),sn=.004*Math.sin(u);let j=(k*6+n)*3;pos[j]=center.x+a.x*cs+b.x*sn;pos[j+1]=center.y+a.y*cs+b.y*sn;pos[j+2]=center.z+a.z*cs+b.z*sn}
   }geo.attributes.position.needsUpdate=true
  }}
 }
 const wires=[cable(),cable()];
 function sync(f){field=f;active=null;
  const cs=CASES[f.caseIndex],split=cs?.unit==='split';wsg.visible=!split;[supA,retA,...insA].forEach(o=>{o.visible=!split});const hbBar=syncHydrobox(f,split,cs?.look,!!f.fixed);hydrobox.visible=split;ports.get('liquid').visible=ports.get('gas').visible=split;supplyTag.position.x=split?4.12:3.95;
  setGauge(split?hbBar:f.caseIndex===11&&!f.fixed?2.8:1.7);
  annex.visible=f.caseIndex!==9;
  if(((f.caseIndex>=6&&f.caseIndex<=9)||f.caseIndex===10||f.caseIndex===11)&&!radiatorBay)radiatorBay=createRadiatorBay();
  if(f.caseIndex===9&&!bufferBay)bufferBay=createBufferBay();
  const buffering=f.caseIndex===9&&!!bufferBay,activePorts=buffering?bufferPorts:standardPorts,activeHeads=buffering?bufferHeads:standardHeads;
  for(const id of ['up','down','supply','return','boiler','radiator','bufferIn','bufferOut','secUp','secDown']){
   const p=activePorts?.get(id),h=activeHeads?.get(id);
   if(p)ports.set(id,p);else ports.delete(id);
   if(h)heads.set(id,h);else heads.delete(id);
  }
  radiatorBay?.sync(f);bufferBay?.sync(f);
  for(const [id,h] of heads){h.visible=!!f.measurement?.ports.includes(id);h.position.set(0,0,0)}
  }
 function point(id){const g=ports.get(id.replace('probe:',''));return g?g.localToWorld(V(0,.03,.065)):null}
 function reach(id,p){
  const port=id.slice(6),g=ports.get(port),h=heads.get(port);if(!g)return null;
  const end=point(id),begin=kit.instrumentSocket(0);begin.x-=.1;const t=T.MathUtils.smoothstep(p,.08,.83);
  const at=begin.lerp(end,t);active=port;
  if(!field.measurement?.ports.includes(port)){h.visible=true;h.position.copy(g.worldToLocal(at.clone())).sub(V(0,.03,.065))}
  return {id,point:field.measurement?.ports.includes(port)?end:at,weight:Math.sin(Math.min(p/.25,1)*Math.PI/2),normal:V(0,0,1),twist:0}
 }
 function animate(){const ids=field?.measurement?.ports?.slice()||[];if(active&&!ids.includes(active))ids.push(active);
  for(let i=0;i<2;i++){const h=heads.get(ids[i]);wires[i].draw(h?kit.instrumentSocket(i):null,h?.localToWorld(V(.03,0,.08)))}active=null}
 return {sync,reach,animate,point,serviceReach:(id,p)=>radiatorBay?.interact(id,p),pumpReach:p=>bufferBay?.reach(p),dispose(){root.removeFromParent();geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose())}}
};
