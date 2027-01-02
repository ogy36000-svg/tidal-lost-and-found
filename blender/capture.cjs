// Run from repo root with Playwright, after npm run build.
// Uses local files only. The check hook exists only on the loopback origin.
const {chromium}=require('playwright')
const path=require('node:path'),fs=require('node:fs')
async function run(){
 const out=path.resolve(process.argv[2]||'blender/output')
 fs.mkdirSync(out,{recursive:true})
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await b.newPage({viewport:{width:1280,height:720},hasTouch:false})
  await page.route('**/*',route=>new URL(route.request().url()).pathname==='/'?route.fulfill({path:path.resolve('offline/index.html')}):route.abort())
  await page.goto('http://127.0.0.1:4173/?check')
  await page.waitForFunction(()=>window.tide)
  let full=await page.evaluate(()=>{
   let {r,p,start,world3,ghost}=window.tide
   p.level=4;start(false);p.s=4
   ghost.dismiss(p);ghost.provoke(p)
   for(let i=0;i<32;i++)ghost.update(i/24,p,1/24)
   world3.update(3,p,.01,()=>{})
   r.scene.updateMatrixWorld(true)
   let objects=[]
   function read(parent,area){
    parent.traverse(o=>{
     const g=o.geometry
     if(!g?.attributes.kind||!o.visible)return
     const mat=o.matrixWorld.elements
     const buf=ar=>{
      let v=new Uint8Array(ar.buffer,ar.byteOffset,ar.byteLength),s=''
      for(let i=0;i<v.length;i+=8192)s+=String.fromCharCode(...v.subarray(i,i+8192))
      return btoa(s)
     }
     const a=g.attributes
     objects.push({area,mat,p:buf(a.position.array),c:buf(a.tint.array),uv:buf(a.uv.array),k:buf(a.kind.array),f:buf(Uint32Array.from(g.index.array))})
    })
   }
   world3.rooms.forEach(read)
   if(!ghost.model)throw Error('Cannot export the visitor before spawn')
   read(ghost.model,6)
   return {objects,atlas:r.unis.letters.value.image.toDataURL().split(',')[1]}
  })
  fs.writeFileSync(path.join(out,'map.json'),JSON.stringify(full.objects))
  fs.writeFileSync(path.join(out,'letters.png'),Buffer.from(full.atlas,'base64'))
  console.log(full.objects.length,'objects',fs.statSync(path.join(out,'map.json')).size,'bytes')
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
