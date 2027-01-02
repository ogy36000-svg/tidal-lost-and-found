const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const esbuild=require('esbuild')
const game=fs.readFileSync('docs/index.html','utf8')
const bundle=esbuild.buildSync({entryPoints:['src/map.js'],bundle:true,format:'cjs',write:false,platform:'node'})
const api={exports:{}}
new Function('module','exports',bundle.outputFiles[0].text)(api,api.exports)
const {site,floor,items,pathX,slide,detour,clearLine,checkpoints}=api.exports
test('browser game loads only licensed audio, with no links to panorama views',()=>{
 assert.ok(!game.includes('/*BUNDLE*/'))
 assert.doesNotMatch(game,/assets\/[pa]\d+\.webp/)
 for(const button of ['stick','jump','torch','follow','act','safe','gyro','flip','angle','mouse','comfort'])assert.ok(game.includes('id="'+button+'"'))
 const audio=fs.readdirSync('docs/assets/sound').filter(f=>f.endsWith('.mp3'))
 assert.equal(audio.length,33)
 for(const f of audio)assert.ok(game.includes('assets/sound/'+f))
 assert.ok(!game.includes('createOscillator('))
})
test('standalone version includes all recordings and runs without the server',()=>{
 const html=fs.readFileSync('offline/index.html','utf8')
 assert.equal(html.split('data:audio/mpeg;base64,').length-1,33)
 assert.ok(!html.includes('src="https:'))
 assert.ok(!html.includes('assets/sound/'))
 assert.ok(!html.includes('data:image/webp'))
})
test('all six interactive objects are reachable from the guided route',()=>{
 assert.deepEqual(items.map(v=>site(v[2])),[0,1,2,3,4,5])
 for(let [x,y,s] of items)assert.ok(Math.abs(x-pathX(s))<1.75)
 for(let [x,s] of [[0,2],[0,22],[-1.88,36],[1.95,48],[-1.6,73],[0,80],[0,110]]){
  assert.ok(Math.abs(x-pathX(s))<.24)
 }
})
test('continuous elevation through the two stairs in both directions',()=>{
 for(let s=-4;s<202;s+=.02){
  assert.ok(Math.abs(floor(s+.02)-floor(s))<.0061)
  assert.ok(Math.abs(floor(s-.02)-floor(s))<.0061)
 }
 assert.equal(floor(31),1.2);assert.equal(floor(3),0);assert.equal(floor(140),0)
})
test('collision leaves a shoulder radius, handles corners and permits a detour',()=>{
 const prop=[[-1,3,1,4]]
 let p={x:0,s:2.94}
 slide(p,prop);assert.ok(Math.abs(p.s-2.69)<1e-6)
 p={x:1.03,s:2.95};slide(p,prop)
 assert.ok(Math.hypot(p.x-1,p.s-3)>.309)
 let alternate=detour({x:0,s:2},prop,0,6)
 assert.ok(alternate.some(([x,z])=>z>=3&&z<=4&&Math.abs(x)>1.31))
 assert.deepEqual(alternate.at(-1),[0,6])
})
test('the lift blocks sight on the bridge but both paths have a clear line',()=>{
 const lift=[[-1.14,162.59,1.14,165.41]]
 for(const x of [0,2.15,-2.15]){
  assert.equal(clearLine({x,s:159},{x,s:168},lift,.31),x!==0)
 }
 assert.deepEqual(checkpoints.map(site),[0,1,2,3,4,5])
})
function encounter(level){
 const compiled=esbuild.buildSync({entryPoints:['src/fear.js'],bundle:true,platform:'node',format:'cjs',write:false})
 const api={exports:{}}
 new Function('module','exports','require',compiled.outputFiles[0].text)(api,api.exports,require)
 const p={level,s:4,x:0,yaw:0,found:[]},world={solids:[]},calls=[]
 const sound={play(n){calls.push(n)},item(i){calls.push(i)},dynamic(){}}
 const ghost={update(){},dismiss(){},provoke(){calls.push('provoke')}}
 const fear=api.exports.atmosphere(p,world,sound,ghost,()=>{})
 fear.reset()
 const tick=(frames,pace=0)=>{for(let i=0;i<frames;i++)fear.update(i/60,1/60,pace,-1)}
 return {fear,p,world,calls,tick}
}
test('peaceful play is free of item scares and drains no charge',()=>{
 const {fear,p,tick,calls}=encounter(0)
 p.s=58;fear.found(2);fear.turnOn();tick(1300,5)
 assert.equal(p.signal,0);assert.equal(p.fault,0);assert.equal(p.lost,null)
 assert.equal(p.charge,1);assert.equal(p.flash,true);assert.ok(!calls.includes('provoke'))
})
test('item distortion builds, lamp falls, retrieval requires proximity and visibility',()=>{
 const {fear,p,world,calls,tick}=encounter(4)
 p.s=58;tick(60);assert.ok(p.signal>.75)
 fear.turnOn();fear.found(2);assert.equal(p.omen,2);assert.ok(p.lost);assert.equal(p.flash,false)
 const original=p.s;p.s=53;fear.retrieve();assert.ok(p.lost)
 p.s=original;world.solids.push([-1,58.3,1,58.6]);fear.retrieve();assert.ok(p.lost)
 world.solids=[];fear.retrieve();assert.equal(p.lost,null);assert.equal(p.flash,true)
 tick(710);assert.ok(p.outage);assert.equal(p.flash,false);assert.ok(calls.includes('gasp'))
 fear.turnOn();assert.equal(p.flash,false)
 tick(380);assert.ok(!p.outage&&p.charge>=.24)
 fear.turnOn();assert.equal(p.flash,true)
 p.level=0;fear.reset();assert.equal(p.dark,0);assert.equal(p.signal,0);assert.equal(p.omen,-1)
})
test('rewind at the river retains objects and restores a working battery',()=>{
 const {p,tick}=encounter(3)
 Object.assign(p,{s:192,x:1,found:[0,2,4],charge:.08,rewind:true,outage:true})
 tick(1)
 assert.equal(p.s,checkpoints[5]);assert.deepEqual(p.found,[0,2,4])
 assert.ok(p.charge>=.53);assert.equal(p.outage,false);assert.ok(p.blind>.95)
})
test('all six item sounds schedule a finite sequence at each intensity',()=>{
 const vm=require('node:vm')
 const src=fs.readFileSync('src/audio.js','utf8').replace(/^import .*$/m,'const data={}').replace('export function','function')
 const code=src+'\nconst m=mixer();for(let k=0;k<5;k++)for(let i=0;i<6;i++)m.item(i,k,0)'
 vm.runInNewContext(code,{}, {timeout:1000})
})
