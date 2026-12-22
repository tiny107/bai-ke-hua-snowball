/* ================= boss HUD ================= */
function initBossHUD(){
  /* Boss bar lives as a row inside the top HUD stack (see #bossHud in
     markup), so it can never overlap the score / status rows. */
  var root=document.getElementById("bossHud");
  if(!root)return;
  bossHud={
    root:root,
    name:document.getElementById("bossName"),
    tag:document.getElementById("bossTag"),
    text:document.getElementById("bossHpText"),
    fill:document.getElementById("bossHpFill")
  };
}
var eliteHud=null;
function initEliteHUD(){
  var root=document.getElementById("eliteHud");
  if(!root)return;
  eliteHud={root:root,name:document.getElementById("eliteName"),
    dot:document.getElementById("eliteDot"),info:document.getElementById("eliteInfo"),
    fill:document.getElementById("eliteHpFill")};
}
/* 无 Boss 时显示最近精英的状态与血条; 有 Boss 时让位 */
function updateEliteHUD(){
  if(!eliteHud)return;
  var bossOn=boss&&boss.state!=="gone";
  var best=null,bestD=1e9;
  if((state==="playing"||state==="paused")&&!bossOn){
    for(var i=0;i<enemies.length;i++){
      var e=enemies[i];
      if(!e.cfg||!e.cfg.isElite||e.state==="gone"||e.state==="down"||e.state==="hit"||e.hp<=0)continue;
      var d=Math.hypot(e.x-player.x,e.z-player.z);
      if(d<bestD){bestD=d;best=e;}
    }
  }
  eliteHud.root.classList.toggle("show",!!best);
  if(!best){eliteHud._key="";return;}
  var maxHp=best.cfg.hp,hp=Math.max(0,Math.ceil(best.hp));
  var st="";
  if(best.stun>0)st=" · 眩晕";
  else if(best.state==="windup")st=" · 蓄力";
  else if(best.state==="charge_prep")st=" · 冲锋蓄力";
  else if(best.state==="charge")st=" · 冲锋中";
  else if(best.state==="burst")st=" · 连发";
  var info=hp+" / "+maxHp+
    ((best.shieldHp>0)?" · 盾 "+best.shieldHp:"")+
    " · "+Math.round(bestD)+"m"+st;
  var key=best.cfg.name+"|"+info+"|"+(best.cfg.color||"");
  if(key===eliteHud._key)return;
  eliteHud._key=key;
  eliteHud.fill.style.width=(clamp(hp/Math.max(1,maxHp),0,1)*100)+"%";
  eliteHud.name.textContent=best.cfg.name;
  eliteHud.dot.style.background=best.cfg.color||"#fff";
  eliteHud.info.textContent=info;
}
function updateBossHUD(){
  if(!bossHud||!boss)return;
  var show=(state==="playing"||state==="paused")&&boss.state!=="gone";
  bossHud.root.classList.toggle("show",show);
  if(!show){bossHud._key="";return;}
  var hp=Math.max(0,Math.ceil(boss.hp));
  var key=[hp,boss.maxHp,boss.phase,boss.tier,boss.cfg?boss.cfg.name:""].join("|");
  if(key===bossHud._key)return;
  bossHud._key=key;
  bossHud.root.classList.toggle("rage",boss.phase===2);
  var pct=clamp(hp/Math.max(1,boss.maxHp),0,1)*100;
  bossHud.fill.style.width=pct+"%";
  bossHud.text.textContent=hp+" / "+boss.maxHp;
  bossHud.tag.textContent=boss.phase===2?"狂暴 · "+(boss.cfg&&boss.cfg.tag||"BOSS"):((boss.cfg&&boss.cfg.tag)?boss.cfg.tag+" · Lv."+boss.tier:"BOSS Lv."+boss.tier);
  bossHud.name.textContent=boss.cfg?boss.cfg.name:"BOSS";
}

