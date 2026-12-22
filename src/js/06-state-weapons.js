/* ================= game state ================= */
var state="title"; /* title | countdown | playing | paused | over */
var score=0,elapsed=0,life=100,armor=0,ammo=50;
var hits=0,shots=0,combo=0,bestCombo=0,comboTimer=0,hurtCount=0;
var byType={enemy:0,snowman:0,gift:0,soda:0,elite:0,boss:0};
var bestScore=0,bestTime=0; /* 本场最佳分/最佳存活秒 */
var pausedFrom="playing";
var ENEMY_POOL=14;
var player={x:0,z:34,vx:0,vz:0,yaw:0,bob:0}; /* 出生点(0,19)->(0,34): 离中心远, 离南界(55)还有21m余量 */
var throwCool=0,craftTimer=0,countT=0,lastCount=4;
var fx={icehand:0,slow:0,soda:0};
var splatT=0,flashT=0,shakeT=0,throwAnimT=0,toastTimer=null;
var pickupTimer=2,sodaTimer=0,aimTarget=null;
var GRAV=7; /* 敌方重力: 敌人球速减半后弧线适配值, 保持不变(好躲) */
var GRAV_PLAYER=12; /* 玩家重力: 配合球速39, 抛物线/辅助解算都用它 */
var PLAYER_BALL_SPEED=39; /* 玩家球速39+默认竖直4.0: 最高点2.09m不飞过头顶, 射程约35m; 敌人球速不变 */
var PLAYER_BALL_POOL_SIZE=48;

/* === 雪人/礼物碰撞判定参数（已与原 updateBalls 字面量对齐） === */
var SNOWMAN_HIT_R=.82,SNOWMAN_HIT_MIN_Y=.15,SNOWMAN_HIT_MAX_Y=2.25;
var GIFT_HIT_R=.85,GIFT_HIT_MIN_Y=.1,GIFT_HIT_MAX_Y=1.9;

/* === 限时武器配置 === */
var BASE_THROW_COOL=.35;
var CRAFT_INTERVAL=.65; /* 自动搓雪球间隔(秒) */
var WEAPON_MIN_COOL=.1;
var WEAPON_TYPES=["scatter","frost","blast","pierce","homing","split"];

