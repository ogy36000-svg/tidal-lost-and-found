// One set of sources, two targets. GitHub Pages streams media on demand.
// The downloadable build is a single HTML file, playable with file://.
const fs = require('node:fs')
const path = require('node:path')
const esbuild = require('esbuild')
process.chdir(path.join(__dirname,'..'))
const template = fs.readFileSync('src/ui.html','utf8')
const positions = Array.from({length:5},(_,i)=>JSON.parse(fs.readFileSync('src/cam'+i+'.json','utf8')))
const files = [
  ...fs.readdirSync('docs/assets').filter(v=>v.endsWith('.webp')).sort(),
  ...fs.readdirSync('docs/assets/sound').filter(v=>v.endsWith('.mp3')).sort().map(v=>'sound/'+v)
]
async function build(offline){
  const data={license:fs.readFileSync('THREE-LICENSE.txt','utf8')}
  for(const file of files){
    const name=path.parse(file).name, mime=file.endsWith('.mp3')?'audio/mpeg':'image/webp'
    const url='assets/'+file
    data[name]=offline?'data:'+mime+';base64,'+fs.readFileSync('docs/'+url).toString('base64'):url
  }
  const bundle=await esbuild.build({
    entryPoints:['src/play.js'], bundle:true, write:false,format:'iife',target:'es2020',minify:true,
    plugins:[{name:'game-assets',setup(ctx){
      ctx.onResolve({filter:/^\.\/media\.js$/},()=>({path:'media',namespace:'virtual'}))
      ctx.onLoad({filter:/.*/,namespace:'virtual'},()=>({
        contents:'export const data='+JSON.stringify(data)+';export const positions='+JSON.stringify(positions)+';'
      }))
    }}]
  })
  let html=template.replace('/*BUNDLE*/',()=>bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
  if(!offline) html=html.replace('</head>',[
    '<link rel="preload" as="image" href="assets/a0.webp">',
    '<meta property="og:title" content="潮汐失物处 · Tidal Lost & Found">',
    '<meta property="og:description" content="七月三十二日，来五个梦境中找回遗落的夏天。默认纯浏览，可在手机或电脑上玩。">',
    '<meta property="og:type" content="website">',
    '<meta property="og:image" content="https://ogy36000-svg.github.io/tidal-lost-and-found/cover.jpg">',
    '<meta name="twitter:card" content="summary_large_image">',
    '</head>'
  ].join('\n'))
  const directory=offline?'offline':'docs'
  fs.mkdirSync(directory,{recursive:true})
  fs.writeFileSync(directory+'/index.html',html)
  console.log(directory,Buffer.byteLength(html),'bytes')
}
;(async()=>{await build(false);await build(true)})().catch(err=>{console.error(err);process.exitCode=1})
