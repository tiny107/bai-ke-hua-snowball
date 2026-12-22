/* ================= input =================
   Floating-origin joystick: wherever the thumb lands on the left half
   IS the centre, so displacement at press is exactly zero. (The fixed
   origin + oversized activation zone is what made the reference stick
   feel stuck.) Pointer capture lives on the stage, roles are tracked
   per pointerId, and every exit path clears state. */
var pointers={};        /* pointerId -> {role,ox,oy,lastX,lastY,startT,moved} */
var joyId=null,joyVec={x:0,y:0};
var JOY_RADIUS=62,JOY_DEAD=.09;
var cancelledIds={};
var keys={};
function joyVisual(ox,oy,dx,dy){
  var base=$("joyBase"),knob=$("joyKnob");
  base.style.left=ox+"px";base.style.top=oy+"px";
  base.classList.add("on");
  knob.style.transform="translate(calc(-50% + "+dx+"px),calc(-50% + "+dy+"px))";
}
function joyHide(){
  $("joyBase").classList.remove("on");
  $("joyKnob").style.transform="translate(-50%,-50%)";
  joyVec.x=0;joyVec.y=0;joyId=null;
}
function claimJoystick(id,x,y){
  pointers[id]={role:"joy",ox:x,oy:y,lastX:x,lastY:y,startT:performance.now(),moved:0};
  joyId=id;joyVec.x=0;joyVec.y=0;
  joyVisual(x,y,0,0);          /* knob dead-centre at press: zero offset */
}
function updateJoystick(p,x,y){
  var dx=x-p.ox,dy=y-p.oy;
  var dist=Math.hypot(dx,dy);
  var clamped=Math.min(dist,JOY_RADIUS);
  var ux=dist>.001?dx/dist:0,uy=dist>.001?dy/dist:0;
  joyVisual(p.ox,p.oy,ux*clamped,uy*clamped);
  var m=clamped/JOY_RADIUS;
  if(m<JOY_DEAD){joyVec.x=0;joyVec.y=0;return;}
  m=(m-JOY_DEAD)/(1-JOY_DEAD);          /* rescale past the dead zone */
  m=m*(0.55+0.45*m);                    /* gentle curve for fine control */
  joyVec.x=ux*m;joyVec.y=uy*m;
}
function inJoyZone(x,y){
  return x<stage.clientWidth*.52;
}
function isUiTarget(e){
  return e.target.closest&&e.target.closest("button,.panel,#titleScreen .title-hint");
}
var lastPointerType="";
stage.addEventListener("pointerdown",function(e){
  lastPointerType=e.pointerType||"";
  audio();
  if(state!=="playing"&&state!=="countdown")return;
  if(pointers[e.pointerId])return;
  var throwBtn=e.target.closest&&e.target.closest("#throwBtn");
  if(throwBtn){
    try{stage.setPointerCapture(e.pointerId);}catch(err){}
    pointers[e.pointerId]={role:"throw",lastX:e.clientX,lastY:e.clientY,
      startT:performance.now(),moved:0};
    $("throwBtn").classList.add("aiming");
    e.preventDefault();return;
  }
  if(isUiTarget(e))return;
  try{stage.setPointerCapture(e.pointerId);}catch(err){}
  if(e.pointerType==="mouse"&&document.pointerLockElement!==stage)tryPointerLock();
  if(e.pointerType!=="mouse"&&joyId===null&&inJoyZone(e.clientX,e.clientY)){
    claimJoystick(e.pointerId,e.clientX,e.clientY);
  }else{
    pointers[e.pointerId]={role:"look",lastX:e.clientX,lastY:e.clientY,
      startT:performance.now(),moved:0};
  }
  e.preventDefault();
});
stage.addEventListener("pointermove",function(e){
  var p=pointers[e.pointerId];
  if(!p){
    /* a finger whose pointer was cancelled can re-claim the stick */
    if(e.pointerType!=="mouse"&&(cancelledIds[e.pointerId]||e.buttons>0||e.pressure>0)&&
       (state==="playing"||state==="countdown")&&joyId===null&&
       inJoyZone(e.clientX,e.clientY)&&!isUiTarget(e)){
      delete cancelledIds[e.pointerId];
      try{stage.setPointerCapture(e.pointerId);}catch(err){}
      claimJoystick(e.pointerId,e.clientX,e.clientY);
    }
    return;
  }
  var dx=e.clientX-p.lastX;
  p.moved+=Math.abs(dx)+Math.abs(e.clientY-p.lastY);
  if(p.role==="joy"){
    updateJoystick(p,e.clientX,e.clientY);
  }else if(p.role==="look"){
    /* look finger slides into the stick zone while it is free: convert */
    if(e.pointerType!=="mouse"&&joyId===null&&inJoyZone(e.clientX,e.clientY)&&p.moved>26){
      claimJoystick(e.pointerId,e.clientX,e.clientY);
      return;
    }
    player.yaw=wrapAngle(player.yaw+dx*.0105*settings.touchSens/100);   /* yaw only, horizon fixed */
  }else if(p.role==="throw"){
    player.yaw=wrapAngle(player.yaw+dx*.0045*settings.touchSens/100);   /* fine aim while holding */
  }
  p.lastX=e.clientX;p.lastY=e.clientY;
});
function releasePointer(e,cancelled){
  var p=pointers[e.pointerId];
  if(cancelled)cancelledIds[e.pointerId]=performance.now();
  else delete cancelledIds[e.pointerId];
  if(!p)return;
  delete pointers[e.pointerId];
  if(p.role==="joy"&&joyId===e.pointerId)joyHide();
  else if(p.role==="throw"){
    $("throwBtn").classList.remove("aiming");
    if(!cancelled)throwBall();
  }else if(p.role==="look"&&!cancelled){
    /* 指针锁定时 mousedown 已扔过, pointerup 不补扔(防冰手单击连发) */
    if(document.pointerLockElement!==stage&&p.moved<9&&performance.now()-p.startT<320)throwBall();
  }
}
stage.addEventListener("pointerup",function(e){releasePointer(e,false);});
stage.addEventListener("pointercancel",function(e){releasePointer(e,true);});
window.addEventListener("pointerup",function(e){releasePointer(e,false);});
window.addEventListener("pointercancel",function(e){releasePointer(e,true);});
function clearInputs(){
  pointers={};keys={};cancelledIds={};
  joyHide();
  $("throwBtn").classList.remove("aiming");
}
window.addEventListener("blur",function(){
  clearInputs();
  if(state==="playing"||state==="countdown")pauseGame();
});
document.addEventListener("visibilitychange",function(){
  if(document.hidden){clearInputs();if(state==="playing"||state==="countdown")pauseGame();}
});
window.addEventListener("resize",function(){clearInputs();onResize();});
stage.addEventListener("contextmenu",function(e){e.preventDefault();});
stage.addEventListener("dblclick",function(e){
  if(state!=="playing"||isUiTarget(e))return;
  tryPointerLock();
});
document.addEventListener("mousemove",function(e){
  if(document.pointerLockElement===stage&&(state==="playing"||state==="countdown")){
    player.yaw=wrapAngle(player.yaw+(e.movementX||0)*.0026*settings.mouseSens/100);
  }
});
var wasPointerLocked=false;
document.addEventListener("pointerlockchange",function(){
  var locked=document.pointerLockElement===stage;
  if(wasPointerLocked&&!locked&&state==="playing")pauseGame();
  wasPointerLocked=locked;
});
document.addEventListener("mousedown",function(e){
  if(e.button!==0)return; /* 右键/中键不扔球 */
  if(document.pointerLockElement===stage&&state==="playing")throwBall();
});
window.addEventListener("keydown",function(e){
  var k=e.key.toLowerCase();
  if(k===" "||k.indexOf("arrow")===0||k==="control")e.preventDefault();
  if(e.repeat){keys[k]=true;return;}
  keys[k]=true;
  if(k==="m"){setSound(!soundOn);return;}
  if(k==="p"||k==="escape"){
    if(state==="playing"||state==="countdown")pauseGame();
    else if(state==="paused")resumeGame();
    return;
  }
  if(k===" "||k==="f"||k==="control"){
    if(state==="title"||state==="over")startCountdown();
    else if(state==="paused")resumeGame();
    else throwBall();
  }
  if(k==="enter"&&(state==="title"||state==="over"))startCountdown();
});
window.addEventListener("keyup",function(e){keys[e.key.toLowerCase()]=false;});
function inputVector(){
  var x=joyVec.x,y=-joyVec.y;
  if(keys["a"]||keys["arrowleft"])x-=1;
  if(keys["d"]||keys["arrowright"])x+=1;
  if(keys["w"]||keys["arrowup"])y+=1;
  if(keys["s"]||keys["arrowdown"])y-=1;
  var m=Math.hypot(x,y);
  if(m>1){x/=m;y/=m;}
  return {x:x,y:y};
}

