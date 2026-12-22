/* ================= entities ================= */
function activeEnemyLimit(){
  if(state==="title")return 5;
  return difficulty(elapsed).enemyLimit;
}
function spawnEnemy(e,forceNormal){
  /* 开局20秒刷在附近有得打; 之后全图随机(只保证不贴脸>=16m), 清完周围能喘口气, 敌人走过来需要时间 */
  var spot=(state==="title")?freeSpot(9,34):(elapsed<20?freeSpot(13,40):freeSpot(16,9999));
  e.x=spot.x;e.z=spot.z;e.kx=0;e.kz=0;e.stun=0;
  var kind="normal";
  if(!forceNormal&&state==="playing"&&elapsed>=40&&
     countActiveElites()<eliteLimit()&&Math.random()<eliteChance()){
    var rolled=rollEliteType();
    if(rolled)kind=rolled;
  }
  initEnemyRuntime(e,kind);
  if(e.cfg.isElite)toast("精英现身："+e.cfg.name,1400);
  applyEliteVisual(e);
  e.state="pop";e.timer=.9;e.cool=rand(1.6,3.2);
  e.mesh.group.visible=true;
  e.mesh.group.position.set(e.x,0,e.z);
  e.mesh.group.scale.set(.01,.01,.01);
  pickDestination(e);
  burst(e.x,.5,e.z,12,[0xffffff,0xdbe7ff,0xffc7dd],2.2,1.6);
}
function pickDestination(e){
  var a=rand(0,Math.PI*2),r=rand(9,20); /* 目的地半径略扩到9-20 */
  var tx=clamp(player.x+Math.cos(a)*r,-ARENA+2,ARENA-2);
  var tz=clamp(player.z+Math.sin(a)*r,-ARENA+2,ARENA-2);
  if(pointInCollider(tx,tz,1,1.2)){tx=clamp(player.x+rand(-8,8),-ARENA+2,ARENA-2);tz=clamp(player.z+rand(-8,8),-ARENA+2,ARENA-2);} /* fallback改玩家附近clamp, 不再固定±20 */
  e.tx=tx;e.tz=tz;e.detour=false;e.stuckT=0;e.lastX=e.x;e.lastZ=e.z;
}
/* 卡在掩体(尤其雪堡L形拐角)时绕行: 在周围8个方向里挑一个直线能走通、
   且离玩家最近的绕行点; 只重选玩家附近目的地的话, 墙还在中间, 会永远卡住.
   全图随机刷新后敌人要长途走过来, 这条是必需的. */
