/* ================= characters ================= */
function limb(r,len,mat){
  var pivot=new THREE.Group();
  var m=cyl(r*.82,r,len,mat,0,-len/2,0,pivot,10);
  m.castShadow=true;
  return pivot;
}
function buildBaikehua(){
  var g=new THREE.Group();g.position.set(0,0,9.6);g.rotation.y=0;g.scale.set(.94,.94,.94);
  var body=new THREE.Group();g.add(body);
  /* layered purple skirt */
  cone(.78,.85,lam(0x8a7fd8),0,.78,0,body,20);
  cone(.64,.7,lam(0x7a6fd0),0,1.08,0,body,20);
  cone(.5,.55,lam(0x9a8fe0),0,1.34,0,body,20);
  /* white lace top */
  cyl(.34,.46,.72,lam(0xffffff),0,1.78,0,body,16);
  ball3(.37,lam(0xffffff),0,2.08,0,body,1,.72,1);
  /* navy bow + gold star */
  var bowL=cone(.2,.42,MAT.navy,-.24,2.02,.36,body,4);
  bowL.rotation.z=Math.PI/2.3;bowL.scale.z=.45;
  var bowR=cone(.2,.42,MAT.navy,.24,2.02,.36,body,4);
  bowR.rotation.z=-Math.PI/2.3;bowR.scale.z=.45;
  var bowStar=starMesh(.17,.075,.07,MAT.gold);bowStar.position.set(0,2.02,.46);body.add(bowStar);
  /* legs + boots */
  [-.17,.17].forEach(function(x){
    cyl(.11,.13,.62,MAT.skin,x,.32,0,body,10);
    box(.24,.2,.42,MAT.navy,x,.1,.06,body);
    ball3(.13,MAT.pink,x,.24,.12,body,1,.6,1);
  });
  /* arms: left waves, right holds the star staff */
  var armL=limb(.115,.72,lam(0xffffff));armL.position.set(-.42,2.05,0);
  armL.rotation.z=2.45;body.add(armL);
  ball3(.14,MAT.skin,0,-.76,0,armL);
  var armR=limb(.115,.72,lam(0xffffff));armR.position.set(.42,2.05,0);
  armR.rotation.z=-.85;armR.rotation.x=-.35;body.add(armR);
  ball3(.14,MAT.skin,0,-.76,0,armR);
  var staff=new THREE.Group();staff.position.set(.86,1.28,.3);staff.rotation.z=.16;body.add(staff);
  cyl(.045,.045,2.5,lam(0xc9a24a),0,.55,0,staff,8);
  var staffStar=starMesh(.42,.19,.14,MAT.gold);staffStar.position.y=1.98;staff.add(staffStar);
  ball3(.15,MAT.pink,0,1.98,.12,staff);
  ball3(.11,MAT.ice,-.3,1.68,0,staff);ball3(.11,MAT.ice,.3,1.68,0,staff);
  /* head, silver-white hair, twin buns, navy beret */
  var head=new THREE.Group();head.position.y=2.62;body.add(head);
  ball3(.52,MAT.skin,0,0,0,head,1,1.04,1);
  /* hair back + fringe */
  var hairBack=ball3(.56,MAT.hair,0,.06,-.14,head,1.02,1.22,.96);
  hairBack.position.z=-.17;
  var fringe=ball3(.54,MAT.hair,0,.4,.06,head,1.02,.5,.92);
  fringe.position.z=.08;
  [-.5,.5].forEach(function(x){
    var lock=cyl(.13,.2,1.15,MAT.hair,x,-.42,.02,head,10);
    lock.rotation.z=x>0?-.1:.1;
    ball3(.27,MAT.hair,x*1.12,.52,-.05,head);       /* twin buns */
    var tie=starMesh(.13,.06,.05,MAT.gold);
    tie.position.set(x*1.28,.62,.18);head.add(tie);
  });
  var backHair=cyl(.3,.44,1.5,MAT.hair,0,-.85,-.4,head,14);
  backHair.scale.z=.55;
  /* face */
  [-.19,.19].forEach(function(x){
    ball3(.075,lam(0x3550a8,{emissive:0x16224f}),x,.02,.48,head,.82,1.35,.5);
    ball3(.028,lam(0xffffff),x+.025,.09,.53,head);
    ball3(.1,MAT.pink,x*1.75,-.16,.44,head,1.15,.62,.4);
  });
  var mouth=new THREE.Mesh(new THREE.TorusGeometry(.075,.022,8,14,Math.PI),MAT.rose);
  mouth.position.set(0,-.17,.5);mouth.rotation.z=Math.PI;head.add(mouth);
  var beret=cyl(.58,.62,.2,MAT.navy,-.08,.52,0,head,20);
  beret.rotation.z=.14;beret.rotation.x=-.06;
  ball3(.09,MAT.gold,-.08,.66,0,head);
  var beretStar=starMesh(.15,.07,.05,MAT.gold);
  beretStar.position.set(.3,.5,.5);beretStar.rotation.x=-.25;head.add(beretStar);
  /* snow mound + sparkles at her feet */
  ball3(1.05,MAT.snowPlain,0,-.06,0,g,1.25,.24,1.25).receiveShadow=true;
  return {group:g,body:body,armL:armL,armR:armR,head:head,staffStar:staffStar};
}
function buildHand(){
  handGroup=new THREE.Group();
  handGroup.position.set(.44,-.42,-.85);
  handGroup.rotation.set(.25,-.18,.1);
  handSleeve=cone(.21,.62,lam(0xffffff),.1,-.24,.22,handGroup,14);
  handSleeve.rotation.x=1.15;
  var cuff=cyl(.17,.19,.16,MAT.navy,.02,-.1,.02,handGroup,14);
  cuff.rotation.x=1.15;
  ball3(.145,MAT.skin,0,0,-.08,handGroup);
  handBall=ball3(.185,MAT.snowPlain,0,.1,-.2,handGroup);
  handDecor=buildWeaponBallDecor(true); /* 手上雪球随武器变装, 与飞出雪球同款装饰 */
  for(var dk in handDecor){
    handDecor[dk].position.set(0,.1,-.2);
    handDecor[dk].scale.set(.92,.92,.92);
    handGroup.add(handDecor[dk]);
  }
  ball3(.07,MAT.snowPlain,-.1,.2,-.26,handGroup);
  camera.add(handGroup);
  scene.add(camera);
  handGroup.visible=false;
}
function buildSnowfall(){
  var N=reducedMotion?260:850;
  snowPos=new Float32Array(N*3);
  for(var i=0;i<N;i++){
    snowPos[i*3]=rand(-56,56);snowPos[i*3+1]=rand(0,26);snowPos[i*3+2]=rand(-56,56); /* 初始范围随新图; 之后按相机±36环绕的逻辑不变 */
  }
  var geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.BufferAttribute(snowPos,3));
  snowfall=new THREE.Points(geo,new THREE.PointsMaterial({
    color:0xffffff,size:.16,map:softDotTexture(),transparent:true,
    opacity:.88,depthWrite:false}));
  scene.add(snowfall);
}

