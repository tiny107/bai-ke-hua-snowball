/* ===== 巨雪人暴雪被动: 受击后整场常驻, 雨带 25-35m 环带(25m内安全圈) =====
   雪球用 InstancedMesh 一次绘制 1400 颗池子, 出生定落点/落地时刻, 落地只查玩家距离 */
var STORM_SAFE_R=25,STORM_OUTER_R=35,STORM_MAX=1400;
var stormMesh=null,stormBand=null,stormDrops=[],stormSpawnAcc=0;
var _stormM=null,_stormV=null,_stormQ=null,_stormS=null;
function initStorm(){
  _stormM=new THREE.Matrix4();_stormV=new THREE.Vector3();
  _stormQ=new THREE.Quaternion();_stormS=new THREE.Vector3(1,1,1);
  stormMesh=new THREE.InstancedMesh(
    new THREE.SphereGeometry(.19,8,6),
    lam(0xeaf6ff,{emissive:0x2b4a7a}),STORM_MAX);
  stormMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  stormMesh.frustumCulled=false;stormMesh.visible=false;
  scene.add(stormMesh);
  stormDrops=[];
  for(var i=0;i<STORM_MAX;i++)stormDrops.push({on:false,x:0,z:0,t:0,dur:1});
  stormBand=new THREE.Group();
  var disc=new THREE.Mesh(
    new THREE.RingGeometry(STORM_SAFE_R,STORM_OUTER_R,64),
    new THREE.MeshBasicMaterial({color:0x4cc9f0,transparent:true,opacity:.16,side:THREE.DoubleSide,depthWrite:false}));
  disc.rotation.x=-Math.PI/2;disc.position.y=.06;stormBand.add(disc);
  var inner=new THREE.Mesh(
    new THREE.RingGeometry(STORM_SAFE_R-.18,STORM_SAFE_R+.18,64),
    new THREE.MeshBasicMaterial({color:0x9be7ff,transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false}));
  inner.rotation.x=-Math.PI/2;inner.position.y=.07;stormBand.add(inner);
  var outer=new THREE.Mesh(
    new THREE.RingGeometry(STORM_OUTER_R-.15,STORM_OUTER_R+.15,64),
    new THREE.MeshBasicMaterial({color:0x4cc9f0,transparent:true,opacity:.5,side:THREE.DoubleSide,depthWrite:false}));
  outer.rotation.x=-Math.PI/2;outer.position.y=.07;stormBand.add(outer);
  var wall=new THREE.Mesh(
    new THREE.CylinderGeometry(STORM_SAFE_R,STORM_SAFE_R,3.2,64,1,true),
    new THREE.MeshBasicMaterial({color:0x9be7ff,transparent:true,opacity:.07,side:THREE.DoubleSide,depthWrite:false}));
  wall.position.y=1.6;stormBand.add(wall);
  stormBand.visible=false;
  scene.add(stormBand);
}
function updateStorm(dt){
  var active=boss&&boss.kind==="frostcrown"&&boss.rainOn&&
    boss.state!=="gone"&&boss.state!=="down"&&boss.state!=="pop"&&state==="playing";
  if(stormBand){stormBand.visible=!!active;if(active)stormBand.position.set(boss.x,0,boss.z);}
  if(!stormMesh)return;
  stormMesh.visible=!!active;
  if(!active){
    if(stormMesh.count>0){
      for(var ci=0;ci<stormDrops.length;ci++)stormDrops[ci].on=false;
      stormMesh.count=0;stormMesh.instanceMatrix.needsUpdate=true;
    }
    return;
  }
  stormSpawnAcc+=dt*(boss.phase===2?554:425); /* 25-35m环带, 按面积比例保持密度不变 */
  var toSpawn=Math.floor(stormSpawnAcc);stormSpawnAcc-=toSpawn;
  for(var i=0;i<stormDrops.length&&toSpawn>0;i++){
    var d=stormDrops[i];if(d.on)continue;
    var a=rand(0,Math.PI*2);
    var rr=Math.sqrt(rand(STORM_SAFE_R*STORM_SAFE_R,STORM_OUTER_R*STORM_OUTER_R));
    var sx=boss.x+Math.cos(a)*rr,sz=boss.z+Math.sin(a)*rr;
    toSpawn--;
    if(sx<-ARENA+1||sx>ARENA-1||sz<-ARENA+1||sz>ARENA-1)continue; /* 场外不下: 钳到边界会把雨拉进安全圈 */
    d.x=sx;d.z=sz;
    d.t=0;d.dur=rand(1.05,1.45);d.on=true;
  }
  var n=0;
  for(i=0;i<stormDrops.length;i++){
    d=stormDrops[i];if(!d.on)continue;
    d.t+=dt;
    var k=d.t/d.dur;
    if(k>=1){
      d.on=false;
      if(Math.hypot(player.x-d.x,player.z-d.z)<1.0)hurtPlayer(boss,12);
      if(Math.random()<.18)burst(d.x,.25,d.z,6,[0xffffff,0xdbe7ff],2,.9);
      continue;
    }
    var y=17*(1-k*k)+.19;
    _stormV.set(d.x,y,d.z);
    _stormM.compose(_stormV,_stormQ,_stormS);
    stormMesh.setMatrixAt(n++,_stormM);
  }
  stormMesh.count=n;
  stormMesh.instanceMatrix.needsUpdate=true;
}

