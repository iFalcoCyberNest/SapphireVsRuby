const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
 try{
 const page=await browser.newPage({viewport:{width:1440,height:900}})
 await page.context().setOffline(true)
 page.on('pageerror',console.error)
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(-800))})
 const demo=`
 $('hud').hidden=true
 r.setClearColor(0xdce6f2)
 r.clear()
 display.left=-1.76;display.right=1.76;display.updateProjectionMatrix()
 const side=soldier(false)
 lineup.add(side)
 const group=[pair[0],side,pair[1]]
 for(const [i,m] of group.entries()){
  m.position.x=(i-1)*1.08
  m.rotation.y=[.56,-.48,2.59][i]
  animateRuby(m,'aim',0,0,[.48,.06,.48][i],0)
 }
 r.render(lineup,display)
 document.title='Models'
 `
 await page.setContent(require('fs').readFileSync('Overhang.html','utf8').replace('frame(last)',()=>demo))
 await page.waitForFunction(()=>document.title==='Models')
 await page.screenshot({path:'Soldiers.jpg',quality:96})
 }finally{await browser.close()}
})()
