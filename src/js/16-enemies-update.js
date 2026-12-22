function updateEnemies(dt,t){
  var limit=activeEnemyLimit(),active=0,i,e;
  for(i=0;i<enemies.length;i++)if(enemies[i].state!=="gone")active++;
  if(active<limit){
    for(i=0;i<enemies.length;i++)
      if(enemies[i].state==="gone"&&enemies[i].timer<=0){spawnEnemy(enemies[i]);break;}
  }
  var D=difficulty(elapsed),speed=D.enemySpeed;
  for(i=0;i<enemies.length;i++){
    e=enemies[i];
    if(e.state==="gone")continue;
    var g=e.mesh.group,body=e.mesh.body;
    var dx=player.x-e.x,dz=player.z-e.z,dist=Math.hypot(dx,dz);
    e.vx=0;e.vz=0;
    /* knockback decay */
    if(Math.abs(e.kx)>.05||Math.abs(e.kz)>.05){
      moveWithCollision(e,e.kx*dt,e.kz*dt,.5);
      e.kx*=Math.pow(.02,dt);e.kz*=Math.pow(.02,dt);
    }
    if(e.stun>0)e.stun-=dt;
    var cfg=e.cfg||ENEMY_KINDS.normal;
    if(cfg.isElite&&e.eliteDecor){
      var ed=e.eliteDecor;
      ed.ring.rotation.z+=dt*1.3;
      if(ed.hpBar.visible)ed.hpBar.rotation.y=Math.atan2(player.x-e.x,player.z-e.z)-g.rotation.y;
    }
    if(cfg.update)cfg.update(e,dt,t,{ed:e.eliteDecor,dist:dist,D:D});
    var es=e.scale||1;
    switch(e.state){
      case "pop":
        e.timer-=dt;
        var k=1-Math.max(0,e.timer)/.9;
        var sc=.2+.8*(1-Math.pow(1-k,3))*(1+Math.sin(k*Math.PI)*.12);
        g.scale.set(sc,sc,sc);
        g.position.y=Math.sin(k*Math.PI)*.35;
        if(e.timer<=0){g.scale.set(es,es,es);g.position.y=0;
          e.state=Math.random()<.5?"walk":"idle";e.timer=rand(.4,1.4);}
        break;
      case "walk": case "idle": {
        e.cool-=dt;
        var canAttack=state==="playing"&&e.stun<=0&&dist>=(cfg.atkMin||3)&&dist<=(cfg.atkRange||17)&& /* 默认攻击距离3-17，狙手30 */
          losClear(e.x,e.z,player.x,player.z);
        if(cfg.trySpecialAttack&&cfg.trySpecialAttack(e,dt,{dx:dx,dz:dz,dist:dist,D:D,speed:speed,es:es,body:body,ed:e.eliteDecor})){
          break;
        }
        if(canAttack&&e.cool<=0){
          e.state="windup";e.timer=cfg.windupDur||.6;e.mark.visible=true;sfx.windup();
          break;
        }
        /* 保持距离（星盾狙手）：太近后撤、太远靠近，射程内原地待命; 绕行中不覆盖绕行点, 不然卡墙时每帧把目的地改回墙对面 */
        if(cfg.keepDist&&!e.detour){
          if(dist<cfg.keepDist[0]&&dist>.01){
            e.tx=clamp(e.x-dx/dist*14,-ARENA+2,ARENA-2);
            e.tz=clamp(e.z-dz/dist*14,-ARENA+2,ARENA-2);
            if(e.state==="idle")e.state="walk";
          }else if(dist>cfg.keepDist[1]){
            var pull=dist-26;
            e.tx=e.x+dx/dist*pull;e.tz=e.z+dz/dist*pull;
            if(e.state==="idle")e.state="walk";
          }
        }
        if(e.state==="idle"){
          e.timer-=dt;
          body.position.y=Math.abs(Math.sin(t*3+e.ph))*.05;
          if(e.timer<=0){
            if(cfg.keepDist&&dist>=cfg.keepDist[0]&&dist<=cfg.keepDist[1]&&losClear(e.x,e.z,player.x,player.z))e.timer=rand(.4,1.4); /* 射程内且看得见玩家才待命; 被掩体挡住要绕出来, 不然永远打不出来 */
            else if(cfg.keepDist&&dist>=cfg.keepDist[0]&&dist<=cfg.keepDist[1]){e.state="walk";pickDetour(e);}
            else{e.state="walk";pickDestination(e);}
          }
        }else{
          var wx=e.tx-e.x,wz=e.tz-e.z,wd=Math.hypot(wx,wz);
          if(cfg.keepDist&&dist>=cfg.keepDist[0]&&dist<=cfg.keepDist[1]&&losClear(e.x,e.z,player.x,player.z)&&
             Math.hypot(e.tx-player.x,e.tz-player.z)<cfg.keepDist[0]){
            e.state="idle";e.timer=rand(.4,1.4);e.detour=false; /* 目的地太靠近玩家就停下待命 */
          }
          else if(wd<.7){e.state="idle";e.timer=rand(.4,1.4);e.detour=false;}
          else{
            var sp=speed*(e.stun>0?.25:1)*cfg.speedMul;
            e.vx=wx/wd*sp;e.vz=wz/wd*sp;
            moveWithCollision(e,e.vx*dt,e.vz*dt,.5);
            body.position.y=Math.abs(Math.sin(t*7+e.ph))*.13;
            body.rotation.z=Math.sin(t*7+e.ph)*.07;
            /* 卡墙0.5秒 -> 绕行到能走通的点, 而不是重选墙对面的目的地 */
            e.stuckT+=dt;
            if(e.stuckT>=.5){
              if(Math.hypot(e.x-e.lastX,e.z-e.lastZ)<.16)pickDetour(e);
              e.stuckT=0;e.lastX=e.x;e.lastZ=e.z;
            }
          }
        }
        /* keep at least 1.4m from the player */
        if(dist<1.4&&dist>.01){
          moveWithCollision(e,-dx/dist*(1.4-dist),-dz/dist*(1.4-dist),.5);
        }
        break;
      }
      case "windup": {
        var wd=cfg.windupDur||.6;
        e.timer-=dt;
        body.position.y=Math.sin((wd-e.timer)/wd*Math.PI)*.16;
        if(e.mesh.armR)e.mesh.armR.rotation.z=-.8-(wd-e.timer)/wd*1.9;
        if(e.timer<=0){
          e.mark.visible=false;
          if(e.stun>0){ /* 眩晕打断投掷 */
            if(e.mesh.armR)e.mesh.armR.rotation.z=-.8;
            e.state="idle";e.timer=rand(.4,1.1);
            break;
          }
          if(cfg.onWindupEnd&&cfg.onWindupEnd(e,cfg,D))break;
          if(state==="playing")enemyThrow(e,{dmg:cfg.ballDmg});
          if(e.mesh.armR)e.mesh.armR.rotation.z=-.8;
          e.cool=rand(2.4,4.4)*D.coolScale*cfg.coolMul;
          e.state="idle";e.timer=rand(.4,1.1);
        }
        break;
      }
      case "cheer":
        e.timer-=dt;
        body.position.y=Math.abs(Math.sin(t*11+e.ph))*.34;
        if(e.mesh.armL)e.mesh.armL.rotation.z=.8+Math.sin(t*11+e.ph)*.7;
        if(e.mesh.armR)e.mesh.armR.rotation.z=-.8-Math.sin(t*11+e.ph)*.7;
        if(e.timer<=0){e.state="walk";pickDestination(e);
          if(e.mesh.armL)e.mesh.armL.rotation.z=.8;
          if(e.mesh.armR)e.mesh.armR.rotation.z=-.8;}
        break;
      case "hit":
        e.timer-=dt;
        g.scale.set(1.22*es,.72*es,1.22*es);
        body.rotation.z=Math.sin(t*30)*.12;
        if(e.timer<=0){e.state="down";e.timer=1.15;g.scale.set(1.3*es,.2*es,1.3*es);}
        break;
      case "down":
        e.timer-=dt;
        if(e.timer<=0){
          e.state="gone";e.timer=rand(1.2,2.6);
          initEnemyRuntime(e,"normal");applyEliteVisual(e);
          g.visible=false;g.scale.set(1,1,1);body.rotation.z=0;body.position.y=0;
          e.kx=0;e.kz=0;e.stun=0;resetEnemyPose(e);
          if(e.mesh.held)e.mesh.held.visible=true;
        }
        break;
      default:
        if(e.stun>0&&(e.state==="charge_prep"||e.state==="charge"||e.state==="burst")){
          e.state="idle";e.timer=rand(.4,1.1);e.mark.visible=false;
          if(e.mesh.armR)e.mesh.armR.rotation.z=-.8;
          if(e.cfg&&e.cfg.chargeCool)e.chargeCool=e.cfg.chargeCool;
          body.position.y=0;
        }else if(cfg.states&&cfg.states[e.state]){
          cfg.states[e.state](e,dt,t,{dx:dx,dz:dz,dist:dist,D:D,speed:speed,es:es,body:body,ed:e.eliteDecor});
        }
        break;
    }
    /* face travel direction, or the player when engaged */
    var targetFace=cfg.faceAngle?cfg.faceAngle(e):null;
    if(targetFace!==null){}
    else if(e.state==="windup"||e.state==="cheer"||(state==="playing"&&dist<23))
      targetFace=Math.atan2(dx,dz);
    else if(Math.abs(e.vx)+Math.abs(e.vz)>.01)
      targetFace=Math.atan2(e.vx,e.vz);
    else targetFace=g.rotation.y;
    var diff=wrapAngle(targetFace-g.rotation.y);
    g.rotation.y+=diff*Math.min(1,dt*7);
    if(e.hitFlash>0){
      e.hitFlash-=dt;
      var fk=e.hitFlash/.14;
      g.scale.set(es*(1+.16*fk),es*(1-.14*fk),es*(1+.16*fk));
    }else if(e.state!=="pop"&&e.state!=="hit"&&e.state!=="down"){
      g.scale.set(es,es,es);
    }
    g.position.x=e.x;g.position.z=e.z;
    if(e.state!=="pop"&&e.state!=="down"&&e.state!=="hit")g.position.y=0;
    if(e.mark.visible)e.mark.position.y=e.mesh.headY+.55+Math.sin(t*9)*.09;
  }
  /* gone enemies count down to respawn when a slot is free */
  for(i=0;i<enemies.length;i++){
    e=enemies[i];
    if(e.state==="gone"&&e.timer>0)e.timer-=dt;
  }
}
function updateTargets(dt,t){
  snowmen.concat(gifts).forEach(function(tg){
    if(tg.state==="gone"){
      tg.timer-=dt;
      if(tg.timer<=0&&(state==="playing"||state==="title"||state==="countdown"))spawnTarget(tg);
      return;
    }
    if(tg.state==="pop"){
      tg.timer-=dt;
      var k=1-Math.max(0,tg.timer)/.55;
      var sc=.2+.8*(1-Math.pow(1-k,3));
      tg.mesh.group.scale.set(sc,sc,sc);
      if(tg.timer<=0){tg.state="up";tg.mesh.group.scale.set(1,1,1);}
      return;
    }
    if(tg.state==="down"){
      tg.timer-=dt;
      if(tg.timer<=0){tg.state="gone";tg.timer=0;tg.mesh.group.visible=false;
        tg.mesh.group.scale.set(1,1,1);}
      return;
    }
    tg.mesh.body.position.y=Math.sin(t*2.2+tg.ph)*.05;
    if(tg.mesh.spin)tg.mesh.spin.rotation.y+=dt*2.4;
  });
}

