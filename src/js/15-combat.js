/* ================= combat ================= */
function forwardVec(){return {x:Math.sin(player.yaw),z:-Math.cos(player.yaw)};}
function findAimTarget(){
  var f=forwardVec(),best=null,bestScore=1e9;
  /* 锁定范围=画面黄圈: 黄圈半径24px按当前屏高/FOV换算成角度(竖屏约3.1°),
     再加目标自身半宽的张角(约.7m), 即目标碰到黄圈就锁、圈外不锁。旧值17° */
  var focal=(stage.clientHeight/2)/Math.tan(camera.fov*Math.PI/360);
  var ringAng=Math.atan(24/focal);
  function consider(t,ty){
    if(!t||t.state==="gone"||t.state==="down"||t.state==="hit"||t.state==="pop")return;
    var dx=t.x-player.x,dz=t.z-player.z,d=Math.hypot(dx,dz);
    if(d<1.6||d>25)return; /* 距离保持25m: 球速39飞行约0.64s, 不必收 */
    var dot=(dx*f.x+dz*f.z)/(d||1);
    if(dot<Math.cos(ringAng+Math.atan(.7/d)))return;
    if(!(weapon.type==="pierce"&&weapon.time>0)&&!losClear(player.x,player.z,t.x,t.z))return; /* 穿透时隔墙也能锁定 */
    var s=d*.5+(1-dot)*120;
    if(s<bestScore){bestScore=s;best={t:t,d:d,ty:ty};}
  }
  enemies.forEach(function(e){consider(e,1.05*(e.scale||1));});
  snowmen.forEach(function(t){consider(t,1.15);});
  gifts.forEach(function(t){consider(t,.75);});
  consider(boss,2.0);
  if(auroraClones)auroraClones.forEach(function(c){if(c.hp>0)consider(c,2.0);});
  return best;
}
function rotateXZ(vx,vz,ang){
  var c=Math.cos(ang),s=Math.sin(ang);
  return {x:vx*c-vz*s,z:vx*s+vz*c};
}

function deactivatePlayerBall(b){
  b.active=false;
  b.life=0;
  b.mesh.visible=false;
  b.mesh.material=MAT.snowPlain;
  b.mesh.scale.set(1,1,1);
  b.mesh.rotation.set(0,0,0);
  b.weapon=null;
  b.dmg=1;
  b.isSub=false;
  b.trailT=0;
  b.target=null;b.noSplit=false;b.dist=0;
  setBallDecor(b,null);
  if(b.hitList)b.hitList.length=0;
  else b.hitList=[];
}

/* 获取可用球：优先找空闲槽；若极端情况下池满，优先回收最老侧球，其次剩余 life 最短 */
function acquirePlayerBall(){
  var i,b,bestSub=null,bestAny=null;
  for(i=0;i<playerBalls.length;i++){
    b=playerBalls[i];
    if(!b.active)return b;
    if(b.isSub&&(!bestSub||b.life<bestSub.life))bestSub=b;
    if(!bestAny||b.life<bestAny.life)bestAny=b;
  }
  b=bestSub||bestAny;
  if(b)deactivatePlayerBall(b);
  return b;
}

