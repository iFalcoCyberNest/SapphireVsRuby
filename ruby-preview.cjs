const {chromium}=require('playwright');
(async()=>{
let b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
let p=await b.newPage({viewport:{width:1100,height:680}})
p.on('pageerror',console.log)
await p.context().setOffline(true);await p.setContent(require('fs').readFileSync('Overhang.html','utf8'))
await p.waitForSelector('#weapon:not(:empty)',{state:'attached'});await p.waitForTimeout(450)
await p.keyboard.press('t');await p.waitForSelector('body.ruby #side');await p.waitForTimeout(600);await p.screenshot({path:'RubyView.jpg'})
console.log(await p.innerText('#teams'));await b.close()})()
