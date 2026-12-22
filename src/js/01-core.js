"use strict";
window.addEventListener("error",function(ev){
  var b=document.getElementById("errBox");
  if(b){b.style.display="block";b.textContent="出了点问题："+(ev.message||"未知错误");}
});
var $=function(id){return document.getElementById(id);};
var stage=$("stage");
function clamp(v,a,b){return v<a?a:v>b?b:v;}
function lerp(a,b,t){return a+(b-a)*t;}
function wrapAngle(a){while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;return a;}
/* deterministic seeded rng for textures / layout */
var seed=20261219;
function srand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
function rand(a,b){return a+Math.random()*(b-a);}
function pick(arr){return arr[Math.floor(Math.random()*arr.length)];}
var reducedMotion=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;

