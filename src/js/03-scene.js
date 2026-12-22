/* ================= three.js scene ================= */
var renderer,scene,camera,clock;
var ARENA=55;                  /* 110 x 110 arena (边长翻倍, 面积4倍; 见 opencode-map-speed.md) */
var colliders=[];             /* {minX,maxX,minZ,maxZ,h,sight} */
function addCollider(cx,cz,w,d,h,sight){
  var c={minX:cx-w/2,maxX:cx+w/2,minZ:cz-d/2,maxZ:cz+d/2,h:h,sight:!!sight};
  colliders.push(c);return c;
}
function makeCanvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function canvasTexture(c,repeat){
  var t=new THREE.CanvasTexture(c);
  t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;
  t.generateMipmaps=false;
  if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeat,repeat);}
  if(THREE.SRGBColorSpace!==undefined)t.colorSpace=THREE.SRGBColorSpace;
  return t;
}
/* pixelated procedural textures (seeded, nearest-neighbour) */
function pixelFill(ctx,w,h,base,variants,px){
  ctx.fillStyle=base;ctx.fillRect(0,0,w,h);
  for(var y=0;y<h;y+=px)for(var x=0;x<w;x+=px){
    if(srand()<.55){ctx.fillStyle=variants[Math.floor(srand()*variants.length)];
      ctx.fillRect(x,y,px,px);}
  }
}
function snowTexture(){
  var c=makeCanvas(128,128),x=c.getContext("2d");
  pixelFill(x,128,128,"#eef4ff",["#e2ecfd","#f7fbff","#d8e6fb","#ffffff"],4);
  x.fillStyle="#ffffff";
  for(var i=0;i<26;i++)x.fillRect(Math.floor(srand()*32)*4,Math.floor(srand()*32)*4,4,4);
  return canvasTexture(c,38); /* 地面190->400同步: 400/38≈10.5m/块, 与原190/18一致, 纹理不糊 */
}
function plazaTexture(){
  var c=makeCanvas(512,512),x=c.getContext("2d");
  pixelFill(x,512,512,"#e8f0fe",["#dfeafc","#f4f8ff","#d3e2fa"],8);
  x.strokeStyle="#b9cdf0";x.lineWidth=7;
  [70,130,190,242].forEach(function(r){x.beginPath();x.arc(256,256,r,0,6.29);x.stroke();});
  x.strokeStyle="#c9d9f6";x.lineWidth=16;
  x.beginPath();x.moveTo(256,8);x.lineTo(256,504);x.moveTo(8,256);x.lineTo(504,256);x.stroke();
  /* centre star */
  x.fillStyle="#ffd166";x.beginPath();
  for(var i=0;i<10;i++){var a=-Math.PI/2+i*Math.PI/5,r=i%2?26:58;
    var px=256+Math.cos(a)*r,py=256+Math.sin(a)*r;
    if(i)x.lineTo(px,py);else x.moveTo(px,py);}
  x.closePath();x.fill();
  x.strokeStyle="#e8a93d";x.lineWidth=5;x.stroke();
  return canvasTexture(c,0);
}
function brickTexture(base,line,snowTop){
  var c=makeCanvas(128,128),x=c.getContext("2d");
  pixelFill(x,128,128,base,[base,base,line],4);
  x.fillStyle=line;
  var row;
  for(row=0;row<4;row++){x.fillRect(0,row*32,128,4);
    for(var i=0;i<4;i++)x.fillRect(((i*32)+(row%2)*16)%128,row*32,4,32);}
  if(snowTop){x.fillStyle="#ffffff";x.fillRect(0,0,128,14);
    x.fillStyle="#e2ecfd";for(var j=0;j<16;j++)x.fillRect(j*8,12,8,5);}
  return canvasTexture(c,0);
}
function facadeTexture(wall,trim){
  var c=makeCanvas(256,256),x=c.getContext("2d");
  pixelFill(x,256,256,wall,[wall,wall,trim],8);
  var wy,wx;
  for(wy=0;wy<2;wy++)for(wx=0;wx<3;wx++){
    var px=28+wx*76,py=34+wy*82,lit=srand()<.78;
    x.fillStyle=trim;x.fillRect(px-5,py-5,54,66);
    x.fillStyle=lit?"#ffd98a":"#4a5f9e";x.fillRect(px,py,44,56);
    x.fillStyle=lit?"#fff0bd":"#5a6fb4";x.fillRect(px+4,py+4,16,24);
    x.fillStyle=trim;x.fillRect(px+20,py,4,56);x.fillRect(px,py+26,44,4);
    x.fillStyle="#ffffff";x.fillRect(px-5,py-9,54,6);
  }
  x.fillStyle="#5b3a2a";x.fillRect(104,196,48,60);
  x.fillStyle="#ffd166";x.fillRect(140,222,6,6);
  x.fillStyle="#ffffff";x.fillRect(0,0,256,10);
  return canvasTexture(c,0);
}
function signTexture(text,bg,fg){
  var c=makeCanvas(512,112),x=c.getContext("2d");
  x.fillStyle=bg;x.fillRect(0,0,512,112);
  x.strokeStyle=fg;x.lineWidth=6;x.strokeRect(8,8,496,96);
  x.fillStyle=fg;x.font="900 58px 'PingFang SC','Microsoft YaHei',sans-serif";
  x.textAlign="center";x.textBaseline="middle";
  x.fillText(text,256,60);
  /* little stars */
  [[42,56],[470,56]].forEach(function(p){
    x.beginPath();
    for(var i=0;i<10;i++){var a=-Math.PI/2+i*Math.PI/5,r=i%2?9:22;
      var px=p[0]+Math.cos(a)*r,py=p[1]+Math.sin(a)*r;
      if(i)x.lineTo(px,py);else x.moveTo(px,py);}
    x.closePath();x.fill();
  });
  return canvasTexture(c,0);
}
function woodTexture(){
  var c=makeCanvas(128,128),x=c.getContext("2d");
  pixelFill(x,128,128,"#b07a45",["#a36e3c","#bc854e","#96652f"],4);
  x.strokeStyle="#8a5a2e";x.lineWidth=7;x.strokeRect(4,4,120,120);
  x.beginPath();x.moveTo(6,6);x.lineTo(122,122);x.moveTo(122,6);x.lineTo(6,122);x.stroke();
  x.fillStyle="#ffffff";x.fillRect(0,0,128,12);
  return canvasTexture(c,0);
}
function softDotTexture(){
  var c=makeCanvas(64,64),x=c.getContext("2d");
  var g=x.createRadialGradient(32,32,2,32,32,30);
  g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(.55,"rgba(255,255,255,.75)");
  g.addColorStop(1,"rgba(255,255,255,0)");
  x.fillStyle=g;x.fillRect(0,0,64,64);
  var t=new THREE.CanvasTexture(c);return t;
}
function exclaimTexture(){
  var c=makeCanvas(64,96),x=c.getContext("2d");
  x.font="900 76px 'PingFang SC',sans-serif";x.textAlign="center";
  x.lineWidth=12;x.strokeStyle="#7a1028";x.strokeText("!",32,74);
  x.fillStyle="#ffd166";x.fillText("!",32,74);
  return new THREE.CanvasTexture(c);
}
var MAT={};
function lam(color,opts){
  var m=new THREE.MeshLambertMaterial(Object.assign({color:color},opts||{}));
  return m;
}
var _geoCache={};
function cachedGeo(key,make){
  var g=_geoCache[key];
  if(!g){g=make();g.userData.shared=true;_geoCache[key]=g;}
  return g;
}
function box(w,h,d,mat,x,y,z,parent){
  var m=new THREE.Mesh(cachedGeo("box"+w+","+h+","+d,function(){return new THREE.BoxGeometry(w,h,d);}),mat);
  m.position.set(x||0,y||0,z||0);
  m.castShadow=(w*h*d)>.12;m.receiveShadow=true;
  if(parent)parent.add(m);
  return m;
}
function ball3(r,mat,x,y,z,parent,sx,sy,sz){
  var m=new THREE.Mesh(cachedGeo("sph"+r,function(){return new THREE.SphereGeometry(r,18,14);}),mat);
  m.position.set(x||0,y||0,z||0);
  if(sx)m.scale.set(sx,sy||sx,sz||sx);
  m.castShadow=r>=.3;
  if(parent)parent.add(m);
  return m;
}
function cyl(rt,rb,h,mat,x,y,z,parent,seg){
  var m=new THREE.Mesh(cachedGeo("cyl"+rt+","+rb+","+h+","+(seg||14),function(){return new THREE.CylinderGeometry(rt,rb,h,seg||14);}),mat);
  m.position.set(x||0,y||0,z||0);
  m.castShadow=h>=.9;m.receiveShadow=true;
  if(parent)parent.add(m);
  return m;
}
function cone(r,h,mat,x,y,z,parent,seg){
  var m=new THREE.Mesh(cachedGeo("cone"+r+","+h+","+(seg||16),function(){return new THREE.ConeGeometry(r,h,seg||16);}),mat);
  m.position.set(x||0,y||0,z||0);
  m.castShadow=r>=.45;
  if(parent)parent.add(m);
  return m;
}
function starMesh(R,r,depth,mat){
  var geo=cachedGeo("star"+R+","+r+","+depth,function(){
    var shape=new THREE.Shape(),i,a,px,py;
    for(i=0;i<10;i++){a=-Math.PI/2+i*Math.PI/5;var rad=i%2?r:R;
      px=Math.cos(a)*rad;py=Math.sin(a)*rad;
      if(i)shape.lineTo(px,py);else shape.moveTo(px,py);}
    shape.closePath();
    var g2=new THREE.ExtrudeGeometry(shape,{depth:depth,bevelEnabled:true,
      bevelThickness:depth*.25,bevelSize:R*.06,bevelSegments:1});
    g2.translate(0,0,-depth/2);
    return g2;
  });
  var m=new THREE.Mesh(geo,mat);m.castShadow=true;
  return m;
}

