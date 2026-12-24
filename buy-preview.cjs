const {chromium}=require('playwright')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:2})
  await p.context().setOffline(true)
  const demo=`
   started=true;active=true;credits=8500;buying=true;buyRemaining=15;updateBuyHUD();document.title='buy-preview'
  `
  await p.setContent(require('fs').readFileSync('Overhang.html','utf8').replace('frame(last)',()=>demo))
  await p.waitForFunction(()=>document.title==='buy-preview')
  await p.evaluate(()=>document.fonts.ready)
  await p.screenshot({path:'buy-preview.jpg',quality:98})
 }finally{await b.close()}
})()