function spawnPlayerBall(sx,sy,sz,vx,vy,vz,wType,isSub){
  var b=acquirePlayerBall();
  if(!b)return null;

  var info=wType?WEAPON_INFO[wType]:null;
  b.active=true;
  b.life=3.2;
  b.x=sx;b.y=sy;b.z=sz;
  b.vx=vx;b.vy=vy;b.vz=vz;
  b.weapon=wType||null;
  b.dmg=info?info.dmg:1;
  b.isSub=!!isSub;
  b.trailT=0;
  b.target=null;b.noSplit=false;b.dist=0;
  setBallDecor(b,wType||null);
  if(wType==="homing"){
    /* 优先辅助瞄准目标，否则前方 35 米内最近敌人（含 Boss） */
    if(aimTarget&&aimTarget.t&&homingTargetAlive(aimTarget.t))b.target=aimTarget.t;
    else b.target=findHomingTarget(b,35,true);
  }
  if(b.hitList)b.hitList.length=0;
  else b.hitList=[];

  b.mesh.visible=true;
  b.mesh.position.set(sx,sy,sz);
  b.mesh.rotation.set(0,0,0);
  if(wType&&weaponBallMats[wType]){
    b.mesh.material=weaponBallMats[wType];
    if(info&&info.applyBallVisual){
      info.applyBallVisual(b,info,sx,sy,sz,vx,vy,vz);
    }else{
      var sc=info.ballScale;
      b.mesh.scale.set(sc,sc,sc);
    }
  }else{
    b.mesh.material=MAT.snowPlain;
    b.mesh.scale.set(1,1,1);
  }
  return b;
}

