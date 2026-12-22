/* ================= elite helpers ================= */
function eliteChance(){
  if(elapsed<40)return 0;
  return .30*(1-Math.exp(-(elapsed-40)/150));
}
function eliteLimit(){
  if(elapsed<40)return 0;
  return Math.min(5,1+Math.floor((elapsed-40)/60));
}
function countActiveElites(){
  var n=0;
  for(var i=0;i<enemies.length;i++){
    if(enemies[i].state!=="gone"&&enemies[i].cfg&&enemies[i].cfg.isElite)n++;
  }
  return n;
}
function eliteWeightFor(cfg,t){
  var ws=cfg.weights;
  if(!ws)return 0;
  for(var i=0;i<ws.length;i++){
    if(t<ws[i][0])return ws[i][1];
  }
  return 0;
}
function rollEliteType(){
  var entries=[],total=0,present={};
  for(var i=0;i<enemies.length;i++)
    if(enemies[i].state!=="gone"&&enemies[i].cfg&&enemies[i].cfg.isElite)present[enemies[i].kind]=true;
  for(var k in ENEMY_KINDS){
    var cfg=ENEMY_KINDS[k];
    if(!cfg.isElite||elapsed<cfg.unlockTime||present[k])continue; /* 每种精英场上最多一只 */
    var w=eliteWeightFor(cfg,elapsed);
    if(w>0){entries.push([k,w]);total+=w;}
  }
  if(!entries.length)return null;
  var r=Math.random()*total,acc=0;
  for(var i=0;i<entries.length;i++){
    acc+=entries[i][1];
    if(r<acc)return entries[i][0];
  }
  return entries[entries.length-1][0];
}

