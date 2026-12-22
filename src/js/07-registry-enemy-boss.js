/* ================= enemy kinds & boss config ================= */
var ENEMY_KINDS={
  normal:{
    name:"普通雪怪",isElite:false,unlockTime:0,weights:null,
    hp:1,shield:0,score:100,hitScore:0,scale:1,
    speedMul:1,ballDmg:12,coolMul:1,
    color:"#ffe9a8",ringColor:0xffffff,decorKey:null,sfxHit:"enemy"
  },
  triple:{
    name:"连珠雪手",isElite:true,unlockTime:40,
    weights:[[75,.40],[135,.28],[Infinity,.22]],
    hp:3,shield:0,score:300,hitScore:25,scale:1.22,
    speedMul:1.06,color:"#7ce8ff",ringColor:0x4cc9f0,
    burstCount:3,burstGap:.16,ballSpeedMul:1.06,ballDmg:18,coolMul:1.05,
    decorKey:"triple",sfxHit:"elite",
    init:function(e){
      e.burstLeft=0;e.burstT=0;
    },
    update:function(e,dt,t,ctx){
      if(ctx.ed)ctx.ed.crown.rotation.y+=dt*2.4;
    },
    onWindupEnd:function(e,cfg){
      if(state==="playing"){
        e.burstLeft=cfg.burstCount;e.burstT=0;e.state="burst";
        return true;
      }
      return false;
    },
    states:{
      burst:function(e,dt,t,ctx){
        var tc=e.cfg;
        e.burstT-=dt;
        if(e.burstT<=0&&e.burstLeft>0){
          if(state==="playing"){
            enemyThrow(e,{speedMul:tc.ballSpeedMul,dmg:tc.ballDmg,jitter:.55});
          }
          e.burstLeft--;e.burstT=tc.burstGap;
        }
        if(e.burstLeft<=0){
          e.mark.visible=false;
          if(e.mesh.armR)e.mesh.armR.rotation.z=-.8;
          e.cool=rand(2.6,4.2)*ctx.D.coolScale*tc.coolMul;
          e.state="idle";e.timer=rand(.45,1.0);
        }
      }
    }
  },
  charger:{
    name:"冲锋雪卫",isElite:true,unlockTime:40,
    weights:[[75,.30],[135,.27],[Infinity,.25]],
    hp:4,shield:0,score:350,hitScore:25,scale:1.28,
    speedMul:1.38,color:"#ffb36b",ringColor:0xff8c42,
    chargeMin:5,chargeMax:18,chargePrep:.65,chargeDur:.85,chargeSpeed:12.5,
    chargeDmg:18,recoverDur:.55,chargeCool:5.5,ballDmg:18,coolMul:1.15,
    decorKey:"charger",sfxHit:"elite",
    init:function(e){
      e.chargeHit=false;e.chargeCool=rand(2.5,4.2);e.chargeDx=0;e.chargeDz=0;
    },
    update:function(e,dt){
      if(e.chargeCool>0)e.chargeCool-=dt;
    },
    trySpecialAttack:function(e,dt,ctx){
      var cfg=e.cfg;
      if(state==="playing"&&e.stun<=0&&e.chargeCool<=0&&
         ctx.dist>=cfg.chargeMin&&ctx.dist<=cfg.chargeMax&&
         losClear(e.x,e.z,player.x,player.z)){
        e.state="charge_prep";e.timer=cfg.chargePrep;
        e.chargeHit=false;e.mark.visible=true;sfx.windup();
        return true;
      }
      return false;
    },
    faceAngle:function(e){
      if(e.state==="charge_prep"||e.state==="charge")return Math.atan2(e.chargeDx,e.chargeDz);
      return null;
    },
    states:{
      charge_prep:function(e,dt,t,ctx){
        e.timer-=dt;
        ctx.body.position.y=-.08;
        if(e.timer>.2){e.chargeDx=ctx.dx/(ctx.dist||1);e.chargeDz=ctx.dz/(ctx.dist||1);}
        if(e.timer<=0){
          e.mark.visible=false;e.state="charge";
          e.timer=e.cfg.chargeDur;e.chargeHit=false;
        }
      },
      charge:function(e,dt){
        e.timer-=dt;
        var ccfg=e.cfg,cpx=e.x,cpz=e.z;
        var csp=ccfg.chargeSpeed;
        e.vx=e.chargeDx*csp;e.vz=e.chargeDz*csp;
        moveWithCollision(e,e.vx*dt,e.vz*dt,.55*(e.scale||1));
        if(Math.random()<.4)burst(e.x,.3,e.z,2,[0xffb36b,0xffffff],1.8,.7);
        if(state==="playing"&&!e.chargeHit&&Math.hypot(player.x-e.x,player.z-e.z)<1.35){
          e.chargeHit=true;hurtPlayer(e,ccfg.chargeDmg);
        }
        if(e.timer<=0||Math.hypot(e.x-cpx,e.z-cpz)<csp*dt*.22){
          e.chargeCool=ccfg.chargeCool;e.state="recover";e.timer=ccfg.recoverDur;
        }
      },
      recover:function(e,dt,t,ctx){
        e.timer-=dt;
        ctx.body.position.y=Math.abs(Math.sin(t*14))*.05;
        if(e.timer<=0){ctx.body.position.y=0;e.state="walk";pickDestination(e);}
      }
    }
  },
  shield:{
    name:"凛盾队长",isElite:true,unlockTime:40,
    weights:[[75,.15],[135,.15],[Infinity,.15]],
    hp:3,shield:2,score:400,hitScore:25,scale:1.32,
    speedMul:.94,color:"#cbb6ff",ringColor:0xa78bfa,
    shieldRegen:11,summonCool:10,ballDmg:18,coolMul:1.1,
    decorKey:"shield",sfxHit:"elite",
    init:function(e,cfg){
      e.shieldCool=0;
      e.summonCool=cfg.summonCool?rand(6,cfg.summonCool):0;
    },
    update:function(e,dt,t,ctx){
      if(ctx.ed)ctx.ed.shieldDome.rotation.y+=dt*.9;
      if(e.state==="pop"||e.state==="hit"||e.state==="down"||e.state==="gone")return;
      if(e.shieldHp===0&&e.shieldCool>0){
        e.shieldCool-=dt;
        if(e.shieldCool<=0&&e.state!=="hit"&&e.state!=="down"){
          e.shieldHp=e.shieldMax;updateEliteHpBar(e);
          popup(e.x,2.5,e.z,"护盾重铸","#cbb6ff");
        }
      }
      if(state==="playing"&&e.stun<=0&&e.summonCool>0&&(e.state==="walk"||e.state==="idle")){
        e.summonCool-=dt;
        if(e.summonCool<=0){
          if(summonMinionFrom(e,1)>0)popup(e.x,2.5,e.z,"召唤增援!","#cbb6ff");
          e.summonCool=e.cfg.summonCool;
        }
      }
    },
    updateDecor:function(e,ed){
      if(ed.shieldDome)ed.shieldDome.visible=(e.shieldHp>0);
    }
  },
  dodger:{
    name:"幻影雪手",isElite:true,unlockTime:55,
    weights:[[75,.15],[135,.18],[Infinity,.20]],
    hp:3,shield:0,score:350,hitScore:25,scale:1.18,
    speedMul:1.15,color:"#8affd1",ringColor:0x2ee6a8,
    ballDmg:18,coolMul:1.1,
    decorKey:"dodger",sfxHit:"elite",
    init:function(e){
      e.dodgeCool=0;
    },
    update:function(e,dt){
      if(e.dodgeCool>0)e.dodgeCool-=dt;
      if(state!=="playing"||e.dodgeCool>0||e.stun>0)return;
      if(e.state!=="walk"&&e.state!=="idle"&&e.state!=="windup")return;
      /* 扫描朝自己飞来的玩家雪球，预计擦身而过时侧闪 */
      for(var i=0;i<playerBalls.length;i++){
        var b=playerBalls[i];
        if(!b.active)continue;
        var sp2=b.vx*b.vx+b.vz*b.vz;
        if(sp2<1)continue;
        var rx=e.x-b.x,rz=e.z-b.z;
        var tHit=(rx*b.vx+rz*b.vz)/sp2; /* 到达最近点的秒数 */
        if(tHit<.15||tHit>.55)continue;
        var miss=Math.hypot(e.x-(b.x+b.vx*tHit),e.z-(b.z+b.vz*tHit));
        if(miss>1.2)continue;
        var by=b.y+b.vy*tHit-.5*GRAV_PLAYER*tHit*tHit;
        if(by<-.5||by>3)continue; /* 球会从头顶飞过或已落地，不躲 */
        var sp=Math.sqrt(sp2);
        var px=-b.vz/sp,pz=b.vx/sp; /* 垂直于球飞行方向 */
        var dPlus=Math.hypot(e.x+px*2-player.x,e.z+pz*2-player.z);
        var dMinus=Math.hypot(e.x-px*2-player.x,e.z-pz*2-player.z);
        var sgn=dPlus>=dMinus?1:-1; /* 朝离玩家更远的一侧闪 */
        e.kx+=px*sgn*9.5;e.kz+=pz*sgn*9.5;
        e.dodgeCool=2.5;
        burst(e.x,1.1,e.z,16,[0x8affd1,0xffffff],3,1.6);
        if(e.state==="windup"){ /* 闪避打断蓄力 */
          e.state="idle";e.timer=rand(.4,1.0);e.mark.visible=false;
          if(e.mesh.armR)e.mesh.armR.rotation.z=-.8;
        }
        break; /* 同一时刻只躲一颗 */
      }
    },
    onWindupEnd:function(e,cfg,D){
      if(state!=="playing")return false;
      enemyThrow(e,{count:3,spread:.21,dmg:cfg.ballDmg,speedMul:1.0}); /* 三发散射同时打出 */
      e.mark.visible=false;
      if(e.mesh.armR)e.mesh.armR.rotation.z=-.8;
      e.cool=rand(2.4,4.4)*D.coolScale*cfg.coolMul;
      e.state="idle";e.timer=rand(.4,1.1);
      return true;
    }
  },
  sniper:{
    name:"星盾狙手",isElite:true,unlockTime:85,
    weights:[[75,0],[135,.12],[Infinity,.18]],
    hp:3,shield:1,score:450,hitScore:25,scale:1.22,
    speedMul:1.0,color:"#ffd166",ringColor:0xffb703,
    ballDmg:18,coolMul:1.6,atkRange:30,atkMin:10,windupDur:1.0,
    keepDist:[18,34],grantPeriod:7,grantRange:16,
    decorKey:"sniper",sfxHit:"elite",
    init:function(e){
      e.grantCool=rand(3,5);
    },
    update:function(e,dt,t,ctx){
      if(ctx.ed)ctx.ed.shieldDome.rotation.y+=dt*.9;
      if(state!=="playing"||e.stun>0||e.state==="pop"||e.state==="hit"||e.state==="down"||e.state==="gone")return;
      e.grantCool-=dt;
      if(e.grantCool>0)return;
      e.grantCool=e.cfg.grantPeriod;
      /* 给附近同伴加护盾：优先没护盾的，至多 3 个 */
      var cands=[];
      for(var i=0;i<enemies.length;i++){
        var a=enemies[i];
        if(a===e||a.state==="gone"||a.state==="down"||a.state==="hit")continue;
        if((a.shieldHp||0)>=2)continue;
        var d=Math.hypot(a.x-e.x,a.z-e.z);
        if(d<=e.cfg.grantRange)cands.push({a:a,d:d,shield:a.shieldHp||0});
      }
      cands.sort(function(p,q){return p.shield-q.shield||p.d-q.d;});
      var n=Math.min(3,cands.length);
      for(var j=0;j<n;j++){
        var al=cands[j].a;
        al.shieldHp=Math.min((al.shieldHp||0)+1,2);
        if(al.shieldMax<al.shieldHp)al.shieldMax=al.shieldHp;
        updateShieldDome(al);updateEliteHpBar(al);
        burst(al.x,1.4,al.z,12,[0xffd166,0xffffff],2.4,1.5);
        popup(al.x,2.45,al.z,"护盾+1","#ffd166");
      }
      if(n>0)burst(e.x,1.6,e.z,14,[0xffd166,0xffffff],2.6,1.6);
    },
    onWindupEnd:function(e,cfg,D){
      if(state!=="playing")return false;
      enemyThrow(e,{dmg:cfg.ballDmg,speedMul:1.7,jitter:.12}); /* 狙击球：快且准 */
      e.mark.visible=false;
      if(e.mesh.armR)e.mesh.armR.rotation.z=-.8;
      e.cool=rand(2.4,4.4)*D.coolScale*cfg.coolMul;
      e.state="idle";e.timer=rand(.4,1.1);
      return true;
    },
    updateDecor:function(e,ed){
      if(ed.shieldDome)ed.shieldDome.visible=(e.shieldHp>0);
    }
  }
};
function getEnemyCfg(kind){
  return ENEMY_KINDS[kind]||ENEMY_KINDS.normal;
}
function initEnemyRuntime(e,kind){
  var cfg=getEnemyCfg(kind);
  e.kind=ENEMY_KINDS[kind]?kind:"normal";
  e.cfg=cfg;
  e.eliteType=cfg.isElite?e.kind:null; /* 兼容别名 */
  e.hp=cfg.hp;e.maxHp=cfg.hp;
  e.shieldHp=cfg.shield||0;e.shieldMax=cfg.shield||0;
  e.shieldCool=0;e.summonCool=0;
  e.burstLeft=0;e.burstT=0;
  e.chargeDx=0;e.chargeDz=0;e.chargeHit=false;e.chargeCool=0;
  e.dodgeCool=0;e.grantCool=0;
  e.hitFlash=0;e.scale=cfg.scale||1;
  if(cfg.init)cfg.init(e,cfg);
}

