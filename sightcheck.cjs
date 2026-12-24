const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:1440,height:1080}})
 await page.context().setOffline(true)
 page.on('pageerror',console.error)
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(-850))})
 const demo=`
 document.querySelector('#hud').hidden=true
 window.requestAnimationFrame=()=>{}
 const draw=r.render.bind(r)
 r.render=(s,c)=>{if(s===hands)draw(s,c)}
 r.setClearColor(0xb8c9db);r.setScissorTest(true)
 for(let i=0;i<4;i++){
  if(i===2)changeTeam()
  equip(i)
  for(let a=0;a<2;a++){
   r.setViewport(a*720,810-i*270,720,270);r.setScissor(a*720,810-i*270,720,270)
   cam.aspect=720/270
   zoom=a;idle=false;frame(last)
   if(i===3&&a&&!$('scope').hidden){gun.visible=true;draw(hands,view)}
  }
 }
 document.title='Passed'
 `
 let source=require('fs').readFileSync('Overhang.html','utf8').replace('frame(last)',()=>demo)
 await page.setContent(source)
 await page.waitForFunction(()=>document.title==='Passed',null,{timeout:30000})
 await page.screenshot({path:'/tmp/sights.png'})
 await browser.close()
})()
