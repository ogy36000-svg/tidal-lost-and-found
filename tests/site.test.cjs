const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const esbuild=require('esbuild')
const game=fs.readFileSync('docs/index.html','utf8')
const bundle=esbuild.buildSync({entryPoints:['src/map.js'],bundle:true,format:'cjs',write:false,platform:'node'})
const api={exports:{}}
new Function('module','exports',bundle.outputFiles[0].text)(api,api.exports)
const {site,floor,items,pathX,slide,detour}=api.exports
test('browser game loads only licensed audio, with no links to panorama views',()=>{
 assert.ok(!game.includes('/*BUNDLE*/'))
 assert.doesNotMatch(game,/assets\/[pa]\d+\.webp/)
 for(const button of ['stick','jump','torch','follow','act','safe'])assert.ok(game.includes('id="'+button+'"'))
 const audio=fs.readdirSync('docs/assets/sound').filter(f=>f.endsWith('.mp3'))
 assert.equal(audio.length,21)
 for(const f of audio)assert.ok(game.includes('assets/sound/'+f))
 assert.ok(!game.includes('createOscillator('))
})
test('standalone version includes all recordings and runs without the server',()=>{
 const html=fs.readFileSync('offline/index.html','utf8')
 assert.equal(html.split('data:audio/mpeg;base64,').length-1,21)
 assert.ok(!html.includes('src="https:'))
 assert.ok(!html.includes('assets/sound/'))
 assert.ok(!html.includes('data:image/webp'))
})
test('all five interactive objects are reachable from the guided route',()=>{
 assert.deepEqual(items.map(v=>site(v[2])),[0,1,2,3,4])
 for(let [x,y,s] of items)assert.ok(Math.abs(x-pathX(s))<1.75)
 for(let [x,s] of [[0,2],[0,22],[-1.88,36],[1.95,48],[-1.6,73],[0,80],[0,110]]){
  assert.ok(Math.abs(x-pathX(s))<.24)
 }
})
test('continuous elevation through the two stairs in both directions',()=>{
 for(let s=-4;s<140;s+=.02){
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
