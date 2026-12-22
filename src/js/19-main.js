/* ================= main loop ================= */
function onResize(){
  var w=stage.clientWidth,h=stage.clientHeight;
  if(!renderer)return;
  renderer.setSize(w,h);
  camera.aspect=w/h;
  camera.fov=w<h?80:68;               /* portrait gets a wider vertical FOV */
  camera.updateProjectionMatrix();
}
function updatePlayer(dt){
  var iv=inputVector();
  if(keys["q"])player.yaw=wrapAngle(player.yaw-dt*2.1);
  if(keys["e"])player.yaw=wrapAngle(player.yaw+dt*2.1);
  var f=forwardVec(),r={x:Math.cos(player.yaw),z:Math.sin(player.yaw)};
  var speed=10; /* 玩家移速8.5->10: 横穿110m约11.0s (原55m/8.5约6.5s), 大图不至于跑太久 */
  var tx=(f.x*iv.y+r.x*iv.x)*speed,tz=(f.z*iv.y+r.z*iv.x)*speed;
  var blend=1-Math.exp(-11*dt);
  player.vx+=(tx-player.vx)*blend;
  player.vz+=(tz-player.vz)*blend;
  moveWithCollision(player,player.vx*dt,player.vz*dt,.55);
  var moving=Math.hypot(player.vx,player.vz);
  player.bob+=dt*moving*1.55;
  var bobY=reducedMotion?0:Math.sin(player.bob*2)*.032*Math.min(1,moving/6);
  var shakeX=0,shakeY=0;
  if(shakeT>0&&!reducedMotion){
    shakeX=rand(-1,1)*.05*shakeT;shakeY=rand(-1,1)*.05*shakeT;
  }
  camera.position.set(player.x+shakeX,1.62+bobY+shakeY,player.z);
  camera.rotation.order="YXZ";
  camera.rotation.y=-player.yaw;
  camera.rotation.x=reducedMotion?0:Math.sin(player.bob*2+1.2)*.006*Math.min(1,moving/6);
  camera.rotation.z=reducedMotion?0:-iv.x*.012;
  /* first-person hand */
  if(handGroup.visible){
    throwAnimT=Math.max(0,throwAnimT-dt*4.2);
    var punch=Math.sin(Math.min(1,throwAnimT)*Math.PI);
    handGroup.position.set(.44-punch*.1,
      -.42+punch*.22+(reducedMotion?0:Math.sin(player.bob*2)*.014*Math.min(1,moving/6)),
      -.85-punch*.34);
    handGroup.rotation.x=.25-punch*.85;
    handBall.visible=ammo>0&&throwAnimT<.55;
    if(handDecor)for(var hk in handDecor){
      handDecor[hk].visible=handBall.visible&&weapon.type===hk;
      if(handDecor[hk].visible&&handDecor[hk].userData.spin)
        handDecor[hk].userData.spin.rotation.y+=dt*3.2;
    }
    if(handSleeve){var wantMat=fx.icehand>0?MAT.ice:MAT.white;
      if(handSleeve.material!==wantMat)handSleeve.material=wantMat;}
  }
  updateCompass();
}
var titleT=0;
function updateTitle(dt,t){
  titleT+=dt;
  var sway=reducedMotion?0:Math.sin(titleT*.32)*.16;
  camera.position.set(Math.sin(titleT*.18)*1.6,2.05,19.5); /* title相机有意不随出生点(0,34)同步: 恢复19.5保构图, 百可花(0,9.6)距相机约9.9m(若34.5则约24.9m显小很多) */
  camera.rotation.order="YXZ";
  camera.rotation.y=-sway;
  camera.rotation.x=-.045;
  camera.rotation.z=0;
  if(baikehua.group.visible){
    baikehua.body.position.y=Math.abs(Math.sin(t*2.6))*.09;
    baikehua.armL.rotation.z=2.45+Math.sin(t*5.2)*.42;
    baikehua.head.rotation.z=Math.sin(t*1.8)*.06;
    baikehua.staffStar.rotation.y+=dt*2.2;
  }
}
function animate(){
  requestAnimationFrame(animate);
  try{
    var dt=Math.min(clock.getDelta(),.25);
    var t=clock.elapsedTime;
    var wdt=dt*(fx.slow>0?.5:1); /* 世界时间步：慢动作时世界半速，玩家与玩家雪球仍用 dt */
    if(state==="playing"){
      elapsed+=dt;
      throwCool=Math.max(0,throwCool-dt);
      playerInvulnT=Math.max(0,playerInvulnT-dt);
      if(comboTimer>0){comboTimer-=dt;if(comboTimer<=0){combo=0;updateHUD();}}
      ["icehand","slow","soda"].forEach(function(k){
        if(fx[k]>0){fx[k]=Math.max(0,fx[k]-dt);updateHUD();}
      });
      if(weapon.type&&weapon.time>0){
        weapon.time=Math.max(0,weapon.time-dt);
        if(weapon.time<=0){weapon.type=null;toast("武器已过期，恢复普通雪球",1100);}
        updateHUD();
      }
      if(ammo<10){
        craftTimer+=dt; /* 自动搓雪球0.65秒一次, 上限10, 每次搓当前武器消耗数(无武器1) */
        if(craftTimer>=CRAFT_INTERVAL){
          craftTimer=0;
          var craftN=weapon.type&&WEAPON_INFO[weapon.type]?WEAPON_INFO[weapon.type].ammoCost:1;
          ammo=Math.min(10,ammo+craftN);updateHUD();
        }
      }else craftTimer=0;
      updatePickupSpawns(dt);
      var secNow=Math.floor(elapsed);
      if(secNow!==animate._lastSec){animate._lastSec=secNow;updateHUD();}
    }else if(state==="countdown"){
      countT-=dt;
      var n=Math.ceil(countT-.2);
      if(n!==lastCount&&n>=1){lastCount=n;$("countNum").textContent=n;sfx.count();}
      if(countT<=.2){
        state="playing";show("countScreen",false);
        toast("开始！",900);sfx.go();updateHUD();
      }
    }
    if(state!=="paused"){
      if(state==="title")updateTitle(dt,t);
      else if(state==="over"){
        camera.position.set(player.x,1.62,player.z);
        camera.rotation.order="YXZ";camera.rotation.y=-player.yaw;
        camera.rotation.x=0;camera.rotation.z=0;
        if(baikehua.group.visible){
          baikehua.body.position.y=Math.abs(Math.sin(t*3.4))*.14;
          baikehua.armL.rotation.z=2.45+Math.sin(t*6)*.5;
          baikehua.staffStar.rotation.y+=dt*3;
        }
      }else updatePlayer(dt);
      updateEnemies(wdt,t);
      updateBoss(wdt,t);
      updateTargets(wdt,t);
      if(state==="playing"||state==="countdown")updatePickups(dt,t);
      updateBalls(dt,wdt);
      updateParticles(dt);
      updatePopups(dt);
      /* aim-assist lock ring */
      if(state==="playing"){
        aimTarget=findAimTarget();
        $("crosshair").classList.toggle("locked",!!aimTarget);
        updateEliteHUD();
      }
      /* ambient animation */
      if(monumentStar){monumentStar.rotation.y+=dt*.8;
        monumentStar.position.y=6.9+Math.sin(t*1.6)*.16;}
      if(bigTreeStar)bigTreeStar.rotation.y+=dt*1.4;
      lampGlows.forEach(function(sp,i){
        sp.material.opacity=.48+Math.sin(t*2.6+i*1.7)*.1;
      });
      /* snowfall wraps around the camera */
      if(snowfall){
        var fall=reducedMotion?.55:1.15;
        for(var i=0;i<snowPos.length;i+=3){
          snowPos[i+1]-=dt*fall*(0.7+((i/3)%5)*.14);
          snowPos[i]+=dt*Math.sin(t*1.3+i)*.35;
          if(snowPos[i+1]<0)snowPos[i+1]=26;
          var rx=snowPos[i]-camera.position.x,rz=snowPos[i+2]-camera.position.z;
          if(rx>36)snowPos[i]-=72;else if(rx<-36)snowPos[i]+=72;
          if(rz>36)snowPos[i+2]-=72;else if(rz<-36)snowPos[i+2]+=72;
        }
        snowfall.geometry.attributes.position.needsUpdate=true;
      }
      /* feedback overlays */
      if(splatT>0){splatT=Math.max(0,splatT-dt*.85);}
      $("splat").style.opacity=splatT*.92;
      if(flashT>0){flashT=Math.max(0,flashT-dt*1.7);}
      $("flash").style.opacity=flashT*.85;
      if(shakeT>0)shakeT=Math.max(0,shakeT-dt*1.6);
    }
    renderer.render(scene,camera);
  }catch(err){
    var b=$("errBox");
    if(b){b.style.display="block";b.textContent="出了点问题："+(err&&err.message||err);}
  }
}

/* ================= init ================= */
function init(){
  renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  if(THREE.SRGBColorSpace!==undefined)renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  $("gl").appendChild(renderer.domElement);
  initWeaponBallMats();
  buildWorld();
  makePools();
  /* title scene: a few sprites wandering behind Baikehua */
  player.x=0;player.z=34;player.yaw=0; /* init出生点同步(0,34) */
  for(var i=0;i<5;i++)spawnEnemy(enemies[i]);
  snowmen.forEach(function(tg,i){tg.timer=i*.3;});
  gifts.forEach(function(tg,i){tg.timer=i*.5;});
  clock=new THREE.Clock();
  onResize();
  updateHUD();updateCompass();
  animate();
}
if(window.THREE)init();
else{
  var b=$("errBox");b.style.display="block";
  b.textContent="3D 引擎没加载出来，刷新一下试试。";
}

