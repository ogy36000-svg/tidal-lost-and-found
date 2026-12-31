const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const root = path.resolve(__dirname,'../docs')
const types = {'.mp3':'audio/mpeg','.webp':'image/webp','.jpg':'image/jpeg','.html':'text/html; charset=utf-8'}
const port = Number(process.env.PORT || 4173)
http.createServer((req,res)=>{
  const route = new URL(req.url,'http://localhost').pathname
  if(!/^\/(?:index\.html|cover\.jpg|assets\/[ap]\d{1,2}\.webp|assets\/sound\/[a-z]+\.mp3)?$/.test(route)){
    res.writeHead(404).end();return
  }
  const f=path.join(root,route==='/'?'index.html':route.slice(1))
  fs.readFile(f,(err,buf)=>{
    if(err){res.writeHead(404).end();return}
    res.writeHead(200,{'Content-Type':types[path.extname(f)],'Content-Length':buf.length});res.end(buf)
  })
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'))
