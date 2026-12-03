(()=>{'use strict';
const E=SundiEngine,g=E.createGame(),$=id=>document.getElementById(id),canvas=$('game'),ctx=canvas.getContext('2d');
const images={};let last=0,viewWidth=400,viewHeight=500,scale=1,dpr=1,particles=[],flash=0,toastTimer,soundOn=false,audioContext;
const pointers=new Map(),keys=new Set();
const shell=document.querySelector('.game-shell');
const levelCopy=['순디의 뚝배기를 준비해요','순대를 차곡차곡 담아요','한 그릇이 푸짐해지고 있어요','신의주 순대국이 완성되는 중!','푸짐한 한 그릇, 완성 직전!'];
const assets=Promise.all(['sundi','happy','sad','bowl','sundi-player'].map(name=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>{images[name]=img;resolve();};img.onerror=reject;img.src=`assets/${name}.svg`;})));
function resize(){const box=$('arena').getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);viewWidth=box.width;viewHeight=box.height;if(!viewWidth||!viewHeight)return;canvas.width=Math.round(viewWidth*dpr);canvas.height=Math.round(viewHeight*dpr);scale=viewWidth/E.WIDTH;const height=viewHeight/scale;for(const item of g.items)item.y*=height/g.height;g.height=height;}
new ResizeObserver(resize).observe($('arena'));
function beep(type){if(!soundOn)return;try{audioContext??=new(window.AudioContext||window.webkitAudioContext)();audioContext.resume();const o=audioContext.createOscillator(),v=audioContext.createGain(),t=audioContext.currentTime;o.connect(v);v.connect(audioContext.destination);o.type=type==='candy'?'triangle':'sine';o.frequency.setValueAtTime(type==='candy'?170:660,t);o.frequency.exponentialRampToValueAtTime(type==='candy'?80:1000,t+.12);v.gain.setValueAtTime(.07,t);v.gain.exponentialRampToValueAtTime(.001,t+.2);o.start(t);o.stop(t+.2);}catch{}}
function hud(){$('score').innerHTML=`${g.score.toLocaleString()}<span>점</span>`;$('hearts').innerHTML=Array.from({length:5},(_,i)=>`<span${i>=g.hp?' class="empty"':''}>♥</span>`).join(' ');$('hearts').setAttribute('aria-label',`남은 체력 ${g.hp}`);$('progress').style.width=`${g.score/E.GOAL*100}%`;document.querySelector('.progress-track').setAttribute('aria-valuenow',g.score);$('pause').disabled=g.status!=='playing';shell.dataset.playing=String(g.status==='playing');const level=E.difficulty(g.score).level;$('level').textContent=g.status==='won'?'푸짐한 신의주 순대국 완성!':`LEVEL ${level} · ${levelCopy[level-1]}`;}
function show(section){$('overlay').hidden=!section;['intro','result','paused'].forEach(id=>$(id).hidden=id!==section);}
function clearInput(){pointers.clear();keys.clear();delete shell.dataset.moving;}
function toast(text){$('toast').textContent=text;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),1800);}
function begin(){E.start(g);clearInput();particles=[];flash=0;show(null);hud();toast('화면 양쪽을 꾹! 순대국을 완성해요');}
function pause(){if(g.status!=='playing')return;g.status='paused';clearInput();show('paused');hud();}
function home(){g.status='ready';g.score=0;g.hp=5;g.items=[];g.x=200;particles=[];clearInput();clearTimeout(toastTimer);$('toast').classList.remove('visible');show('intro');hud();}
function finish(){clearInput();show('result');const won=g.status==='won';clearTimeout(toastTimer);$('toast').classList.remove('visible');$('result').classList.toggle('won',won);$('heritage').hidden=!won;$('result-label').textContent=won?'MISSION COMPLETE':'ONE MORE TRY';$('result-title').textContent=won?'COMPLETE!':'GAME OVER';$('result-image').src=`assets/${won?'happy':'sad'}.svg`;$('result-copy').textContent=won?'푸짐한 신의주 순대국 한 그릇 완성!':'앗, 사탕이 들어왔어요!\n순디와 한 번 더 도전해볼까요?';$('final-score').textContent=`${g.score.toLocaleString()}점`;$('restart').textContent=won?'한 그릇 더 완성하기':'다시 도전';hud();}
$('start').disabled=true;$('start').textContent='순디가 오는 중…';assets.then(()=>{$('start').disabled=false;$('start').textContent='게임 시작';}).catch(()=>{$('start').textContent='이미지를 불러오지 못했어요';toast('새로고침 후 다시 시도해 주세요');});
$('start').onclick=begin;$('restart').onclick=begin;$('home').onclick=home;$('pause-home').onclick=home;$('pause').onclick=pause;$('resume').onclick=()=>{g.status='playing';last=performance.now();show(null);hud();};
$('sound').onclick=()=>{soundOn=!soundOn;$('sound').setAttribute('aria-pressed',soundOn);$('sound').setAttribute('aria-label',soundOn?'효과음 끄기':'효과음 켜기');document.querySelector('.sound-state').textContent=soundOn?'ON':'OFF';beep('sundae');};
function touchDirection(clientX){const rect=shell.getBoundingClientRect();return clientX<rect.left+rect.width/2?-1:1;}
function touchFeedback(){const values=[...pointers.values()];shell.dataset.moving=values.includes(-1)&&values.includes(1)?'':values.includes(-1)?'left':values.includes(1)?'right':'';}
shell.addEventListener('pointerdown',e=>{if(g.status!=='playing'||e.target.closest('button')||(e.pointerType==='mouse'&&e.button!==0))return;e.preventDefault();shell.setPointerCapture(e.pointerId);pointers.set(e.pointerId,touchDirection(e.clientX));touchFeedback();});
shell.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;e.preventDefault();pointers.set(e.pointerId,touchDirection(e.clientX));touchFeedback();});
for(const type of ['pointerup','pointercancel','lostpointercapture'])shell.addEventListener(type,e=>{pointers.delete(e.pointerId);touchFeedback();});
shell.addEventListener('contextmenu',e=>{if(g.status==='playing')e.preventDefault();});
window.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','a','A','d','D'].includes(e.key)){if(g.status==='playing'){e.preventDefault();keys.add(e.key.toLowerCase());}}if(e.key==='Escape')pause();});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
function ellipse(x,y,rx,ry,color){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
function drawBowl(){
  if(!images.bowl)return;
  const {offsetX,halfWidth}=E.BOWL,width=halfWidth*2;
  const height=width*images.bowl.height/images.bowl.width;
  ctx.drawImage(images.bowl,g.x+offsetX-halfWidth,E.catchY(g)-3,width,height);
}
function drawSundae(x,y,r){ctx.save();ctx.translate(x,y);ctx.rotate(r);ellipse(0,3,17,14,'#51453c');ellipse(0,-1,17,14,'#756050');ellipse(0,-2,12,10,'#b29b80');for(const [a,b,c]of[[-6,-4,2.1],[2,3,2.7],[6,-4,1.8],[-5,3,1.7],[0,-6,1.3]])ellipse(a,b,c,c*.75,'#e8d7b5');ctx.strokeStyle='#897862';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-3,-7);ctx.lineTo(5,4);ctx.moveTo(-7,0);ctx.lineTo(5,-5);ctx.stroke();ctx.restore();}
function drawCandy(x,y,r){ctx.save();ctx.translate(x,y);ctx.rotate(r);ctx.fillStyle='#fd91a8';for(const side of[-1,1]){ctx.beginPath();ctx.moveTo(side*9,0);ctx.lineTo(side*23,-10);ctx.lineTo(side*21,10);ctx.closePath();ctx.fill();}ellipse(0,0,13,13,'#ee658d');ctx.strokeStyle='#fff0f3';ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,6,-1.8,2.5);ctx.stroke();ctx.restore();}
function scene(now){ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,viewWidth,viewHeight);ctx.scale(scale,scale);const H=g.height;ctx.fillStyle='#fbefda';ctx.fillRect(0,0,400,H);
  ctx.fillStyle='#ecd4ae';ctx.beginPath();ctx.moveTo(0,H-90);ctx.quadraticCurveTo(90,H-120,190,H-79);ctx.quadraticCurveTo(290,H-111,400,H-80);ctx.lineTo(400,H);ctx.lineTo(0,H);ctx.fill();
  for(const [x,y,s]of[[43,56,1],[305,105,.7],[200,26,.5]]){ellipse(x,y,23*s,9*s,'#fffdf7cc');ellipse(x+15*s,y-7*s,17*s,13*s,'#fffdf7cc');ellipse(x+30*s,y,23*s,9*s,'#fffdf7cc');}
  ctx.strokeStyle='#d6b88e';ctx.lineWidth=2;for(const [x,y]of[[23,H-55],[347,H-40],[95,H-20],[279,H-67]]){ctx.beginPath();ctx.moveTo(x-4,y);ctx.lineTo(x,y-7);ctx.lineTo(x+4,y);ctx.stroke();}
  if(g.status==='playing'||g.status==='paused'){ellipse(g.x,H-23,42,7,'#ba916380');if(images['sundi-player']){const bob=Math.sin(now*.008)*1.2;const ratio=images['sundi-player'].width/images['sundi-player'].height;const h=E.PLAYER_HEIGHT,w=h*ratio;ctx.drawImage(images['sundi-player'],g.x-w/2,H-160+bob,w,h);}drawBowl();for(const item of g.items){(item.kind==='sundae'?drawSundae:drawCandy)(item.x,item.y,item.rotation+now*.001);}
    if(!g.caught&&g.elapsed<5){ctx.fillStyle='#946b4c';ctx.font='600 12px sans-serif';ctx.textAlign='center';ctx.fillText('뚝배기 위로 순대를 받아요',200,H-194);}}
  for(const p of particles){ctx.globalAlpha=Math.max(0,p.life);ctx.fillStyle=p.color;ctx.font='900 22px sans-serif';ctx.textAlign='center';ctx.fillText(p.text,p.x,p.y);ctx.globalAlpha=1;}if(flash>0){ctx.fillStyle=`rgba(255,90,110,${flash*.2})`;ctx.fillRect(0,0,400,H);}}
function frame(now){const dt=Math.min((now-last)/1000,.05);last=now;if(g.status==='playing'){const left=keys.has('arrowleft')||keys.has('a')||[...pointers.values()].includes(-1),right=keys.has('arrowright')||keys.has('d')||[...pointers.values()].includes(1);const events=E.update(g,dt,Number(right)-Number(left));for(const ev of events){particles.push({x:ev.x,y:ev.y-20,life:1,text:ev.kind==='candy'?'HP −1':`+${ev.points}`,color:ev.kind==='candy'?'#b72443':'#720c21'});beep(ev.kind);if(ev.kind==='candy'){flash=1;navigator.vibrate?.(70);}if(g.score===2000&&ev.kind==='sundae')toast('마지막 순대 +6점!');}if(events.length)hud();if(g.status==='won'||g.status==='lost')finish();}if(g.status!=='paused'){particles.forEach(p=>{p.y-=dt*32;p.life-=dt;});particles=particles.filter(p=>p.life>0);flash=Math.max(0,flash-dt*3);}scene(now);requestAnimationFrame(frame);}
resize();hud();requestAnimationFrame(frame);
})();