/* ================= boss mesh & pool ================= */
function buildBossMesh(){
  var g=new THREE.Group(),body=new THREE.Group();g.add(body);
  var snowMat=lam(0xf2f8ff,{emissive:0x1b365d});
  var base=new THREE.Mesh(new THREE.SphereGeometry(.64,18,14),snowMat);
  base.scale.set(1.06,.92,1.06);base.position.y=.56;base.castShadow=true;body.add(base);
  var chest=new THREE.Mesh(new THREE.SphereGeometry(.46,16,12),snowMat);
  chest.position.y=1.22;chest.castShadow=true;body.add(chest);
  var head=new THREE.Mesh(new THREE.SphereGeometry(.38,16,12),snowMat);
  head.position.y=1.74;head.castShadow=true;body.add(head);

  /* 五官与王冠 */
  var eyeGeo=new THREE.SphereGeometry(.055,10,8);
  var eyeL=new THREE.Mesh(eyeGeo,MAT.dark);eyeL.position.set(-.13,1.81,.33);body.add(eyeL);
  var eyeR=new THREE.Mesh(eyeGeo,MAT.dark);eyeR.position.set(.13,1.81,.33);body.add(eyeR);
  var browMat=lam(0xff4d6d,{emissive:0x5e0014});
  var browGeo=new THREE.BoxGeometry(.18,.045,.04);
  var bL=new THREE.Mesh(browGeo,browMat);bL.position.set(-.14,1.94,.34);bL.rotation.z=-.48;body.add(bL);
  var bR=new THREE.Mesh(browGeo,browMat);bR.position.set(.14,1.94,.34);bR.rotation.z=.48;body.add(bR);
  var nose=new THREE.Mesh(new THREE.ConeGeometry(.085,.44,10),MAT.carrot);
  nose.rotation.x=Math.PI/2;nose.position.set(0,1.72,.5);body.add(nose);

  /* 披肩与冰王皇冠 */
  var scarfMat=lam(0x7c3aed,{emissive:0x2b0b5e});
  var scarf=new THREE.Mesh(new THREE.TorusGeometry(.4,.12,10,20),scarfMat);
  scarf.rotation.x=Math.PI/2;scarf.position.y=1.46;body.add(scarf);
  var cape=new THREE.Mesh(new THREE.BoxGeometry(.78,1.08,.09),scarfMat);
  cape.position.set(0,.98,-.56);cape.rotation.x=-.24;body.add(cape);

  var crownGroup=new THREE.Group();crownGroup.position.y=2.08;body.add(crownGroup);
  var crownMat=lam(0xffd166,{emissive:0x6e4a00});
  var band=new THREE.Mesh(new THREE.CylinderGeometry(.28,.31,.15,12),crownMat);
  crownGroup.add(band);
  var spikeGeo=new THREE.ConeGeometry(.075,.28,6);
  for(var i=0;i<5;i++){
    var a=i*Math.PI*2/5;
    var sp=new THREE.Mesh(spikeGeo,crownMat);
    sp.position.set(Math.cos(a)*.24,.19,Math.sin(a)*.24);
    crownGroup.add(sp);
  }

  /* 手臂与手持大雪球 */
  var armGeo=new THREE.CylinderGeometry(.065,.08,.76,8);
  var armL=new THREE.Group();armL.position.set(-.52,1.26,0);armL.rotation.z=.92;body.add(armL);
  var aLm=new THREE.Mesh(armGeo,MAT.trunk);aLm.position.y=-.34;armL.add(aLm);
  var armR=new THREE.Group();armR.position.set(.52,1.26,0);armR.rotation.z=-.92;body.add(armR);
  var aRm=new THREE.Mesh(armGeo,MAT.trunk);aRm.position.y=-.34;armR.add(aRm);
  var held=new THREE.Mesh(new THREE.SphereGeometry(.22,12,10),lam(0xd8ecff,{emissive:0x2b4a7a}));
  held.position.set(0,-.74,0);armR.add(held);

  /* 地面光环 & 狂暴光环 & 冲锋预警带 */
  var ringMat=new THREE.MeshBasicMaterial({
    color:0x4cc9f0,transparent:true,opacity:.72,side:THREE.DoubleSide,depthWrite:false
  });
  var ring=new THREE.Mesh(new THREE.RingGeometry(.85,1.12,28),ringMat);
  ring.rotation.x=-Math.PI/2;ring.position.y=.03;g.add(ring);

  var rageRing=new THREE.Mesh(
    new THREE.TorusGeometry(.95,.07,8,24),
    new THREE.MeshBasicMaterial({color:0xff4d6d,transparent:true,opacity:.85})
  );
  rageRing.rotation.x=Math.PI/2;rageRing.position.y=1.1;rageRing.visible=false;g.add(rageRing);

  var lane=new THREE.Mesh(
    new THREE.PlaneGeometry(1.35,7.2),
    new THREE.MeshBasicMaterial({color:0xff4d6d,transparent:true,opacity:.32,side:THREE.DoubleSide,depthWrite:false})
  );
  lane.rotation.x=-Math.PI/2;lane.position.set(0,.035,3.8);lane.visible=false;g.add(lane);

  var mark=new THREE.Sprite(new THREE.SpriteMaterial({map:exclaimTex,transparent:true,depthWrite:false}));
  mark.scale.set(.62,.92,1);mark.position.y=2.9;mark.visible=false;g.add(mark);

  return {
    group:g,body:body,armL:armL,armR:armR,held:held,
    crown:crownGroup,ring:ring,ringMat:ringMat,rageRing:rageRing,lane:lane,mark:mark
  };
}