function pickDetour(e){
  var best=null,bestScore=1e9;
  for(var i=0;i<8;i++){
    var a=i*Math.PI/4+rand(-.2,.2);
    var cx=clamp(e.x+Math.cos(a)*7,-ARENA+2,ARENA-2);
    var cz=clamp(e.z+Math.sin(a)*7,-ARENA+2,ARENA-2);
    if(pointInCollider(cx,cz,1,1.2))continue;
    if(!losClear(e.x,e.z,cx,cz))continue;
    var clear=true;
    for(var s=.2;s<=1.01;s+=.1){
      if(circleHitsCollider(e.x+(cx-e.x)*s,e.z+(cz-e.z)*s,.55)){clear=false;break;}
    }
    if(!clear)continue;
    var score=Math.hypot(cx-player.x,cz-player.z);
    if(score<bestScore){bestScore=score;best={x:cx,z:cz};}
  }
  if(best){e.tx=best.x;e.tz=best.z;e.detour=true;}
  else pickDestination(e);
  e.stuckT=0;e.lastX=e.x;e.lastZ=e.z;
}
function spawnTarget(t){
  var spot=freeSpot(8,38); /* 固定靶生成收紧到38m内, 球速39时38m飞行约1s去打静止靶可接受, 再远无意义 */
  t.x=spot.x;t.z=spot.z;t.state="pop";t.timer=.55;
  t.mesh.group.visible=true;
  t.mesh.group.position.set(t.x,0,t.z);
  t.mesh.group.rotation.y=rand(0,Math.PI*2);
  t.mesh.group.scale.set(.01,.01,.01);
  burst(t.x,.6,t.z,10,[0xffffff,0xffe9a8],1.8,1.4);
}
function spawnPickup(type,forceSpot){
  var spot=forceSpot||freeSpot(4,30); /* 道具收紧到30m内, 大图里走过去才够得着 */
  if(pointInCollider(spot.x,spot.z,.5,1.2)){
    var fixed=null;
    for(var ri=1;ri<=4&&!fixed;ri++)for(var ai=0;ai<8;ai++){
      var aa=ai*Math.PI/4,tx=clamp(spot.x+Math.cos(aa)*ri*1.2,-ARENA+2,ARENA-2),
          tz=clamp(spot.z+Math.sin(aa)*ri*1.2,-ARENA+2,ARENA-2);
      if(!pointInCollider(tx,tz,.5,1.2)){fixed={x:tx,z:tz};break;}
    }
    spot=fixed||freeSpot(2,30);
  }
  var mesh=pickupMesh(type);
  mesh.group.position.set(spot.x,0,spot.z);
  scene.add(mesh.group);
  var p={type:type,mesh:mesh,x:spot.x,z:spot.z,ph:rand(0,6.28),age:0};
  pickups.push(p);
  return p;
}
var _sharedMats=null;
function disposePickupMesh(group){
  if(!_sharedMats){
    _sharedMats=new Set();
    for(var k in MAT)_sharedMats.add(MAT[k]);
    for(var k2 in weaponBallMats)_sharedMats.add(weaponBallMats[k2]);
  }
  group.traverse(function(o){
    if(o.geometry&&!(o.geometry.userData&&o.geometry.userData.shared))o.geometry.dispose();
    if(o.material&&!_sharedMats.has(o.material))o.material.dispose();
  });
}
function removePickup(p){
  scene.remove(p.mesh.group);
  disposePickupMesh(p.mesh.group); /* 几何体全是每次新建的; 材质只dispose非共享的 */
  pickups.splice(pickups.indexOf(p),1);
}

/* 掉落分类总权重固定: 补给55 / 状态30 / 武器15。以后加新道具只在所属分类内分权重,
   不改变分类总权重; 定时刷新/精英/Boss 掉落共用同一套权重, 不判断当前缺什么。 */
var PICKUP_CATEGORIES=[
  {total:55,items:{snowpile:20,ammo:10,cocoa:14,medkit:8,armor:12}},
  {total:30,items:{icehand:12,slow:12,blizzard:12}},
  {total:15,items:{scatter:1,frost:1,blast:1,pierce:1,homing:1,split:1}}
];
function choosePickupType(){
  var catTotal=0,i,k;
  for(i=0;i<PICKUP_CATEGORIES.length;i++)catTotal+=PICKUP_CATEGORIES[i].total;
  var r=Math.random()*catTotal,cat=PICKUP_CATEGORIES[0];
  for(i=0;i<PICKUP_CATEGORIES.length;i++){
    if(r<PICKUP_CATEGORIES[i].total){cat=PICKUP_CATEGORIES[i];break;}
    r-=PICKUP_CATEGORIES[i].total;
  }
  var itemTotal=0;
  for(k in cat.items)itemTotal+=cat.items[k];
  var ir=Math.random()*itemTotal;
  for(k in cat.items){
    if(ir<cat.items[k])return k;
    ir-=cat.items[k];
  }
  return k;
}
function updatePickupSpawns(dt){
  pickupTimer-=dt;
  var regular=pickups.filter(function(p){return p.type!=="soda";}).length;
  if(pickupTimer<=0){
    pickupTimer=rand(3.4,5.2);
    if(regular<5)spawnPickup(choosePickupType());
  }
  if(sodaTimer>0){
    sodaTimer-=dt;
    if(sodaTimer<=0&&!pickups.some(function(p){return p.type==="soda";}))
      spawnPickup("soda",{x:clamp(player.x+rand(-14,14),-ARENA+2,ARENA-2),z:clamp(player.z+rand(-14,14),-ARENA+2,ARENA-2)}); /* soda定点刷新改玩家附近±14并clamp */
  }
}
function setWeapon(type){
  var info=WEAPON_INFO[type];
  if(!info)return false;
  var same=(weapon.type===type);
  weapon.type=type;
  weapon.time=info.dur; /* 替换或刷新时长，不叠加 */
  return same;
}

