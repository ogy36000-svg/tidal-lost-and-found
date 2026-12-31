import {data,positions} from './media.js'
import {mixer} from './audio.js'
import {createScene,wrap} from './scene.js'
const $=id=>document.getElementById(id),show=(id,v=true)=>$(id).hidden=!v,html=(id,s)=>$(id).innerHTML=s,click=(id,f)=>$(id).onclick=f
const paths={
 right:'M3 12h18m-7-7 7 7-7 7',left:'M21 12H3m7-7-7 7 7 7',pause:'M8 5v14m8-14v14',x:'M5 5l14 14M5 19 19 5',book:'M12 6C9 4 6 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14',view:'M3 9V4h5m8 0h5v5m0 6v5h-5M8 20H3v-5M8 12a4 4 0 1 1 8 0 4 4 0 1 1-8 0',on:'M2 9h4l5-4v14l-5-4H2ZM15 9q3 3 0 6m3-9q6 6 0 12',off:'M2 9h4l5-4v14l-5-4H2Zm14 0 6 6m0-6-6 6',ok:'M4 12l5 5L20 6',down:'M12 3v17M5 13l7 7 7-7'}
const icon=k=>'<svg viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'
document.querySelectorAll('[data-i]').forEach(b=>b.innerHTML=icon(b.dataset.i))
const story=[
 ['退潮游泳馆','红气球',[1.68,6,1.94],'沿着水道，找一颗没有飞走的红气球。','你记得气球的颜色吗？',['蓝色','红色','黄色'],1,'你把它系在分道线上，说等退潮就来接我。','走近水面','游到台阶','穿过拱门'],
 ['昨天旅社','停摆的钟',[-1.06,5.93,1.62],'有一只钟没有挂在墙上。','钟下的行李车上叠了几只箱子？',['两只','四只','三只'],2,'三只行李箱，两大一小。你替我把夏天也装了进去。','穿过门廊','走过行李车','走向白光'],
 ['暑假延长','红纸飞机',[-1.13,3.91,1.77],'白色的机群里，有一架颜色不同。','黑板上写着七月几号？',['32 日','31 日','27 日'],0,'纸飞机上写着，如果多放一天假，我们就坐火车去看海。','走入花丛','靠近钢琴','推开教室门'],
 ['海底末班车','红电话',[1.89,3.66,1.64],'月水母在右边。一部红电话在等你。','我们约在几号站台？',['08','04','01'],1,'电话里传来小时候的声音。快来，船要开了。','走向站牌','走过电话亭','登上末班车'],
 ['归航灯塔','红纸船',[-1.05,10.59,1.68],'所有的船都在返航。找出红色的那一只。','面向灯塔时，太阳在哪边？',['左边','右边','头顶'],0,'船底有两个名字。一个是我，一个也是我。','踏上栈桥','走到桥心','推开灯塔的门']
]
const levels=['纯浏览','微凉','疑影','追逐','梦魇']
const intro=['没有怪物、突脸或倒计时，可以随意看风景。','光线变冷，偶尔有门响。没有怪物和突脸。','远处有影子，靠近前会消散。没有突脸。','有追逐、近距离突脸与突然声响，可用光驱散。','频繁突脸、变向袭击与短时追逐，反应时间更短。']
const sound=mixer(),S={chapter:0,yaw:0,pitch:0,time:0,fade:0,light:0,level:0,attack:0,panic:0,progress:0,kind:0,film:true,zoom:0,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches}
let game,playing=false,busy=false,viewing=false,auto=false,n=0,sceneTime=0,tourTime=0,level=0,pending=0,low=false,mark=false,aim=null,drag,keys={},mod=null,got=[],solved=[],times=[],wins=0,caught=0,threat=0,attackTime=0,method='',tick=0,warning=0,toastTimer,cursor,freeze=0,armed=0,seen=new Set(),choosing=false
const num=i=>'0'+(i+1),line=()=>story[S.chapter],count=()=>solved.filter(Boolean).length,delay=ms=>new Promise(r=>setTimeout(r,ms)),clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
const pref='tidal-lost-and-found-save-v1'
function save(){
 try{localStorage.setItem(pref,JSON.stringify({got,solved,chapter:S.chapter,node:n}))}catch{}
}
function read(){
 try{let v=JSON.parse(localStorage.getItem(pref));if(v&&Array.isArray(v.solved)&&Array.isArray(v.got)&&Number.isInteger(v.chapter)&&story[v.chapter]&&[0,1,2].includes(v.node))return v}catch{}
}
function tip(s,ms=2400){
 clearTimeout(toastTimer);show('toast',!!s);$('toast').textContent=s;toastTimer=setTimeout(()=>show('toast',false),ms)
}
function shut(){show('modal',false);mod=null;keys={};choosing=false;if(playing&&!threat)sound.duck(1)}
function popup(name,s,onClose=shut,wide=false){
 mod={name,close:onClose};drag=null;keys={};tip('');show('modal');sound.duck(.28)
 $('panel').className=wide?'wide':''
 html('panel','<button class="icon" id="x" aria-label="关闭">'+icon('x')+'</button>'+s)
 $('panel').scrollTop=0;click('x',onClose)
}
const title=(id,txt)=>'<div class="eyebrow"><i class="dot"></i><small>'+id+'</small></div><h2>'+txt+'</h2>'
const btn=(id,txt,cls='action')=>'<button class="'+cls+'" id="'+id+'">'+txt+'</button>'
function slots(el,desc,lev,select){
 html(el,levels.map((v,i)=>'<button aria-pressed="'+(lev===i)+'" class="'+(lev===i?'on':'')+'">'+v+'</button>').join(''))
 ;[...$(el).children].forEach((b,i)=>b.onclick=()=>select(i))
 $(desc).textContent=intro[lev]
}
function choose(i){pending=i;slots('levels','desc',i,choose)}
function soundButton(){html('music',icon(sound.on?'on':'off'));$('music').title=sound.on?'关闭声音':'打开声音'}
function home(){
 shut();playing=false;viewing=auto=false;resetDanger();sound.stop();tip('');drag=null;keys={};show('hud',false);show('photoexit',false);show('home');show('cover');show('wait',false)
 choose(0);soundButton()
 const last=read();if(last){solved=last.solved;got=last.got}
 html('start',(last&&last.solved.some(Boolean)&&last.solved.filter(Boolean).length<5?'继续入梦':'开始入梦')+icon('right'))
}
function help(){
 popup('help',title('FIELD GUIDE','第一场梦')+'<p>拖动画面环顾，点下方按钮向前走。到第二个位置，点画面中的失物。到第三个位置，回想刚才的细节，答对就能带回一段记忆。</p><p>迷路时点「提示」，镜头会帮你找。纯浏览可以跳过题目，随时选景，点取景框可隐藏界面。</p><p>追逐时，等「照亮它」出现就点按或按空格。有些突脸无法提前驱散，随时点「安心」或按 Q 可切回纯浏览。</p><p class="quiet">电脑也可按 W / S 走动，方向键转头，E 调查，Esc 暂停。建议第一次用低音量。</p>'+btn('ok','知道了','primary'));click('ok',shut)
}
function credits(){
 popup('credits',title('CREDITS','潮汐失物处')+'<p>原创场景与故事 · Blender Cycles × Three.js<br>五处梦境 · 十五个全景位置 · 1998 年的暑假</p><p class="quiet">钢琴曲 “Evening Fall (Piano)” — Kevin MacLeod (<a href="https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100235" target="_blank" rel="noopener">incompetech.com</a>)，按 <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> 授权。节选、转码、调整响度和淡入淡出。</p><p class="quiet">实录 · PDSounds 公有领域<br>earthcalling — On a pebble beach<br>jc — Bird singing<br>ezwa — Trains through a railway station</p><p class="quiet">拟音与界面音 · Kenney，Impact Sounds / RPG Audio / Interface Sounds，CC0。使用录音回放、变速、声像与延迟效果。未用生成式音频。</p>'+btn('license','查看引擎许可'))
 click('license',()=>popup('license',title('MIT','Three.js')+'<p class="quiet">'+data.license+'</p>',credits))
}
function confirmStart(i,fn,cancel){
 if(i<3){fn();return}
 popup('warning',title('CONTENT WARNING',levels[i]+'模式')+'<p>'+intro[i]+' 包含贴脸面具、镜头晃动和突然的声效。按 Q 或点右上角「安心」，可以立即撤掉威胁。</p><div class="row">'+btn('yes','确认进入','primary')+btn('no','返回','ghost')+'</div>',cancel)
 click('yes',fn);click('no',cancel)
}
function chapters(){
 const back=playing?pause:shut
 popup('chapters',title('DREAM INDEX','选择梦境')+'<div id="cards">'+story.map((s,i)=>'<button id="card'+i+'"><img src="'+data['a'+i]+'" alt=""><small>'+num(i)+(solved[i]?' ✓':'')+'</small><span>'+s[0]+'</span></button>').join('')+'</div><p class="quiet">可以从任意一站开始。自动游览会关闭惊吓，依次经过全部十五个位置。</p><div class="row">'+btn('tour','自动游览五景','ghost')+btn('reset','从头开始','ghost')+'</div>',back,true)
 story.forEach((s,i)=>click('card'+i,()=>launch(i,false,false)))
 click('tour',()=>launch(0,true,false));click('reset',()=>launch(0,false,true))
}
function notes(){
 popup('book',title('FOUND  /  0'+count()+' OF 05','失物簿')+'<div id="notes">'+story.map((s,i)=>'<div><b>'+num(i)+'　'+s[0]+'</b>　'+(solved[i]?s[1]:got[i]?'等待认领':'未找回')+'<span>'+(solved[i]?s[7]:s[3])+'</span></div>').join('')+'</div>'+btn('return','回到梦里','primary'));click('return',shut)
}
function pause(){
 if(busy||!playing)return
 let proposed=level
 popup('pause',title('INTERMISSION','梦境暂停')+'<div class="slots" style="margin-top:20px" id="pauseModes"></div><p class="quiet" id="pauseText"></p><div class="row" style="justify-content:space-between"><span>音量</span><input aria-label="音量" id="vol" type="range" min="0" max="80" value="'+(sound.on?sound.volume*100:0)+'"><span id="pct">'+(sound.on?Math.round(sound.volume*100):0)+'%</span></div><div class="row" style="margin:18px 0">'+btn('move','','pill')+btn('grain','','pill')+btn('qual','','pill')+'</div>'+btn('pick','选择梦境'+icon('right'))+btn('returnHome','返回标题'+icon('right'))+btn('play','继续探索','primary'))
 function change(i){proposed=i;slots('pauseModes','pauseText',i,change);html('play',proposed===level?'继续探索':'切换至'+levels[i])}
 change(level)
 function info(){html('move','晃动 '+(S.motion?'开':'关'));html('grain','胶片 '+(S.film?'开':'关'));html('qual',low?'省电':'高清')}
 info();click('move',()=>{S.motion=!S.motion;info()});click('grain',()=>{S.film=!S.film;info()});click('qual',()=>{low=!low;game.quality(low);info()})
 $('vol').oninput=e=>{sound.volumeTo(+e.target.value/100);html('pct',e.target.value+'%')}
 click('pick',chapters);click('returnHome',home)
 click('play',()=>proposed===level?shut():confirmStart(proposed,()=>{shut();setLevel(proposed)},pause))
}
function setLevel(i){
 level=S.level=i;resetDanger();sceneTime=0;S.zoom=0;sound.scene(S.chapter,level);refresh()
}
function safe(){
 if(!playing)return
 if(mod)shut()
 if(viewing)endView()
 setLevel(0);tip('已切换到纯浏览，进度保留。')
}
function refresh(){
 const s=line(),i=S.chapter
 html('loc',num(i)+' / 05　·　'+levels[level]+'　'+(n+1)+'/3');html('place',s[0]);show('safe',level!==0)
 $('back').disabled=n===0
 html('goal',n===0?'拖动画面环顾，点下方按钮前进':n===1?(got[i]?'找到了。再往前走，认领这段记忆。':s[3]):solved[i]?'这段记忆已收好。':got[i]?'凭记忆回答一个问题。':'还有一件失物，回头找找看。')
 let text=s[n+8]
 if(n===1&&!got[i])text='寻找失物'
 if(n===2&&!solved[i])text=got[i]?'认领记忆':level===0?'跳过这一站':'回去寻找'
 html('next',text+icon('right'))
 html('hint',level===0&&n===1&&!got[i]?'跳过':'提示')
 if(n===1&&!got[i]&&level===0)html('next','提示位置'+icon('view'))
 show('tagmark',false);mark=false
}
function resetDanger(){
 attackTime=threat=tick=warning=armed=0;S.progress=S.panic=S.attack=S.light=0;method='';show('danger',false);sound.duck(1)
}
function launch(i,tour=false,reset=false,resume=false){
 if(busy)return
 const lev=tour?0:playing?level:pending
 sound.init()
 confirmStart(lev,async()=>{
  shut()
  if(!game){
   try{game=createScene($('world'))}catch(e){console.error(e);popup('error',title('WebGL 2','暂时无法打开全景')+'<p>请使用开启硬件加速的新版 Chrome、Edge 或 Safari，或直接查看工程中的画册。</p>');return}
  }
  const last=read()
  if(reset){got=[];solved=[];wins=caught=0;seen.clear()}
  else if(!playing&&last){got=last.got;solved=last.solved}
  if(resume&&last&&last.solved.some(Boolean)&&last.solved.filter(Boolean).length<5)i=last.chapter
  else resume=false
  if(resume&&!last)resume=false

  auto=viewing=tour;playing=true;level=S.level=lev
  show('home',false);show('cover',false);show('hud',!tour);show('photoexit',tour);html('photoexit','结束游览')
  await enter(i,resume?last.node:0,true)
 },shut)
}
async function enter(i,k,first=false){
 if(busy)return
 busy=true;drag=null;keys={};aim=null;mark=false;tip('');resetDanger();show('tagmark',false)
 const change=i!==S.chapter||first
 if(!first){
  if(change)sound.play('door',.42,.8)
  else sound.step()
  await animate(.45,t=>{S.fade=t*t;S.zoom=t*10})
 }
 S.fade=1;S.zoom=0
 if(first)show('wait')
 const waiting=setTimeout(()=>show('wait'),550)
 try{
  await game.load('p'+i+k)
 }catch(e){
  busy=false;home();tip('场景加载失败。请检查网络，或在系统浏览器打开。',6000);return
 }finally{clearTimeout(waiting)}
 if(!data.p00.startsWith('data:')&&!(i===4&&k===2)){
  const id=k===2?'p'+(i+1)+'0':'p'+i+(k+1)
  const nextImage=new Image()
  nextImage.fetchPriority='low'
  nextImage.src=data[id]
 }
 S.chapter=i;n=k;S.position=positions[i][k];sceneTime=0;tourTime=0
 S.yaw=k===2?[.04,-.12,-.03,.18,-.09][i]:0;S.pitch=i===4?.125:.015
 if(change)sound.scene(i,level)
 if(!auto)save()
 refresh();show('wait',false)
 if(!first&&change)sound.play('latch',.23,.8)
 await animate(.46,t=>{S.fade=1-t;S.zoom=(1-t)*4})
 S.fade=0;S.zoom=0;busy=false
 if(k===2&&level>=3&&!solved[i]&&!seen.has(i+'e')&&!auto){
  seen.add(i+'e');startDanger('chase')
 }
}
function animate(seconds,fn){
 return new Promise(ok=>{const a=performance.now();function run(now){let t=clamp((now-a)/1000/seconds,0,1);fn(t);if(t===1)ok();else requestAnimationFrame(run)}requestAnimationFrame(run)})
}
function locate(){
 const v=line()[2].map((x,i)=>x-positions[S.chapter][n][i])
 return [Math.atan2(v[0],v[1]),Math.atan2(v[2],Math.hypot(v[0],v[1]))]
}
function aimAt(y,p,showMark=false){
 aim={a:S.yaw,b:S.pitch,y:wrap(y-S.yaw),p:p-S.pitch,t:0,showMark}
}
function hint(){
 if(!free())return
 if(n===0){aimAt(0,.01);tip('先往前走一段，再找'+line()[1]+'。')}
 else if(n===1&&!got[S.chapter]){
  aimAt(...locate(),true);tip('点一下白圈内的'+line()[1]+'。',3000)
 }else if(n===2&&got[S.chapter]&&!solved[S.chapter]){
  tip('回忆里是「'+line()[5][line()[6]]+'」。',3400)
 }else{aimAt(0,.02);tip(n===2&&!got[S.chapter]?'点左箭头回去，或继续看风景。':'继续前进吧。')}
}
function getItem(){
 if(!free()||n!==1||got[S.chapter])return
 got[S.chapter]=true;aim=null;sound.play(['chime','bell','page','latch','page'][S.chapter],.46,1);save();refresh();tip('拾到 · '+line()[1],2000)
 if(level>=3&&((level===3&&[1,3].includes(S.chapter))||level===4)&&!seen.has(S.chapter+'m')){
  seen.add(S.chapter+'m');armed=level===4?.56:1.12
 }
}
function quiz(){
 const i=S.chapter,s=line()
 popup('quiz',title('MEMORY   /   '+num(i),s[1])+'<p>'+s[4]+'</p>'+s[5].map((x,j)=>btn('a'+j,x+icon('right'))).join('')+'<p id="answer" class="quiet">答错也可以再试。关掉这里，随时回去查看。</p>')
 s[5].forEach((x,j)=>click('a'+j,()=>{
  if(j!==s[6]){sound.play('tick',.35);$('a'+j).disabled=true;html('answer','这段记忆对不上。再想想，或者回去看看。');return}
  solved[i]=true;save();sound.play('chime',.55,.73);sound.play('page',.48,1,0,.28);refresh()
  popup('memory',title('RETURNED   /   0'+count(),s[1])+'<p>'+s[7]+'</p>'+btn('leave',s[10]+icon('right'),'primary'))
  click('leave',()=>{shut();onward()})
 }))
}
function onward(){
 if(count()===5){finish();return}
 if(S.chapter===4){finish();return}
 enter(S.chapter+1,0)
}
function finish(){
 const done=count()===5
 popup('finish',title('END   /   '+(done?'02':'01'),done?'八月一日':'海风还在吹')+'<p>'+(done?'我在灯塔门口接到了自己。小小的我握着那张车票，说，原来长大以后，你真的会回来。<br><br>第二天，七月终于结束了。':'灯塔替你保管着没有带走的夏天。等你想起那些遗落的东西，随时都能回来。')+'</p><p class="quiet">认领 '+count()+' / 5　 驱散 '+wins+' 次　 遇袭 '+caught+' 次</p><div class="row">'+btn('again',done?'重看梦境':'找回剩下的记忆','primary')+btn('endHome','回到标题','ghost')+'</div>')
 click('again',()=>{if(done)chapters();else{shut();enter(story.findIndex((s,i)=>!solved[i]),0)}})
 click('endHome',home)
}
function free(){return playing&&!mod&&!busy&&!viewing&&!threat&&!attackTime&&!armed}
function next(){
 if(!free())return
 const i=S.chapter
 if(n===0){enter(i,1);return}
 if(n===1){if(!got[i])hint();else enter(i,2);return}
 if(solved[i])onward()
 else if(got[i])quiz()
 else if(level===0)onward()
 else enter(i,1)
}
function back(){if(free()&&n>0)enter(S.chapter,n-1)}
function endView(){
 if(!viewing)return
 S.zoom=0;viewing=auto=false;show('photoexit',false);show('hud');refresh()
}