/* ---- enemy / target builders ---- */
function enemyStarMesh(){
  var g=new THREE.Group(),body=new THREE.Group();g.add(body);
  var star=starMesh(.72,.34,.34,lam(0xffd166,{emissive:0x6e4a00}));
  star.position.y=1.12;body.add(star);
  [-.16,.16].forEach(function(x){
    ball3(.065,MAT.dark,x,1.18,.24,body,.85,1.3,.6);
    ball3(.11,MAT.pink,x*2.1,1.02,.2,body,1.1,.6,.45);
    cyl(.09,.11,.42,lam(0xe8a93d),x,.22,0,body,8);
    box(.22,.14,.34,MAT.rose,x,.07,.05,body);
  });
  var browL=box(.17,.045,.03,MAT.dark,-.16,1.36,.26,body);browL.rotation.z=-.5;
  var browR=box(.17,.045,.03,MAT.dark,.16,1.36,.26,body);browR.rotation.z=.5;
  var armL=limb(.085,.55,lam(0xe8a93d));armL.position.set(-.52,1.18,0);armL.rotation.z=.8;body.add(armL);
  ball3(.11,lam(0xffd166),0,-.58,0,armL);
  var armR=limb(.085,.55,lam(0xe8a93d));armR.position.set(.52,1.18,0);armR.rotation.z=-.8;body.add(armR);
  ball3(.11,lam(0xffd166),0,-.58,0,armR);
  var held=ball3(.17,MAT.snowPlain,0,-.72,0,armR);
  return {group:g,body:body,armL:armL,armR:armR,held:held,headY:1.75};
}
function enemyFlowerMesh(){
  var g=new THREE.Group(),body=new THREE.Group();g.add(body);
  cyl(.09,.12,.95,MAT.mint,0,.48,0,body,8);
  var leafL=ball3(.3,MAT.mint,-.34,.42,0,body,1.3,.32,.6);leafL.rotation.z=.5;
  var leafR=ball3(.3,MAT.mint,.34,.3,0,body,1.3,.32,.6);leafR.rotation.z=-.5;
  var petalMat=lam(Math.random()<.5?0xffc7dd:0xc9b8ff);
  for(var i=0;i<6;i++){
    var a=i*Math.PI/3;
    ball3(.34,petalMat,Math.cos(a)*.46,1.42+Math.sin(a)*.46,-.05,body,1,1,.55);
  }
  ball3(.42,lam(0xfff3c9),0,1.42,.05,body,1,1,.82);
  [-.14,.14].forEach(function(x){
    ball3(.06,MAT.dark,x,1.48,.4,body,.85,1.3,.6);
    ball3(.095,MAT.pink,x*2.2,1.32,.36,body,1.1,.6,.45);
  });
  var browL=box(.15,.04,.03,MAT.dark,-.14,1.65,.42,body);browL.rotation.z=-.5;
  var browR=box(.15,.04,.03,MAT.dark,.14,1.65,.42,body);browR.rotation.z=.5;
  var armL=limb(.07,.5,MAT.mint);armL.position.set(-.3,1.05,0);armL.rotation.z=.85;body.add(armL);
  ball3(.1,MAT.mint,0,-.53,0,armL);
  var armR=limb(.07,.5,MAT.mint);armR.position.set(.3,1.05,0);armR.rotation.z=-.85;body.add(armR);
  ball3(.1,MAT.mint,0,-.53,0,armR);
  var held=ball3(.17,MAT.snowPlain,0,-.66,0,armR);
  return {group:g,body:body,armL:armL,armR:armR,held:held,headY:2.15};
}
function snowmanMesh(enemy){
  var g=new THREE.Group(),body=new THREE.Group();g.add(body);
  ball3(.62,MAT.snowPlain,0,.55,0,body,1,.92,1);
  ball3(.44,MAT.snowPlain,0,1.32,0,body);
  [-.15,.15].forEach(function(x){
    ball3(.055,MAT.dark,x,1.42,.4,body);
    ball3(.095,MAT.pink,x*2.05,1.26,.36,body,1.1,.6,.45);
  });
  var nose=cone(.09,.42,MAT.carrot,0,1.32,.55,body,10);
  nose.rotation.x=Math.PI/2;
  ball3(.05,MAT.dark,0,.72,.56,body);ball3(.05,MAT.dark,0,.45,.6,body);
  var scarfMat=enemy?MAT.rose:MAT.purple;
  var scarf=new THREE.Mesh(new THREE.TorusGeometry(.4,.13,10,20),scarfMat);
  scarf.position.y=1.02;scarf.rotation.x=Math.PI/2;scarf.castShadow=true;body.add(scarf);
  box(.24,.55,.09,scarfMat,.3,.68,.42,body).rotation.z=.12;
  cyl(.3,.32,.1,MAT.navy,0,1.76,0,body,16);
  cyl(.21,.23,.34,MAT.navy2,0,1.95,0,body,16);
  var hatStar=starMesh(.11,.05,.04,MAT.gold);hatStar.position.set(0,1.95,.24);body.add(hatStar);
  if(enemy){
    var browL=box(.16,.04,.03,MAT.dark,-.15,1.56,.42,body);browL.rotation.z=-.55;
    var browR=box(.16,.04,.03,MAT.dark,.15,1.56,.42,body);browR.rotation.z=.55;
  }
  var armL=limb(.045,.78,MAT.trunk);armL.position.set(-.52,.88,0);armL.rotation.z=1.05;body.add(armL);
  var armR=limb(.045,.78,MAT.trunk);armR.position.set(.52,.88,0);armR.rotation.z=-1.05;body.add(armR);
  var held=enemy?ball3(.18,MAT.snowPlain,0,-.84,0,armR):null;
  return {group:g,body:body,armL:armL,armR:armR,held:held,headY:2.2};
}
function giftTargetMesh(){
  var g=new THREE.Group(),body=new THREE.Group();g.add(body);
  var cols=[[0xe83e5f,0xffe9a8],[0x7a6fd0,0xffc7dd],[0x2e9e8f,0xffe9a8]];
  var c=cols[Math.floor(Math.random()*3)];
  var gift=giftBoxMesh(1.25,1,1.25,c[0],c[1]);body.add(gift);
  var st=starMesh(.3,.14,.1,MAT.gold);st.position.set(0,1.72,0);body.add(st);
  return {group:g,body:body,armL:null,armR:null,held:null,headY:1.9,spin:st};
}