/* 极光雪后模型：接口字段与巨雪人一致（group/body/armL/armR/held/crown/ring/ringMat/
   rageRing/lane/mark），boss.mesh 指向当前 kind 的模型，现有引用不用改 */
function buildAuroraMesh(){
  var g=new THREE.Group(),body=new THREE.Group();g.add(body);
  var snowMat=lam(0xf4fbff,{emissive:0x14324a});
  var dressMat=lam(0xbfe9ff,{emissive:0x1b4a6e});
  /* 修长雪裙（锥形下摆）+ 躯干 + 头 */
  var skirt=new THREE.Mesh(new THREE.CylinderGeometry(.30,.74,1.18,18),dressMat);
  skirt.position.y=.59;skirt.castShadow=true;body.add(skirt);
  var trim=new THREE.Mesh(new THREE.TorusGeometry(.72,.05,8,24),lam(0x2ee6a8,{emissive:0x0b5e42}));
  trim.rotation.x=Math.PI/2;trim.position.y=.06;body.add(trim);
  var chest=new THREE.Mesh(new THREE.SphereGeometry(.34,16,12),snowMat);
  chest.position.y=1.34;chest.scale.set(1,1.15,1);chest.castShadow=true;body.add(chest);
  var head=new THREE.Mesh(new THREE.SphereGeometry(.30,16,12),snowMat);
  head.position.y=1.86;head.castShadow=true;body.add(head);
  var eyeGeo=new THREE.SphereGeometry(.045,10,8);
  var eyeL=new THREE.Mesh(eyeGeo,MAT.dark);eyeL.position.set(-.11,1.92,.26);body.add(eyeL);
  var eyeR=new THREE.Mesh(eyeGeo,MAT.dark);eyeR.position.set(.11,1.92,.26);body.add(eyeR);
  var cheekMat=lam(0xffb3c2,{emissive:0x5e1a2a});
  ball3(.06,cheekMat,-.19,1.80,.22,body,1,.7,.5);
  ball3(.06,cheekMat,.19,1.80,.22,body,1,.7,.5);

  /* 极光披风：三片半透明 emissive 薄片（青/绿/紫） */
  var capeCols=[0x2ee6a8,0x4cc9f0,0xb26bff];
  for(var ci=0;ci<3;ci++){
    var cape=new THREE.Mesh(
      new THREE.PlaneGeometry(.42,1.25),
      new THREE.MeshBasicMaterial({color:capeCols[ci],transparent:true,opacity:.42,side:THREE.DoubleSide,depthWrite:false})
    );
    cape.position.set((ci-1)*.34,.92,-.40-Math.abs(ci-1)*.06);
    cape.rotation.x=-.30;cape.rotation.y=(ci-1)*.38;
    body.add(cape);
  }

  /* 冰晶王冠 */
  var crownGroup=new THREE.Group();crownGroup.position.y=2.14;body.add(crownGroup);
  var iceMat=lam(0x9ce7ff,{emissive:0x1c5a7a});
  var band=new THREE.Mesh(new THREE.CylinderGeometry(.22,.25,.12,12),iceMat);
  crownGroup.add(band);
  for(var i=0;i<5;i++){
    var a=i*Math.PI*2/5;
    var sp=new THREE.Mesh(new THREE.ConeGeometry(.06,.34,6),iceMat);
    sp.position.set(Math.cos(a)*.19,.22,Math.sin(a)*.19);
    crownGroup.add(sp);
  }
  var crownStar=starMesh(.13,.055,.05,lam(0xffd166,{emissive:0x6e4a00}));
  crownStar.position.set(0,.34,0);crownGroup.add(crownStar);

  /* 手臂（静息姿势与巨雪人一致）+ 星杖 */
  var armGeo=new THREE.CylinderGeometry(.05,.065,.68,8);
  var armL=new THREE.Group();armL.position.set(-.40,1.42,0);armL.rotation.z=.92;body.add(armL);
  var aLm=new THREE.Mesh(armGeo,snowMat);aLm.position.y=-.30;armL.add(aLm);
  var armR=new THREE.Group();armR.position.set(.40,1.42,0);armR.rotation.z=-.92;body.add(armR);
  var aRm=new THREE.Mesh(armGeo,snowMat);aRm.position.y=-.30;armR.add(aRm);
  var held=new THREE.Group();held.position.set(0,-.66,0);armR.add(held);
  var wand=new THREE.Mesh(new THREE.CylinderGeometry(.028,.028,.78,8),lam(0x7c3aed,{emissive:0x2b0b5e}));
  wand.position.y=.18;held.add(wand);
  var wandStar=starMesh(.17,.07,.06,lam(0xffd166,{emissive:0x8a5a00}));
  wandStar.position.y=.62;held.add(wandStar);

  /* 悬浮极光光环（绕身旋转，狂暴变色） */
  var haloMat=new THREE.MeshBasicMaterial({color:0x2ee6a8,transparent:true,opacity:.8});
  var halo=new THREE.Mesh(new THREE.TorusGeometry(.78,.035,8,36),haloMat);
  halo.rotation.x=Math.PI/2.4;halo.position.y=1.05;g.add(halo);
  var halo2=new THREE.Mesh(new THREE.TorusGeometry(.92,.025,8,36),
    new THREE.MeshBasicMaterial({color:0xb26bff,transparent:true,opacity:.6}));
  halo2.rotation.x=-Math.PI/2.6;halo2.position.y=1.05;halo.add(halo2);

  /* 地面光环 & 狂暴光环 & 预警带（雪后不用冲锋带，lane 为空组占位） */
  var ringMat=new THREE.MeshBasicMaterial({
    color:0x2ee6a8,transparent:true,opacity:.72,side:THREE.DoubleSide,depthWrite:false
  });
  var ring=new THREE.Mesh(new THREE.RingGeometry(.72,.96,28),ringMat);
  ring.rotation.x=-Math.PI/2;ring.position.y=.03;g.add(ring);
  var rageRing=new THREE.Mesh(
    new THREE.TorusGeometry(.82,.06,8,24),
    new THREE.MeshBasicMaterial({color:0xb26bff,transparent:true,opacity:.85})
  );
  rageRing.rotation.x=Math.PI/2;rageRing.position.y=1.0;rageRing.visible=false;g.add(rageRing);
  var lane=new THREE.Group();lane.visible=false;g.add(lane);
  var mark=new THREE.Sprite(new THREE.SpriteMaterial({map:exclaimTex,transparent:true,depthWrite:false}));
  mark.scale.set(.62,.92,1);mark.position.y=2.75;mark.visible=false;g.add(mark);

  return {
    group:g,body:body,armL:armL,armR:armR,held:held,
    crown:crownGroup,ring:ring,ringMat:ringMat,rageRing:rageRing,lane:lane,mark:mark,
    halo:halo,haloMat:haloMat
  };
}

