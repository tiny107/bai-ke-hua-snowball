/* ================= HUD / feedback ================= */
function show(id,on){$(id).classList.toggle("hidden",!on);}
function comboMult(){return Math.min(5,1+Math.floor(Math.max(0,combo-1)/2));}
/* 无尽难度：全部参数随存活秒数缓增并封顶 (OpenCode) */
function difficulty(t){
  var k=Math.max(0,t||0);
  var e=1-Math.exp(-k/150);
  return {
    enemyLimit:Math.min(14,3+Math.floor(k/18)),
    enemySpeed:2.6+2.4*e,
    coolScale:1-.45*e,
    enemyBallSpeed:7+4.5*e,
    aimErr:.85-.5*e, /* 略降: 飞行时间翻倍已给躲避空间, 不完全抵消减速收益 */
    lead:.82+.13*e /* 略增(上限.95<1): 路更长、球更慢时按玩家速度多预判一点 */
  };
}
function fmtTime(s){
  s=Math.max(0,Math.floor(s||0));
  var m=Math.floor(s/60),r=s%60;
  return (m<10?"0":"")+m+":"+(r<10?"0":"")+r;
}
function rankTitleFor(sc,t){
  if(sc>=8000&&t>=300)return "星月雪球女王";
  if(sc>=5000&&t>=180)return "星月神射手";
  if(sc>=3000&&t>=120)return "雪球高手";
  if(sc>=1200&&t>=60)return "雪地小能手";
  if(sc>=400&&t>=30)return "雪地学徒";
  return "雪球新手";
}
var _hudKey="";
function updateHUD(){
  var key=[score,Math.floor(elapsed),combo,fx.soda>0?1:0,
    Math.round(life),Math.round(armor),ammo,state,
    Math.ceil(fx.icehand),Math.ceil(fx.slow),Math.ceil(fx.soda),
    weapon.type||"",Math.ceil(weapon.time)].join("|");
  if(key===_hudKey)return;
  _hudKey=key;
  $("scoreVal").textContent=score;
  $("timeVal").textContent=fmtTime(elapsed);
  $("timeVal").className="val";
  $("comboVal").textContent=combo>=2?("连击 ×"+comboMult()+" · "+combo+" 连"):fx.soda>0?"汽水回血中":"";
  $("lifeVal").textContent=Math.max(0,Math.round(life))+" / 100";
  var lf=$("lifeFill");lf.style.width=clamp(life,0,100)+"%";
  lf.className=life<=30?"low":"";lf.id="lifeFill";
  $("armorVal").textContent=Math.round(armor)+" / 100";
  $("armorFill").style.width=clamp(armor,0,100)+"%";
  $("status").classList.toggle("low-life",life>0&&life<=30);
  var av=$("ammoVal");av.textContent=ammo;
  av.className=ammo<=0?"empty":ammo<=12?"low":"";
  $("ammoHint").textContent=ammo<10?"搓雪球中…":ammo<=12?"弹药不多":"";
  $("throwBtn").disabled=ammo<((weapon.type&&weapon.time>0)?WEAPON_INFO[weapon.type].ammoCost:1)||state!=="playing";
  var chips="";
  if(fx.icehand>0)chips+='<span class="fx-chip ice">冰手 '+fx.icehand.toFixed(0)+'s</span>';
  if(fx.slow>0)chips+='<span class="fx-chip slow">慢动作 '+fx.slow.toFixed(0)+'s</span>';
  if(fx.soda>0)chips+='<span class="fx-chip rage">星星汽水 击杀回5 '+fx.soda.toFixed(0)+'s</span>';
  if(weapon.type&&weapon.time>0){
    var wi=WEAPON_INFO[weapon.type];
    chips+='<span class="fx-chip wp-'+weapon.type+'">'+wi.shortName+' '+Math.ceil(weapon.time)+'s</span>';
  }
  if(armor>0)chips+='<span class="fx-chip ice">冰护甲 '+Math.round(armor)+'</span>';
  $("effects").innerHTML=chips;
}
function toast(text,ms){
  var el=$("toast");el.textContent=text;el.classList.add("show");
  if(toastTimer)clearTimeout(toastTimer);
  toastTimer=setTimeout(function(){el.classList.remove("show");},ms||1500);
}
var popupPool=[];
function popup(x,y,z,text,color){
  var v=new THREE.Vector3(x,y,z).project(camera);
  if(v.z>1||v.z<-1)return;
  var sx=(v.x*.5+.5)*stage.clientWidth,sy=(-v.y*.5+.5)*stage.clientHeight;
  sx=clamp(sx,54,stage.clientWidth-54);sy=clamp(sy,164,stage.clientHeight-170);
  var el=document.createElement("div");
  el.className="popup";el.textContent=text;el.style.color=color||"#fff";
  el.style.left=sx+"px";el.style.top=sy+"px";
  $("popups").appendChild(el);
  popupPool.push({el:el,t:0});
}
function updatePopups(dt){
  for(var i=popupPool.length-1;i>=0;i--){
    var p=popupPool[i];p.t+=dt;
    p.el.style.transform="translate(-50%,-"+(50+p.t*64)+"%) scale("+(1+Math.max(0,.35-p.t)*.7)+")";
    p.el.style.opacity=p.t>.75?String(1-(p.t-.75)/.35):"1";
    if(p.t>1.1){p.el.remove();popupPool.splice(i,1);}
  }
}
(function buildCompass(){
  var dirs=["北","东北","东","东南","南","西南","西","西北"];
  var html="";
  for(var r=0;r<3;r++)for(var i=0;i<8;i++)
    html+="<span>"+(i===0?"<b>北</b>":dirs[i])+"</span>";
  $("compassStrip").innerHTML=html;
})();
function updateCompass(){
  /* 8 directions x 44px = 352px per revolution, strip tripled */
  var offset=-352-(player.yaw/(Math.PI*2))*352;
  $("compassStrip").style.transform="translateX("+offset+"px)";
}

