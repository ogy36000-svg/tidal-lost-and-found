const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
test('all chapters have 3 complete panorama positions',()=>{
  for(let i=0;i<5;i++){
    const cams=JSON.parse(fs.readFileSync('src/cam'+i+'.json','utf8'))
    assert.equal(cams.length,3)
    cams.forEach((v,j)=>{
      assert.equal(v.length,3)
      assert.ok(v.every(Number.isFinite))
      assert.equal(fs.readFileSync('docs/assets/p'+i+j+'.webp').toString('ascii',8,12),'WEBP')
    })
    assert.ok(fs.existsSync('docs/assets/a'+i+'.webp'))
  }
})
test('browser edition includes the game and all the audio paths',()=>{
  const html=fs.readFileSync('docs/index.html','utf8')
  assert.ok(!html.includes('/*BUNDLE*/'))
  assert.ok(html.includes('assets/p00.webp'))
  const audio=fs.readdirSync('docs/assets/sound').filter(f=>f.endsWith('.mp3'))
  assert.equal(audio.length,21)
  for(const f of audio) assert.ok(html.includes('assets/sound/'+f))
})
test('offline build embeds all 20 pictures and 21 recordings',()=>{
  const html=fs.readFileSync('offline/index.html','utf8')
  assert.equal(html.split('data:image/webp;base64,').length-1,20)
  assert.equal(html.split('data:audio/mpeg;base64,').length-1,21)
  assert.ok(!html.includes('src="https:'))
})
