/* ================= pickup registry ================= */
var PICKUP_DEFS={
  snowpile:{
    name:"雪球堆",desc:"雪球 +10",sfx:"pickup",
    apply:function(){ammo=Math.min(200,ammo+10);},
    build:function(body){
      ball3(.42,MAT.snowPlain,-.25,.3,0,body);ball3(.36,MAT.snowPlain,.28,.26,.12,body);
      ball3(.3,MAT.snowPlain,0,.62,-.05,body);
    }
  },
  ammo:{
    name:"弹药箱",desc:"雪球 +40",sfx:"pickup",
    apply:function(){ammo=Math.min(200,ammo+40);},
    build:function(body){
      box(.95,.62,.95,MAT.wood,0,.42,0,body);
      ball3(.24,MAT.snowPlain,-.22,.85,0,body);ball3(.24,MAT.snowPlain,.24,.85,.1,body);
      ball3(.22,MAT.snowPlain,0,1.08,-.08,body);
    }
  },
  cocoa:{
    name:"热可可",desc:"生命 +25",sfx:"pickup",
    apply:function(){life=Math.min(100,life+25);},
    build:function(body){
      cyl(.34,.28,.55,lam(0xe83e5f),0,.42,0,body,16);
      cyl(.3,.3,.07,lam(0x5b3a2a),0,.71,0,body,16);
      ball3(.13,lam(0xffffff),-.1,.78,0,body,1,.6,1);
      var handle=new THREE.Mesh(new THREE.TorusGeometry(.2,.055,8,16,Math.PI),lam(0xe83e5f));
      handle.position.set(.36,.45,0);handle.rotation.z=-Math.PI/2;body.add(handle);
      ball3(.09,MAT.pink,0,.42,.33,body,1.2,.8,.4);
    }
  },
  medkit:{
    name:"医疗包",desc:"生命回满",sfx:"pickup",
    apply:function(){life=100;},
    build:function(body){
      box(.95,.62,.4,lam(0xffffff),0,.45,0,body);
      box(.5,.17,.05,MAT.rose,0,.45,.22,body);
      box(.17,.5,.05,MAT.rose,0,.45,.22,body);
      var grip=new THREE.Mesh(new THREE.TorusGeometry(.24,.05,8,16,Math.PI),MAT.navy);
      grip.position.y=.78;body.add(grip);
    }
  },
  armor:{
    name:"冰护甲",desc:"护甲 +50",sfx:"power",
    apply:function(){armor=Math.min(100,armor+50);},
    build:function(body){
      var shield=starMesh(.52,.24,.16,MAT.ice);shield.position.y=.72;body.add(shield);
      var rim=new THREE.Mesh(new THREE.TorusGeometry(.58,.06,8,28),MAT.ice);
      rim.position.y=.72;body.add(rim);
      ball3(.16,lam(0xffffff),0,.72,.14,body);
    }
  },
  icehand:{
    name:"冰手",desc:"25 秒投掷加速",sfx:"power",
    apply:function(){fx.icehand=25;},
    build:function(body){
      ball3(.34,MAT.ice,0,.55,0,body,1,1.15,.8);
      [-.24,-.08,.08,.24].forEach(function(x,i){
        var f=cyl(.07,.085,.42-(i%2)*.08,MAT.ice,x,1.02,0,body,8);
        f.rotation.z=x*.5;
      });
      var thumb=cyl(.07,.085,.34,MAT.ice,.42,.62,.08,body,8);thumb.rotation.z=-.8;
    }
  },
  slow:{
    name:"慢动作",desc:"15 秒世界半速，你不受影响",sfx:"power",
    apply:function(){fx.slow=15;},
    build:function(body){
      cyl(.5,.5,.14,lam(0xc9b8ff,{emissive:0x3a2a6e}),0,.72,0,body,24)
        .rotation.x=Math.PI/2;
      cyl(.42,.42,.16,lam(0xffffff),0,.72,.01,body,24).rotation.x=Math.PI/2;
      box(.06,.34,.04,MAT.navy,0,.86,.12,body);
      var h2=box(.06,.26,.04,MAT.rose,.1,.72,.12,body);h2.rotation.z=-1.2;
      ball3(.07,MAT.gold,0,.72,.14,body);
    }
  },
  blizzard:{
    name:"暴风雪",desc:"击退周围敌人并造成1点伤害",sfx:"blizzard",
    apply:function(){doBlizzard();},
    build:function(body){
      var flake=starMesh(.58,.2,.14,lam(0xa8e6ff,{emissive:0x1c4a66}));
      flake.position.y=.78;body.add(flake);
      var flake2=starMesh(.4,.14,.12,lam(0xffffff,{emissive:0x3550a8}));
      flake2.position.y=.78;flake2.rotation.z=Math.PI/5;body.add(flake2);
      ball3(.15,MAT.snowPlain,0,.78,.12,body);
    }
  },
  soda:{
    name:"星星汽水",desc:"10 秒内击杀回 5 生命+5 护甲",sfx:"power",
    apply:function(p){
      fx.soda=10;sodaTimer=15;byType.soda++;
      popup(p.x,2,p.z,"击杀回血!","#ffd166");
    },
    build:function(body){
      cyl(.3,.34,.95,lam(0xe83e5f,{emissive:0x4a0a18}),0,.58,0,body,16);
      cyl(.13,.28,.34,lam(0xe83e5f),0,1.2,0,body,14);
      cyl(.15,.15,.12,MAT.gold,0,1.42,0,body,14);
      cyl(.345,.345,.42,lam(0xfff3c9),0,.58,0,body,16);
      var st=starMesh(.2,.09,.06,MAT.gold);st.position.set(0,.58,.36);body.add(st);
      ball3(.09,MAT.snowPlain,-.18,1.05,.24,body);ball3(.07,MAT.snowPlain,.2,.92,.26,body);
    }
  },
  scatter:{
    name:"散射三连发",desc:"25秒 · 三发扇形齐射，侧球不破连击",sfx:"power",
    apply:function(p,def){return applyWeaponPickup(p,def);},
    build:function(b){
      /* 散射: 扇面展开的三颗金球 + 三道放射轨迹线, 像扇形齐射的瞬间 */
      box(.7,.1,.4,MAT.navy,0,.28,0,b);
      var angs=[-.62,0,.62];
      for(var i=0;i<3;i++){
        var a=angs[i],px=Math.sin(a)*.42,pz=-Math.cos(a)*.30+.18;
        var ray=cyl(.022,.022,.5,MAT.gold,px*.55,.42,pz*.55+.02,b,6);
        ray.rotation.x=Math.PI/2-.5;ray.rotation.y=-a;
        ball3(.17,weaponBallMats.scatter,px,.62,pz,b,1,1,1);
      }
      ball3(.13,MAT.white,0,.38,.28,b,1,1,1);
    }
  },
  frost:{
    name:"眩晕雪球",desc:"25秒 · 耗弹2 · 眩晕爆炸范围眩晕0.5秒",sfx:"power",
    apply:function(p,def){return applyWeaponPickup(p,def);},
    build:function(b){
      /* 白色圆台 + 三根错落冰晶棱柱 + 顶部冰星 */
      cyl(.26,.34,.12,MAT.white,0,.24,0,b,8);
      var c0=cyl(0,.15,.68,MAT.ice,0,.60,0,b,6);
      c0.rotation.y=.25;
      var c1=cyl(0,.11,.46,MAT.ice,-.19,.48,.05,b,6);
      c1.rotation.z=.32;
      var c2=cyl(0,.11,.44,MAT.ice,.19,.46,-.04,b,6);
      c2.rotation.z=-.30;
      var st=starMesh(.18,.08,.05,MAT.white);
      st.position.set(0,.98,0);
      b.add(st);
    }
  },
  blast:{
    name:"爆炸雪球",desc:"25秒 · 耗弹3 · 范围爆破溅射2点带击退",sfx:"power",
    apply:function(p,def){return applyWeaponPickup(p,def);},
    build:function(b){
      /* 深蓝炸弹球 + 橙红腰带 + 斜插引信 + 闪烁金星火花 */
      var mBlast=weaponBallMats.blast;
      ball3(.29,MAT.navy,0,.52,0,b,1,1,1);
      cyl(.30,.30,.12,mBlast,0,.52,0,b,12);
      var fuse=cyl(.04,.05,.24,lam(0x3a2a1e),.10,.80,0,b,6);
      fuse.rotation.z=-.48;
      var st=starMesh(.18,.07,.05,mBlast);
      st.position.set(.21,.95,0);
      b.add(st);
      ball3(.07,MAT.gold,.21,.95,0,b,1,1,1);
    }
  },
  pierce:{
    name:"穿透雪球",desc:"25秒 · 直线贯穿队列敌人，每目标一次",sfx:"power",
    apply:function(p,def){return applyWeaponPickup(p,def);},
    build:function(b){
      /* 斜置紫晶长矛 + 尖锥矛头 + 薄荷绿护环 + 尾翼 */
      var mPierce=weaponBallMats.pierce;
      var spear=new THREE.Group();
      spear.position.set(0,.60,0);
      spear.rotation.z=-.55;
      spear.rotation.y=.25;
      cyl(.065,.065,.66,mPierce,0,-.06,0,spear,8);
      cyl(0,.145,.34,mPierce,0,.44,0,spear,6);
      cyl(.17,.17,.06,MAT.mint,0,.22,0,spear,8);
      cyl(.11,.02,.20,MAT.white,0,-.46,0,spear,6);
      b.add(spear);
      var st=starMesh(.14,.06,.04,mPierce);
      st.position.set(0,.96,0);
      b.add(st);
    }
  },
  homing:{
    name:"追踪雪球",desc:"25秒 · 耗弹2 · 自动追踪，击杀续飞",sfx:"power",
    apply:function(p,def){return applyWeaponPickup(p,def);},
    build:function(b){
      /* 底座 + 金星 + 粉色光环绕星 + 粉球点缀 */
      box(.6,.12,.6,MAT.navy,0,.30,0,b);
      var st=starMesh(.3,.14,.1,MAT.gold);
      st.position.set(0,.72,0);
      b.add(st);
      var ring=new THREE.Mesh(new THREE.TorusGeometry(.44,.045,8,28),weaponBallMats.homing);
      ring.position.set(0,.72,0);ring.rotation.x=Math.PI/2.6;
      b.add(ring);
      ball3(.13,weaponBallMats.homing,-.3,.5,.18,b);
      ball3(.1,MAT.white,.32,.55,-.1,b);
    }
  },
  split:{
    name:"分裂雪球",desc:"25秒 · 耗弹3 · 直击2点，命中分裂追击",sfx:"power",
    apply:function(p,def){return applyWeaponPickup(p,def);},
    build:function(b){
      /* 分裂: 大球裂成两半向两侧分开, 中间露出绿色星核, 小球向上迸出 */
      cyl(.34,.42,.12,MAT.navy,0,.28,0,b,10);
      var left=ball3(.3,weaponBallMats.split,-.24,.66,0,b,.72,1,1);
      left.rotation.z=.5;
      var right=ball3(.3,MAT.white,.24,.66,0,b,.72,1,1);
      right.rotation.z=-.5;
      var core=starMesh(.2,.09,.07,weaponBallMats.split);
      core.position.set(0,.7,0);b.add(core);
      ball3(.11,weaponBallMats.split,-.3,1.02,.08,b,1,1,1);
      ball3(.09,MAT.white,.05,1.14,-.06,b,1,1,1);
      ball3(.11,weaponBallMats.split,.34,1.0,.1,b,1,1,1);
    }
  }
};
function pickupMesh(type){
  var g=new THREE.Group(),body=new THREE.Group();g.add(body);
  var ring=new THREE.Mesh(new THREE.TorusGeometry(.62,.05,8,26),
    lam(0xffd166,{emissive:0x8a5a00,transparent:true,opacity:.9}));
  ring.rotation.x=Math.PI/2;ring.position.y=.06;g.add(ring);
  var def=PICKUP_DEFS[type];
  if(def&&def.build)def.build(body);
  body.position.y=.18;
  return {group:g,body:body,ring:ring};
}

