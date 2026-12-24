const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:1200,height:740}})
 await page.context().setOffline(true)
 page.on('pageerror',console.error)
 const demo=`
 document.querySelector('#hud').remove()
 r.shadowMap.enabled=false
 const actions=['climb','jump','vault','slide','prone','sprint']
 const names=['MANTLE','AIRBORNE','VAULT','SLIDE','PRONE','SPRINT']
 const poseLens=new T.OrthographicCamera(-1.65,1.65,1.22,-1.22,.1,20)
 poseLens.position.set(0,1,6)
 const stage=new T.Scene()
 stage.add(fill.clone(),new T.HemisphereLight(0xffffff,0xc3ceea,1.89))
 const m=soldier(false);stage.add(m)
 function label(x,y,html){
  const el=document.createElement('div')
  el.style.cssText='position:absolute;left:'+x+'px;top:'+y+'px;font:italic 25px b;color:#14243e;letter-spacing:1px'
  el.innerHTML=html;document.body.append(el)
 }
 label(22,16,'OVERHANG &nbsp; / &nbsp; <span style="color:#dc3447">RUBY RAIDERS</span> &nbsp; / &nbsp; MOVEMENT STUDIES')
 function render(t){
 r.setScissorTest(false);r.setClearColor(0xf6f8fc);r.clear()
 r.setScissorTest(true)
 actions.forEach((mode,i)=>{
 let x=10+i%3*396,y=370-Math.floor(i/3)*338
 r.setViewport(x,y,388,287);r.setScissor(x,y,388,287);r.setClearColor(0xe1e9f3);r.clear()
 m.rotation.y=[1.09,1.14,.6,.86,1.35,1.28][i]
 m.position.set([0,0,.1,-.17,-.22,0][i],[0,.22,.19,.38,.56,.04][i],0)
 animateRuby(m,mode,[0,.45,.5,.87,.6,.6][i],t,-.04,0)
 r.render(stage,poseLens)
 })
 }
 names.forEach((name,i)=>label(20+i%3*396,375+Math.floor(i/3)*338,'<span style="color:#dc3447">0'+(i+1)+'</span> &nbsp; '+name))
 render(.16)
 `
 await page.setContent(require('fs').readFileSync('Overhang.html','utf8').replace('frame(last)',demo))
 await page.waitForSelector('body > div:nth-last-child(7)',{timeout:6000})
 await page.screenshot({path:'Ruby.png'})
 await browser.close()
})()