var monumentStar=null,bigTreeStar=null,lampGlows=[],baikehua=null,handGroup=null,handBall=null,handSleeve=null,handDecor=null;
var snowfall=null,snowPos=null;

function buildWorld(){
  scene=new THREE.Scene();
  scene.background=new THREE.Color(0x18255c);
  scene.fog=new THREE.Fog(0x2c3f86,70,210); /* 拉远配新图尺度: 对角远景约155m仍在雾尾, 夜氛保留 */
  camera=new THREE.PerspectiveCamera(74,1,.08,460); /* far需覆盖月亮/星/山丘(最远约400m) */
  camera.position.set(0,1.62,34); /* 出生点(0,34), 与 player/resetRound/init 同步 */

  var hemi=new THREE.HemisphereLight(0xcfe0ff,0x5a6fb4,.95);scene.add(hemi);
  var moon=new THREE.DirectionalLight(0xfff2d8,1.35);
  moon.position.set(-26,38,-18);moon.castShadow=true;
  moon.shadow.mapSize.set(1024,1024); /* 2048->1024降阴影质量提帧率: 阴影像素量降到1/4, ±80m跨度约15.6cm/texel, 夜景下边缘略软可接受 */
  moon.shadow.camera.left=-80;moon.shadow.camera.right=80;
  moon.shadow.camera.top=80;moon.shadow.camera.bottom=-80;
  moon.shadow.camera.far=220;moon.shadow.bias=-.0008;
  scene.add(moon);
  var fill=new THREE.DirectionalLight(0xa8c6ff,.32);
  fill.position.set(24,16,26);scene.add(fill);

  MAT.snow=lam(0xffffff,{map:snowTexture()});
  MAT.snowPlain=lam(0xf4f8ff);
  MAT.snowBrick=lam(0xffffff,{map:brickTexture("#eef4ff","#c4d8f2",true)});
  MAT.wood=lam(0xffffff,{map:woodTexture()});
  MAT.trunk=lam(0x5b3a2a);
  MAT.pine=lam(0x2e7d68);MAT.pine2=lam(0x35917a);
  MAT.navy=lam(0x24336e);MAT.navy2=lam(0x3550a8);
  MAT.gold=lam(0xffd166,{emissive:0x8a5a00});
  MAT.pink=lam(0xffc7dd);MAT.rose=lam(0xe83e5f);
  MAT.purple=lam(0x7a6fd0);MAT.mint=lam(0x57c48d);
  MAT.skin=lam(0xffe3d0);MAT.hair=lam(0xeef1f8);MAT.white=lam(0xffffff);
  MAT.dark=lam(0x22304f);MAT.carrot=lam(0xff9a3d);
  MAT.ice=lam(0xa8e6ff,{emissive:0x1c4a66,transparent:true,opacity:.92});
  MAT.lampHead=lam(0xfff3c9,{emissive:0xffc95e});

  /* ground + plaza */
  var ground=new THREE.Mesh(new THREE.PlaneGeometry(400,400),MAT.snow); /* ±200包住150-190的山丘基座 */
  ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  var plaza=new THREE.Mesh(new THREE.CircleGeometry(ARENA+.6,48),
    lam(0xffffff,{map:plazaTexture()}));
  plaza.rotation.x=-Math.PI/2;plaza.position.y=.02;plaza.receiveShadow=true;scene.add(plaza);

  /* stars + moon + hills */
  var starGeo=new THREE.BufferGeometry(),sp=[],i;
  for(i=0;i<420;i++){
    var a=srand()*Math.PI*2,e=.18+srand()*1.15,R=320; /* 星半径随远景外推, 仍在far460内; sizeAttenuation:false 故亮度不变 */
    sp.push(Math.cos(a)*Math.cos(e)*R,Math.sin(e)*R,Math.sin(a)*Math.cos(e)*R);
  }
  starGeo.setAttribute("position",new THREE.Float32BufferAttribute(sp,3));
  var stars=new THREE.Points(starGeo,new THREE.PointsMaterial({
    color:0xeaf1ff,size:1.5,sizeAttenuation:false,map:softDotTexture(),
    transparent:true,depthWrite:false,fog:false}));
  scene.add(stars);
  var moonMesh=new THREE.Mesh(new THREE.CircleGeometry(11,32),
    new THREE.MeshBasicMaterial({color:0xfff3c9,fog:false}));
  moonMesh.position.set(-82,92,-205);moonMesh.lookAt(0,4,0);scene.add(moonMesh);
  var moonCut=new THREE.Mesh(new THREE.CircleGeometry(9.8,32),
    new THREE.MeshBasicMaterial({color:0x18255c,fog:false}));
  moonCut.position.set(-89,96,-204);moonCut.lookAt(0,4,0);scene.add(moonCut); /* 月亮随山丘外推到山外, 视角大小与原版近似 */
  for(i=0;i<11;i++){
    var ha=i/11*Math.PI*2+.24,hd=150+srand()*40; /* 88-110 -> 150-190: 在建筑圈(±64)之外, 不落进场内 */
    var hill=cone(32+srand()*26,21+srand()*18,lam(0x8fa5d6),
      Math.cos(ha)*hd,4.5,Math.sin(ha)*hd,scene,7);
    hill.castShadow=false;
    cone(hill.geometry.parameters.radius*.42,hill.geometry.parameters.height*.42,
      MAT.snowPlain,hill.position.x,4.5+hill.geometry.parameters.height*.36,
      hill.position.z,scene,7).castShadow=false;
  }

  buildBuildings();buildMonument();buildForts();buildGiftPiles();
  buildLamps();buildPines();buildBigTree();buildBoundary();
  baikehua=buildBaikehua();scene.add(baikehua.group);
  buildHand();buildSnowfall();
}

