/* ================= 极光雪后技能 ================= */
/* 直接生成一颗敌方雪球（新星等非瞄准型技能用） */
function spawnEnemyBallRaw(x,y,z,vx,vy,vz,dmg,ballScale,gravMul){
  for(var i=0;i<enemyBalls.length;i++){
    var b=enemyBalls[i];
    if(!b.active){
      b.active=true;b.life=7;b.owner=boss;b.minD=1e9;
      b.dmg=dmg;b.gravMul=gravMul||1;
      b.x=x;b.y=y;b.z=z;b.vx=vx;b.vy=vy;b.vz=vz;
      b.mesh.scale.set(ballScale,ballScale,ballScale);
      b.mesh.visible=true;b.mesh.position.set(x,y,z);
      return b;
    }
  }
  return null;
}
/* 瞬移到玩家 20–26 米外随机方位，避开建筑 */
/* 瞬移落点: 玩家20-26m外随机方位, 避开建筑 (Boss与分身共用) */
function pickTeleportSpot(angleHint){
  var best=null,bestScore=-1;
  for(var tries=0;tries<140;tries++){
    var jit=tries<60?.22:.34;
    var a=(angleHint===undefined?rand(0,Math.PI*2):angleHint+rand(-jit,jit));
    var d=tries<60?rand(20,26):rand(17,29);
    var x=clamp(player.x+Math.cos(a)*d,-ARENA+2,ARENA-2);
    var z=clamp(player.z+Math.sin(a)*d,-ARENA+2,ARENA-2);
    var rd=Math.hypot(x-player.x,z-player.z);
    if(pointInCollider(x,z,1.1,1.2))continue;
    var angDev=0;
    if(angleHint!==undefined){
      angDev=Math.abs(wrapAngle(Math.atan2(z-player.z,x-player.x)-angleHint));
      if(angDev>.35)continue; /* 钳边界把方位拉偏太多就不要, 保均匀分散 */
    }
    var score=-Math.abs(rd-23)-angDev*8;
    if(score>bestScore){bestScore=score;best={x:x,z:z};}
    if(rd>=19.5&&rd<=26.5&&angDev<.3)break;
  }
  return best;
}
function auroraTeleport(angleHint){
  burst(boss.x,1.6,boss.z,30,[0x2ee6a8,0xb26bff,0xffffff],4.5,2.4);
  var best=pickTeleportSpot(angleHint);
  if(!best&&angleHint!==undefined){
    best={x:clamp(player.x+Math.cos(angleHint)*23,-ARENA+2,ARENA-2),
          z:clamp(player.z+Math.sin(angleHint)*23,-ARENA+2,ARENA-2)};
    pushOutOfColliders(best,1.1); /* 兜底落点不进掩体 */
  }
  if(best){boss.x=best.x;boss.z=best.z;}
  boss.vx=0;boss.vz=0;
  boss.mesh.group.position.set(boss.x,0,boss.z);
  burst(boss.x,1.6,boss.z,30,[0x2ee6a8,0xb26bff,0xffffff],4.5,2.4);
  sfx.windup();
}
/* 冰晶新星：水平均匀放射 */
function auroraNova(){
  var cnt=boss.phase===2?20:16;
  var spd=boss.phase===2?17:16; /* 新星射程约25m: 重力0.45倍飘飞约1.58s, 速度不快好躲 */
  var off=rand(0,Math.PI*2);
  for(var i=0;i<cnt;i++){
    var a=off+i*Math.PI*2/cnt;
    spawnEnemyBallRaw(boss.x,1.25,boss.z,Math.cos(a)*spd,1.8,Math.sin(a)*spd,24,1.3,.45);
  }
  burst(boss.x,1.4,boss.z,36,[0x9ce7ff,0x2ee6a8,0xffffff],5,2.2);
  sfx.windup();
}
/* 召唤侍从：2 只普通敌人，狂暴时其中 1 只换精英幻影雪手 */
function auroraSummon(eliteKind){
  if(boss.phase===2){
    summonMinionFrom(boss,1);
    for(var i=0;i<enemies.length;i++){
      var m=enemies[i];
      if(m.state==="gone"){
        spawnEnemy(m,true);
        initEnemyRuntime(m,eliteKind||"dodger");applyEliteVisual(m);
        var a=rand(0,Math.PI*2);
        var sx=clamp(boss.x+Math.cos(a)*3,-ARENA+2,ARENA-2);
        var sz=clamp(boss.z+Math.sin(a)*3,-ARENA+2,ARENA-2);
        if(!pointInCollider(sx,sz,1,1)){m.x=sx;m.z=sz;m.mesh.group.position.set(sx,0,sz);}
        break;
      }
    }
  }else{
    summonMinionFrom(boss,2);
  }
  toast(boss.cfg.name+" 召唤了侍从！",1400);
}
/* 雪后保持 16–24 米环绕走位 */
function auroraMove(dt,sp,dx,dz,dist){
  boss.orbitT-=dt;
  if(boss.orbitT<=0){boss.orbitDir*=-1;boss.orbitT=rand(3,5);}
  var ux=dx/(dist||1),uz=dz/(dist||1);
  if(dist<16){boss.vx=-ux*sp;boss.vz=-uz*sp;}
  else if(dist>24){boss.vx=ux*sp;boss.vz=uz*sp;}
  else{boss.vx=-uz*boss.orbitDir*sp*.8;boss.vz=ux*boss.orbitDir*sp*.8;}
  moveWithCollision(boss,boss.vx*dt,boss.vz*dt,1.0);
}
/* 雪后大招轮换：新星/召唤交替；连射是普攻单独冷却，瞬移是40秒被动 */
function auroraStartSkill(){
  /* 大招交替: 新星 / 召唤(同巨雪人冲锋/召唤); 连射是普攻走单独冷却 */
  var skill=boss.ultToggle%2===0?2:3;
  boss.ultToggle++;
  boss.skillCool=boss.phase===2?rand(3.4,4.6):rand(4.8,6.2);
  if(skill===2){
    boss.state="aurora_nova_prep";boss.timer=.6;
    boss.mesh.mark.visible=true;
    toast(boss.cfg.name+" 冰晶新星蓄力！",1300);
  }else{
    auroraSummon();
    boss.state="recover";boss.timer=.6;
  }
  sfx.windup();
}

