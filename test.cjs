const {chromium}=require('playwright');
(async()=>{
let b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
let p=await b.newPage({viewport:{width:1100,height:680}})
p.on('pageerror',console.log)
await p.context().setOffline(true);await p.setContent(require('fs').readFileSync('Overhang.html','utf8'))
await p.waitForSelector('#weapon:not(:empty)',{state:'attached'});await p.waitForTimeout(450)
await p.screenshot({path:'/tmp/game.jpg'})
await p.keyboard.press('h');await p.waitForTimeout(650);await p.screenshot({path:'/tmp/teams.jpg'})
await p.keyboard.press('m');await p.waitForSelector('#prompt:not(:empty)',{state:'attached'})
await p.click('#start')
for(let k of ['f','f','e','Space']){await p.keyboard.press(k);await p.waitForTimeout(300);console.log(await p.innerText('#prompt'))}
await p.mouse.down({button:"right"});await p.waitForTimeout(1200);await p.screenshot({path:"/tmp/aim.jpg"})
await b.close()
})()