var SIGNS=[
  ["星月小镇","#24336e","#ffe9a8"],["百可花","#7a2a4a","#ffc7dd"],
  ["雪球工坊","#1c4a66","#a8e6ff"],["热茶小屋","#5b3a2a","#ffd98a"],
  ["花骑士","#3a2a6e","#c9b8ff"],["星星汽水","#7a1028","#ffd166"],
  ["雪人邮局","#1c5a4a","#b8f2d4"],["月亮面包","#6e4a1c","#fff0bd"],
  ["雪堡商店","#2b3a75","#dbe7ff"],["星空书房","#24336e","#ffe9a8"],
  ["小花糖果","#7a2a4a","#ffc7dd"],["冬日集市","#1c4a66","#a8e6ff"]
];
var WALLS=[["#3a4a8a","#232f63"],["#46569b","#2b3a75"],["#5a4a8a","#3a2a6e"],
           ["#2e5a7a","#1c3a52"],["#6e3a5a","#4a243c"],["#3a6e5a","#244a3c"]];
function roofPrism(w,h,d,mat){
  var shape=new THREE.Shape();
  shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(0,h);shape.closePath();
  var geo=new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false});
  geo.translate(0,0,-d/2);
  var m=new THREE.Mesh(geo,mat);m.castShadow=true;m.receiveShadow=true;
  return m;
}
function buildBuildings(){
  var spots=[],i;
  /* 中心±64: 内立面距ARENA边(55)约4.5m; 北/南各7栋(间距17, 宽13不重叠), 东/西各4栋, 共22栋.
     SIGNS/WALLS 仍按 idx%长度 循环复用, collider 跟随新坐标(下方 horiz 判断不变) */
  for(i=0;i<7;i++)spots.push({x:-51+i*17,z:-64,ry:0});
  for(i=0;i<7;i++)spots.push({x:-51+i*17,z:64,ry:Math.PI});
  for(i=0;i<4;i++){spots.push({x:-64,z:-39+i*26,ry:Math.PI/2});
                   spots.push({x:64,z:-39+i*26,ry:-Math.PI/2});}
  spots.forEach(function(s,idx){
    var g=new THREE.Group();g.position.set(s.x,0,s.z);g.rotation.y=s.ry;
    var wall=WALLS[idx%WALLS.length];
    var bodyMat=lam(0xffffff,{map:facadeTexture(wall[0],wall[1])});
    var sideMat=lam(new THREE.Color(wall[0]).getHex());
    var body=new THREE.Mesh(new THREE.BoxGeometry(13,9.5,9),
      [sideMat,sideMat,sideMat,sideMat,bodyMat,sideMat]);
    body.position.y=4.75;body.castShadow=true;body.receiveShadow=true;g.add(body);
    var roof=roofPrism(14.4,3.6,10.2,lam(0x232f63));roof.position.y=9.5;g.add(roof);
    var roofSnow=roofPrism(14.6,3.75,10.4,MAT.snowPlain);
    roofSnow.scale.set(1,.32,1);roofSnow.position.y=11.55;g.add(roofSnow);
    box(1.1,2.4,1.1,lam(0x4a3a5a),4.2,11.6,-1.5,g);
    ball3(.55,MAT.snowPlain,4.2,12.9,-1.5,g,1,.55,1);
    var sign=SIGNS[idx%SIGNS.length];
    var signMesh=new THREE.Mesh(new THREE.PlaneGeometry(8.6,1.9),
      lam(0xffffff,{map:signTexture(sign[0],sign[1],sign[2]),emissive:0x333333}));
    signMesh.position.set(0,8.1,4.56);g.add(signMesh);
    /* awning */
    var awn=box(9.4,.18,2.2,idx%2?MAT.rose:MAT.purple,0,5.6,5.2,g);
    awn.rotation.x=.32;
    scene.add(g);
    var horiz=Math.abs(s.ry)<.1||Math.abs(Math.abs(s.ry)-Math.PI)<.1;
    addCollider(s.x,s.z,horiz?13.4:9.4,horiz?9.4:13.4,12,true);
  });
}
function buildMonument(){
  var g=new THREE.Group();scene.add(g);
  cyl(3.1,3.5,.7,lam(0x7d8fc4),0,.35,0,g,24);
  cyl(2.3,2.7,.7,lam(0x93a7d4),0,1.02,0,g,24);
  box(1.5,3.4,1.5,lam(0xaebfe6),0,3.05,0,g);
  box(2,.45,2,lam(0x7d8fc4),0,4.95,0,g);
  monumentStar=starMesh(1.85,.82,.55,MAT.gold);
  monumentStar.position.y=6.9;g.add(monumentStar);
  ball3(.34,MAT.pink,0,6.9,.42,g);
  var glow=new THREE.PointLight(0xffd98a,.9,17);glow.position.set(0,6.6,0);g.add(glow);
  addCollider(0,0,4.6,4.6,5.2,true);
}
/* 26 L-shaped snow forts, wall height 1.3. 前10为原内圈布局, 后16为外圈扩散(到约±46), 朝向0-3混合.
   已核(脚本): 两两中心距最小10.0(要求>=8), 距中心纪念碑最小17.2 (要求半径6外), 距出生点(0,34)最小12.1 (要求半径5外) */