var WEAPON_INFO={
  scatter:{
    name:"散射三连发",
    shortName:"散射",
    dur:25,
    ammoCost:2,
    coolMul:1.2857,    /* 冷却 0.45 秒 */
    coolMin:.1,
    dmg:1,
    spread:.166,      /* 约 9.5 度（弧度），10m 处单侧偏移约 1.65m */
    ballScale:.92,
    trailInterval:.07,
    burstColors:[0xffd24a,0xfff2b2,0x274060],
    updateBallVisual:function(b,dt){
      if(b.decorSpin)b.decorSpin.rotation.y+=(dt||0)*6; /* 三颗小金球绕主球转 */
    },
    calcShot:function(info,ammoLeft){
      return {fireCount:3,ammoCost:2}; /* 弹药不足在 throwBall 拦截, 不再少发 */
    },
    fire:function(ctx){
      /* 中心球为主球（isSub=false），侧球绕 Y 轴偏转 ±9.5° 且 isSub=true */
      spawnPlayerBall(ctx.sx,ctx.sy,ctx.sz,ctx.baseVx+ctx.pvX,ctx.baseVy,ctx.baseVz+ctx.pvZ,"scatter",false);
      if(ctx.fireCount===2){
        var rOne=rotateXZ(ctx.baseVx,ctx.baseVz,ctx.info.spread*scatterFlip);
        scatterFlip=-scatterFlip;
        spawnPlayerBall(ctx.sx,ctx.sy,ctx.sz,rOne.x+ctx.pvX,ctx.baseVy,rOne.z+ctx.pvZ,"scatter",true);
      }else if(ctx.fireCount>=3){
        var rL=rotateXZ(ctx.baseVx,ctx.baseVz,-ctx.info.spread);
        var rR=rotateXZ(ctx.baseVx,ctx.baseVz,ctx.info.spread);
        spawnPlayerBall(ctx.sx,ctx.sy,ctx.sz,rL.x+ctx.pvX,ctx.baseVy,rL.z+ctx.pvZ,"scatter",true);
        spawnPlayerBall(ctx.sx,ctx.sy,ctx.sz,rR.x+ctx.pvX,ctx.baseVy,rR.z+ctx.pvZ,"scatter",true);
      }
    }
  },
  frost:{ /* 键名保留 frost，显示为眩晕雪球：眩晕爆炸半径7.2m无伤害，直击1点，范围内普通/精英眩晕0.5秒、Boss 0.25秒 */
    name:"眩晕雪球",
    shortName:"眩晕",
    dur:25,
    ammoCost:2,
    coolMul:1,         /* 冷却 0.35 秒 */
    coolMin:.1,
    dmg:1,
    ballScale:1.14,
    trailInterval:.075,
    burstColors:[0x9ce7ff,0xe8faff,0x3ba8d9],
    radius:7.2,        /* 眩晕爆炸半径, 与爆炸武器同 */
    stunEnemy:.5,
    stunBoss:.25,
    onHit:function(b,target,targetKind,hitPos,meta){
      stunExplode(b,hitPos.x,hitPos.z,target);
      return true;
    },
    onMiss:function(b,hitPos){
      stunExplode(b,hitPos.x,hitPos.z,null);
    }
  },
  blast:{
    name:"爆炸雪球",
    shortName:"爆炸",
    dur:25,
    ammoCost:3,
    coolMul:1.4286,    /* 冷却 0.5 秒 */
    coolMin:.1,
    dmg:1,            /* 直击 1 点；溅射 2 点且不与直击叠加 */
    bossDmgOverride:1,
    splashDmg:2,
    radius:7.2,
    knockDirect:5.5,
    knockSplashBase:2.5,
    knockSplashMax:7.5,
    eliteKnockMul:.55,
    ballScale:1.32,
    trailInterval:.055,
    burstColors:[0xff6b2e,0xffd059,0xffffff],
    calcShot:function(info,ammoLeft){
      return {fireCount:1,ammoCost:info.ammoCost};
    },
    onHit:function(b,target,targetKind,hitPos){
      explodeBall(b,hitPos.x,hitPos.z,target);
      return true;
    },
    onMiss:function(b,hitPos){
      explodeBall(b,hitPos.x,hitPos.z,null);
    }
  },
  pierce:{
    name:"穿透雪球",
    shortName:"穿透",
    dur:25,
    ammoCost:1,
    coolMul:1.1429,    /* 冷却 0.4 秒 */
    coolMin:.1,
    dmg:1,
    bossDmgOverride:1,
    ballScale:1.0,
    stretchX:.78,
    stretchY:.78,
    stretchZ:1.85,
    gravityMul:0,     /* 直线飞行，不受重力 */
    pierceObstacles:true, /* 连建筑雪堡一起穿 */
    range:30,         /* 飞满 30 米消失 */
    trailInterval:.075,
    burstColors:[0xc66cff,0xf1caff,0x67e8c8],
    applyBallVisual:function(b,info,sx,sy,sz,vx,vy,vz){
      b.mesh.scale.set(info.stretchX,info.stretchY,info.stretchZ);
      b.mesh.lookAt(sx+vx,sy+vy,sz+vz);
    },
    updateBallVisual:function(b,dt){
      b.mesh.lookAt(b.x+b.vx,b.y+b.vy,b.z+b.vz);
      if(b.decorSpin)b.decorSpin.rotation.z+=(dt||0)*7; /* 薄荷光环绕球身转 */
    },
    canHit:function(b,target){
      return b.hitList.indexOf(target)===-1;
    },
    onHit:function(b,target,targetKind,hitPos){
      b.hitList.push(target);
      var pMap={enemy:[8,2.0,1.2],boss:[10,2.2,1.3],clone:[10,2.2,1.3],snowman:[7,1.8,1.0],gift:[8,1.9,1.1]};
      var p=pMap[targetKind]||[8,2.0,1.2];
      burst(hitPos.x,hitPos.y,hitPos.z,p[0],this.burstColors,p[1],p[2]);
      return false; /* 贯穿后续目标，不销毁 */
    }
  },
  homing:{
    name:"追踪雪球",
    shortName:"追踪",
    dur:25,
    ammoCost:2,
    coolMul:1.2857,    /* 冷却 0.45 秒 */
    coolMin:.1,
    dmg:1,
    ballScale:1.05,
    gravityMul:.25,
    homing:true,
    range:50,         /* 飞行满 50 米消失 */
    trailInterval:.05,
    burstColors:[0xff8fc7,0xffe3f2,0xffd166],
    calcShot:function(info,ammoLeft){
      return {fireCount:1,ammoCost:info.ammoCost};
    },
    canHit:function(b,target){
      return b.hitList.indexOf(target)===-1; /* 击杀续飞后不重复打同一目标 */
    },
    onHit:function(b,target,targetKind,hitPos){
      /* 击杀才续飞: 敌人被打倒(state hit)/Boss down/分身碎/雪人礼物 down; 未击杀(精英/Boss/盾吸收)消失 */
      var killed=false;
      if(targetKind==="enemy")killed=(target.state==="hit"||target.state==="down");
      else if(targetKind==="boss")killed=(boss.hp<=0||boss.state==="down");
      else if(targetKind==="clone")killed=(target.hp<=0);
      else if(targetKind==="snowman"||targetKind==="gift")killed=(target.state==="down");
      if(!killed)return true;
      b.hitList.push(target);
      b.target=null; /* 继续飞行, steerHomingBall 重新索敌或直飞 */
      burst(hitPos.x,hitPos.y,hitPos.z,10,this.burstColors,2.2,1.4);
      return false;
    },
    updateBallVisual:function(b,dt){
      b.mesh.lookAt(b.x+b.vx,b.y+b.vy,b.z+b.vz);
      if(b.decorSpin)b.decorSpin.rotation.z+=(dt||0)*9; /* 粉色光环绕球旋转 */
    }
  },
  split:{
    name:"分裂雪球",
    shortName:"分裂",
    dur:25,
    ammoCost:3,
    coolMul:1.4286,    /* 冷却 0.5 秒 */
    coolMin:.1,
    dmg:2,            /* 直接命中 2 点; 分裂子球 1 点(生成时改写) */
    ballScale:1.2,
    trailInterval:.06,
    burstColors:[0x6fe07a,0xeaffea,0xffd166],
    calcShot:function(info,ammoLeft){
      return {fireCount:1,ammoCost:info.ammoCost};
    },
    updateBallVisual:function(b,dt){
      b.mesh.lookAt(b.x+b.vx,b.y+b.vy,b.z+b.vz);
      if(b.decorSpin)b.decorSpin.rotation.z+=(dt||0)*8; /* 三颗小绿球绕主球公转 */
    },
    canHit:function(b,target){
      return b.hitList.indexOf(target)===-1; /* 子球不回头打主目标 */
    },
    onHit:function(b,target,targetKind,hitPos){
      /* 砸中敌人或 Boss 时分裂，子球追附近敌人且不回头打主目标；子球 noSplit 不再分裂 */
      if((targetKind==="enemy"||targetKind==="boss"||targetKind==="clone")&&!b.noSplit){
        var cands=[];
        for(var i=0;i<enemies.length;i++){
          var e=enemies[i];
          if(e===target||e.state==="gone"||e.state==="down"||e.state==="hit")continue;
          var d=Math.hypot(e.x-hitPos.x,e.z-hitPos.z);
          if(d<=18)cands.push({e:e,d:d});
        }
        if(auroraClones)for(i=0;i<auroraClones.length;i++){
          var cl=auroraClones[i];
          if(cl===target||cl.hp<=0)continue;
          var cd=Math.hypot(cl.x-hitPos.x,cl.z-hitPos.z);
          if(cd<=18)cands.push({e:cl,d:cd});
        }
        if(target!==boss&&isBossTargetable()){
          var bd=Math.hypot(boss.x-hitPos.x,boss.z-hitPos.z);
          if(bd<=18)cands.push({e:boss,d:bd});
        }
        cands.sort(function(a,b2){return a.d-b2.d;});
        var n=Math.min(3,cands.length);
        if(n>0){
          burst(hitPos.x,hitPos.y,hitPos.z,18,this.burstColors,3.2,2.0);
          sfx.power();
          for(var k=0;k<n;k++){
            var t=cands[k].e,dd=Math.max(.5,cands[k].d),T=dd/26;
            var nb=spawnPlayerBall(hitPos.x,Math.max(hitPos.y,1.0),hitPos.z,
              (t.x-hitPos.x)/T,
              (1.1-Math.max(hitPos.y,1.0)+.5*GRAV_PLAYER*T*T)/T,
              (t.z-hitPos.z)/T,"split",true);
            if(nb){nb.noSplit=true;nb.dmg=1;nb.hitList.push(target);}
          }
        }
      }
      return true;
    }
  }
};

