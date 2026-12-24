const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:1300,height:840}})
 await page.context().setOffline(true)
 page.on('pageerror',console.error)
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(-850))})
 const ruby=process.argv.includes('--ruby')
 const demo=`
 if(${ruby}){
  onkeydown({code:'KeyT'})
  if(!ruby||bots.some(b=>b.model!==b.uniforms[+!b.red]))throw Error('switch')
 }
 move(0);started=true;active=true;closeBuy()
 for(let i=0;i<4;i++){
  onkeydown({code:'Digit'+(i+1),key:String(i+1)})
  cd=0;fire=true;shoot()
  if(slot!==i||ammo!==kit[i].mag-1||fire!==(i<2))throw Error('fire '+i)
  flash.visible=false
 }
 swap(0);if(ammo!==29)throw Error('ammo')
 document.querySelector('#hud').hidden=true
 function label(x,y,html){
  const el=document.createElement('div')
  el.style.cssText='position:absolute;left:'+x+'px;top:'+y+'px;font:italic 27px b;color:#14243e;letter-spacing:1px'
  el.innerHTML=html;document.body.append(el)
 }
 label(25,18,'OVERHANG &nbsp; / &nbsp; <span style="color:#2065a1">SAPPHIRE SOLDIERS</span> &nbsp; / &nbsp; ARMORY')
 gloves.visible=false;fill.position.x=5;rim.position.x=1
 r.setScissorTest(false);r.setClearColor(0xf6f8fc);r.clear();r.setScissorTest(true)
 const widths=[2.12,1.84,1.37,2.7]
 kit.forEach((w,i)=>{
  equip(i)
  const x=15+i%2*644,y=457-Math.floor(i/2)*381,d=widths[i]/2
  const lens=new T.OrthographicCamera(-d,d,d*.48,-d*.48,.1,20)
  lens.position.set(4,.58,.35);lens.lookAt(0,-.06,0)
  gun.position.z=[.16,-.03,.055,.325][i]
  r.setViewport(x,y,626,300);r.setScissor(x,y,626,300);r.setClearColor(0xe1e9f3);r.clear()
  r.render(hands,lens)
  label(x+12,396+Math.floor(i/2)*381,'<span style="color:#2467ab">0'+(i+1)+'</span> &nbsp; '+w.name+' &nbsp; / &nbsp; '+['ASSAULT RIFLE','SUBMACHINE GUN','SIDEARM','SNIPER RIFLE'][i])
 })
 document.title='Passed'
 `
 await page.setContent(require('fs').readFileSync('Overhang.html','utf8').replace('frame(last)',()=>ruby?demo.replace('SAPPHIRE SOLDIERS','RUBY RAIDERS').replaceAll('#2065a1','#bc2938').replaceAll('#2467ab','#bc2938'):demo))
 await page.waitForFunction(()=>document.title==='Passed',null,{timeout:30000})
 await page.screenshot({path:ruby?'RubyArmory.png':'Armory.png'})
 await browser.close()
})()
