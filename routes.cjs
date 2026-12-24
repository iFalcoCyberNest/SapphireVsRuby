const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:1200,height:740}})
 await page.context().setOffline(true)
 page.on('pageerror',console.error)
 const demo=`
 move(0)
 const seen=new Set()
 for(let frame=0;frame<700;frame++){
  clock=180-frame/20
  for(const a of bots){
   const {mode}=patrol(a);seen.add(mode);bot(a,.05)
   const target=a.model.userData.head.localToWorld(new V(0,.11,.01))
   ray.set(cam.position,target.sub(cam.position).normalize())
   if(!Number.isFinite(rubyHit(a.model,Infinity)))throw Error(mode)
  }
 }
 document.title=[...seen].join(' ')
 `
 await page.setContent(require('fs').readFileSync('Overhang.html','utf8').replace('frame(last)',demo))
await page.waitForFunction(()=>document.title.includes('sprint'))
 console.log(await page.title())
 await browser.close()
})()