var lastAmmoToast=-9;
function throwBall(){
  if(state!=="playing"||throwCool>0)return;

  var wType=(weapon.type&&weapon.time>0)?weapon.type:null;
  var info=wType?WEAPON_INFO[wType]:null;
  var need=info?info.ammoCost:1;
  if(ammo<need){
    if(elapsed-lastAmmoToast>1.2){
      lastAmmoToast=elapsed;
      toast("弹药不足 · "+(info?info.shortName+"需要 "+need+" 发":"搓雪球中…"),1100);
      sfx.blocked();
    }
    return;
  }

  /* 实际发球数与耗弹（由武器发射钩子计算） */
  var shot=(info&&info.calcShot)?info.calcShot(info,ammo):{fireCount:1,ammoCost:1};
  var fireCount=shot.fireCount;
  var ammoCost=shot.ammoCost;

  ammo-=ammoCost;
  shots+=fireCount; /* 散射按实际发出球数计入 shots */

  /* 冷却计算：武器倍率 × 冰手倍率，并设下限防止球池打空 */
  var coolMul=info?info.coolMul:1;
  var coolMin=info?info.coolMin:WEAPON_MIN_COOL;
  throwCool=Math.max(coolMin,BASE_THROW_COOL*coolMul*(fx.icehand>0?.4:1));

  throwAnimT=1;
  sfx.throwBall();

  var f=forwardVec(),r={x:Math.cos(player.yaw),z:Math.sin(player.yaw)};
  var sx=player.x+f.x*.55+r.x*.34,sy=1.42,sz=player.z+f.z*.55+r.z*.34;
  var baseVx,baseVy,baseVz,speed=PLAYER_BALL_SPEED;

  var aim=findAimTarget();
  aimTarget=aim; /* 与 spawnPlayerBall 同帧一致, 追踪不读上一帧锁定 */
  if(aim){
    var t=aim.t,leadX=t.x,leadZ=t.z;
    if(t.vx!==undefined){leadX+=t.vx*aim.d/speed*.75;leadZ+=t.vz*aim.d/speed*.75;}
    var dx=leadX-sx,dz=leadZ-sz,hd=Math.hypot(dx,dz);
    if(hd>.05){
      var T=hd/speed;
      baseVx=dx/T;baseVz=dz/T;
      var gMul=(info&&info.gravityMul!==undefined)?info.gravityMul:1;
      baseVy=(gMul===0)?0:(aim.ty-sy+.5*GRAV_PLAYER*gMul*T*T)/T; /* 穿透水平扔出: vy=0 严格水平 */
    }else{
      baseVx=f.x*speed;baseVz=f.z*speed;baseVy=(info&&info.gravityMul===0)?0:4.0; /* 默认抛射: 配合球速39射程约35m且不飞过头顶; 穿透水平 */
    }
  }else{
    baseVx=f.x*speed;baseVz=f.z*speed;baseVy=(info&&info.gravityMul===0)?0:4.0; /* 默认抛射: 配合球速39射程约35m且不飞过头顶; 穿透水平 */
  }

  var pvX=player.vx*.3,pvZ=player.vz*.3;

  if(info&&info.fire){
    info.fire({
      sx:sx,sy:sy,sz:sz,
      baseVx:baseVx,baseVy:baseVy,baseVz:baseVz,
      pvX:pvX,pvZ:pvZ,
      fireCount:fireCount,info:info,wType:wType
    });
  }else{
    spawnPlayerBall(sx,sy,sz,baseVx+pvX,baseVy,baseVz+pvZ,wType,false);
  }

  updateHUD();
}
function enemyThrow(e,opts){
  opts=opts||{};
  var count=opts.count||1,spread=opts.spread||0;
  var speedMul=opts.speedMul||1,dmg=opts.dmg||12,ballScale=opts.ballScale||1;
  var D=difficulty(elapsed);
  var jitter=opts.jitter!==undefined?opts.jitter:D.aimErr;
  var dx=player.x-e.x,dz=player.z-e.z,dist=Math.hypot(dx,dz);
  var isBossBall=!!(e&&e.isBoss);
  var speed=D.enemyBallSpeed*speedMul*(isBossBall?1.35:1),T=Math.max(.3,dist/speed);
  var tx=player.x+player.vx*T*D.lead+rand(-jitter,jitter);
  var tz=player.z+player.vz*T*D.lead+rand(-jitter,jitter);
  var sx=e.x,sy=opts.originY||1.5,sz=e.z;
  var baseAng=Math.atan2(tx-sx,tz-sz),hd=Math.max(.5,Math.hypot(tx-sx,tz-sz));
  var vy,gEff;
  if(isBossBall){ /* Boss 压平: 小竖直初速+反推重力, 峰值约2.2m不从头顶过 */
    vy=sy>1.8?1.0:1.4;
    gEff=Math.max(1.2,Math.min(GRAV,2*(vy*T-(1.35-sy))/(T*T)));
  }else{ /* 普通/精英恢复高抛: 弧线高飞行久, 好躲 */
    vy=(1.35-sy+.5*GRAV*T*T)/T;
    gEff=GRAV;
  }

  for(var k=0;k<count;k++){
    var off=count===1?0:(k-(count-1)/2)*spread;
    var a=baseAng+off;
    var vx=Math.sin(a)*hd/T,vz=Math.cos(a)*hd/T;
    for(var i=0;i<enemyBalls.length;i++){
      var b=enemyBalls[i];
      if(!b.active){
        b.active=true;b.life=7;b.owner=e;b.minD=1e9; /* 敌人球life 4->7 (敌方靠life/落地回收, 无边界检查不变) */
        b.dmg=dmg;b.gravMul=gEff/GRAV;
        b.x=sx;b.y=sy;b.z=sz;b.vx=vx;b.vy=vy;b.vz=vz;
        b.mesh.scale.set(ballScale,ballScale,ballScale);
        b.mesh.visible=true;b.mesh.position.set(sx,sy,sz);
        break;
      }
    }
  }
  burst(sx,sy,sz,5,[0xffffff,0xffc7dd],1.4,1);
}
function registerHit(t,base,kindName,color){
  hits++;combo++;comboTimer=2.6;
  bestCombo=Math.max(bestCombo,combo);
  var gain=base*comboMult();
  score+=gain;
  popup(t.x,2.15,t.z,"+"+gain+(comboMult()>1?" ×"+comboMult():""),color||"#ffffff");
  burst(t.x,1.1,t.z,24,[0xffffff,0xdbe7ff,0xffc7dd,0xffe9a8],3.6,2.2);
  updateHUD();
}
function sodaKillHeal(x,z){
  if(fx.soda>0){
    life=Math.min(100,life+5);armor=Math.min(100,armor+5);
    popup(x+.7,3.1,z,"+5 生命/护甲","#ffd166"); /* 与分数提示错开高度和横向 */
  }
}
function hitEnemy(e,dmg){
  if(e.state==="gone"||e.state==="hit"||e.state==="down")return;
  dmg=dmg||1;
  var cfg=e.cfg||ENEMY_KINDS.normal;
  var isElite=!!cfg.isElite;
  /* 护盾优先吸收：精英自带盾与星盾狙手授予的盾都生效；重铸计时只对凛盾队长（cfg.shieldRegen） */
  if(e.shieldHp>0){
    e.shieldHp=Math.max(0,e.shieldHp-dmg);
    e.hitFlash=.14;
    if(e.shieldHp===0){
      e.shieldCool=cfg.shieldRegen||0;
      burst(e.x,1.4,e.z,22,[0xcbb6ff,0xffffff],3.4,1.8);
      popup(e.x,2.45,e.z,"破盾!","#cbb6ff");
    }else{
      burst(e.x,1.3,e.z,10,[0xcbb6ff,0xffffff],2.2,1.2);
      popup(e.x,2.35,e.z,"护盾 -1","#cbb6ff");
    }
    hits++;combo++;comboTimer=2.6;bestCombo=Math.max(bestCombo,combo);
    score+=cfg.hitScore*comboMult();
    updateEliteHpBar(e);sfx.hit(cfg.sfxHit||"elite");updateHUD();
    return;
  }
  /* 精英扣血不倒 */
  if(isElite&&e.hp>dmg){
    e.hp-=dmg;e.hitFlash=.14;
    hits++;combo++;comboTimer=2.6;bestCombo=Math.max(bestCombo,combo);
    score+=cfg.hitScore*comboMult();
    popup(e.x,2.35,e.z,"-"+dmg+" ("+e.hp+"/"+e.maxHp+")",cfg.color);
    burst(e.x,1.2,e.z,12,[0xffffff,cfg.ringColor],2.6,1.4);
    updateEliteHpBar(e);sfx.hit(cfg.sfxHit||"elite");updateHUD();
    return;
  }
  /* 致死 */
  byType.enemy++;sodaKillHeal(e.x,e.z);
  if(isElite){
    if(byType.elite===undefined)byType.elite=0;
    byType.elite++;
    registerHit(e,cfg.score,"elite",cfg.color);
    if(typeof spawnPickup==="function")spawnPickup(choosePickupType(),{x:e.x,z:e.z}); /* 精英100%掉一件 */
  }else{
    registerHit(e,cfg.score,"enemy",cfg.color);
  }
  e.state="hit";e.timer=.28;e.mark.visible=false;
  if(e.eliteDecor)e.eliteDecor.hpBar.visible=false;
  if(e.mesh.held)e.mesh.held.visible=false;
  sfx.hit(cfg.sfxHit||"enemy");
}
function hitTarget(t){
  if(t.kind==="snowman"){
    byType.snowman++;registerHit(t,50,"snowman","#ffffff");
    if(Math.random()<.5)spawnPickup("snowpile",{x:t.x,z:t.z}); /* 雪人靶50%掉雪球堆(+10) */
  }else{
    byType.gift++;registerHit(t,250,"gift","#ffc7dd");sfx.gift();
    if(Math.random()<.25)spawnPickup("cocoa",{x:t.x,z:t.z}); /* 礼物盒25%掉热可可 */
  }
  if(t.kind==="snowman")sfx.hit("snowman");
  t.state="down";t.timer=t.kind==="snowman"?5:8;
  t.mesh.group.scale.set(1.25,.22,1.25);
}
var playerInvulnT=0;
function hurtPlayer(owner,dmg){
  if(playerInvulnT>0||state!=="playing")return;
  playerInvulnT=.25; /* 受任意伤害后无敌0.25秒 */
  hurtCount++;combo=0;comboTimer=0;
  dmg=(dmg>0?dmg:12);
  if(armor>0){
    var absorbed=Math.min(armor,dmg/2);
    armor-=absorbed;dmg-=absorbed;
    toast("冰护甲挡下一半",1100);
  }
  life-=dmg;
  splatT=1;
  if(!reducedMotion&&settings.shake)shakeT=Math.max(shakeT,.3);
  sfx.hurt();
  burst(player.x,1.5,player.z,18,[0xffffff,0xffb3c2],3,1.6);
  if(owner&&!owner.isBoss&&(owner.state==="walk"||owner.state==="idle")){
    owner.state="cheer";owner.timer=1;
  }
  updateHUD();
  if(life<=0){life=0;endGame();}
}
function isBossTargetable(){
  return !!(boss&&boss.hp>0&&boss.state!=="gone"&&boss.state!=="down");
}