/* 装饰物只建一次，按精英类型切换显隐（仅用 THREE 原生 + lam） */
function attachEliteDecor(e){
  var g=e.mesh.group,headY=e.mesh.headY||2;
  var root=new THREE.Group();root.visible=false;g.add(root);

  /* 地面光环（复用材质改色） */
  var ringMat=new THREE.MeshBasicMaterial({
    color:0x4cc9f0,transparent:true,opacity:.68,side:THREE.DoubleSide,depthWrite:false
  });
  var ring=new THREE.Mesh(new THREE.RingGeometry(.62,.84,24),ringMat);
  ring.rotation.x=-Math.PI/2;ring.position.y=.04;
  root.add(ring);

  /* 1) 连珠雪手：三棱浮空冰冠 + 肩部冰晶 */
  var triple=new THREE.Group();triple.visible=false;root.add(triple);
  var iceMat=lam(0x7ce8ff,{emissive:0x145374});
  var crystalGeo=new THREE.OctahedronGeometry(.14,0);
  var crown=new THREE.Group();crown.position.y=headY+.2;triple.add(crown);
  for(var i=0;i<3;i++){
    var a=i*Math.PI*2/3;
    var c=new THREE.Mesh(crystalGeo,iceMat);
    c.position.set(Math.cos(a)*.38,.08,Math.sin(a)*.38);
    c.scale.set(.85,1.45,.85);
    crown.add(c);
  }
  var shoulderGeo=new THREE.OctahedronGeometry(.13,0);
  var shL=new THREE.Mesh(shoulderGeo,iceMat);shL.position.set(-.58,1.35,0);triple.add(shL);
  var shR=new THREE.Mesh(shoulderGeo,iceMat);shR.position.set(.58,1.35,0);triple.add(shR);

  /* 2) 冲锋雪卫：双赤红角 + 背后冲锋翼 */
  var charger=new THREE.Group();charger.visible=false;root.add(charger);
  var hornMat=lam(0xff5a5f,{emissive:0x5e0b15});
  var hornGeo=new THREE.ConeGeometry(.1,.44,8);
  var hornL=new THREE.Mesh(hornGeo,hornMat);
  hornL.position.set(-.28,headY-.06,.1);hornL.rotation.set(.35,0,.42);charger.add(hornL);
  var hornR=new THREE.Mesh(hornGeo,hornMat);
  hornR.position.set(.28,headY-.06,.1);hornR.rotation.set(.35,0,-.42);charger.add(hornR);
  var capeMat=lam(0xff8c42,{emissive:0x522100});
  var cape=new THREE.Mesh(new THREE.BoxGeometry(.56,.62,.08),capeMat);
  cape.position.set(0,.98,-.46);cape.rotation.x=-.22;charger.add(cape);
  var chCrown=new THREE.Group();chCrown.position.y=headY+.22;charger.add(chCrown);
  var chL=new THREE.Mesh(crystalGeo,hornMat);chL.position.set(-.34,.1,0);chL.scale.set(1,2.1,1);chL.rotation.z=.5;chCrown.add(chL);
  var chR=new THREE.Mesh(crystalGeo,hornMat);chR.position.set(.34,.1,0);chR.scale.set(1,2.1,1);chR.rotation.z=-.5;chCrown.add(chR);
  var chC=new THREE.Mesh(crystalGeo,capeMat);chC.position.set(0,.02,0);chC.scale.set(.7,1.1,.7);chCrown.add(chC);

  /* 3) 凛盾队长：紫金冠环 + 半透明冰盾球罩 */
  var shield=new THREE.Group();shield.visible=false;root.add(shield);
  var guardMat=lam(0xcbb6ff,{emissive:0x3f2a7a});
  var halo=new THREE.Mesh(new THREE.TorusGeometry(.36,.055,8,20),guardMat);
  halo.rotation.x=Math.PI/2;halo.position.y=headY+.1;shield.add(halo);
  var plate=new THREE.Mesh(new THREE.BoxGeometry(.64,.52,.08),guardMat);
  plate.position.set(0,.95,.68);shield.add(plate);
  for(var si=0;si<4;si++){
    var sa=si*Math.PI/2+Math.PI/4;
    var sc=new THREE.Mesh(crystalGeo,guardMat);
    sc.position.set(Math.cos(sa)*.36,headY+.24,Math.sin(sa)*.36);
    sc.scale.set(.8,1.35,.8);shield.add(sc);
  }
  var domeMat=new THREE.MeshBasicMaterial({
    color:0xb8a1ff,transparent:true,opacity:.24,side:THREE.DoubleSide,depthWrite:false
  });
  /* 护盾罩挂在敌人组下：普通同伴被星盾狙手加盾时也要能显示，不随精英光环显隐 */
  var shieldDome=new THREE.Mesh(new THREE.SphereGeometry(1.02,16,12),domeMat);
  shieldDome.position.y=1.02;shieldDome.visible=false;g.add(shieldDome);

  /* 4) 幻影雪手：薄荷绿双翼 + 残影飘带 + 头顶小星 */
  var dodger=new THREE.Group();dodger.visible=false;root.add(dodger);
  var mintMat=lam(0x8affd1,{emissive:0x0d5c3f});
  var wingGeo=new THREE.ConeGeometry(.16,.78,6);
  var wingL=new THREE.Mesh(wingGeo,mintMat);
  wingL.position.set(-.62,1.45,-.18);wingL.rotation.set(-.5,0,1.15);wingL.scale.set(1,1,.45);dodger.add(wingL);
  var wingR=new THREE.Mesh(wingGeo,mintMat);
  wingR.position.set(.62,1.45,-.18);wingR.rotation.set(-.5,0,-1.15);wingR.scale.set(1,1,.45);dodger.add(wingR);
  var ribbonMat=lam(0x2ee6a8,{emissive:0x0a4a34});
  var ribL=new THREE.Mesh(new THREE.BoxGeometry(.09,.72,.03),ribbonMat);
  ribL.position.set(-.3,.95,-.5);ribL.rotation.x=.45;dodger.add(ribL);
  var ribR=new THREE.Mesh(new THREE.BoxGeometry(.09,.72,.03),ribbonMat);
  ribR.position.set(.3,.95,-.5);ribR.rotation.x=.45;dodger.add(ribR);
  var dCrown=new THREE.Group();dCrown.position.y=headY+.2;dodger.add(dCrown);
  for(var di=-2;di<=2;di++){
    var dc=new THREE.Mesh(crystalGeo,mintMat);
    dc.position.set(di*.17,.06-Math.abs(di)*.03,0);
    dc.scale.set(.55,1.8-Math.abs(di)*.25,.55);dc.rotation.z=-di*.28;dCrown.add(dc);
  }
  var dStar=starMesh(.2,.09,.06,mintMat);
  dStar.position.set(0,headY+.52,0);dodger.add(dStar);

  /* 5) 星盾狙手：金色狙击镜 + 肩部小盾徽 */
  var sniper=new THREE.Group();sniper.visible=false;root.add(sniper);
  var goldMat=lam(0xffd166,{emissive:0x6e4a00});
  var scope=new THREE.Mesh(new THREE.CylinderGeometry(.09,.11,.62,10),goldMat);
  scope.position.set(.34,headY+.02,.34);scope.rotation.x=Math.PI/2;sniper.add(scope);
  var lens=new THREE.Mesh(new THREE.CylinderGeometry(.115,.115,.06,10),lam(0x8affd1,{emissive:0x0d5c3f}));
  lens.position.set(.34,headY+.02,.66);lens.rotation.x=Math.PI/2;sniper.add(lens);
  var badge=new THREE.Mesh(new THREE.BoxGeometry(.34,.42,.07),goldMat);
  badge.position.set(-.58,1.32,.18);badge.rotation.y=.4;sniper.add(badge);
  var bStar=starMesh(.13,.06,.04,lam(0xfff3c9,{emissive:0x6e4a00}));
  bStar.position.set(-.58,1.32,.24);bStar.rotation.y=.4;sniper.add(bStar);
  var snCrown=new THREE.Group();snCrown.position.y=headY+.22;sniper.add(snCrown);
  for(var ni=0;ni<4;ni++){
    var na=ni*Math.PI/2;
    var nc=new THREE.Mesh(crystalGeo,goldMat);
    nc.position.set(Math.cos(na)*.34,.06,Math.sin(na)*.34);
    nc.scale.set(.85,1.45,.85);snCrown.add(nc);
  }
  var snStar=starMesh(.22,.1,.07,goldMat);
  snStar.position.set(0,.3,0);snCrown.add(snStar);

  /* 精英 3D 头顶血条（无 canvas、无每帧分配） */
  var hpBar=new THREE.Group();hpBar.position.y=headY+.3;hpBar.visible=false;root.add(hpBar);
  var hpBg=new THREE.Mesh(
    new THREE.PlaneGeometry(1.06,.15),
    new THREE.MeshBasicMaterial({color:0x101c36,transparent:true,opacity:.78,side:THREE.DoubleSide})
  );
  hpBar.add(hpBg);
  var hpFillMat=new THREE.MeshBasicMaterial({color:0x7ce8ff,side:THREE.DoubleSide});
  var hpFill=new THREE.Mesh(new THREE.PlaneGeometry(.98,.09),hpFillMat);
  hpFill.position.z=.006;hpBar.add(hpFill);
  var shieldFillMat=new THREE.MeshBasicMaterial({color:0xcbb6ff,side:THREE.DoubleSide});
  var shieldFill=new THREE.Mesh(new THREE.PlaneGeometry(.98,.045),shieldFillMat);
  shieldFill.position.set(0,.09,.008);hpBar.add(shieldFill);

  return {
    root:root,ring:ring,ringMat:ringMat,
    kinds:{triple:triple,charger:charger,shield:shield,dodger:dodger,sniper:sniper},
    crown:crown,shieldDome:shieldDome,
    hpBar:hpBar,hpFill:hpFill,hpFillMat:hpFillMat,shieldFill:shieldFill
  };
}