/* ===== 极光雪后瞬移被动 + 分身(上限2, 血量1, 会连射/新星) ===== */
var auroraClones=null;
function initClones(){
  auroraClones=[];
  for(var i=0;i<2;i++){
    var mesh=buildAuroraMesh();
    mesh.group.visible=false;scene.add(mesh.group);
    auroraClones.push({isBoss:true,isClone:true,mesh:mesh,x:0,z:0,hp:0,castT:0,mode:0,burstLeft:0,burstT:0,volleyT:0,ph:rand(0,6)});
  }
}
function spawnClone(x,z,slot){
  for(var i=0;i<auroraClones.length;i++){
    if(slot!==undefined&&i!==slot)continue;
    var c=auroraClones[i];
    if(slot===undefined&&c.hp>0)continue;
    c.x=x;c.z=z;c.hp=1;c.castT=rand(1.2,2.2);c.mode=i%2;c.burstLeft=0;c.volleyT=0;
    c.mesh.group.visible=true;
    c.mesh.group.position.set(x,0,z);
    c.mesh.group.scale.set(boss.scale*.92,boss.scale*.92,boss.scale*.92);
    burst(x,1.6,z,24,[0x2ee6a8,0xb26bff,0xffffff],4,2);
    return true;
  }
  return false;
}
function clearClones(){
  if(!auroraClones)return;
  for(var i=0;i<auroraClones.length;i++){auroraClones[i].hp=0;auroraClones[i].volleyT=0;auroraClones[i].mesh.group.visible=false;}
}
function updateAuroraPassive(dt){
  if(!auroraClones)initClones();
  var active=boss&&boss.kind==="aurora"&&boss.state!=="gone"&&boss.state!=="down"&&boss.state!=="pop"&&state==="playing";
  if(!active){if(boss&&boss.kind!=="aurora")clearClones();return;}
  boss.teleportCool=(boss.teleportCool===undefined?6:boss.teleportCool)-dt;
  if(boss.teleportCool<=0){
    boss.teleportCool=40;
    var baseA=rand(0,Math.PI*2); /* 本体与两分身绕玩家均匀分散, 各占120度 */
    var curA=Math.atan2(boss.z-player.z,boss.x-player.x);
    if(Math.abs(wrapAngle(baseA-curA))<1.05)baseA=curA+(Math.random()<.5?1:-1)*rand(1.05,2.2); /* 本体落点至少离当前位置60度, 瞬移看得见 */
    auroraTeleport(baseA);
    toast(boss.cfg.name+" 极光瞬移！分身现身",1400);
    for(var i=0;i<2;i++){
      var spot=pickTeleportSpot(baseA+(i+1)*Math.PI*2/3);
      if(!spot){
        var fa=baseA+(i+1)*Math.PI*2/3;
        spot={x:clamp(player.x+Math.cos(fa)*23,-ARENA+2,ARENA-2),
              z:clamp(player.z+Math.sin(fa)*23,-ARENA+2,ARENA-2)};
        pushOutOfColliders(spot,1.1);
      }
      spawnClone(spot.x,spot.z,i); /* 存活的分身也跟着瞬移到均匀分散的落点 */
    }
  }
  for(i=0;i<auroraClones.length;i++){
    var c=auroraClones[i];
    if(c.hp<=0)continue;
    c.mesh.group.rotation.y=Math.atan2(player.x-c.x,player.z-c.z);
    if(c.mesh.ring)c.mesh.ring.rotation.z+=dt*1.8;
    if(c.mesh.halo)c.mesh.halo.rotation.z+=dt*3.4;
    if(c.mesh.crown)c.mesh.crown.rotation.y+=dt*2.4;
    c.mesh.body.position.y=.08+Math.abs(Math.sin(elapsed*3.4+c.ph))*.09;
    /* 分身走位同本体: 保持16-24m环绕 */
    c.orbitT=(c.orbitT===undefined?rand(3,5):c.orbitT)-dt;
    if(c.orbitT<=0){c.orbitDir=-(c.orbitDir||1);c.orbitT=rand(3,5);}
    var cdx=player.x-c.x,cdz=player.z-c.z,cdist=Math.hypot(cdx,cdz)||1;
    var csp=3.4,cvx,cvz;
    if(c.volleyT>0){ /* 连射闪避横移同本体: 0.8秒约12m, 起步加速收尾减速, 穿障碍 */
      c.volleyT-=dt;
      if(c.volleyT<=0)pushOutOfColliders(c,.9);
      var cvprog=1-Math.max(0,c.volleyT)/.8;
      var cvspeed=23.6*Math.sin(Math.min(1,cvprog)*Math.PI);
      c.x=clamp(c.x+c.strafeX*cvspeed*dt,-ARENA+1.2,ARENA-1.2);
      c.z=clamp(c.z+c.strafeZ*cvspeed*dt,-ARENA+1.2,ARENA-1.2);
      cvx=0;cvz=0;
    }else if(cdist<16){cvx=-cdx/cdist*csp;cvz=-cdz/cdist*csp;}
    else if(cdist>24){cvx=cdx/cdist*csp;cvz=cdz/cdist*csp;}
    else{cvx=-cdz/cdist*(c.orbitDir||1)*csp*.8;cvz=cdx/cdist*(c.orbitDir||1)*csp*.8;}
    moveWithCollision(c,cvx*dt,cvz*dt,1.0);
    c.mesh.group.position.set(c.x,0,c.z);
    if(c.burstLeft>0){
      c.burstT-=dt;
      if(c.burstT<=0){
        enemyThrow(c,{count:1,speedMul:1.5,dmg:12,ballScale:1.1,originY:1.75,jitter:.3});
        c.burstLeft--;c.burstT=.2;
      }
      continue;
    }
    c.castT-=dt;
    if(c.castT>0)continue;
    c.castT=rand(4,5.2);
    if(c.mode===0){
      c.burstLeft=4;c.burstT=0;c.volleyT=.8; /* 4发在0.8秒横移中均匀发射 */
      var sd=Math.random()<.5?1:-1;
      c.strafeX=-cdz/cdist*sd;c.strafeZ=cdx/cdist*sd;
    }
    else{
      var cnt=12,off=rand(0,Math.PI*2);
      for(var k=0;k<cnt;k++){
        var aa=off+k*Math.PI*2/cnt;
        spawnEnemyBallRaw(c.x,1.25,c.z,Math.cos(aa)*16,1.8,Math.sin(aa)*16,24,1.3,.45);
      }
      burst(c.x,1.4,c.z,24,[0x9ce7ff,0x2ee6a8,0xffffff],4,2);
    }
    c.mode=1-c.mode;
  }
}
function hitClone(c){
  if(c.hp<=0)return;
  c.hp=0;c.mesh.group.visible=false;
  burst(c.x,1.6,c.z,30,[0x2ee6a8,0xb26bff,0xffffff],4.5,2.4);
  sodaKillHeal(c.x,c.z);
  registerHit(c,100,"clone","#2ee6a8"); /* 100分+续连击, 同普通敌人 */
  popup(c.x-.7,3.0,c.z,"分身击破!","#2ee6a8"); /* 与分数/汽水飘字错开 */
  sfx.hit("elite");
}
function updateBoss(dt,t){
  if(!boss)return;
  /* 刷新触发检查 */
  if(boss.state==="gone"){
    if(state==="playing"){
      if(!bossWarned&&(elapsed>=nextBossTime-5||byType.enemy>=nextBossKills-2)){
        bossWarned=true;
        toast("寒潮逼近！"+BOSS_KINDS[bossKindForTier(bossTier+1)].name+" 即将现身",2200);
      }
      if(elapsed>=nextBossTime||byType.enemy>=nextBossKills)spawnBoss();
    }
    return;
  }
  if(state!=="playing")return;

  if(boss.kind==="ruler"||boss.kind==="frostspin"||boss.kind==="fallingstar"){
    updateNewBoss(dt,t);
    return;
  }
  updateStorm(dt);
  updateAuroraPassive(dt); /* 被动常驻: Boss 眩晕时暴雪照常下, 不冻在半空 */
  if(boss.stun>0){ /* 眩晕：不移动不攻击不放技能，仍可被命中 */
    boss.stun-=dt;
    boss.mesh.body.rotation.z=Math.sin(t*40)*.06;
    if(boss.stun<=0){boss.stun=0;boss.mesh.body.rotation.z=0;}
    updateBossHUD();
    return;
  }

  var g=boss.mesh.group,body=boss.mesh.body;
  var dx=player.x-boss.x,dz=player.z-boss.z,dist=Math.hypot(dx,dz);
  var bcfg=boss.cfg||BOSS_KINDS.frostcrown;
  var baseSp=Math.min(bcfg.maxSpeed,bcfg.baseSpeed+(boss.tier-1)*bcfg.speedPerTier);
  var sp=baseSp*(boss.phase===2?1.28:1);
  boss.vx=0;boss.vz=0;
  boss.mesh.crown.rotation.y+=dt*(boss.phase===2?2.4:1.1);
  boss.mesh.ring.rotation.z+=dt*(boss.phase===2?1.8:.7);
  if(boss.mesh.rageRing.visible)boss.mesh.rageRing.rotation.z-=dt*3.2;
  if(boss.mesh.halo)boss.mesh.halo.rotation.z+=dt*(boss.phase===2?3.4:2.0);

  switch(boss.state){
    case "pop":
      boss.timer-=dt;
      var k=1-Math.max(0,boss.timer)/1.15;
      var sc=boss.scale*(.15+.85*(1-Math.pow(1-k,3))*(1+Math.sin(k*Math.PI)*.1));
      g.scale.set(sc,sc,sc);
      g.position.y=Math.sin(k*Math.PI)*.65;
      if(boss.timer<=0){g.scale.set(boss.scale,boss.scale,boss.scale);g.position.y=0;boss.state="walk";}
      break;

    case "enrage":
      boss.timer-=dt;
      var ek=1-Math.max(0,boss.timer)/.95;
      g.position.y=Math.sin(ek*Math.PI)*.9;
      body.rotation.z=Math.sin(t*36)*.1;
      boss.mesh.armL.rotation.z=.92+1.2*Math.sin(ek*Math.PI);
      boss.mesh.armR.rotation.z=-.92-1.2*Math.sin(ek*Math.PI);
      if(boss.timer<=0){
        g.position.y=0;body.rotation.z=0;
        boss.mesh.armL.rotation.z=.92;boss.mesh.armR.rotation.z=-.92;
        g.scale.set(boss.scale,boss.scale,boss.scale);
        boss.state="walk";boss.skillCool=1.2;
      }
      break;

    case "walk":
      boss.cool-=dt;boss.skillCool-=dt;
      if(boss.kind==="aurora"){
        /* 雪后：保持 16–24m 环绕，技能轮换释放 */
        auroraMove(dt,sp,dx,dz,dist);
        body.position.y=.10+Math.abs(Math.sin(t*3.4))*.10;
        body.rotation.z=Math.sin(t*3.4)*.04;
        if(boss.skillCool<=0)auroraStartSkill();
        else if(boss.cool<=0){
          boss.state="aurora_volley";
          boss.burstLeft=boss.phase===2?8:6;boss.burstT=0;
          boss.volleyDur=.8; /* 狂暴统一0.8秒12m, 8发更密 */boss.volleyT=boss.volleyDur;
          var sd2=Math.random()<.5?1:-1,dd=dist||1;
          boss.strafeX=-dz/dd*sd2;boss.strafeZ=dx/dd*sd2;
          boss.mesh.mark.visible=true;
          boss.cool=boss.phase===2?rand(1.6,2.2):rand(2.2,3.0);
        }
        break;
      }
      /* 维持 6.5~11.5m 交战距离 */
      if(dist>11.5){boss.vx=dx/dist*sp;boss.vz=dz/dist*sp;}
      else if(dist<6.5&&dist>.01){boss.vx=-dx/dist*sp*.65;boss.vz=-dz/dist*sp*.65;}
      else{boss.vx=-dz/(dist||1)*sp*.75;boss.vz=dx/(dist||1)*sp*.75;}
      moveWithCollision(boss,boss.vx*dt,boss.vz*dt,1.15);
      body.position.y=Math.abs(Math.sin(t*5.2))*.12;
      body.rotation.z=Math.sin(t*5.2)*.05;

      if(boss.skillCool<=0){
        /* 大招轮换: 冲锋 / 召唤侍从(2普通, 狂暴1普通+1冲锋雪卫) */
        if(boss.ultToggle%2===1){
          auroraSummon("charger"); /* 巨雪人召唤的精英是冲锋雪卫 */
          boss.skillCool=boss.phase===2?rand(3.4,4.6):rand(4.8,6.2);
          boss.state="recover";boss.timer=.6;
        }else{
          boss.state="charge_prep";boss.timer=.85;boss.chargeLeft=boss.phase===2?2:1;
          boss.chargeHit=false;boss.mesh.lane.visible=true;boss.mesh.mark.visible=true;
          toast(bcfg.name+" 蓄力冲锋！横移躲避",1400);
        }
        boss.ultToggle++;
        sfx.windup();
      }else if(boss.cool<=0&&dist<=21&&losClear(boss.x,boss.z,player.x,player.z)){ /* fan触发28->21: 球速减半, 28m飞行过久; Boss步行维持6.5-11.5不变, 实战多在15m内触发 */
        boss.state="fan_prep";boss.timer=.62;boss.mesh.mark.visible=true;sfx.windup();
      }
      break;

    case "fan_prep":
      boss.timer-=dt;
      boss.mesh.armR.rotation.z=-.92-(.62-boss.timer)/.62*1.6;
      if(boss.timer<=0){
        boss.mesh.mark.visible=false;boss.mesh.armR.rotation.z=-.92;
        var cnt=boss.phase===2?5:3;
        enemyThrow(boss,{
          count:cnt,spread:.17,speedMul:boss.phase===2?1.22:1.05,
          dmg:24,ballScale:1.45,originY:1.8,jitter:.35
        });
        boss.cool=(boss.phase===2?rand(1.3,1.9):rand(1.9,2.7));
        boss.state="walk";
      }
      break;

    case "charge_prep":
      boss.timer-=dt;
      body.position.y=-.08;
      /* 前 0.55s 跟踪方向，最后 0.3s 锁定方便玩家走位 */
      if(boss.timer>.3){
        var cd=dist||1;
        boss.chargeDx=dx/cd;boss.chargeDz=dz/cd;
      }
      g.rotation.y=Math.atan2(boss.chargeDx,boss.chargeDz);
      if(boss.timer<=0){
        boss.mesh.lane.visible=false;boss.mesh.mark.visible=false;
        boss.state="charge";boss.timer=.95;boss.chargeHit=false;
      }
      break;

    case "charge":
      boss.timer-=dt;
      var csp=boss.phase===2?18.5:15.5;
      var px=boss.x,pz=boss.z;
      boss.vx=boss.chargeDx*csp;boss.vz=boss.chargeDz*csp;
      /* 冲锋直接穿过障碍物(体积大易被挡), 只受场地边界限制 */
      boss.x=clamp(boss.x+boss.vx*dt,-ARENA+1.2,ARENA-1.2);
      boss.z=clamp(boss.z+boss.vz*dt,-ARENA+1.2,ARENA-1.2);
      if(Math.random()<.45)burst(boss.x,.35,boss.z,3,[0xffffff,0xdbe7ff],2.2,.8);
      if(!boss.chargeHit&&Math.hypot(player.x-boss.x,player.z-boss.z)<1.95){
        boss.chargeHit=true;
        hurtPlayer(boss,24);
        var kd=Math.hypot(player.x-boss.x,player.z-boss.z)||1;
        player.vx+=(player.x-boss.x)/kd*9;player.vz+=(player.z-boss.z)/kd*9;
      }
      if(boss.timer<=0){
        pushOutOfColliders(boss,1.0);
        boss.chargeLeft--;
        if(boss.chargeLeft>0&&boss.phase===2){
          boss.state="charge_prep";boss.timer=.58;boss.mesh.lane.visible=true;boss.mesh.mark.visible=true;
        }else{
          boss.skillCool=boss.phase===2?rand(3.4,4.6):rand(4.8,6.2);
          boss.state="recover";boss.timer=.8;
        }
      }
      break;

    case "aurora_volley":
      /* 极光连射：快速短距离闪避横移(0.8秒约12m), 雪球在横移中均匀发射 */
      boss.volleyT-=dt;
      var vprog=1-Math.max(0,boss.volleyT)/(boss.volleyDur||.7);
      var vspeed=23.6*Math.sin(Math.min(1,vprog)*Math.PI); /* 0.8秒横移约12m */ /* 起步加速-收尾减速, 横移穿障碍 */
      boss.x=clamp(boss.x+boss.strafeX*vspeed*dt,-ARENA+1.2,ARENA-1.2);
      boss.z=clamp(boss.z+boss.strafeZ*vspeed*dt,-ARENA+1.2,ARENA-1.2);
      body.position.y=.10+Math.abs(Math.sin(t*3.4))*.10;
      boss.burstT-=dt;
      if(boss.burstT<=0&&boss.burstLeft>0){
        enemyThrow(boss,{
          count:1,speedMul:1.5,dmg:12,ballScale:1.1,originY:1.75,jitter:.25
        });
        boss.burstLeft--;
        boss.burstT=(boss.volleyDur||.7)/(boss.phase===2?8:6);
        boss.mesh.armR.rotation.z=-2.0;
      }else{
        boss.mesh.armR.rotation.z=-.92;
      }
      if(boss.burstLeft<=0&&boss.volleyT<=0){
        pushOutOfColliders(boss,1.0);
        boss.mesh.mark.visible=false;boss.mesh.armR.rotation.z=-.92;
        boss.state="recover";boss.timer=.5;
      }
      break;

    case "aurora_nova_prep":
      /* 冰晶新星蓄力 .6s：光环收缩提示 */
      boss.timer-=dt;
      body.position.y=.10+Math.abs(Math.sin(t*10))*.08;
      if(boss.mesh.halo){
        var hs=.55+.45*Math.max(0,boss.timer)/.6;
        boss.mesh.halo.scale.set(hs,hs,hs);
      }
      if(boss.timer<=0){
        boss.mesh.mark.visible=false;
        if(boss.mesh.halo)boss.mesh.halo.scale.set(1,1,1);
        auroraNova();
        boss.state="recover";boss.timer=.65;
      }
      break;

    case "recover":
      boss.timer-=dt;
      body.position.y=Math.abs(Math.sin(t*14))*.06;
      if(boss.timer<=0){body.position.y=0;boss.state="walk";}
      break;

    case "down":
      boss.timer-=dt;
      var dk=1-Math.max(0,boss.timer)/1.8;
      g.scale.set(boss.scale*(1+dk*.28),boss.scale*Math.max(.12,1-dk*.88),boss.scale*(1+dk*.28));
      body.rotation.z=Math.sin(t*22)*.08*(1-dk);
      if(boss.timer<=0){
        boss.state="gone";g.visible=false;body.rotation.z=0;
        updateBossHUD();
      }
      return;
  }

  /* 朝向与受击弹性缩放 */
  if(boss.state!=="charge_prep"&&boss.state!=="charge"){
    var tf=Math.atan2(dx,dz);
    g.rotation.y+=wrapAngle(tf-g.rotation.y)*Math.min(1,dt*6);
  }
  if(boss.hitFlash>0){
    boss.hitFlash-=dt;
    var fk=boss.hitFlash/.14;
    g.scale.set(boss.scale*(1+.1*fk),boss.scale*(1-.12*fk),boss.scale*(1+.1*fk));
  }else if(boss.state!=="pop"&&boss.state!=="down"){
    g.scale.set(boss.scale,boss.scale,boss.scale);
  }
  g.position.x=boss.x;g.position.z=boss.z;
  if(boss.mesh.mark.visible)boss.mesh.mark.position.y=2.9+Math.sin(t*10)*.1;
}