function applyBlastKnockback(e,hx,hz,b,dist,isDirect){
  if(!e||e.state==="gone"||e.state==="down"||e.state==="hit")return;
  var bi=WEAPON_INFO.blast;
  var kb=isDirect?bi.knockDirect:(bi.knockSplashBase+(bi.knockSplashMax-bi.knockSplashBase)*(1-Math.min(1,dist/bi.radius)));
  if(e.cfg&&e.cfg.isElite)kb*=bi.eliteKnockMul;

  var nx=e.x-hx,nz=e.z-hz;
  var d=Math.hypot(nx,nz);
  if(d<.01){
    var bd=Math.hypot(b.vx,b.vz)||1;
    nx=b.vx/bd;nz=b.vz/bd;
  }else{
    nx/=d;nz/=d;
  }
  e.kx=(e.kx||0)+nx*kb;
  e.kz=(e.kz||0)+nz*kb;
}

/* 眩晕爆炸: 半径7.2m范围眩晕、无伤害(直击伤害已在 handleBallHit 结算);
   普通/精英0.5秒、Boss 0.25秒; Boss down/enrage/pop 不晕; 分身不受范围眩晕 */
function stunExplode(b,hx,hz,directTarget){
  var fi=WEAPON_INFO.frost,R=fi.radius,hitAny=!!directTarget,i,e,d;
  burst(hx,.65,hz,36,fi.burstColors,5.2,3.2); /* 青蓝粒子, 与爆炸武器橙红区分 */
  burst(hx,.25,hz,24,fi.burstColors,7.5,.6);  /* 贴地扩散一圈, 标示范围 */
  sfx.power();
  for(i=0;i<enemies.length;i++){
    e=enemies[i];
    if(e.state==="gone"||e.state==="down"||e.state==="hit"||e.state==="pop")continue;
    d=Math.hypot(e.x-hx,e.z-hz);
    if(d<=R+.55*(e.scale||1)){
      hitAny=true;
      e.stun=Math.max(e.stun||0,fi.stunEnemy);
      burst(e.x,1.9*(e.scale||1),e.z,8,fi.burstColors,1.8,1.6);
      popup(e.x,2.3*(e.scale||1),e.z,"眩晕","#9ce7ff");
    }
  }
  if(isBossTargetable()&&boss.state!=="enrage"&&boss.state!=="pop"){
    d=Math.hypot(boss.x-hx,boss.z-hz);
    if(d<=R+boss.hitRadius){
      hitAny=true;
      boss.stun=Math.max(boss.stun||0,fi.stunBoss);
      burst(boss.x,2.2*boss.scale,boss.z,14,fi.burstColors,2.2,1.8);
      popup(boss.x,3.0*boss.scale,boss.z,"眩晕","#9ce7ff");
    }
  }
  if(!hitAny){combo=0;comboTimer=0;} /* 完全没晕到任何目标才断连击 */
  return hitAny;
}
/* 返回值 hitAny：直击或溅射任意命中至少 1 个目标时为 true（决定是否清 combo） */
function explodeBall(b,hx,hz,directTarget){
  var bi=WEAPON_INFO.blast;
  var R=bi.radius;
  var hitAny=!!directTarget;
  var i,e,d,s,g;

  /* 爆炸视觉与音效 */
  burst(hx,.65,hz,30,bi.burstColors,5.2,3.4);
  sfx.boom();

  /* 对直击敌人也施加击退（若未被直击秒杀） */
  if(directTarget&&directTarget.cfg&&directTarget.state!=="gone"&&directTarget.state!=="down"){
    applyBlastKnockback(directTarget,hx,hz,b,0,true);
  }

  /* 溅射：敌人（跳过直击目标，避免重复扣血；会正常削减精英护盾） */
  for(i=0;i<enemies.length;i++){
    e=enemies[i];
    if(e===directTarget||e.state==="gone"||e.state==="down"||e.state==="hit")continue;
    d=Math.hypot(e.x-hx,e.z-hz);
    if(d<=R+.55*(e.scale||1)){
      hitAny=true;
      hitEnemy(e,bi.splashDmg);
      if(e.state!=="gone"&&e.state!=="down"&&e.state!=="hit"&&e.hp>0){
        applyBlastKnockback(e,hx,hz,b,d,false);
      }
    }
  }

  /* 溅射：Boss（直击过就跳过，不与直击重复；未被直击时吃溅射 2 点） */
  if(isBossTargetable()&&boss!==directTarget){
    d=Math.hypot(boss.x-hx,boss.z-hz);
    if(d<=R+boss.hitRadius){
      hitAny=true;
      hitBoss(bi.splashDmg,hx,hz);
    }
  }

  /* 溅射：分身（直击过就跳过） */
  if(auroraClones)for(i=0;i<auroraClones.length;i++){
    var cl2=auroraClones[i];
    if(cl2===directTarget||cl2.hp<=0)continue;
    if(Math.hypot(cl2.x-hx,cl2.z-hz)<=R+1.15){
      hitAny=true;
      hitClone(cl2);
    }
  }

  /* 溅射：雪人 */
  for(i=0;i<snowmen.length;i++){
    s=snowmen[i];
    if(s===directTarget||s.state!=="up")continue;
    if(Math.hypot(s.x-hx,s.z-hz)<=R+SNOWMAN_HIT_R*.5){
      hitAny=true;
      hitTarget(s);
    }
  }

  /* 溅射：礼物 */
  for(i=0;i<gifts.length;i++){
    g=gifts[i];
    if(g===directTarget||g.state!=="up")continue;
    if(Math.hypot(g.x-hx,g.z-hz)<=R+GIFT_HIT_R*.5){
      hitAny=true;
      hitTarget(g);
    }
  }

  /* 只有完全没炸到任何目标时才断连击 */
  if(!hitAny){combo=0;comboTimer=0;}
  return hitAny;
}
/* 统一命中入口：目标受伤/计分保持原样，武器效果只在此处分发 */
function handleBallHit(b,target,targetKind,hitPos){
  var wInfo=b.weapon?WEAPON_INFO[b.weapon]:null;
  var dmg=b.dmg;
  if(targetKind==="boss"&&wInfo&&wInfo.bossDmgOverride!==undefined){
    dmg=wInfo.bossDmgOverride;
  }
  var meta={hadShield:false};
  if(targetKind==="enemy"){
    meta.hadShield=(target.shieldHp>0);
    hitEnemy(target,dmg);
  }else if(targetKind==="boss"){
    hitBoss(dmg,hitPos.x,hitPos.z);
  }else if(targetKind==="clone"){
    hitClone(target);
  }else if(targetKind==="snowman"||targetKind==="gift"){
    hitTarget(target);
  }
  if(wInfo&&wInfo.onHit){
    return wInfo.onHit(b,target,targetKind,hitPos,meta)!==false;
  }
  return true;
}
function handleBallSurfaceHit(b,surfaceKind,hitPos){
  var wInfo=b.weapon?WEAPON_INFO[b.weapon]:null;
  if(wInfo&&wInfo.onMiss){
    wInfo.onMiss(b,hitPos);
    return true;
  }
  if(surfaceKind==="ground"){
    burst(hitPos.x,.2,hitPos.z,5,[0xeaf4ff,0xffffff],1.5,1.0);
  }else{
    burst(hitPos.x,hitPos.y,hitPos.z,6,[0xeaf4ff,0xffffff],1.8,1.1);
  }
  var hitCount=b.hitList?b.hitList.length:0;
  if(!b.isSub&&hitCount===0){combo=0;comboTimer=0;}
  return true;
}
function updatePlayerBalls(dt){
  var steps=Math.max(3,Math.ceil(dt/.016)); /* 与原 updateBalls 一致 */
  var h=dt/steps;
  var i,step,j,b,e,s,g,done,wInfo;

  for(i=0;i<playerBalls.length;i++){
    b=playerBalls[i];
    if(!b.active)continue;

    b.life-=dt;
    if(b.life<=0||Math.abs(b.x)>ARENA+35||Math.abs(b.z)>ARENA+35){
      deactivatePlayerBall(b);
      continue;
    }

    wInfo=b.weapon?WEAPON_INFO[b.weapon]:null;
    done=false;
    if(wInfo&&wInfo.homing)steerHomingBall(b,dt); /* 追踪转向用真实 dt */

    for(step=0;step<steps&&!done;step++){
      b.vy-=GRAV_PLAYER*h*((wInfo&&wInfo.gravityMul!==undefined)?wInfo.gravityMul:1);
      b.x+=b.vx*h;
      b.y+=b.vy*h;
      b.z+=b.vz*h;
      b.dist=(b.dist||0)+Math.hypot(b.vx,b.vy,b.vz)*h;
      if(wInfo&&wInfo.range&&b.dist>=wInfo.range){
        burst(b.x,b.y,b.z,10,wInfo.burstColors,1.8,1.0); /* 射程到，粒子消失 */
        if(!b.hitList||b.hitList.length===0){combo=0;comboTimer=0;} /* 飞满射程全打空, 与打空一致断连击 */
        done=true;break;
      }

      /* 1. 敌人命中判定 */
      for(j=0;j<enemies.length;j++){
        e=enemies[j];
        if(e.state==="gone"||e.state==="down"||e.state==="hit")continue;
        if(wInfo&&wInfo.canHit&&!wInfo.canHit(b,e))continue;
        var esc=e.scale||1;
        if(Math.hypot(b.x-e.x,b.z-e.z)<.78*esc&&b.y>=.15&&b.y<=2.15*esc){
          done=handleBallHit(b,e,"enemy",{x:b.x,y:b.y,z:b.z});
          if(done)break;
        }
      }
      if(done)break;

      /* 2. Boss 命中判定 */
      if(isBossTargetable()&&(!wInfo||!wInfo.canHit||wInfo.canHit(b,boss))){
        if(Math.hypot(b.x-boss.x,b.z-boss.z)<boss.hitRadius&&b.y>=.15&&b.y<=boss.hitMaxY){
          done=handleBallHit(b,boss,"boss",{x:b.x,y:b.y,z:b.z});
        }
      }
      if(done)break;

      /* 2.5 分身命中判定(血量1) */
      if(auroraClones)for(j=0;j<auroraClones.length;j++){
        var cl=auroraClones[j];
        if(cl.hp<=0)continue;
        if(wInfo&&wInfo.canHit&&!wInfo.canHit(b,cl))continue;
        if(Math.hypot(b.x-cl.x,b.z-cl.z)<1.15&&b.y>=.15&&b.y<=4.2){
          done=handleBallHit(b,cl,"clone",{x:b.x,y:b.y,z:b.z});
          if(done)break;
        }
      }
      if(done)break;

      /* 3. 雪人命中判定 */
      for(j=0;j<snowmen.length;j++){
        s=snowmen[j];
        if(s.state!=="up")continue; /* pop/down/gone 都不打 */
        if(wInfo&&wInfo.canHit&&!wInfo.canHit(b,s))continue;
        if(Math.hypot(b.x-s.x,b.z-s.z)<SNOWMAN_HIT_R&&b.y>=SNOWMAN_HIT_MIN_Y&&b.y<=SNOWMAN_HIT_MAX_Y){
          done=handleBallHit(b,s,"snowman",{x:b.x,y:b.y,z:b.z});
          if(done)break;
        }
      }
      if(done)break;

      /* 4. 礼物命中判定 */
      for(j=0;j<gifts.length;j++){
        g=gifts[j];
        if(g.state!=="up")continue;
        if(wInfo&&wInfo.canHit&&!wInfo.canHit(b,g))continue;
        if(Math.hypot(b.x-g.x,b.z-g.z)<GIFT_HIT_R&&b.y>=GIFT_HIT_MIN_Y&&b.y<=GIFT_HIT_MAX_Y){
          done=handleBallHit(b,g,"gift",{x:b.x,y:b.y,z:b.z});
          if(done)break;
        }
      }
      if(done)break;

      /* 5. 掩体命中判定（穿透球连障碍一起穿） */
      if(!(wInfo&&wInfo.pierceObstacles)&&ballBlocked(b.x,b.y,b.z)){
        done=handleBallSurfaceHit(b,"obstacle",{x:b.x,y:b.y,z:b.z});
        break;
      }

      /* 6. 地面命中判定 */
      if(b.y<=.16){
        done=handleBallSurfaceHit(b,"ground",{x:b.x,y:b.y,z:b.z});
        break;
      }
    }

    if(done){
      deactivatePlayerBall(b);
      continue;
    }

    /* 同步网格位置与武器视觉/拖尾钩子 */
    b.mesh.position.set(b.x,b.y,b.z);
    if(wInfo&&wInfo.updateBallVisual){
      wInfo.updateBallVisual(b,dt);
    }
    if(wInfo&&wInfo.trailInterval>0){
      b.trailT=(b.trailT||0)-dt;
      if(b.trailT<=0){
        b.trailT=wInfo.trailInterval;
        burst(b.x,b.y,b.z,2,wInfo.burstColors,.7,.35);
      }
    }
  }
}
function updateBalls(dt,wdt){
  var i,b,steps,s;
  updatePlayerBalls(dt); /* 玩家雪球用真实 dt，不受慢动作影响 */
  var edt=(wdt===undefined)?dt*(fx.slow>0?.5:1):wdt; /* 敌方雪球走世界时间步 */
  for(i=0;i<enemyBalls.length;i++){
    b=enemyBalls[i];if(!b.active)continue;
    b.life-=edt;steps=Math.max(3,Math.ceil(edt/.016));
    for(s=0;s<steps&&b.active;s++){
      var hh=edt/steps;
      b.vy-=GRAV*(b.gravMul||1)*hh;b.x+=b.vx*hh;b.y+=b.vy*hh;b.z+=b.vz*hh;
      var pd=Math.hypot(b.x-player.x,b.z-player.z);

      if(pd<b.minD)b.minD=pd;
      if(state==="playing"&&pd<.66&&b.y>.25&&b.y<1.95){
        hurtPlayer(b.owner,b.dmg);
        deactivateEnemyBall(b);break;
      }
      if(ballBlocked(b.x,b.y,b.z)){
        burst(b.x,b.y,b.z,13,[0xffffff,0xa8e6ff],2.5,1.4);
        if(state==="playing"&&pd<7){toast("雪堡挡下啦",1000);sfx.blocked();}
        deactivateEnemyBall(b);break;
      }
      if(b.y<=.16){
        burst(b.x,.2,b.z,11,[0xffffff,0xdbe7ff],2,1.2);
        if(state==="playing"&&b.minD<1.9&&b.minD>=.66){
          popup(player.x,2.1,player.z,"躲开啦","#b8f2d4");sfx.dodge();
        }
        deactivateEnemyBall(b);break;
      }
    }
    if(b.active){
      b.mesh.position.set(b.x,b.y,b.z);
      if(b.life<=0)deactivateEnemyBall(b);
    }
  }
}

