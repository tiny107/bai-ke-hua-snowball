/* ================= audio: procedural BGM (150 BPM) + synth SFX ================= */
var soundOn=true,AC=null,masterGain=null,sfxGain=null,bgmGain=null,bgmTimer=null,bgmStep=0,bgmNextT=0;
/* 设置(暂停窗口可调, 存 localStorage): 音效默认调大/音乐默认调小 */
var settings={sfxVol:125,bgmVol:55,mouseSens:100,touchSens:100,shake:true};
try{
  var savedSettings=JSON.parse(localStorage.getItem("snowball-settings")||"null");
  if(savedSettings)for(var sk in settings)if(savedSettings[sk]!==undefined)settings[sk]=savedSettings[sk];
}catch(e){}
function saveSettings(){try{localStorage.setItem("snowball-settings",JSON.stringify(settings));}catch(e){}}
function applyVolumes(){
  if(sfxGain)sfxGain.gain.value=settings.sfxVol/100;
  if(bgmGain)bgmGain.gain.value=settings.bgmVol/100;
}
function audio(){
  if(!AC){
    try{
      AC=new (window.AudioContext||window.webkitAudioContext)();
      masterGain=AC.createGain();masterGain.gain.value=.9;masterGain.connect(AC.destination);
      sfxGain=AC.createGain();sfxGain.connect(masterGain);
      bgmGain=AC.createGain();bgmGain.connect(masterGain);
      applyVolumes();
    }catch(e){AC=null;}
  }
  if(AC&&AC.state==="suspended")AC.resume();
  return AC;
}
function tone(f0,f1,dur,type,vol,when,bus){
  if(!soundOn)return;var ac=audio();if(!ac)return;
  var t=when||ac.currentTime,o=ac.createOscillator(),g=ac.createGain();
  o.type=type||"sine";o.frequency.setValueAtTime(f0,t);
  o.frequency.exponentialRampToValueAtTime(Math.max(f1,1),t+dur);
  g.gain.setValueAtTime(vol||.14,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(g);g.connect(bus||sfxGain||masterGain);o.start(t);o.stop(t+dur+.03);
}
function noiseHit(dur,vol,freq,q){
  if(!soundOn)return;var ac=audio();if(!ac)return;
  var n=Math.max(1,Math.floor(ac.sampleRate*dur)),buf=ac.createBuffer(1,n,ac.sampleRate),
      d=buf.getChannelData(0),i;
  for(i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);
  var s=ac.createBufferSource();s.buffer=buf;
  var f=ac.createBiquadFilter();f.type="bandpass";f.frequency.value=freq||900;f.Q.value=q||.8;
  var g=ac.createGain();g.gain.value=vol||.2;
  s.connect(f);f.connect(g);g.connect(sfxGain||masterGain);s.start();
}

/* 命中打击感音效: 低频闷响 + 雪花飞溅沙沙 + 冲击瞬态, 连击略升调 */
function impactNoise(dur,vol,freq,type,when){
  if(!soundOn)return;var ac=audio();if(!ac)return;
  var t=when||ac.currentTime;
  var n=Math.max(1,Math.floor(ac.sampleRate*dur)),buf=ac.createBuffer(1,n,ac.sampleRate),
      d=buf.getChannelData(0),i;
  for(i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,1.4);
  var s=ac.createBufferSource();s.buffer=buf;
  var f=ac.createBiquadFilter();f.type=type||"bandpass";f.frequency.value=freq||700;f.Q.value=.75;
  var g=ac.createGain();g.gain.setValueAtTime(vol||.25,t);
  g.gain.exponentialRampToValueAtTime(.001,t+dur);
  s.connect(f);f.connect(g);g.connect(sfxGain||masterGain);s.start(t);
}
function impactSfx(kind){
  if(!soundOn)return;var ac=audio();if(!ac)return;
  var t=ac.currentTime;
  var pitch=1+Math.min(typeof combo==="number"?combo:0,12)*.035;
  if(kind==="boss"){
    tone(96,36,.34,"sine",.5,t);tone(150,55,.22,"triangle",.32,t);
    impactNoise(.05,.34,2400,"highpass",t);
    impactNoise(.30,.36,420,"lowpass",t);
    impactNoise(.22,.20,1100,"bandpass",t+.015);
  }else if(kind==="elite"){
    tone(128,46,.26,"sine",.42,t);tone(392*pitch,294*pitch,.16,"square",.07,t);
    impactNoise(.04,.30,2600,"highpass",t);
    impactNoise(.24,.32,520,"lowpass",t);
    impactNoise(.18,.18,1300,"bandpass",t+.012);
  }else if(kind==="snowman"){
    tone(118,44,.24,"sine",.38,t);
    impactNoise(.05,.30,2800,"highpass",t);
    impactNoise(.26,.34,760,"bandpass",t);
    impactNoise(.20,.22,1500,"bandpass",t+.045);
    impactNoise(.16,.14,950,"bandpass",t+.10);
  }else if(kind==="gift"){
    tone(140,60,.18,"sine",.30,t);
    impactNoise(.04,.22,2400,"highpass",t);
    impactNoise(.18,.24,640,"bandpass",t);
  }else if(kind==="blast"){
    tone(82,30,.42,"sine",.55,t);tone(170,48,.30,"triangle",.34,t);
    impactNoise(.06,.38,2000,"highpass",t);
    impactNoise(.40,.42,360,"lowpass",t);
    impactNoise(.28,.22,900,"bandpass",t+.02);
  }else if(kind==="hurt"){
    tone(132,52,.28,"sine",.40,t);tone(196,98,.22,"triangle",.14,t);
    impactNoise(.05,.26,1800,"highpass",t);
    impactNoise(.30,.34,380,"lowpass",t);
    impactNoise(.20,.16,700,"bandpass",t+.02);
  }else if(kind==="blocked"){
    tone(150,70,.14,"sine",.20,t);
    impactNoise(.16,.22,560,"bandpass",t);
  }else{ /* enemy */
    tone(164*pitch,54,.20,"sine",.40,t);
    tone(660*pitch,990*pitch,.13,"triangle",.10,t);
    impactNoise(.04,.32,2600,"highpass",t);
    impactNoise(.20,.34,540,"lowpass",t);
    impactNoise(.16,.20,1250,"bandpass",t+.012);
  }
}
var sfx={
  throwBall:function(){noiseHit(.2,.13,1500);tone(520,940,.16,"sine",.04);},
  hit:function(kind){impactSfx(kind||"enemy");},
  gift:function(){impactSfx("gift");var p=1+Math.min(typeof combo==="number"?combo:0,12)*.035;tone(1046*p,1568*p,.18,"triangle",.13);tone(1568*p,2093*p,.22,"triangle",.11,AC?AC.currentTime+.07:0);},
  hurt:function(){impactSfx("hurt");},
  blocked:function(){impactSfx("blocked");tone(392,330,.12,"triangle",.05);},
  dodge:function(){noiseHit(.16,.1,520);},
  pickup:function(){tone(784,1175,.16,"triangle",.12);tone(1175,1568,.18,"triangle",.1,AC?AC.currentTime+.06:0);},
  power:function(){[523,659,784,1046].forEach(function(f,i){tone(f,f,.22,"triangle",.12,AC?AC.currentTime+i*.07:0);});},
  blizzard:function(){noiseHit(.9,.3,900,.4);tone(1568,523,.8,"sine",.1);},
  windup:function(){tone(540,780,.16,"sine",.035);},
  count:function(){tone(660,660,.13,"square",.06);},
  go:function(){tone(990,1318,.3,"square",.08);},
  boom:function(){impactSfx("blast");},
  end:function(){[784,988,1175,1568].forEach(function(f,i){tone(f,f,.34,"triangle",.12,AC?AC.currentTime+i*.13:0);});}
};
/* C - Am - F - G, eighth notes at 150 BPM */
var BGM_CHORDS=[[130.81,261.63,329.63,392],[110,220,261.63,329.63],
                [87.31,174.61,220,261.63],[98,196,246.94,293.66]];
var BGM_MEL=[4,-1,5,-1,6,5,4,-1, 3,-1,4,-1,5,4,3,-1,
             2,-1,3,-1,4,3,2,-1, 3,-1,4,5,6,-1,5,-1];
var BGM_SCALE=[523.25,587.33,659.25,783.99,880,1046.5,1174.66];
function bgmSchedule(){
  if(!AC||!soundOn)return;
  var spb=60/150/2; /* eighth note */
  while(bgmNextT<AC.currentTime+.18){
    var bar=Math.floor(bgmStep/8)%4,beat=bgmStep%8,ch=BGM_CHORDS[bar],t=bgmNextT;
    if(beat===0||beat===4)tone(ch[0],ch[0],spb*1.8,"triangle",.16,t,bgmGain);
    if(beat===2||beat===6)tone(ch[0]*1.5,ch[0]*1.5,spb*1.4,"triangle",.1,t,bgmGain);
    if(beat%2===0)tone(ch[1+((beat/2)%3)],ch[1+((beat/2)%3)],spb*1.6,"sine",.045,t,bgmGain);
    var m=BGM_MEL[bgmStep%32];
    if(m>=0)tone(BGM_SCALE[m],BGM_SCALE[m],spb*1.7,"triangle",.085,t,bgmGain);
    if(beat%2===1){ /* hat */
      var n=Math.floor(AC.sampleRate*.03),buf=AC.createBuffer(1,n,AC.sampleRate),d=buf.getChannelData(0);
      for(var i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);
      var s=AC.createBufferSource();s.buffer=buf;
      var f=AC.createBiquadFilter();f.type="highpass";f.frequency.value=6500;
      var g=AC.createGain();g.gain.value=.035;
      s.connect(f);f.connect(g);g.connect(bgmGain||masterGain);s.start(t);
    }
    bgmStep++;bgmNextT+=spb;
  }
}
function bgmStart(){
  if(!soundOn)return;var ac=audio();if(!ac)return;
  if(bgmTimer)return;
  bgmStep=0;bgmNextT=ac.currentTime+.06;
  bgmTimer=setInterval(bgmSchedule,60);bgmSchedule();
}
function bgmStop(){if(bgmTimer){clearInterval(bgmTimer);bgmTimer=null;}}
function setSound(on){
  soundOn=on;
  document.querySelectorAll(".snd-wave").forEach(function(p){p.style.opacity=on?"1":".25";});
  if(on){audio();bgmStart();}else bgmStop();
}