function applyWeaponPickup(p,def){
  if(!WEAPON_INFO[p.type])return false;
  var info=WEAPON_INFO[p.type];
  var pInfo=def||PICKUP_DEFS[p.type];
  var refreshed=setWeapon(p.type);
  sfx.power();
  burst(p.x,1,p.z,24,info.burstColors,3.2,2.4);
  if(refreshed){
    toast(info.name+" 已刷新 · "+info.dur+"s",1500);
  }else{
    toast(pInfo.name+" · "+pInfo.desc,1700);
  }
  removePickup(p);
  updateHUD();
  return true;
}
function applyPickup(p){
  var def=PICKUP_DEFS[p.type];
  if(!def)return;
  if(def.apply&&def.apply(p,def)===true)return;
  toast(def.name+" · "+def.desc,1600);
  burst(p.x,1,p.z,22,[0xffffff,0xffe9a8,0xffc7dd,0xa8e6ff],3,2.2);
  if(def.sfx&&sfx[def.sfx])sfx[def.sfx]();
  removePickup(p);
  updateHUD();
}
function doBlizzard(){
  flashT=reducedMotion?.25:.55;
  burst(player.x,1.6,player.z,90,[0xffffff,0xdbe7ff,0xa8e6ff],9,2.6);
  enemyBalls.forEach(function(b){
    if(b.active){burst(b.x,b.y,b.z,5,[0xffffff],1.6,1);deactivateEnemyBall(b);}
  });
  enemies.forEach(function(e){
    if(e.state==="gone"||e.state==="down")return;
    var dx=e.x-player.x,dz=e.z-player.z,d=Math.hypot(dx,dz);
    if(d<24&&d>.01){
      e.kx+=dx/d*13;e.kz+=dz/d*13;e.stun=Math.max(e.stun,5);
      hitEnemy(e,1); /* 暴风雪: 范围内敌人各受1点伤害 */
      if(e.state==="windup"||e.state==="charge_prep"||e.state==="charge"||e.state==="burst"){
        e.state="idle";e.timer=rand(.5,1);e.mark.visible=false;
        if(e.mesh.armR)e.mesh.armR.rotation.z=-.8;
      }
      burst(e.x,1,e.z,14,[0xffffff,0xa8e6ff],3.4,2);
    }
  });
  if(isBossTargetable()&&Math.hypot(boss.x-player.x,boss.z-player.z)<24)
    hitBoss(1,boss.x,boss.z); /* Boss在范围内也受1点 */
  if(auroraClones)auroraClones.forEach(function(c){
    if(c.hp>0&&Math.hypot(c.x-player.x,c.z-player.z)<24)hitClone(c); /* 分身1血, 范围内直接碎 */
  });
  if(!reducedMotion&&settings.shake)shakeT=Math.max(shakeT,.35);
}
function updatePickups(dt,t){
  var nearest=null,nd=1e9;
  for(var i=pickups.length-1;i>=0;i--){
    var p=pickups[i];p.age+=dt;
    p.mesh.body.position.y=.18+Math.sin(t*2.4+p.ph)*.13;
    p.mesh.body.rotation.y+=dt*1.5;
    var pulse=1+Math.sin(t*3.4+p.ph)*.1;
    p.mesh.ring.scale.set(pulse,pulse,1);
    var d=Math.hypot(p.x-player.x,p.z-player.z);
    if(d<nd){nd=d;nearest=p;}
    if(state==="playing"&&d<1.45){applyPickup(p);continue;}
    if(p.type==="soda"&&p.age>15){
      removePickup(p);
      spawnPickup("soda",{x:clamp(player.x+rand(-14,14),-ARENA+2,ARENA-2),z:clamp(player.z+rand(-14,14),-ARENA+2,ARENA-2)});
    }else if(p.type!=="soda"&&p.age>34)removePickup(p);
  }
  var hint=$("pickupHint");
  if(state==="playing"&&nearest&&nd<5.5){
    var info=PICKUP_DEFS[nearest.type];
    hint.textContent=info.name+" · "+info.desc+"（走过去拾取）";
    hint.classList.add("show");
  }else hint.classList.remove("show");
}