/* Boss 公共节奏（两种 Boss 共用） */
var BOSS_CFG={
  firstTime:135,       /* 首次出现秒数 (120-150s) */
  firstKills:22,       /* 首次提前触发击倒数 */
  baseInterval:150,    /* 后续间隔基数 */
  intervalStep:12,     /* 每次击败缩短秒数 */
  minInterval:95,      /* 间隔下限 */
  killStep:20          /* 后续击倒触发增量 */
};
/* Boss 种类注册表：第 1/3/5…只霜冕巨雪人（近身压迫），第 2/4/6…只极光雪后（远程机动） */
var BOSS_KINDS={
  frostcrown:{
    name:"霜冕巨雪人",
    baseHp:22,hpPerTier:4,maxHpCap:46,
    baseScore:2200,scorePerTier:400,hitScore:15,
    baseSpeed:3.1,speedPerTier:.25,maxSpeed:4.8,
    baseScale:2.35,rageScale:2.55,rageRatio:.5,dropCount:3,
    hitRadius:1.45,hitMaxY:4.5,rageHitRadius:1.58,rageHitMaxY:4.9,
    ringColor:0x4cc9f0,rageRingColor:0xff4d6d
  },
  aurora:{
    name:"极光雪后",
    baseHp:20,hpPerTier:4,maxHpCap:44,
    baseScore:2400,scorePerTier:400,hitScore:15,
    baseSpeed:3.6,speedPerTier:.25,maxSpeed:5.0,
    baseScale:2.05,rageScale:2.25,rageRatio:.5,dropCount:3,
    hitRadius:1.25,hitMaxY:4.2,rageHitRadius:1.37,rageHitMaxY:4.6,
    ringColor:0x2ee6a8,rageRingColor:0xb26bff
  }

  ruler:{name:"霜尺测绘师「刻线官」",tag:"平行刻线 · 折线织格",baseHp:22,hpPerTier:4,maxHpCap:46,baseScore:2300,scorePerTier:400,hitScore:15,baseSpeed:3.25,speedPerTier:.22,maxSpeed:4.6,baseScale:2.15,rageScale:2.32,rageRatio:.5,dropCount:3,hitRadius:1.34,hitMaxY:4.35,rageHitRadius:1.46,rageHitMaxY:4.7,keepDist:[13,19],ringColor:0x75e5ff,rageRingColor:0xff4d6d},
  frostspin:{name:"回雪舞姬「霜旋」",tag:"错拍旋弧 · 双臂绞星",baseHp:20,hpPerTier:4,maxHpCap:44,baseScore:2400,scorePerTier:400,hitScore:15,baseSpeed:3.65,speedPerTier:.22,maxSpeed:4.9,baseScale:2.05,rageScale:2.22,rageRatio:.5,dropCount:3,hitRadius:1.25,hitMaxY:4.2,rageHitRadius:1.36,rageHitMaxY:4.55,keepDist:[19,26],ringColor:0x65e8c5,rageRingColor:0xb58cff},
  fallingstar:{name:"雪幕巡礼者「落星钟」",tag:"垂直落星 · 冰晶阵",baseHp:21,hpPerTier:4,maxHpCap:45,baseScore:2350,scorePerTier:400,hitScore:15,baseSpeed:2.9,speedPerTier:.18,maxSpeed:4.3,baseScale:2.2,rageScale:2.38,rageRatio:.5,dropCount:3,hitRadius:1.33,hitMaxY:4.35,rageHitRadius:1.45,rageHitMaxY:4.7,keepDist:[22,30],ringColor:0xffd166,rageRingColor:0x9be7ff}
};
function bossKindForTier(tier){var seq=["frostcrown","aurora","ruler","frostspin","fallingstar"];return seq[(tier-1)%seq.length];}

var bossTier=0,bossDefeated=0;
var nextBossTime=BOSS_CFG.firstTime,nextBossKills=BOSS_CFG.firstKills;
var bossWarned=false;
var boss=null;
var bossHud=null;