var FORTS=[[-14,-12,0],[13,-15,1],[-19,3,2],[19,2,3],[-10,14,1],[11,15,0],
           [-22,-22,3],[22,-23,2],[-4,-21,0],[5,23,2],
           [-36,-28,1],[-28,36,2],[34,-30,3],[38,26,0],[-42,-6,2],[42,4,1],
           [-28,-42,3],[8,-44,1],[28,-44,2],[-8,-38,0],[-44,24,3],[30,42,1],
           [-18,44,2],[18,34,3],[-46,-38,0],[46,-18,2]];
function buildForts(){
  FORTS.forEach(function(f,idx){
    var g=new THREE.Group();g.position.set(f[0],0,f[1]);g.rotation.y=f[2]*Math.PI/2;
    var a=box(5.4,1.3,.85,MAT.snowBrick,0,.65,0,g);
    var b=box(.85,1.3,4.2,MAT.snowBrick,-2.28,.65,1.68,g);
    box(5.6,.22,1.05,MAT.snowPlain,0,1.4,0,g);
    box(1.05,.22,4.4,MAT.snowPlain,-2.28,1.4,1.68,g);
    /* flag */
    cyl(.035,.035,1.5,MAT.trunk,-2.28,2.05,.2,g,6);
    var flag=cone(.34,.85,idx%2?MAT.rose:MAT.purple,-1.95,2.55,.2,g,4);
    flag.rotation.z=-Math.PI/2;flag.scale.z=.28;
    /* ammo snowballs tucked in the corner */
    ball3(.3,MAT.snowPlain,-1.55,.3,1.15,g);ball3(.26,MAT.snowPlain,-1.05,.26,1.5,g);
    ball3(.24,MAT.snowPlain,-1.5,.72,1.3,g);
    scene.add(g);
    /* colliders in world space (axis-aligned after 90-degree rotations) */
    var rot=f[2]%2===1;
    var aw=rot?.85:5.4,ad=rot?5.4:.85;
    addCollider(f[0],f[1],aw,ad,1.3,true);
    var off=[[-2.28,1.68],[1.68,2.28],[2.28,-1.68],[-1.68,-2.28]][f[2]];
    addCollider(f[0]+off[0],f[1]+off[1],rot?4.2:.85,rot?.85:4.2,1.3,true);
  });
}
function giftBoxMesh(w,h,d,c1,c2){
  var g=new THREE.Group();
  box(w,h,d,lam(c1),0,h/2,0,g);
  box(w*1.06,h*.22,d*1.06,lam(c1),0,h+h*.08,0,g);
  box(w*.2,h*1.24,d*1.08,lam(c2),0,h*.55,0,g);
  box(w*1.08,h*1.24,d*.2,lam(c2),0,h*.55,0,g);
  ball3(w*.17,lam(c2),-w*.16,h*1.28,0,g,1.25,.55,.8);
  ball3(w*.17,lam(c2),w*.16,h*1.28,0,g,1.25,.55,.8);
  return g;
}
function buildGiftPiles(){
  var spots=[[-16,-4],[16,-6],[-7,7],[8,6],[-24,14],[24,15],
             [-32,-20],[32,-24],[-36,12],[36,32],[-20,-36],[22,-38],
             [-44,-18],[-36,40],[-44,6]]; /* 6->15组扩散全场; 已核避中心纪念碑(最小约9.9m)与出生点(0,34) */
  var cols=[[0xe83e5f,0xffe9a8],[0x3550a8,0xa8e6ff],[0x7a6fd0,0xffc7dd]];
  spots.forEach(function(s,idx){
    var g=new THREE.Group();g.position.set(s[0],0,s[1]);g.rotation.y=idx*.7;
    var c=cols[idx%3];
    var g1=giftBoxMesh(1.7,1.15,1.7,c[0],c[1]);g1.position.set(-.8,0,0);g.add(g1);
    var g2=giftBoxMesh(1.4,.95,1.4,cols[(idx+1)%3][0],cols[(idx+1)%3][1]);
    g2.position.set(.85,0,.25);g.add(g2);
    var g3=giftBoxMesh(1.15,.8,1.15,cols[(idx+2)%3][0],cols[(idx+2)%3][1]);
    g3.position.set(0,1.18,-.1);g3.rotation.y=.4;g.add(g3);
    scene.add(g);
    addCollider(s[0],s[1],3.1,2.2,1.25,false);
  });
}
function buildLamps(){
  var glowTex=softDotTexture();
  /* 双圈共20盏: 内8@21 (原20.5微扩) + 外12@42, 外圈角度错开 π/12 */
  var rings=[[8,21,Math.PI/8],[12,42,Math.PI/12]];
  for(var r=0;r<rings.length;r++)for(var i=0;i<rings[r][0];i++){
    var a=i/rings[r][0]*Math.PI*2+rings[r][2],x=Math.cos(a)*rings[r][1],z=Math.sin(a)*rings[r][1];
    var g=new THREE.Group();g.position.set(x,0,z);
    cyl(.09,.13,3.4,MAT.navy,0,1.7,0,g,8);
    cyl(.34,.42,.3,MAT.navy,0,.15,0,g,10);
    ball3(.34,MAT.lampHead,0,3.62,0,g);
    cone(.55,.5,MAT.navy,0,4.05,0,g,10);
    ball3(.16,MAT.snowPlain,0,4.32,0,g,1,.6,1);
    var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xffe9a8,
      transparent:true,opacity:.55,depthWrite:false}));
    sp.scale.set(3.4,3.4,1);sp.position.y=3.62;g.add(sp);
    lampGlows.push(sp);
    scene.add(g);
    addCollider(x,z,.55,.55,3.6,false);
  } /* 外层 for(rings) 无大括号, 内层 for(i) 的块到此关闭 */
}
function pineMesh(scale,decorated){
  var g=new THREE.Group();
  cyl(.16*scale,.22*scale,1*scale,MAT.trunk,0,.5*scale,0,g,8);
  cone(1.55*scale,2.5*scale,MAT.pine,0,2*scale,0,g,12);
  cone(1.18*scale,2.15*scale,MAT.pine2,0,3.25*scale,0,g,12);
  cone(.8*scale,1.8*scale,MAT.pine,0,4.4*scale,0,g,12);
  cone(.42*scale,.7*scale,MAT.snowPlain,0,5.05*scale,0,g,10);
  if(decorated){
    var cols=[0xffc7dd,0xffe9a8,0xa8e6ff,0xc9b8ff];
    for(var i=0;i<16;i++){
      var a=i*2.399,y=(1.35+i*.22)*scale,r=(1.5-(y/scale-1.2)*.24)*scale;
      ball3(.1*scale,lam(cols[i%4],{emissive:cols[i%4],emissiveIntensity:.35}),
        Math.cos(a)*r,y,Math.sin(a)*r,g);
    }
  }
  return g;
}
function buildPines(){
  /* 48棵(写死坐标, deterministic; 不用 Math.random 生成布局): 原18内圈(其中[-25,-25]/[25,-25]微移避掩体墙)
     + 中圈/场内四角 + 场外圈约±57~62(在大门建筑间隙/角部, 树冠大致避开立面); 场内才加collider的条件不变 */
  var spots=[[-23,-30],[24,-30],[-25,25],[25,25],[-25,0],[25,0],
             [-13,-25],[14,25],[-31,-16],[31,14],[-31,18],[31,-18],
             [-17,31],[19,-31],[0,-32],[-33,0],[33,2],[8,32],
             [-40,20],[38,-8],[-8,-48],[48,44],[-44,-30],[48,-34],
             [-48,36],[48,14],[-26,48],[52,0],[-52,-12],[20,48],
             [-50,-50],[50,-50],[-50,50],[50,50],
             [-61,-60],[61,-60],[-61,60],[61,60],[8,-57],[-8,-57],
             [8,57],[-8,57],[62,0],[62,-26],[62,26],[-62,0],[-62,-26],[-62,26]];
  spots.forEach(function(s,i){
    var p=pineMesh(.95+srand()*.5,i%3===0);
    p.position.set(s[0],0,s[1]);p.rotation.y=srand()*6.28;
    scene.add(p);
    if(Math.abs(s[0])<ARENA&&Math.abs(s[1])<ARENA)
      addCollider(s[0],s[1],.8,.8,5,true);
  });
}
function buildBigTree(){
  /* 两棵大树: (-38,-38) 与对角 (38,38). 全局 bigTreeStar 只登记第一棵,
     否则第二棵的星会覆盖动画引用 (animate 里 bigTreeStar.rotation 只转一棵) */
  buildBigTreeAt(-38,-38,true);
  buildBigTreeAt(38,38,false);
}
function buildBigTreeAt(tx,tz,registerStar){
  var g=new THREE.Group();g.position.set(tx,0,tz);
  cyl(.32,.45,1.8,MAT.trunk,0,.9,0,g,10);
  cone(3.1,4.6,MAT.pine,0,3.7,0,g,16);
  cone(2.4,4,MAT.pine2,0,6,0,g,16);
  cone(1.65,3.4,MAT.pine,0,8.1,0,g,16);
  var cols=[0xffc7dd,0xffe9a8,0xa8e6ff,0xc9b8ff];
  for(var i=0;i<30;i++){
    var a=i*2.399,y=2.2+i*.24,r=Math.max(.5,3.05-(y-2)*.3);
    ball3(.17,lam(cols[i%4],{emissive:cols[i%4],emissiveIntensity:.45}),
      Math.cos(a)*r,y,Math.sin(a)*r,g);
  }
  var treeStar=starMesh(.72,.32,.2,MAT.gold);treeStar.position.y=10.15;g.add(treeStar);
  if(registerStar)bigTreeStar=treeStar; /* 第二棵不登记: 它的星是局部变量, 不参与全局旋转动画 */
  var glow=new THREE.PointLight(0xffc7dd,.7,16);glow.position.set(0,5.5,0);g.add(glow);
  var gift=giftBoxMesh(1.15,.8,1.15,0xe83e5f,0xffe9a8);gift.position.set(2.3,0,1.2);g.add(gift);
  var gift2=giftBoxMesh(.95,.68,.95,0x7a6fd0,0xffc7dd);gift2.position.set(-2.2,0,1.6);g.add(gift2);
  scene.add(g);
  addCollider(tx,tz,1.3,1.3,9,true);
}
function buildBoundary(){
  var i,p;
  for(i=-10;i<=10;i++){ /* 桩距5.5m不变, i=±10 时 p=±55=ARENA; 四边21*4去重角共80桩. curb用ARENA*2自动跟随 */
    p=i*5.5;
    [[p,-ARENA],[p,ARENA],[-ARENA,p],[ARENA,p]].forEach(function(s,side){
      if(side>=2&&(i===-10||i===10))return;
      var g=new THREE.Group();g.position.set(s[0],0,s[1]);
      cyl(.09,.11,.95,MAT.snowPlain,0,.48,0,g,8);
      ball3(.17,i%2?MAT.gold:MAT.pink,0,1.05,0,g);
      scene.add(g);
    });
  }
  /* low snow curb */
  [[0,-ARENA,ARENA*2+.6,.5],[0,ARENA,ARENA*2+.6,.5],
   [-ARENA,0,.5,ARENA*2+.6],[ARENA,0,.5,ARENA*2+.6]].forEach(function(s){
    var curb=box(s[2],.34,s[3],MAT.snowBrick,s[0],.17,s[1],scene);
    curb.castShadow=false;
  });
}

