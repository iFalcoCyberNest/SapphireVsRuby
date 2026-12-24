const {chromium}=require('playwright')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
 try{
 const page=await b.newPage()
 await page.context().setOffline(true)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 page.on('console',e=>{if(e.type()==='log')console.log(e.text())})
 const demo=`
 function check(v,label){if(!v)throw Error(label)}
 function verifySoldiers(){
  for(const actor of bots[0].uniforms){
   const {head,arms,grip,supportHand}=actor.userData
   for(const mode of ['aim','mount','prone','vault','hang','climb']){
    animateRuby(actor,mode,.5,0,0,0)
    const climbing=mode==='hang'||mode==='climb'
    check(arms.visible!==climbing&&grip.visible===climbing,'arm pose '+mode)
    check(supportHand.visible===(mode!=='vault'),'support hand '+mode)
    const center=head.localToWorld(new V(0,.1,.02))
    ray.set(center.clone().add(new V(0,0,3)),new V(0,0,-1))
    check(rubyHit(actor,5)<3,'head hit '+mode)
    check(rubyHit(actor,1)===1,'cover blocked '+mode)
    ray.origin.x+=2
    check(rubyHit(actor,5)===5,'clear miss '+mode)
   }
   animateRuby(actor,'aim',0,0,0,0)
  }
  console.log('Both soldier rigs and hit detection passed')
 }
 function verifyBuyPhase(){
  active=true;credits=8500;resetRound()
  check(buying&&buyRemaining===BUY_TIME&&credits===8500,'buy phase')
  buyWeapon(1);check(slot===1&&credits===7300,'smg purchase')
  buyUtility('smoke');buyUtility('flash');buyUtility('fire')
  check(utility.smoke===1&&utility.flash===1&&utility.fire===1&&credits===6350,'utility purchase')
  closeBuy();useUtility('smoke');check(grenades.some(g=>g.type==='smoke'),'smoke deploy')
  active=false;credits=8500;resetRound()
 }
 function verifyRoundRules(){
  check(teamCount(true)===5&&teamCount(false)===5&&bots.length===9,'5v5')
  changeTeam()
  check(bomb.carrier===player,'Ruby carrier')
  active=true;keys.KeyG=true;tickObjective(4);check(!bomb.planted,'plant outside')
  p.copy(sites[1]);move(.016);updateObjectiveHUD()
  check($('prompt').textContent.includes('ARM CODE'),'plant prompt')
  openCodePanel('plant');keys.KeyG=true;tickObjective(CODE_TIME/2)
  check(codePanel.phase==='active'&&$('codePanel').classList.contains('arm')&&$('codeHint').textContent.includes('ARMING'),'arming state')
  tickObjective(CODE_TIME/2);check(codePanel.phase==='complete'&&$('codeDisplay').textContent==='ARMED','armed state');tickObjective(.8);keys.KeyG=false
  check(bomb.planted&&bomb.site===1&&clock===40,'plant B')
  for(const a of roster.filter(a=>a.red))takeDown(a)
  tickObjective(.05);check(!between,'postplant wipe')
  tickObjective(40);check(outcome==='BOMB DETONATED'&&score[1]===1,'detonate')
  active=false
  changeTeam()
  check(!ruby&&bomb.carrier.red&&hp>0,'Sapphire defender')
  bomb.carrier.pos.copy(sites[0]);tickObjective(PLANT)
  check(bomb.planted&&bomb.site===0,'bot plant A')
  p.copy(sites[0]);move(.016);updateObjectiveHUD()
  check($('mission').textContent.includes('PHONE AT A')&&$('prompt').textContent.includes('REVERSE CODE'),'defuse prompt')
  active=true
  openCodePanel('defuse');keys.KeyG=true;tickObjective(CODE_TIME/2)
  check(codePanel.phase==='active'&&$('codePanel').classList.contains('defuse')&&$('codeHint').textContent.includes('DEFUSING'),'defusing state')
  tickObjective(CODE_TIME/2);check(codePanel.phase==='complete'&&$('codeDisplay').textContent==='DEFUSED','defused state');tickObjective(.8);keys.KeyG=false
  check(outcome==='BOMB DEFUSED'&&score[0]===1,'defuse')
  resetRound();tickObjective(120);check(outcome==='TIME EXPIRED','timeout')
  resetRound();const dead=bomb.carrier;takeDown(dead)
  check(!bomb.carrier&&bomb.pos,'drop')
  const recover=bots.find(a=>a.red&&a.hp>0)
  recover.pos.copy(bomb.pos);tickObjective(.01);check(bomb.carrier===recover,'recover')
  roster.filter(a=>a.red).forEach(takeDown);tickObjective(.02)
  check(outcome==='ATTACKERS DOWN','preplant wipe')
  resetRound();roster.filter(a=>!a.red).forEach(takeDown);tickObjective(.02)
  check(outcome==='DEFENDERS DOWN','defender wipe')
  console.log('Round rules passed')
 }
 function trial(map){
  const step=.075
  for(let i=0;i<4;i++){
   score.fill(0);score[0]=i%2;resetRound();takeDown(player)
   if(i>1)takeDown(bomb.carrier)
   for(let frame=0;frame<900&&!between;frame++){
    elapsed+=step
    for(const a of bots)if(a.hp>0)advance(a,step)
    tickObjective(step)
   }
   console.log(map,i,siteName(planSite),outcome,elapsed.toFixed(1))
   check(bomb.planted&&outcome==='BOMB DEFUSED','AI objective navigation')
  }
 }
 verifySoldiers();verifyBuyPhase();verifyRoundRules();trial('Meridian');switchArena();trial('Solara')
 score[0]=4;resetRound();tickObjective(121)
 check(over&&score[0]===5,'match complete')
 let combatSeed=345
 Math.random=()=>((combatSeed=1664525*combatSeed+1013904223>>>0)/4294967296)
 for(let m=0;m<2;m++){
  over=false;score.fill(0);switchArena()
  for(let round=0;round<9&&!over;round++){
   resetRound();takeDown(player)
   for(let i=0;i<2100&&!between;i++){
    elapsed+=.08
    for(const a of bots)bot(a,.08)
    tickObjective(.08)
   }
   check(!!outcome,'combat resolved')
   console.log(defaultArena?'Meridian':'Solara',score.join('-'),siteName(planSite),outcome,elapsed.toFixed(1),bomb.planted)
  }
  check(over&&score.includes(WIN),'combat match')
 }
 document.title='passed'
 `
 await page.setContent(require('fs').readFileSync('Overhang.html','utf8').replace('frame(last)',()=>demo))
 await page.waitForFunction(()=>document.title==='passed',null,{timeout:24000})
 if(errors.length)throw Error(errors[0])
 }finally{await b.close()}
})()