function deactivateEnemyBall(b){
  b.active=false;
  b.mesh.visible=false;
  b.mesh.scale.set(1,1,1);
  b.dmg=12;
  b.gravMul=1;
}

function clearBoss(){
  if(!boss)return;
  clearClones(); /* 开新局/清 Boss 时分身一起清, 不留静止残影 */
  boss.state="gone";boss.phase=1;boss.hp=0;boss.hitFlash=0;boss.stun=0;
  for(var k in boss.meshes){
    var m=boss.meshes[k];
    m.group.visible=false;
    m.lane.visible=false;
    m.rageRing.visible=false;
    m.mark.visible=false;
    if(m.warningGroup)m.warningGroup.visible=false;
    if(m.warningRings)m.warningRings.forEach(function(r){r.visible=false;});
    m.ringMat.color.setHex(BOSS_KINDS[k].ringColor);
    if(m.haloMat)m.haloMat.color.setHex(BOSS_KINDS[k].ringColor);
    resetBossPose(m);
  }
  boss.rainOn=false;
  if(stormBand)stormBand.visible=false;
  if(stormMesh){stormMesh.visible=false;stormMesh.count=0;stormMesh.instanceMatrix.needsUpdate=true;}
  for(var i=0;i<stormDrops.length;i++)stormDrops[i].on=false;
  bossTier=0;bossDefeated=0;bossWarned=false;
  nextBossTime=BOSS_CFG.firstTime;nextBossKills=BOSS_CFG.firstKills;
  updateBossHUD();
}

function spawnBoss(){
  bossTier++;
  boss.kind=bossKindForTier(bossTier);
  boss.cfg=BOSS_KINDS[boss.kind];
  boss.mesh=boss.meshes[boss.kind];
  var cfg=boss.cfg;
  var spot=freeSpot(18,42); /* Boss生成距离微调, 上限不变 */
  var hp=Math.min(cfg.maxHpCap,cfg.baseHp+(bossTier-1)*cfg.hpPerTier);
  boss.tier=bossTier;boss.phase=1;boss.hp=hp;boss.maxHp=hp;
  boss.x=spot.x;boss.z=spot.z;boss.vx=0;boss.vz=0;boss.kx=0;boss.kz=0;
  boss.scale=cfg.baseScale;boss.hitRadius=cfg.hitRadius;boss.hitMaxY=cfg.hitMaxY;
  boss.state="pop";boss.timer=1.15;boss.cool=1.8;boss.skillCool=3.6;boss.ultToggle=0;
  boss.hitFlash=0;boss.chargeLeft=0;boss.stun=0;boss.rainOn=false;boss.teleportCool=8;clearClones();
  boss.burstLeft=0;boss.burstT=0;boss.orbitDir=Math.random()<.5?-1:1;boss.orbitT=rand(3,5);
  for(var k in boss.meshes)boss.meshes[k].group.visible=false;
  boss.mesh.group.visible=true;
  boss.mesh.group.position.set(boss.x,0,boss.z);
  boss.mesh.group.scale.set(.01,.01,.01);
  boss.mesh.ringMat.color.setHex(cfg.ringColor);
  if(boss.mesh.haloMat)boss.mesh.haloMat.color.setHex(cfg.ringColor);
  boss.mesh.rageRing.visible=false;
  boss.mesh.lane.visible=false;
  boss.mesh.mark.visible=false;
  if(boss.mesh.warningGroup)boss.mesh.warningGroup.visible=false;
  if(boss.mesh.warningRings)boss.mesh.warningRings.forEach(function(r){r.visible=false;});
  boss.mesh.held.visible=true;
  resetBossPose(boss.mesh);
  boss.tx=player.x;boss.tz=player.z;
  bossWarned=false;
  burst(boss.x,1.6,boss.z,32,boss.kind==="aurora"?[0xffffff,0x2ee6a8,0xb26bff]:[0xffffff,0x7ce8ff,0xffd166],5,2.6);
  toast(cfg.name+" 降临！（Lv."+bossTier+"）",2400);
  if(!reducedMotion&&settings.shake)shakeT=Math.max(shakeT,.35);
  sfx.windup();
  updateBossHUD();
}

