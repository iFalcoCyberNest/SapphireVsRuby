const fs=require('fs')
const files=['index.html','game.js','arsenal.js','soldiers.js','meridian.js','node_modules/three/build/three.module.js','node_modules/three/examples/jsm/utils/BufferGeometryUtils.js','node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-normal.woff2','node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff2']
require('http').createServer((req,res)=>{
 const path=req.url.split('?')[0]
 const file=path==='/'?'index.html':path.slice(1)
 if(!files.includes(file)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',file.endsWith('js')?'text/javascript':file.endsWith('html')?'text/html':'font/woff2')
 fs.createReadStream(file).pipe(res)
}).listen(3000,'0.0.0.0')