/* 护盾罩显隐：任何敌人 shieldHp>0 就显示（含被加盾的普通同伴），与精英光环/血条无关 */
function updateShieldDome(e){
  var ed=e.eliteDecor;
  if(ed&&ed.shieldDome)ed.shieldDome.visible=(e.shieldHp>0);
}

function applyEliteVisual(e){
  var ed=e.eliteDecor;
  if(!ed)return;
  var cfg=e.cfg||ENEMY_KINDS.normal;
  for(var k in ed.kinds)ed.kinds[k].visible=false;
  if(!cfg.isElite){
    ed.root.visible=false;
    ed.hpBar.visible=false;
    e.scale=cfg.scale||1;
    updateShieldDome(e);
    return;
  }
  e.scale=cfg.scale;
  ed.root.visible=true;
  ed.ringMat.color.setHex(cfg.ringColor);
  ed.hpFillMat.color.set(cfg.color);
  if(cfg.decorKey&&ed.kinds[cfg.decorKey])ed.kinds[cfg.decorKey].visible=true;
  updateShieldDome(e);
  if(cfg.updateDecor)cfg.updateDecor(e,ed);
  ed.hpBar.visible=true;
  updateEliteHpBar(e);
}

function updateEliteHpBar(e){
  var ed=e.eliteDecor;
  if(!ed)return;
  updateShieldDome(e);
  if(!e.cfg||!e.cfg.isElite)return;
  var r=clamp(e.hp/Math.max(1,e.maxHp),0,1);
  ed.hpFill.scale.x=Math.max(.001,r);
  ed.hpFill.position.x=-.49*(1-r);
  ed.hpFill.visible=r>0;
  if(e.shieldMax>0){
    var sr=clamp(e.shieldHp/e.shieldMax,0,1);
    ed.shieldFill.visible=sr>0;
    ed.shieldFill.scale.x=Math.max(.001,sr);
    ed.shieldFill.position.x=-.49*(1-sr);
  }else{
    ed.shieldFill.visible=false;
  }
  if(e.cfg.updateDecor)e.cfg.updateDecor(e,ed);
}

/* 从现有 enemies 空槽召唤一只普通敌，绝不超池上限 */
function summonMinionFrom(src,count){
  var spawned=0;
  for(var i=0;i<enemies.length&&spawned<count;i++){
    var m=enemies[i];
    if(m.state==="gone"){
      spawnEnemy(m,true); /* forceNormal=true 强制普通怪 */
      var a=rand(0,Math.PI*2),rr=rand(2.2,3.4);
      var sx=clamp(src.x+Math.cos(a)*rr,-ARENA+2,ARENA-2);
      var sz=clamp(src.z+Math.sin(a)*rr,-ARENA+2,ARENA-2);
      if(!pointInCollider(sx,sz,1,1)){m.x=sx;m.z=sz;m.mesh.group.position.set(sx,0,sz);}
      spawned++;
    }
  }
  if(spawned>0)burst(src.x,1.2,src.z,14,[0xcbb6ff,0xffffff],2.6,1.6);
  return spawned;
}

