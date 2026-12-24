const {chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
try{
const page=await b.newPage()
await page.context().setOffline(true)
page.on('pageerror',e=>console.error('ERROR',e.message))
page.on('console',e=>{if(e.type()==='log')console.log(e.text())})
const demo=`
const xy=(v)=>[Math.round(v.x*13+640),Math.round(v.z*13+360)]
const obstructionAt=(v)=>solids.find(b=>b.t>v.y+.01&&b.y<v.y+1.78&&touches(b,v,.26))
let groupsSeen=new Set()
for(const red of [false,true]){
 ruby=red;spawn()
 for(let a of bots){
  const length=lanes[+ruby][a.i%3].reduce((n,row)=>n+row[0],0)
  for(let j=0;j<length;j+=.025){
   clock=180-j;patrol(a)
   const v=a.model.position,b=obstructionAt(v)
   if(b&&!groupsSeen.has(b)){
    groupsSeen.add(b);console.log('bot',red,a.i,xy(v),b.kind||'wall',xy(b))
   }
  }
 }
}
console.log('collisions',groupsSeen.size);if(groupsSeen.size)throw Error('route collision')
clock=180;ruby=false
const place=(x,z,y=0)=>{spawn();p.set((x-640)/13,y,(z-360)/13)}
const walk=(angle,dist)=>{yaw=angle;keys.KeyW=true;for(let i=0;i<dist;i++){move(1/65)}keys.KeyW=false}
for(const [x,z,angle,len] of [[545,58,-Math.PI/2,90],[735,662,Math.PI/2,90],[424,375,Math.PI,69],[856,345,0,69]]){
 place(x,z);walk(angle,len);console.log('stairs',x,xy(p),p.y);if(Math.abs(p.y-3)>.01)throw Error('steps')
}
for(let s of sills){
 const dir=Math.sign(s.z)
 place(640+s.x*13,360+(s.z-dir*1.1)*13)
 action('KeyE');console.log('hang',xy(p),state?.mode,p.y)
 action('Space');for(let j=0;j<50;j++)move(.016)
 console.log('land',xy(p),p.y,state?.mode)
 action('KeyF');console.log('mount',state?.mode);if(state?.mode!=='mount'||Math.abs(p.y-3)>.01)throw Error('sill')
}
place(206,360);walk(-Math.PI/2,235);console.log('mid',xy(p))
// Flood from west spawn at the player collision radius. Check each route and all four connectors.
const pass=new Set([360*1280+206]),stack=Array.from(pass)
const barriers=solids.filter(b=>b.t>.01&&b.y<1.78)
const query=new V()
while(stack.length){
 const i=stack.pop()
 for(let j of [i+1,i-1,i+1280,i-1280]){
  if(pass.has(j))continue
  const u=j%1280,v=Math.floor(j/1280)
  if(u<132||u>1146||v<35||v>685)throw Error('escaped perimeter')
  query.set((u-640)/13,0,(v-360)/13)
  if(barriers.some(b=>touches(b,query)))continue
  stack.push(j);pass.add(j)
 }
}
for(const [x,z] of [[1074,360],[640,159],[640,562],[640,360],[342,160],[342,560],[938,160],[938,560],[441,264],[839,450],[434,484],[845,223]]){
 if(!pass.has(z*1280+x))throw Error('unreachable '+x+','+z)
}
console.log('Spawns, mid, sites and flanks connected')
document.title='Finished'
`
await page.setContent(require('fs').readFileSync('Overhang.html','utf8').replace('frame(last)',()=>demo))
await page.waitForFunction(()=>document.title==='Finished',null,{timeout:15000})
}finally{await b.close()}
})()
