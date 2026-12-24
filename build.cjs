const fs=require('fs')
const read=file=>fs.readFileSync(file,'utf8')
const moduleData=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64')
const three='node_modules/three/'
const fonts=['barlow-condensed','space-grotesk'].map(n=>'node_modules/@fontsource/'+n+'/')
const util='./node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
const utils=moduleData(read(util))
const arsenal=moduleData(read('arsenal.js').replace(util,utils))
const game=read('game.js').replace('./meridian.js',moduleData(read('meridian.js'))).replace('./arsenal.js',arsenal).replace(util,utils)
const html=read('index.html')
 .replace(/url\(([^)]+woff2)\)/g,(_,f)=>'url(data:font/woff2;base64,'+fs.readFileSync(f).toString('base64')+')')
 .replace('./node_modules/three/build/three.module.js',moduleData(read(three+'build/three.module.min.js')))
 .replace('src="game.js"></script>',()=>'>\n'+game+'\n</script>')
fs.writeFileSync('Overhang.html',html+'\n<!--'+[three,...fonts].map(n=>read(n+'LICENSE')).join('\n')+'-->')