function startDanger(mode){
 if(level<2||busy||viewing||mod||threat||attackTime)return
 method=mode;threat=.001;tick=0;tip('');mark=false;show('tagmark',false)
 S.kind=(S.chapter+caught+wins+(mode==='jump'?1:0))%3
 sound.duck(.21);sound.play('creak',.38,.68,S.kind===1?-.6:.55)
 if(mode==='chase'){show('danger');html('warn','它在靠近　立即用光驱散');$('fill').style.width='100%'}
}
function guard(){
 if(!playing||mod||busy||viewing||attackTime||method!=='chase'||!threat)return
 resetDanger();wins++;sound.play('chime',.53,.66);sound.play('coat',.37);S.light=.53;tip('它退回了暗处。',1550);sceneTime=-4
}
function jump(){
 attackTime=.001;threat=0;S.progress=0;show('danger',false);caught++;sound.shock(S.kind);tip('')
}
function danger(dt){
 if(level===0)return
 const i=S.chapter
 if(armed>0){armed-=dt;if(armed<=0){armed=0;startDanger('jump')}}
 if(attackTime>0){
  attackTime+=dt;S.attack=Math.min(1,attackTime/(level===4?.135:.2),Math.max(0,(.85-attackTime)/.22));S.panic=.92
  if(attackTime>.86){
   const missed=method==='chase';resetDanger();sceneTime=-3
   if(missed){
    popup('caught',title('BREATHE','在门前醒来')+'<p>失物还在你手里。下次看到倒计时，点「照亮它」或按空格，就能阻止它靠近。</p><div class="row">'+btn('stay','继续','primary')+btn('less','切回纯浏览','ghost')+'</div>')
    click('stay',shut);click('less',safe)
   }
  }
  return
 }
 if(threat>0){
  threat+=dt
  let span=method==='shade'?3.45:method==='jump'?.31:level===4?2.35:4.9
  let f=clamp(threat/span,0,1)
  S.progress=method==='shade'?.49*Math.sin(f*Math.PI):method==='jump'?f*.63:f
  S.panic=.25+S.progress*.62
  if(method==='chase'){
   $('fill').style.width=(100-100*f)+'%';tick-=dt
   if(tick<=0){
    sound.play('thud',.62+f*.15,.55+f*.22);sound.play('thud',.38,.56,.1,.135)
    sound.play('step',.28+.36*f,.65,f>.5?.36:-.32)
    tick=.92-.52*f
   }
  }
  if(f>=1){
   if(method==='shade'){resetDanger();sceneTime=-3}
   else jump()
  }
  return
 }
 warning-=dt
 if(warning<0){
  warning=7+Math.random()*7
  if(sceneTime>1.8)sound.play(Math.random()<.4?'door':'creak',.19+.043*level,.59+Math.random()*.38,Math.random()<.5?-.78:.78)
  else warning=4
 }
 if(!armed){
  if(level===2&&sceneTime>(n===1?3.7:9))startDanger('shade')
  if(level>=3&&sceneTime>(level===4?(n===1?4.6:7.5):16))startDanger(level===4&&Math.random()<.26?'jump':'chase')
 }
}
function tap(x,y){
 if(!free()||got[S.chapter]||n!==1)return
 const [u,v,front]=game.project(...locate())
 if(front&&Math.hypot(x-u,y-v)<Math.max(38,innerHeight*[.072,.07,.084,.109,.12][S.chapter]))getItem()
 else tip('找找'+line()[1]+'。需要帮忙时，点下方提示。',1800)
}
const stage=$('stage')
stage.onpointerdown=e=>{
 if(!playing||busy||mod||auto)return
 drag=[e.clientX,e.clientY,S.yaw,S.pitch,e.pointerId];aim=null;stage.setPointerCapture(e.pointerId)
}
stage.onpointermove=e=>{
 if(!drag||drag[4]!==e.pointerId||mod)return
 const scale=1.51/Math.max(innerHeight,420)
 S.yaw=drag[2]-(e.clientX-drag[0])*scale;S.pitch=clamp(drag[3]+(e.clientY-drag[1])*scale,-1.42,1.42)
}
stage.onpointerup=e=>{
 if(drag&&drag[4]===e.pointerId&&Math.hypot(drag[0]-e.clientX,drag[1]-e.clientY)<8)tap(e.clientX,e.clientY)
 drag=null
}
stage.onpointercancel=()=>drag=null
window.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase()
 if(!playing){if(k==='escape'&&mod)mod.close();return}
 if(k==='q'&&level>0){safe();return}
 if(mod){if(k==='escape')mod.close();return}
 if(k==='escape'){viewing?endView():pause();return}
 if(k===' '){e.preventDefault();if(!e.repeat)guard();return}
 if(k.startsWith('arrow'))e.preventDefault()
 keys[k]=true
 if(e.repeat)return
 if(k==='w')next()
 if(k==='s')back()
 if(k==='h')hint()
 if(k==='e'){if(n===1&&!got[S.chapter])tap(innerWidth*.5,innerHeight*.5);else next()}
})
window.onkeyup=e=>delete keys[e.key.toLowerCase()]
window.onblur=()=>{keys={};drag=null}
document.addEventListener('visibilitychange',()=>{
 sound.quiet(document.hidden)
 if(document.hidden&&playing&&!mod&&!viewing&&!busy)pause()
})
let then=0
function frame(now){
 requestAnimationFrame(frame)
 let dt=Math.min(.065,(now-then)/1000);then=now
 if(!playing||!game||document.hidden)return
 if(mod&&!busy)return
 S.time+=dt;S.light=Math.max(0,S.light-dt*1.5)
 if(!busy){
  if(auto){
   tourTime+=dt;const a=tourTime/6.3
   S.yaw=(a-.5)*(n===2?.79:.56)+[0,-.02,-.07,.13,-.11][S.chapter];S.pitch=(S.chapter===4?.16:.035)+Math.sin(a*Math.PI)*.075;S.zoom=a*4.5
   if(a>=1){
    if(n===2&&S.chapter===4){endView();home();return}
    enter(S.chapter+(n===2?1:0),(n+1)%3)
   }
  }else{
   S.yaw+=((keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0))*dt*1.42
   S.pitch=clamp(S.pitch+((keys.arrowup?1:0)-(keys.arrowdown?1:0))*dt,-1.42,1.42)
   if(aim){
    aim.t=Math.min(1,aim.t+dt*1.5)
    let f=.5-.5*Math.cos(aim.t*Math.PI)
    S.yaw=aim.a+aim.y*f;S.pitch=aim.b+aim.p*f
    if(aim.t===1){mark=aim.showMark;aim=null}
   }
   if(!viewing){sceneTime+=dt;danger(dt)}
  }
 }
 game.frame(S)
 if(mark&&!busy&&!viewing&&n===1&&!got[S.chapter]){
  let [x,y,front]=game.project(...locate())
  show('tagmark',front&&x>10&&x<innerWidth-10&&y>15&&y<innerHeight-15)
  if(Math.abs(x-innerWidth*.5)<5&&Math.abs(y-innerHeight*.5)<5){x=innerWidth*.5;y=innerHeight*.5}
  $('tagmark').style.left=x+'px';$('tagmark').style.top=y+'px'
 }else show('tagmark',false)
}
click('start',()=>launch(0,false,read()?.solved?.filter(Boolean).length===5,true));click('select',chapters);click('credits',credits);click('how',help)
click('music',()=>{sound.toggle();soundButton();if(sound.on)sound.play('chime',.33,.95)})
click('safe',safe);click('view',()=>{
 if(!free())return
 viewing=true;show('hud',false);show('photoexit');html('photoexit','返回探索');tip('')
})
click('photoexit',endView);click('book',()=>{if(!busy)notes()});click('pause',pause);click('tagmark',getItem)
click('guard',guard);click('next',next);click('back',back)
click('hint',()=>{if(!free())return;if(level===0&&n===1&&!got[S.chapter])enter(S.chapter,2);else hint()})
$('cover').style.backgroundImage='url('+data.a0+')'
home();requestAnimationFrame(frame)
