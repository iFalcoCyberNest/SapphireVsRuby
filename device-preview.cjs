const {chromium}=require('playwright')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1280,height:720}})
  await p.context().setOffline(true)
  const demo=`
   ruby=true;document.body.classList.add('ruby');$('side').textContent='RUBY RAIDERS'
   configureMap();resetRound();started=true;active=true
   p.copy(sites[0]);yaw=Math.PI/2;pitch=-.22;move(0)
   bomb.carrier=player;bomb.code='4827';bomb.pos=p.clone();bomb.pos.y=0;device.visible=true;updateDeviceScreen('4827',false)
   openCodePanel('plant');document.title='device-preview'
  `
  await p.setContent(require('fs').readFileSync('Overhang.html','utf8').replace('frame(last)',()=>demo))
  await p.waitForFunction(()=>document.title==='device-preview')
  await p.screenshot({path:'device-arming-preview.jpg',quality:95})
  const d=await b.newPage({viewport:{width:1280,height:720}})
  const defuseDemo=`
   ruby=false;configureMap();resetRound();started=true;active=true
   p.copy(sites[0]);yaw=Math.PI/2;pitch=-.22;move(0)
   bomb.code='4827';bomb.pos=p.clone();bomb.pos.y=0;bomb.planted=true;device.visible=true;openCodePanel('defuse');document.title='defusing-preview'
  `
  await d.setContent(require('fs').readFileSync('Overhang.html','utf8').replace('frame(last)',()=>defuseDemo))
  await d.waitForFunction(()=>document.title==='defusing-preview')
  await d.screenshot({path:'device-defusing-preview.jpg',quality:95})
  const q=await b.newPage({viewport:{width:1280,height:720}})
  const worldDemo=`
   ruby=false;configureMap();resetRound();bomb.code='4827';bomb.pos=sites[0].clone();bomb.planted=true;updateDeviceScreen('4827','defused');device.visible=true
   $('hud').hidden=true;device.position.copy(bomb.pos);$('codePanel').hidden=true;cam.position.set(0,.82,-13.0);cam.lookAt(0,.14,-15.46);cam.updateMatrixWorld();r.clear();r.render(scene,cam);document.title='world-preview'
  `
  await q.setContent(require('fs').readFileSync('Overhang.html','utf8').replace('frame(last)',()=>worldDemo))
  await q.waitForFunction(()=>document.title==='world-preview')
  await q.screenshot({path:'device-defused-preview.jpg',quality:95})
 }finally{await b.close()}
})()
