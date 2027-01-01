(() => {
'use strict';
const section=document.getElementById('interactive-3d');
const $=s=>section.querySelector(s), $$=s=>Array.from(section.querySelectorAll(s));
const stage=$('#bobo-viewer-stage'), canvas=$('#bobo-model'), context=canvas.getContext('2d');
const pivots={"root":[null,0.0,0.0,0.0],"pelvis":["root",0.0,0.22,0.0],"spine":["pelvis",0.0,0.32,0.0],"head":["spine",0.0,0.59,0.0],"shoulder_L":["spine",0.231,0.526,0.005],"elbow_L":["shoulder_L",0.377,0.526,0.005],"paw_L":["elbow_L",0.466,0.526,0.005],"little1_L":["paw_L",0.5228,0.5296,-0.028036],"little2_L":["little1_L",0.5637,0.5288,-0.0326],"little3_L":["little2_L",0.586,0.5302,-0.03535],"ring1_L":["paw_L",0.5228,0.5296,-0.004214],"ring2_L":["ring1_L",0.5637,0.5288,-0.0049],"ring3_L":["ring2_L",0.5868,0.5302,-0.00505],"middle1_L":["paw_L",0.5233,0.5296,0.020898],"middle2_L":["middle1_L",0.564,0.5288,0.0243],"middle3_L":["middle2_L",0.5869,0.5302,0.02635],"index1_L":["paw_L",0.523,0.5296,0.043172],"index2_L":["index1_L",0.5625,0.528,0.0502],"index3_L":["index2_L",0.5842,0.5294,0.05535],"thumb1_L":["paw_L",0.494,0.5185,0.032],"thumb2_L":["thumb1_L",0.5215,0.5291,0.0768],"shoulder_R":["spine",-0.231,0.526,0.005],"elbow_R":["shoulder_R",-0.377,0.526,0.005],"paw_R":["elbow_R",-0.466,0.526,0.005],"little1_R":["paw_R",-0.5228,0.5296,-0.028036],"little2_R":["little1_R",-0.5637,0.5288,-0.0326],"little3_R":["little2_R",-0.586,0.5302,-0.03535],"ring1_R":["paw_R",-0.5228,0.5296,-0.004214],"ring2_R":["ring1_R",-0.5637,0.5288,-0.0049],"ring3_R":["ring2_R",-0.5868,0.5302,-0.00505],"middle1_R":["paw_R",-0.5233,0.5296,0.020898],"middle2_R":["middle1_R",-0.564,0.5288,0.0243],"middle3_R":["middle2_R",-0.5869,0.5302,0.02635],"index1_R":["paw_R",-0.523,0.5296,0.043172],"index2_R":["index1_R",-0.5625,0.528,0.0502],"index3_R":["index2_R",-0.5842,0.5294,0.05535],"thumb1_R":["paw_R",-0.494,0.5185,0.032],"thumb2_R":["thumb1_R",-0.5215,0.5291,0.0768],"thigh_L":["pelvis",0.134,0.218,0.0],"shin_L":["thigh_L",0.134,0.12,0.0],"foot_L":["shin_L",0.134,0.05,0.0],"thigh_R":["pelvis",-0.134,0.218,0.0],"shin_R":["thigh_R",-0.134,0.12,0.0],"foot_R":["shin_R",-0.134,0.05,0.0]};
const rad=Math.PI/180;
const thumbsDown=[17,38,-5,97,85,100,0];
const faceNames=['Left blink','Right blink','Happy','Upset','Sad','Brows up','Brows down'];
const neutral={openness:0,turn:0,tilt:0,nod:1,lean:0,twist:0,step:0,
  L:[-59,8,0,16,0,28,8],R:[-59,8,0,16,0,28,8],face:[0,0,0,0,0,0,0]};
const poses=[
 ['Classic',{}],
 ['Wave',{L:[28,8,44,11,-71,3,0],tilt:-6,turn:5,face:[0,0,68,0,0,32,0]}],
 ['Shrug',{L:[-25,17,68,35,-108,12,7],R:[-25,17,68,35,-108,12,7],tilt:8,face:[0,0,0,34,0,90,0]}],
 ['T-pose',{L:[0,0,0,0,0,0,0],R:[0,0,0,0,0,0,0],nod:0}]
];
function pose(i){return JSON.parse(JSON.stringify({...neutral,...poses[i][1]}))}
// Pivot across the palm, retaining the original extended thumb at zero tuck.
function thumbSwing(base,s,g,t,rx,ry,rz){
 const x=s*.508,y=.515,z=.056,extend=s*g*(1-t);
 return base.translate(x,y,z).rotate(rx,ry,rz).translate(-x,-y,-z)
  .translate(s*.494,.5185,.032).rotate(0,-23*extend,-8*extend).translate(-s*.494,-.5185,-.032)
}
function matrices(p,joints){
 const edits={head:[p.nod,p.turn,p.tilt],spine:[0,p.twist,p.lean]};
 for(const [side,s] of [['L',1],['R',-1]]){
  const [raise,reach,bend,forward,roll,grip,thumb]=p[side];
  edits['shoulder_'+side]=[0,-s*reach,s*raise];
  edits['elbow_'+side]=[0,-s*forward,s*bend];
  edits['paw_'+side]=[roll,0,0];
  // Close the three joints progressively. Leave room for the opposing thumb.
  const g=grip/100,t=thumb/100;
  const hook=g*(.55+.45*g),tip=g*g;
  // Make space for the thumb under the index and middle fingers as it moves inward.
  const v=Math.max(0,Math.min(1,(t-.19)/.48)),k=28*v*v*(3-2*v);
  for (const [digit,a,b,c,drawIn] of [
    ['index',79-k,96-.52*k,49,3],
    ['middle',78-.77*k,83,42,1],
    ['ring',78-.24*k,80,43,0],
    ['little',82-.2*k,91,50,-1]]){
   edits[digit+'1_'+side]=[0,0,-s*a*g];
   edits[digit+'2_'+side]=[0,s*drawIn*hook,-s*b*hook];
   edits[digit+'3_'+side]=[0,0,-s*c*tip];
  }
  edits['thumb1_'+side]=[t*129.3,s*8*t,-s*57.5*t];
  edits['thumb2_'+side]=[27.5*t*t,-s*(4.7*t*t+6*g*(1-t)),s*3*t*t];
  const step=Math.max(0,s*p.step);
  edits['thigh_'+side]=[-step,0,0];edits['shin_'+side]=[step*.68,0,0];edits['foot_'+side]=[step*.25,0,0]
 }
 const cache={};
 // Global bind-space rotations composed about each joint's own rest pivot.
 function get(k){
  if(cache[k])return cache[k];
  const [parent,x,y,z]=pivots[k],base=parent?get(parent):new DOMMatrix();
  const [rx,ry,rz]=edits[k]||[0,0,0];
  if(k.startsWith('thumb1_')){
   const hand=k.slice(-1), s=hand==='L'?1:-1,g=p[hand][5]/100,t=p[hand][6]/100;
   return cache[k]=thumbSwing(base,s,g,t,rx,ry,rz)
  }
  return cache[k]=base.translate(x,y,z).rotate(rx,ry,rz).translate(-x,-y,-z)
 }
 const transforms=new Float32Array(joints.length*16);
 joints.forEach((k,i)=>transforms.set(get(k).toFloat32Array(),16*i));
 return transforms
}
const shorts=$('#pose-shorts');
if(shorts){
 shorts.checked=false;
 shorts.onchange=()=>{moveShorts.checked=shorts.checked;updateIcons();draw()};
}
function updateIcons(){
 if(!art)return;
 $$('.pose-choices canvas').forEach((icon,i)=>{
  const c=icon.getContext('2d');
  c.clearRect(0,0,icon.width,icon.height);
  c.drawImage(art(pose(i),icon.width,0,.035,1.12),0,0)
 })
}
function renderer(data){
 const can=document.createElement("canvas");
 const gl=can.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true});if(!gl)throw Error('WebGL 2 unavailable');
 const len=new DataView(data.buffer).getUint32(12,true),g=JSON.parse(new TextDecoder().decode(data.subarray(20,20+len)));
 function read(i){
 const a=g.accessors[i],sz=a.type==='VEC3'?3:a.type==='VEC4'?4:1;
 function arr(u,t,n){let v=g.bufferViews[u.bufferView];return new ({5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[t])(data.buffer,28+len+(v.byteOffset||0)+(u.byteOffset||0),n)}
 let result=a.bufferView===undefined?new Float32Array(a.count*sz):arr(a,a.componentType,a.count*sz);
 if(a.sparse){let s=a.sparse,ids=arr(s.indices,s.indices.componentType,s.count),vals=arr(s.values,a.componentType,s.count*sz);ids.forEach((k,j)=>result.set(vals.subarray(j*sz,j*sz+sz),k*sz))}
 return result
 }
 const prog=gl.createProgram();
 function shader(type,src){let sh=gl.createShader(type);gl.shaderSource(sh,'#version 300 es\nprecision highp float;\n'+src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(prog,sh)}
 shader(gl.VERTEX_SHADER,`
 layout(location=4) in vec3 vertexColor;out vec3 soft;layout(location=0) in vec3 point;layout(location=1) in vec3 normal;
 layout(location=2) in vec4 joints;layout(location=3) in vec4 weights;
 uniform bool dressed;out float clothY;uniform mat4 bones[44];uniform vec2 offset;uniform vec3 target;uniform vec2 scale;uniform vec2 angle;out vec3 n;
 vec3 rot(vec3 v){float c=cos(angle.x),s=sin(angle.x),a=cos(angle.y),b=sin(angle.y);vec3 p=vec3(v.x*c+v.z*s,v.y,-v.x*s+v.z*c);return vec3(p.x,p.y*a-p.z*b,p.y*b+p.z*a);}
 void main(){mat4 transform = bones[int(joints.x)]*weights.x+bones[int(joints.y)]*weights.y+bones[int(joints.z)]*weights.z+bones[int(joints.w)]*weights.w;
 // Tailor in bind space so the hems move with the same knees in every pose.
 vec3 v=point;
 clothY=point.y;
 if(dressed && point.y>.119 && point.y<.256){
  // Knee and cuff heights are in the resting body mesh, before the Step rotation.
  float rise=smoothstep(.119,.132,point.y);
  float ease=1.-smoothstep(.156,.256,point.y);
  float side=sign(point.x);
  vec2 delta=vec2(point.x-side*.146,point.z-.005);
  float cuff=.003*(1.-smoothstep(.127,.138,point.y));
  v.xz+=rise*ease*(delta*vec2(.245,.335)+normalize(delta+vec2(.00001))*cuff);
  v.x-=side*.006*ease*rise;
 }
 vec3 p=rot((transform*vec4(v,1.)).xyz-target);gl_Position=vec4(p.xy*scale+offset,-p.z*.75,1.);n=rot(mat3(transform)*normal);soft=vertexColor;}`);
 shader(gl.FRAGMENT_SHADER,`
 in vec3 n;in vec3 soft;in float clothY;uniform bool dressed;uniform bool isGlint;out vec4 rgba;uniform vec3 color;
 void main(){
 vec3 N=normalize(n);vec3 V=vec3(0.,0.,1.),L=normalize(vec3(-.65,.92,.85)),R=normalize(vec3(.8,1.,-.5));
 float d=max(0.,dot(N,L)),rim=max(0.,dot(N,R)),h=max(0.,dot(normalize(V+L),N));
 float dark=step(dot(color,color),.0001);
 vec3 base=color*(.39+.94*d+.62*rim*rim)+vec3(.036*pow(h,25.)+.065*pow(rim,5.)+.12*dark*pow(h,96.));
 if(dressed && clothY>=.120 && clothY<=.327){
  // Matte black fabric with a narrow stitched hem.
  float seam=1.-smoothstep(.00025,.0013,abs(clothY-.133));
  base=vec3(.006,.0068,.0095)*(.49+1.16*d+.80*rim*rim)+vec3(.0045*pow(h,9.)+.013*pow(rim,5.));
  base*=1.-.27*seam;
 }
 if(isGlint){
   // Feather after interpolation to match the approved 70% preview.
   vec3 coverage=pow(clamp(soft,0.,1.),vec3(1./2.2));
   rgba=vec4(.70*mix(coverage,vec3(1.),smoothstep(.55,1.,.70)),1.);
   return;
  }
  rgba=vec4(pow(clamp(base,vec3(0.),vec3(1.)),vec3(.4545)),1.);
 }`);
 gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
 const loc=n=>gl.getUniformLocation(prog,n);
 const objs=g.meshes.flatMap(m=>m.primitives.map(p=>{
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  const attrs=['POSITION','NORMAL'].map((k,i)=>{
   const value=read(p.attributes[k]),buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,value,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,0,0);
   return {value,buf,targets:(p.targets||[]).map(t=>read(t[k]))}
  });
  ['JOINTS_0','WEIGHTS_0'].forEach((k,i)=>{
   const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(read(p.attributes[k])),gl.STATIC_DRAW);
   gl.enableVertexAttribArray(i+2);gl.vertexAttribPointer(i+2,4,gl.FLOAT,false,0,0)
  });
  if(p.attributes.COLOR_0!==undefined){
   // Recover the glint mask from the 70% colors baked into the downloadable mesh.
   const t=(.70-.55)/.45, edge=t*t*(3-2*t);
   const colors=Float32Array.from(read(p.attributes.COLOR_0),v=>{
     const mask=(Math.pow(v,1/2.2)/.70-edge)/(1-edge);
     return Math.pow(Math.max(0,Math.min(1,mask)),2.2);
   });
   const glintBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,glintBuffer);
   gl.bufferData(gl.ARRAY_BUFFER,colors,gl.STATIC_DRAW);
   gl.enableVertexAttribArray(4);gl.vertexAttribPointer(4,3,gl.FLOAT,false,0,0)
  }
  const index=read(p.indices);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW);
  return {isBody:m.name==='Body',isLight:m.name.startsWith('EyeLight'),vao,attrs,count:index.length,color:(g.materials[p.material].pbrMetallicRoughness.baseColorFactor||[1,1,1]).slice(0,3)}
 }));
 gl.enable(gl.DEPTH_TEST);
 const joints=g.skins[0].joints.map(n=>g.nodes[n].name);
 if(joints.length!==44||joints.some(j=>!pivots[j]))throw Error('Unexpected skeleton');
 return (pose,size,yaw,pitch,zoom,dy=0,dx=0)=>{
  if(can.width!==size){can.width=can.height=size;gl.viewport(0,0,size,size)}
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const factor=2*zoom/1.375,weights=pose.face.map(n=>n/100);
  const open=(pose.openness||0)/100;
  weights.push(open*(1-weights[0]),open*(1-weights[1]));
  gl.uniformMatrix4fv(loc('bones[0]'),false,pose.motion?moves.matrices(pose,joints):matrices(pose,joints));
  gl.uniform2f(loc('scale'),factor,factor);gl.uniform2f(loc('angle'),yaw,pitch);
  gl.uniform3fv(loc('target'),cameraTarget(pose));
  gl.uniform2f(loc('offset'),dx,dy);
  for(let obj of objs){
   gl.bindVertexArray(obj.vao);
   for(const a of obj.attrs)if(a.targets.length){let v=a.value.slice();a.targets.forEach((delta,i)=>{if(weights[i])for(let k=0;k<v.length;k++)v[k]+=weights[i]*delta[k]});gl.bindBuffer(gl.ARRAY_BUFFER,a.buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,v)}
   gl.uniform1i(loc('dressed'),obj.isBody && shorts?.checked ? 1 : 0);
   gl.uniform1i(loc('isGlint'),obj.isLight?1:0);gl.uniform3fv(loc('color'),obj.color);gl.drawElements(gl.TRIANGLES,obj.count,gl.UNSIGNED_SHORT,0);
  }
  return can;
 };
}
let body=pose(0),selected=0,art,spin=false,yaw=0,pitch=.034,zoom=1,offsetX=0,offsetY=0,side='L',scene='Studio',userPhoto=null,request=0,onScreen=false;
// Follow the active wrist through shoulder, elbow and body rotations.
let closeView=false;
function cameraTarget(p){
 if(p.motion)return [0,p.target,.01];
 if(!closeView || p!==body) return [0,.556,.01];
 const mat=new DOMMatrix(matrices(p,['paw_'+side]));
 const center=mat.transformPoint(new DOMPoint((side==='L'?1:-1)*(.549-.027*p[side][5]/100),.522-.016*p[side][5]/100,.022));
 return [center.x,center.y,center.z];
}
function handView(next){
 closeView=next;
 $('#hand-camera').setAttribute('aria-pressed',String(next));
 $('#hand-camera').textContent=next?'Full body':'Hand close-up';
 resetFrame();
}
function tryHand(which){
 const arm=body[side];
 if(which==='down'){
  body[side]=thumbsDown.slice();
  resetFrame()
 }else{
  arm[5]=which==='open'?0:100;
  arm[6]=which==='fist'?100:0
 }
 selected=-1;spinChange(false);sync();draw()
}
$('#hand-camera').onclick=()=>handView(!closeView);
$$('[data-hand]').forEach(b=>b.onclick=()=>tryHand(b.dataset.hand));
const topLine=$('#pose-top'),bottomLine=$('#pose-bottom');
function background(c,s){
 if(scene==='Cutout')return;
 if(scene==='Photo'&&userPhoto){
  const im=userPhoto,k=s/Math.min(im.width,im.height);
  c.drawImage(im,(s-im.width*k)/2,(s-im.height*k)/2,im.width*k,im.height*k);return
 }
 if(scene==='Color'){c.fillStyle=$('#pose-color').value;c.fillRect(0,0,s,s);return}
 const color=scene==='Crash'?['#6b1934','#180b16']:scene==='Moon'?['#29654b','#06151b']:scene==='Burst'?['#ffecac','#f5a037']:['#fffaf5','#dfc8b2'];
 const gradient=c.createRadialGradient(s*.46,s*.42,0,s*.5,s*.52,s*.76);
 gradient.addColorStop(0,color[0]);gradient.addColorStop(1,color[1]);c.fillStyle=gradient;c.fillRect(0,0,s,s);
 if(scene==='Crash'||scene==='Moon'){
  c.save();c.scale(s,s);
  c.strokeStyle='#ffffff18';c.lineWidth=.0016;c.beginPath();
  for(let i=0;i<=16;i++){let x=i/16;c.moveTo(x,0);c.lineTo(x,1);c.moveTo(0,x);c.lineTo(1,x)}c.stroke();
  const dir=scene==='Moon'?1:-1;let prev=.5+dir*.33;
  for(let i=0;i<24;i++){
   const y=.5+dir*(.33-i*.029)+.065*Math.sin(i*1.41)+.04*Math.cos(i*.71),x=(i+.5)/24;
   c.fillStyle=y<prev?'#31e693':'#fa3455';c.fillRect(x-.0014,Math.min(y,prev)-.039,.0028,Math.abs(y-prev)+.082);
   c.fillRect(x-.013,Math.min(y,prev),.026,Math.max(.008,Math.abs(y-prev)));prev=y
  }
  c.restore()
 }
 if(scene==='Burst'){
  c.fillStyle='#fff1bb8a';
  for(let i=0;i<20;i++){let a=i*Math.PI/10;c.beginPath();c.moveTo(s*.5,s*.5);for(let b of [a,a+.14])c.lineTo(s*(.5+Math.cos(b)),s*(.5+Math.sin(b)));c.fill()}
 }
}
function caption(c,s,text,place){
 if(!text.trim())return;
 c.save();c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
 c.fillStyle='#fff';c.strokeStyle='#080403';let font=s*.105;
 const style=()=>{c.font='1000 '+font+'px Impact, "Arial Black", sans-serif'};style();
 let value=text.trim().toUpperCase();font*=Math.min(1,s*.91/c.measureText(value).width);style();c.lineWidth=font*.111;
 c.strokeText(value,s*.5,s*place);c.fillText(value,s*.5,s*place);c.restore()
}
function compose(out,size){
 if(!art)return;
 if(out.width!==size)out.width=out.height=size;
 const c=out.getContext('2d');c.clearRect(0,0,size,size);background(c,size);
 const frame=moves?.active?moves.sample():body;
 const captions=topLine.value.trim()||bottomLine.value.trim(),scale=zoom*(captions?.87:1)*(closeView?5.5:1)*(frame.scale||1);
 if(scene==='Studio'&&scale<1.16){
  c.save();c.translate(size*(.5+offsetX/2+(frame.motion?frame.data[63*frame.frame]/32000*scale/1.375:0)),size*(.5+scale*(frame.motion?.405:.397)-offsetY/2));c.scale(1,.12);
  const s=c.createRadialGradient(0,0,0,0,0,size*scale*.27);s.addColorStop(0,'#37170860');s.addColorStop(1,'#37170800');c.fillStyle=s;c.fillRect(-size,-size,2*size,2*size);c.restore()
 }
 c.drawImage(art(frame,size,yaw,pitch,scale,offsetY,offsetX),0,0);
 caption(c,size,topLine.value,.083);caption(c,size,bottomLine.value,.917)
}
function draw(){
 if(!art||request)return;
 request=requestAnimationFrame(()=>{request=0;compose(canvas,Math.min(1200,Math.max(540,Math.round(canvas.clientWidth*Math.min(devicePixelRatio,2)))));if(spin&&onScreen&&!document.hidden){yaw+=.008;draw()}})
}
function spinChange(next){
 spin=next;const b=$('#pose-spin');b.setAttribute('aria-pressed',String(spin));b.textContent=spin?'Pause':'Spin';draw()
}
function resetFrame(){
 spinChange(false);yaw=0;pitch=.034;zoom=1;offsetX=offsetY=0;syncFrame();draw()
}
function syncFrame(){
 $('#pose-zoom').value=Math.round(zoom*100);$('#pose-x').value=offsetX*100;$('#pose-y').value=offsetY*100
}
function setPreset(i){
 selected=i;body=pose(i);handView(false);sync()
}
const sliders=[];
function range(parent,name,min,max,read,write,suffix='°'){
 const row=document.createElement('label');row.className='pose-range';
 row.innerHTML='<span></span><input type="range"><output></output>';row.firstChild.textContent=name;
 const input=row.querySelector('input');input.min=min;input.max=max;input.setAttribute('aria-label',name);
 input.oninput=()=>{write(+input.value);selected=-1;spinChange(false);sync();draw()};
 sliders.push(()=>{input.value=read();row.lastChild.textContent=read()+suffix});$(parent).append(row)
}
function sync(){
 const arm=body[side],fist=arm[5],thumb=arm[6];
 const hand=fist===0 && thumb===0?'open':fist===100 && thumb===100?'fist':
   thumbsDown.every((value,i)=>arm[i]===value)?'down':'';
 $$('[data-hand]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.hand===hand)));
 for(const f of sliders)f();
 $$('.pose-choices button').forEach((e,i)=>e.setAttribute('aria-pressed',String(i===selected)));
 $$('.arm-switch button').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.arm===side)))
}
let moves=null,movesLoading=false;
const moveShorts=$('#move-shorts');
moveShorts.onchange=()=>{shorts.checked=moveShorts.checked;shorts.onchange()};
function openMoves(){
 moveShorts.checked=shorts.checked;
 if(moves){moves.activate();return}
 if(movesLoading)return;
 movesLoading=true;
 const script=document.createElement('script'),status=$('#move-status'),retry=$('#move-retry');
 status.textContent='Loading moves…';retry.hidden=true;
 script.src='assets/models/moves.js?v=pose-715e61cedd';
 script.onerror=()=>{
  script.remove();movesLoading=false;
  status.textContent='The moves could not load. Check your connection and try again.';
  retry.hidden=false
 };
 script.onload=()=>{
  if(!window.createBoboMoves){script.onerror();return}
  moves=window.createBoboMoves({pivots,$,$$,draw,visible:()=>onScreen&&!document.hidden});
  movesLoading=false;status.hidden=true;$('#move-panel').hidden=false;
  if(!$('[data-pane=moves]').hidden)moves.activate()
 };
 document.head.append(script)
}
$('#move-retry').onclick=openMoves;
function routeStudio(){
 if(location.hash==='#bobo-moves'&&art)tab('moves');
 else if(location.hash==='#interactive-3d'&&art)tab('poses')
}
window.addEventListener('hashchange',routeStudio);
function tab(key){
 if(key!=='arms' && closeView)handView(false);
 $('#hand-camera').hidden=key!=='arms';
 $$('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tool===key)));
 $$('[data-pane]').forEach(p=>p.hidden=p.dataset.pane!==key);
 section.classList.toggle('moves-open',key==='moves');
 if(key==='moves')openMoves();
 else if(key==='meme')moves?.pause();
 else moves?.deactivate()
}
$$('[data-tool]').forEach(b=>b.onclick=()=>tab(b.dataset.tool));
for(const [name,key,span] of [['Turn','turn',35],['Tilt','tilt',16],['Nod','nod',12],['Lean','lean',9],['Twist','twist',22],['Step','step',32]]){
 range('#pose-body',name,-span,span,()=>body[key],v=>body[key]=v)
}
for(const [i,[name,min,max]] of [['Raise',-65,46],['Reach',0,62],['Elbow lift',-48,75],['Elbow bend',0,100],['Wrist roll',-155,155],['Fist',0,100],['Thumb tuck',0,100]].entries()){
 range(i<5?'#pose-arm':'#pose-grip',name,min,max,()=>body[side][i],v=>body[side][i]=v,i<5?'°':'%')
}
$$('.arm-switch button').forEach(b=>b.onclick=()=>{side=b.dataset.arm;sync();draw()});
$('#arm-copy').onclick=()=>{body[side==='L'?'R':'L']=body[side].slice();selected=-1;sync();draw()};
range('#pose-face','Open eyes',0,100,()=>body.openness,v=>body.openness=v,'%');
faceNames.forEach((name,i)=>range('#pose-face',name,0,100,()=>body.face[i],v=>body.face[i]=v,'%'));
$$('[data-mood]').forEach(b=>b.onclick=()=>{if(b.textContent==='Neutral')body.openness=0;body.face=b.dataset.mood.split(',').map(Number);selected=-1;sync();draw()});
$('#face-zoom').onclick=()=>{if(zoom>1.3){resetFrame();return}resetFrame();zoom=1.89;offsetY=-.72;syncFrame();draw()};
function choose(n){
 scene=n;$$('[data-back]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.back===n)));
 stage.classList.toggle('cutout',n==='Cutout');draw()
}
$$('[data-back]').forEach(b=>b.onclick=()=>choose(b.dataset.back));
$('#pose-color').oninput=()=>choose('Color');
$('#pose-file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 e.target.value='';
 if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>16*1024*1024){showToast('Choose a JPG, PNG or WebP up to 16 MB');return}
 const url=URL.createObjectURL(f);
 try{const photo=new Image();photo.src=url;await photo.decode();userPhoto=photo;choose('Photo');$('#bg-name').textContent='Your photo is active'}
 catch{showToast('Could not open that image')}finally{URL.revokeObjectURL(url)}
};
for(const f of [topLine,bottomLine])f.oninput=draw;
$('#pose-x').oninput=e=>{offsetX=+e.target.value/100;draw()};$('#pose-y').oninput=e=>{offsetY=+e.target.value/100;draw()};
$('#pose-zoom').oninput=e=>{zoom=+e.target.value/100;draw()};
$('#pose-reset').onclick=()=>{
 moves?.reset();moveShorts.checked=false;
 if(shorts?.checked){shorts.checked=false;updateIcons()}
 setPreset(0);topLine.value=bottomLine.value='';userPhoto=null;$('#bg-name').textContent='Add photo';choose('Studio');side='L';sync();tab('poses')
};
$('#pose-view').onclick=resetFrame;
$('#pose-spin').onclick=()=>spinChange(!spin);
$('#pose-full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(stage.requestFullscreen)await stage.requestFullscreen();else stage.classList.toggle('expanded')}catch{stage.classList.toggle('expanded')}draw()};
document.addEventListener('keydown',e=>{if(e.key==='Escape')stage.classList.remove('expanded')});
document.addEventListener('fullscreenchange',()=>{$('#pose-full').textContent=document.fullscreenElement?'Exit':'Full screen';draw()});
$('#save-meme').onclick=()=>{
 moves?.pause();spinChange(false);const c=document.createElement('canvas');compose(c,1600);
 c.toBlob(blob=>{if(!blob){showToast('Could not save image');return}const a=document.createElement('a');a.download='BOBO.png';a.href=URL.createObjectURL(blob);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);draw()},'image/png')
};
const pointers=new Map();
function gap(){const a=[...pointers.values()];return Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])}
function magnify(x){zoom=Math.max(.5,Math.min(2.5,x));syncFrame();draw()}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);spinChange(false)};
canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
canvas.onpointermove=e=>{
 if(!pointers.has(e.pointerId))return;
 const [x,y]=pointers.get(e.pointerId),prev=pointers.size===2?gap():0;
 pointers.set(e.pointerId,[e.clientX,e.clientY]);
 if(prev){magnify(zoom*gap()/prev);return}
 if(e.shiftKey||e.buttons===2){
  offsetX=Math.max(-1,Math.min(1,offsetX+2*(e.clientX-x)/canvas.clientWidth));offsetY=Math.max(-1,Math.min(1,offsetY-2*(e.clientY-y)/canvas.clientHeight));syncFrame()
 }else{yaw+=(e.clientX-x)*4/canvas.clientWidth;pitch=Math.max(-1.45,Math.min(1.45,pitch+(e.clientY-y)*4/canvas.clientWidth))}
 draw()
};
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onwheel=e=>{if(document.activeElement!==canvas&&!e.ctrlKey)return;e.preventDefault();magnify(zoom*Math.exp(-e.deltaY*.0015))};
canvas.onkeydown=e=>{const d={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,.12],ArrowDown:[0,-.12]}[e.key];if(d){e.preventDefault();yaw+=d[0];pitch+=d[1];draw()}};
new ResizeObserver(draw).observe(canvas);
document.addEventListener('visibilitychange',()=>{moves?.resume();draw()});
function embedded(){return new Promise((ok,fail)=>{
 const el=document.createElement('script');el.src='assets/models/bobo-3d-data.js?v=pose-e71404176b';el.onload=()=>ok(Uint8Array.from(atob(window.BOBO_GLB_BASE64),c=>c.charCodeAt(0)));el.onerror=fail;document.head.append(el)
})}
async function openStudio(){
 try{
  let data;
  if(location.protocol==='file:'||location.search.includes('embedded-model=1'))data=await embedded();
  else try{const r=await fetch('assets/models/BOBO-Web.glb?v=pose-e71404176b');if(!r.ok)throw Error();data=new Uint8Array(await r.arrayBuffer())}catch{data=await embedded()}
  art=renderer(data);
  for(const [i,[name]] of poses.entries()){
   const b=document.createElement('button');b.type='button';
   const icon=document.createElement('canvas');icon.width=icon.height=154;
   b.append(icon,document.createTextNode(name));b.onclick=()=>setPreset(i);$('.pose-choices').append(b)
  }
  updateIcons();section.classList.add('pose-ready');sync();choose('Studio');compose(canvas,840);draw();routeStudio()
 }catch(error){section.classList.remove('pose-ready');$('.pose-hint').textContent='3D editing is unavailable here. Try a WebGL 2 browser or download Bobo below.';console.warn('Pose preview unavailable',error)}
}
let loaded=false;
new IntersectionObserver(([entry])=>{onScreen=entry.isIntersecting;moves?.resume();if(onScreen&&!loaded){loaded=true;openStudio()}draw()},{rootMargin:'560px'}).observe(stage);
})();