function bossDropRewards(){
  var picks=[choosePickupType(),choosePickupType(),choosePickupType()];
  var dropCount=boss.cfg?boss.cfg.dropCount:3;
  for(var i=0;i<dropCount;i++){
    var a=i*Math.PI*2/dropCount+rand(-.3,.3);
    var sp={
      x:clamp(boss.x+Math.cos(a)*2.6,-ARENA+2,ARENA-2),
      z:clamp(boss.z+Math.sin(a)*2.6,-ARENA+2,ARENA-2)
    };
    if(typeof spawnPickup==="function")spawnPickup(picks[i],sp);
  }
}

function hitBoss(dmg,hx,hz){
  if(!boss||boss.state==="gone"||boss.state==="down")return;
  var cfg=boss.cfg||BOSS_KINDS.frostcrown;
  dmg=dmg||1;
  boss.hp-=dmg;
  boss.hitFlash=.14;
  hits++;combo++;comboTimer=2.6;bestCombo=Math.max(bestCombo,combo);
  var hitGain=cfg.hitScore*comboMult();
  score+=hitGain;
  burst(hx||boss.x,2.1,hz||boss.z,12,boss.kind==="aurora"?[0xffffff,0x2ee6a8,0xb26bff]:[0xffffff,0x7ce8ff,0xffd166],2.8,1.6);
  sfx.hit("boss");
  /* 暴雪被动: 首次受击后整场常驻, 雨带25-35m, 安全圈内要躲冲锋 */
  if(boss.kind==="frostcrown"&&boss.hp>0&&!boss.rainOn){
    boss.rainOn=true;
    toast(cfg.name+" 暴雪降临！冲锋范围外全是雪球",1800);
  }

  /* 半血狂暴判定 */
  if(boss.phase===1&&boss.hp>0&&boss.hp<=boss.maxHp*cfg.rageRatio){
    boss.phase=2;
    boss.state="enrage";boss.timer=.95;
    boss.scale=cfg.rageScale;boss.hitRadius=cfg.rageHitRadius;boss.hitMaxY=cfg.rageHitMaxY;
    boss.mesh.ringMat.color.setHex(cfg.rageRingColor);
    if(boss.mesh.haloMat)boss.mesh.haloMat.color.setHex(cfg.rageRingColor);
    boss.mesh.rageRing.visible=true;
    boss.mesh.lane.visible=false;
    boss.mesh.mark.visible=false;
    if(boss.mesh.warningGroup)newBossClearWarn();
    toast(cfg.name+" 进入狂暴阶段！",2000);
    if(!reducedMotion&&settings.shake)shakeT=Math.max(shakeT,.42);
    burst(boss.x,2.0,boss.z,36,boss.kind==="aurora"?[0xb26bff,0x2ee6a8,0xffffff]:[0xff4d6d,0xffd166,0xffffff],5.5,2.8);
    sfx.windup();
  }

  if(boss.hp<=0){
    boss.hp=0;
    clearClones(); /* 本体倒下分身一起消散, 不留静止残影 */
    boss.state="down";boss.timer=1.8;
    boss.mesh.lane.visible=false;
    boss.mesh.mark.visible=false;
    boss.mesh.rageRing.visible=false;
    if(boss.mesh.warningGroup)newBossClearWarn();
    if(byType.boss===undefined)byType.boss=0;
    byType.boss++;sodaKillHeal(boss.x,boss.z);
    var base=cfg.baseScore+(boss.tier-1)*cfg.scorePerTier;
    registerHit({x:boss.x,z:boss.z},base,"boss","#ffd166");
    toast("击败 "+cfg.name+"！+"+base+" 基础分",2400);
    if(!reducedMotion&&settings.shake)shakeT=Math.max(shakeT,.45);
    sfx.gift();
    bossDropRewards();
    bossDefeated++;
    nextBossTime=elapsed+Math.max(BOSS_CFG.minInterval,BOSS_CFG.baseInterval-bossDefeated*BOSS_CFG.intervalStep);
    nextBossKills=byType.enemy+BOSS_CFG.killStep+bossDefeated*6;
    bossWarned=false;
  }
  updateHUD();
  updateBossHUD();
}

