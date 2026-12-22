/* ================= flow ================= */
function resetEnemyPose(e){
  if(!e.mesh)return;
  e.mesh.body.rotation.z=0;e.mesh.body.position.y=0;
  if(e.mesh.armL)e.mesh.armL.rotation.z=.8;
  if(e.mesh.armR)e.mesh.armR.rotation.z=-.8;
  e.mesh.group.scale.set(1,1,1);e.mesh.group.position.y=0;
}
function resetBossPose(m){
  if(!m)return;
  m.body.rotation.z=0;m.body.position.y=0;
  if(m.armL)m.armL.rotation.z=.8;
  if(m.armR)m.armR.rotation.z=-.92;
  if(m.halo)m.halo.scale.set(1,1,1);
}
function resetRound(){
  score=0;elapsed=0;life=100;armor=0;ammo=50;
  hits=0;shots=0;combo=0;bestCombo=0;comboTimer=0;hurtCount=0;
  byType={enemy:0,snowman:0,gift:0,soda:0,elite:0,boss:0};
  fx={icehand:0,slow:0,soda:0};
  weapon.type=null;weapon.time=0;scatterFlip=1;
  throwCool=0;craftTimer=0;splatT=0;flashT=0;shakeT=0;throwAnimT=0;
  playerInvulnT=0;lastAmmoToast=-9;aimTarget=null;
  if(toastTimer){clearTimeout(toastTimer);toastTimer=null;}
  $("toast").classList.remove("show");
  if(eliteHud){eliteHud.root.classList.remove("show");eliteHud._key="";}
  $("pickupHint").classList.remove("show");
  popupPool.forEach(function(p){if(p.el.remove)p.el.remove();});popupPool.length=0;
  player.x=0;player.z=34;player.vx=0;player.vz=0;player.yaw=0;player.bob=0; /* 出生点同步(0,34) */
  enemies.forEach(function(e){e.state="gone";e.timer=0;e.mesh.group.visible=false;
    e.kx=0;e.kz=0;e.stun=0;resetEnemyPose(e);
    initEnemyRuntime(e,"normal");
    applyEliteVisual(e);
    e.mark.visible=false;if(e.mesh.held)e.mesh.held.visible=true;});
  snowmen.concat(gifts).forEach(function(tg,i){
    tg.state="gone";tg.timer=i*.25;tg.mesh.group.visible=false;});
  playerBalls.forEach(deactivatePlayerBall);
  enemyBalls.forEach(function(b){deactivateEnemyBall(b);});
  clearBoss();
  animate._lastSec=-1;
  while(pickups.length)removePickup(pickups[0]);
  pickupTimer=2.2;sodaTimer=0;
  /* 初始道具随出生点保持大致相对位置(原偏移约(+6.5,-11)/(-5,-6)); soda的原相对点(6.5,23)恰压在掩体[5,23]墙体上, 故微调为(8,26)/(-6,27) */
  spawnPickup("soda",{x:8,z:26});
  spawnPickup("snowpile",{x:-6,z:27});
  clearInputs();
  updateHUD();updateCompass();
}
function tryPointerLock(){
  if(document.pointerLockElement===stage)return;
  if(lastPointerType==="touch"||lastPointerType==="pen")return;
  if(window.matchMedia&&matchMedia("(pointer:coarse)").matches)return;
  if(stage.requestPointerLock){
    var pr=stage.requestPointerLock();
    if(pr&&pr.catch)pr.catch(function(){});
  }
}
function startCountdown(){
  audio();bgmStart();
  resetRound();
  baikehua.group.visible=false;
  handGroup.visible=true;
  show("titleScreen",false);show("overScreen",false);show("pauseScreen",false);
  show("hud",true);show("status",true);show("crosshair",true);
  show("throwWrap",true);show("joyHint",true);
  state="countdown";countT=3.2;lastCount=4;
  tryPointerLock(); /* 电脑端进游戏直接鼠标控制视角, 不用双击 */
  show("countScreen",true);$("countNum").textContent="3";
  updateHUD();
}
function endGame(){
  if(state==="over")return;
  state="over";sfx.end();
  clearClones(); /* 结算画面不留冻结分身/暴雪带 */
  if(stormBand)stormBand.visible=false;
  if(stormMesh){stormMesh.visible=false;stormMesh.count=0;stormMesh.instanceMatrix.needsUpdate=true;}
  for(var si=0;si<stormDrops.length;si++)stormDrops[si].on=false;
  clearInputs();
  if(eliteHud){eliteHud.root.classList.remove("show");eliteHud._key="";}
  $("pickupHint").classList.remove("show");
  aimTarget=null;
  if(document.pointerLockElement)document.exitPointerLock();
  var survived=Math.floor(Math.max(0,elapsed));
  var kills=byType.enemy; /* 含精英 */
  var totalDown=byType.enemy+byType.snowman+byType.gift+(byType.boss||0);
  var rank=rankTitleFor(score,survived);
  var isBestScore=score>bestScore,isBestTime=survived>bestTime;
  if(isBestScore)bestScore=score;
  if(isBestTime)bestTime=survived;
  var bestText=(bestScore>0||bestTime>0)?"最佳 "+bestScore+" 分 · 最长存活 "+fmtTime(bestTime):"";
  $("finalScore").textContent=score;
  if($("finalTime"))$("finalTime").textContent="存活 "+fmtTime(survived)+" · 击倒 "+totalDown+"（敌人 "+kills+"，其中精英 "+(byType.elite||0)+"，Boss "+(byType.boss||0)+"）";
  $("rankTitle").textContent="称号 · "+rank;
  $("bestNote").textContent=bestText?bestText+((isBestScore||isBestTime)?" · 新纪录！":""):"";
  $("stHits").textContent=hits+" / "+shots;
  $("stAcc").textContent=(shots?Math.min(100,Math.round(hits/shots*100)):0)+"%";
  $("stEnemy").textContent=byType.enemy;
  $("stSnow").textContent=byType.snowman;
  $("stGift").textContent=byType.gift;
  $("stSoda").textContent=byType.soda;
  $("stCombo").textContent=bestCombo+" 连击";
  $("stHurt").textContent=hurtCount+" 次";
  $("shareMsg").textContent="";
  $("titleBest").textContent=bestText;
  show("overScreen",true);
  show("throwWrap",false);show("joyHint",false);show("crosshair",false);
  handGroup.visible=false;
  updateBossHUD();
  baikehua.group.visible=true;
  baikehua.group.position.set(player.x+Math.sin(player.yaw)*5.2,0,
    player.z-Math.cos(player.yaw)*5.2);
  baikehua.group.rotation.y=Math.atan2(player.x-baikehua.group.position.x,
    player.z-baikehua.group.position.z);
}
function pauseGame(){
  if(state!=="playing"&&state!=="countdown")return;
  pausedFrom=state;
  state="paused";clearInputs();
  if(document.pointerLockElement)document.exitPointerLock();
  show("pauseScreen",true);
}
function resumeGame(){
  if(state!=="paused")return;
  audio();
  state=pausedFrom==="countdown"?"countdown":"playing";
  show("pauseScreen",false);
  tryPointerLock();
}
/* 设置滑杆接线 */
function bindSetting(id,key,valId,fmt,onChange){
  var el=$(id);if(!el)return;
  function sync(){el.value=settings[key];$(valId).textContent=fmt(settings[key]);}
  el.addEventListener("input",function(){
    settings[key]=+el.value;$(valId).textContent=fmt(settings[key]);
    saveSettings();if(onChange)onChange();
  });
  sync();
}
bindSetting("setSfx","sfxVol","setSfxVal",function(v){return v+"%";},applyVolumes);
bindSetting("setBgm","bgmVol","setBgmVal",function(v){return v+"%";},applyVolumes);
bindSetting("setMouse","mouseSens","setMouseVal",function(v){return v+"%";});
bindSetting("setTouch","touchSens","setTouchVal",function(v){return v+"%";});
(function(){
  var el=$("setShake");if(!el)return;
  el.checked=!!settings.shake;$("setShakeVal").textContent=settings.shake?"开":"关";
  el.addEventListener("change",function(){
    settings.shake=el.checked;$("setShakeVal").textContent=settings.shake?"开":"关";saveSettings();
  });
})();
/* 电脑端(细指针): 自己的状态条挪到屏幕下方 */
if(window.matchMedia&&matchMedia("(pointer:fine)").matches){
  var statusEl=$("status");
  if(statusEl){stage.appendChild(statusEl);statusEl.classList.add("status-bottom");}
}
$("startBtn").addEventListener("click",function(){startCountdown();});
$("againBtn").addEventListener("click",function(){startCountdown();});
$("restartBtn").addEventListener("click",function(){startCountdown();});
$("resumeBtn").addEventListener("click",function(){resumeGame();});
$("pauseBtn").addEventListener("click",function(e){e.stopPropagation();pauseGame();});
function toggleSound(e){if(e)e.stopPropagation();setSound(!soundOn);if(soundOn)sfx.count();}
$("soundBtn").addEventListener("click",toggleSound);
$("titleSound").addEventListener("click",toggleSound);
$("shareBtn").addEventListener("click",function(){
  var rank=$("rankTitle").textContent.replace("称号 · ","");
  var text="我在「百可花雪球大战」无尽版星月小镇存活 "+fmtTime(elapsed)+"，拿了 "+score+" 分（"+rank+"），击倒 "+byType.enemy+" 名敌人，命中率 "+(shots?Math.min(100,Math.round(hits/shots*100)):0)+"%！来和百可花打雪仗吧";
  if(navigator.share){navigator.share({title:"百可花雪球大战",text:text}).catch(function(){});}
  else if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(function(){
      $("shareMsg").textContent="战绩已复制，去粘贴分享吧";
    }).catch(function(){$("shareMsg").textContent=text;});
  }else $("shareMsg").textContent=text;
});

