import * as T from 'three'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'

// Build each moving section once per uniform. Instances share the geometry,
// while each actor retains its own transforms for aiming and traversal.
const cache=new Map()
const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.78})
cloth.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 localPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalPos=position;')
 shader.fragmentShader='varying vec3 localPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 weave=(localPos.xy+localPos.z*vec2(.64,.85))*1500.;
   float fabric=sin(weave.x)*sin(weave.y)/(1.+length(fwidth(weave)));
   float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
   outgoingLight=outgoingLight*(.93+.18*normal.y+.25*fabric)+rim*vec3(.064,.09,.12)*(.55+.45*normal.y);
   #include <opaque_fragment>
 `)
}
const sides=[-1,1],V=T.Vector3
const black=0x141a24, graphite=0x283344,steel=0x5c6979,web=0x394658,hair=0x30232a
const ball=new T.SphereGeometry(1,14,10)

// Horizontal contour rings, in metres: height, half-width, depth, offset X/Z, shading.
export function contour(rows,power=1,segments=16){
 const vertices=[],triangles=[],shades=[]
 const curve=x=>Math.sign(x)*Math.pow(Math.abs(x),power)
 rows.forEach(([y,w,d,x=0,z=0,light=1],i)=>{
  for(let j=0;j<segments;j++){
   const a=j*2*Math.PI/segments
   vertices.push(x+w*curve(Math.sin(a)),y,z+d*curve(Math.cos(a)))
   shades.push(light)
   if(!i)continue
   const b=i*segments+j,c=i*segments+(j+1)%segments
   triangles.push(b-segments,c-segments,b,b,c-segments,c)
  }
 })
 const top=(rows.length-1)*segments
 for(let j=1;j<segments-1;j++)triangles.push(0,j+1,j,top,top+j,top+j+1)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setIndex(triangles);g.computeVertexNormals();g.userData.shades=shades
 return g
}
function section(parent,id,build){
 if(!cache.has(id)){
  const parts=[]
  function add(g,color){
   const {position}=g.attributes,rgb=[],base=new T.Color(color)
   for(let i=0;i<position.count;i++){
    const k=g.userData.shades?.[i]??1
    rgb.push(base.r*k,base.g*k,base.b*k)
   }
   g.deleteAttribute('uv')
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
   parts.push(g)
   return g
  }
  const form=(color,rows,power)=>add(contour(rows,power),color)
  const oval=(color,x,y,z,w,h,d,tilt=0)=>add(ball.clone().scale(w,h,d).rotateZ(tilt).translate(x,y,z),color)
  const pad=(color,x,y,z,w,h,d,tilt=0)=>{
   const g=contour([[-h,.8*w,.76*d,0,0,.6],[-.78*h,w,d],[.8*h,w,d],[h,.86*w,.84*d]],.38,12)
   return add(g.rotateZ(tilt).translate(x,y,z),color)
  }
  const segment=(color,a,b,profile,power=.93)=>{
   const start=new V(...a),dir=new V(...b).sub(start),len=dir.length()
   const g=contour(profile.map(([t,r,shade=1])=>[t*len,r,r,0,0,shade]),power,12)
   return add(g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),dir.normalize())).translate(...a),color)
  }
  const line=(c,a,b,r)=>segment(c,a,b,[[0,r],[1,r]])
  build({form,oval,pad,line,segment})
  cache.set(id,mergeGeometries(parts))
 }
 const mesh=new T.Mesh(cache.get(id),cloth)
 mesh.castShadow=mesh.receiveShadow=true
 parent.add(mesh)
 return mesh
}

export function soldier(blue,rifle){
 const model=new T.Group(),body=new T.Group(),head=new T.Group(),arms=new T.Group()
 const grip=new T.Group(),support=new T.Group(),legs=[]
 body.position.y=.91;head.position.set(0,.59,.022);arms.position.y=.49
 model.add(body);body.add(head,arms,grip,support)
 const suit=blue?0x2c70b6:0xe13740,shade=blue?0x193e6b:0x8f202f
 const trim=blue?0x75d3ff:0xffb359,armor=blue?0x274d79:0x972d39
 const skin=blue?0xe3a274:0xce865d
 const build=(parent,name,fn)=>section(parent,name+Number(blue),fn)
 build(body,'vest',({form,pad,oval,line})=>{
  form(suit,[[-.106,.145,.108],[-.043,.202,.143],[.058,.192,.129],[.112,.18,.133],
   [.133,.193,.14],[.156,.179,.133,0,0,.7],[.265,.199,.138],[.422,.253,.156],
   [.493,.238,.128],[.536,.175,.099],[.55,.101,.087]],.79)
  form(shade,[[.14,.193,.143],[.164,.197,.149],[.365,.231,.164],[.455,.235,.145],[.505,.18,.123]],.65)
  pad(black,0,.065,0,.212,.038,.155)
  pad(steel,0,.068,.161,.048,.026,.009)
  pad(graphite,0,.068,.172,.034,.017,.004)
  pad(armor,0,.366,.138,.154,.103,.035)
  for(let j=0;j<2;j++)pad(shade,0,.295+.032*j,.174,.104,.009,.006)
  pad(graphite,0,.398,.174,.105,.04,.006)
  for(const s of sides){
   // Harness webbing, shoulder buckles and belt pouches.
   line(black,[s*.115,.375,.15],[s*.154,.513,.094],.032)
   pad(web,s*.139,.478,.134,.037,.039,.017,-s*.22)
   pad(steel,s*.139,.479,.153,.027,.008,.004,-s*.22)
   pad(graphite,s*.209,.061,0,.044,.076,.071)
   pad(web,s*.212,.092,0,.048,.027,.074)
   pad(shade,s*.143,.061,.139,.028,.055,.028)
   line(trim,[0,.38,.183],[s*.064,.41,.183],.007)
   line(trim,[0,.4,.183],[s*.035,.416,.183],.005)
   pad(black,s*.133,.277,.145,.025,.063,.015)
   for(let j=0;j<3;j++)pad(web,s*.132,.241+.036*j,.16,.031,.01,.008)
   pad(shade,s*.072,.534,.092,.065,.043,.024,s*.52)
  }
  for(let j=-1;j<=1;j++){
   pad(graphite,j*.078,.212,.154,.035,.065,.037)
   pad(web,j*.078,.243,.164,.037,.031,.036)
   pad(black,j*.078,.213,.198,.011,.023,.004)
  }
  pad(graphite,0,.316,-.144,.149,.157,.046)
  pad(armor,0,.342,-.178,.133,.116,.028)
  for(let i=0;i<3;i++)pad(shade,0,.287+.033*i,-.206,.12,.009,.005)
  for(let s of sides)line(trim,[0,.385,-.207],[s*.073,.413,-.207],.008)
  pad(black,-.169,.337,-.144,.034,.07,.037)
  line(black,[-.17,.393,-.15],[-.199,.608,-.157],.006)
 })
 build(head,'head',({form,pad,oval,line})=>{
  form(skin,[[-.101,.078,.072],[-.03,.072,.073,0,0,.6],[.046,.077,.066]])
  form(skin,[[-.034,.047,.043,0,.076,.54],[-.018,.075,.076,0,.05,.76],[.025,.098,.105,0,.027],
   [.083,.119,.122,0,.015],[.131,.124,.128,0,.008,.83],[.2,.118,.111,0,0,.76],[.244,.077,.094]],.82)
  form(skin,[[.054,.019,.012,0,.139,.58],[.067,.02,.021,0,.144],[.115,.01,.008,0,.13]])
  oval(0x713f36,0,.028,.135,.034,.0035,.004)
  form(hair,[[.016,.068,.039,0,-.077],[.073,.119,.073,0,-.065],[.136,.131,.109,0,-.04],[.205,.125,.112,0,-.031]])
  for(const s of sides){
   oval(skin,.121*s,.092,0,.024,.037,.026)
   // Wraparound tinted lenses, brow ridge and temple arms.
   pad(black,0,0,0,.058,.032,.018,s*.11).rotateY(.34*s).translate(.058*s,.109,.127)
   pad(0x263b4e,0,0,0,.051,.024,.013,s*.11).rotateY(.34*s).translate(.059*s,.11,.136)
   line(0x87abc2,[s*.025,.123,.162],[s*.078,.131,.144],.002)
   line(black,[s*.105,.117,.122],[s*.128,.113,-.022],.009)
   oval(black,s*.133,.094,-.013,.031,.062,.051)
   oval(graphite,s*.154,.095,-.013,.02,.048,.039)
   pad(web,s*.169,.094,-.015,.007,.024,.018)
  }
  line(black,[-.022,.118,.143],[.022,.118,.143],.009)
  line(black,[-.156,.082,.011],[-.124,.022,.109],.005)
  line(black,[-.124,.022,.109],[-.067,.023,.146],.005)
  oval(graphite,-.063,.022,.15,.022,.011,.011)
  if(blue){
   form(suit,[[.172,.143,.149],[.19,.144,.152],[.239,.133,.145],[.275,.098,.104],[.293,.042,.048],[.296,.004,.005]])
   oval(shade,0,.174,.148,.146,.014,.115)
   oval(suit,0,.18,.148,.147,.011,.114)
   pad(shade,0,.225,.147,.06,.025,.007)
   for(const s of sides)line(trim,[0,.217,.155],[s*.035,.234,.155],.005)
   oval(shade,0,.296,0,.013,.007,.013)
  }else{
   form(black,[[.152,.137,.152],[.17,.136,.151],[.185,.127,.142]])
   form(suit,[[.169,.145,.156],[.18,.164,.162,.022],[.206,.179,.163,.036],[.257,.15,.137,.003],[.282,.108,.09,-.025],[.288,.04,.04,-.038]]).translate(0,-.22,0).rotateZ(-.1).translate(0,.21,0)
   pad(shade,-.057,.222,.151,.03,.033,.009)
   oval(0xffbe55,-.057,.224,.164,.019,.024,.005)
   oval(0x995129,-.057,.224,.168,.01,.014,.003)
  }
 })

 for(const s of sides){
  const leg=new T.Group(),knee=new T.Group()
  model.add(leg);legs.push(leg);leg.position.set(.11*s,.91,0)
  knee.position.set(.06*s,-.43,.073)
  leg.add(knee);leg.userData.knee=knee
  build(leg,'thigh'+s,({segment,pad})=>{
   segment(suit,[0,.035,0],[.06*s,-.43,.073],[[0,.085,.62],[.19,.113],[.33,.104],
    [.47,.109],[.73,.094],[.78,.102],[.84,.091,.65],[.89,.098],[1.06,.08]])
   segment(shade,[0,.035,0],[.06*s,-.43,.073],[[.595,.109],[.647,.105]])
   pad(shade,.124*s,-.228,.022,.035,.092,.082,-s*.12)
   pad(armor,.131*s,-.229,.025,.032,.077,.071,-s*.12)
   pad(suit,.14*s,-.187,.025,.032,.026,.075,-s*.12)
   pad(graphite,.169*s,-.21,.031,.006,.017,.016)
  })
  build(knee,'boot'+s,({form,pad,line,segment})=>{
   segment(suit,[0,.024,0],[s*.059,-.275,-.084],[[0,.08],[.23,.091],[.48,.087],[.61,.092],[.68,.079,.58],[.75,.089],[.83,.077],[.89,.06],[1,.05]])
   segment(shade,[0,.024,0],[s*.059,-.275,-.084],[[.29,.093],[.38,.091]])
   pad(shade,0,-.009,.066,.081,.099,.044)
   pad(graphite,0,-.008,.093,.067,.078,.03)
   for(const y of [-.044,-.022,.034])pad(web,0,y,.124,.049,.005,.003)
   const x=.06*s
   form(black,[[-.46,.077,.135,x,-.043],[-.447,.084,.146,x,-.043],
    [-.41,.084,.143,x,-.043],[-.374,.079,.124,x,-.055],[-.338,.075,.089,x,-.081],
    [-.263,.081,.087,x,-.086],[-.242,.087,.089,x,-.083]],.57)
   pad(graphite,x,-.418,.033,.079,.036,.072)
   pad(0x111721,x,-.462,-.039,.084,.017,.151)
   pad(web,x,-.252,-.083,.088,.018,.091)
   for(let i=0;i<4;i++)line(web,[x-.044,-.29-i*.022,.011+i*.009],[x+.044,-.29-i*.022,.011+i*.009],.005)
  })
 }
 function sleeve(parent,name,s,elbow,wrist,holding=false){
  return build(parent,name,({segment,oval,pad,line})=>{
   const shoulder=[s*.195,parent===arms?0:.49,0]
   segment(suit,shoulder,elbow,[[0,.081],[.21,.099],[.52,.093],[.68,.079],[.76,.088],[.83,.077,.63],[1,.077]])
   oval(suit,shoulder[0],shoulder[1]-.019,0,.098,.087,.106)
   oval(shade,...elbow,.079,.081,.074)
   segment(suit,elbow,wrist,[[0,.074],[.14,.082],[.32,.073],[.42,.078],[.54,.066,.7],[.61,.07],[.91,.052],[1,.047]])
   segment(black,elbow,wrist,[[.76,.063],[.88,.062],[.93,.054]])
   segment(web,elbow,wrist,[[.79,.065],[.81,.065]])
   segment(shade,elbow,wrist,[[.25,.081],[.36,.076]])
   segment(armor,shoulder,elbow,[[.39,.104],[.56,.096]])
   oval(graphite,...wrist,.057,.061,.065)
   if(holding){
    const x=s*.267
    pad(shade,x,-.081,.133,.052,.06,.023,s*.26)
    for(let j=0;j<2;j++)for(const side of sides)line(trim,[x,-.073-j*.022,.16],[x+side*.032,-.053-j*.022,.16],.005)
    if(s>0){
     oval(graphite,-.065,-.058,.5,.069,.04,.065)
     for(let j=0;j<4;j++)oval(web,-.124,-.037,.46+j*.026,.018,.037,.014)
    }else{
     for(let j=0;j<4;j++)oval(web,-.115,-.066-j*.018,.243,.032,.011,.024)
    }
   }
  })
 }
 const supportHand=sleeve(arms,'forearm',1,[.286,-.195,.131],[-.014,-.067,.491],true)
 sleeve(arms,'trigger',-1,[-.289,-.202,.117],[-.102,-.084,.22],true)
 for(const s of sides)sleeve(grip,'climb'+s,s,[s*.24,.73,.08],[s*.19,1.01,.26])
 sleeve(support,'vault',1,[.47,.34,0],[.77,.21,.03])
 grip.visible=support.visible=false
 arms.add(rifle.clone())
 const burst=new T.Mesh(ball,new T.MeshBasicMaterial({color:0xffd188}))
 burst.position.set(-.09,0,.91);burst.scale.set(.042,.042,.124)
 burst.visible=false;burst.userData.weapon=true;arms.add(burst)
 model.userData={supportHand,legs,body,arms,burst,head,grip,support}
 return model
}