function makeBoss(){
  var meshes={frostcrown:buildBossMesh(),aurora:buildAuroraMesh(),ruler:buildNewBossMesh("ruler"),frostspin:buildNewBossMesh("frostspin"),fallingstar:buildNewBossMesh("fallingstar")};
  meshes.frostcrown.group.visible=false;
  meshes.aurora.group.visible=false;
  meshes.ruler.group.visible=false;meshes.frostspin.group.visible=false;meshes.fallingstar.group.visible=false;
  scene.add(meshes.frostcrown.group);
  scene.add(meshes.aurora.group);
  scene.add(meshes.ruler.group);scene.add(meshes.frostspin.group);scene.add(meshes.fallingstar.group);
  var cfg=BOSS_KINDS.frostcrown;
  boss={
    isBoss:true,kind:"frostcrown",cfg:cfg,meshes:meshes,mesh:meshes.frostcrown,
    state:"gone",tier:0,phase:1,
    x:0,z:0,vx:0,vz:0,kx:0,kz:0,
    hp:cfg.baseHp,maxHp:cfg.baseHp,
    timer:0,cool:2,skillCool:4,ultToggle:0,
    chargeDx:0,chargeDz:0,chargeHit:false,chargeLeft:0,
    burstLeft:0,burstT:0,orbitDir:1,orbitT:0,passiveCool:7,passiveMarkT:0,sweepI:0,sweepT:0,starPoints:[],
    scale:cfg.baseScale,hitRadius:cfg.hitRadius,hitMaxY:cfg.hitMaxY,
    hitFlash:0,tx:0,tz:0,ph:0,stun:0
  };
  initStorm();
}