/* === 武器运行时状态 === */
var weapon={type:null,time:0};
var scatterFlip=1; /* 剩2发时左右侧球交替偏转 */

/* === 武器雪球专属材质（避免改动原 MAT.snowPlain 共享材质） === */
var weaponBallMats=null; /* 延迟到 init() 里初始化, THREE 加载失败时不先抛错 */
function initWeaponBallMats(){
  if(weaponBallMats)return;
  weaponBallMats={
    scatter:lam(0xffd24a,{emissive:0x6e4700,emissiveIntensity:.38}),
    frost:lam(0xa8e6ff,{emissive:0x1c4a66,emissiveIntensity:.35,transparent:true,opacity:.9}),
    blast:lam(0xff5e2b,{emissive:0x8a1f00,emissiveIntensity:.45}),
    pierce:lam(0xc66cff,{emissive:0x4c1080,emissiveIntensity:.45}),
    homing:lam(0xff8fc7,{emissive:0x7a1c4d,emissiveIntensity:.45}),
    split:lam(0x6fe07a,{emissive:0x1e6b2a,emissiveIntensity:.45})
  };
}

var enemies=[],snowmen=[],gifts=[],pickups=[];
var playerBalls=[],enemyBalls=[];
var particles=null,particleData=[];
var exclaimTex=null;
