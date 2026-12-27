// The home page's menu and animations: the demo PSP, the audio path between the
// two processors, and the wave behind the header. The animations stop for
// reduced motion.

{
const songs=[['Night Bus Window','Paper Lanterns','#1ed760',214],['Save Point','Low Battery','#5cc8ff',187],['Rooftop Radio','Mina Sol','#ff6f91',243],['Analog Summer','The Shoulder Buttons','#ffe27a',201]];
// Plays a fixed round of button presses on the drawn PSP, over and over.
const $=id=>document.getElementById(id),pad=$('demoPsp'),calm=matchMedia('(prefers-reduced-motion:reduce)');
const steps=[['down','Down moves through your songs'],['down','Down moves through your songs'],['x','✕ plays the selected song'],['up','Up raises the volume'],['up','Up raises the volume'],['R','R skips to the next song'],['sq','□ pauses'],['sq','□ resumes'],['tri','△ switches shuffle'],['down','Down lowers the volume'],['down','Down lowers the volume'],['o','○ goes back to your library']];
let now=false,sel=0,cur=0,pos=48,play=true,vol=70,shuf=false,step=0,beat=0,timer=0,seen=false;
const t=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
$('dRows').innerHTML=songs.map((s,i)=>`<rect x="20" y="${i*48+8}" width="32" height="32" rx="6" fill="${s[2]}"/><circle cx="36" cy="${i*48+24}" r="8" fill="#0a0f0b"/><text x="66" y="${i*48+32}" font-size="23">${s[0]}</text><text class="dim r" x="514" y="${i*48+31}" font-size="19">${t(s[3])}</text>`).join('');
function draw(){
  const s=songs[cur];pad.style.setProperty('--a',s[2]);pad.classList.toggle('paused',!play);
  $('dLiked').classList.toggle('on',!now);$('dNow').classList.toggle('on',now);
  $('dPages').style.transform=now?'translateX(-540px)':'none';$('dSel').style.transform=`translateY(${sel*48}px)`;
  $('dTitle').textContent=$('dMini').textContent=s[0];$('dArtist').textContent=s[1];
  $('dVolText').textContent=`Volume ${vol}%`;$('dVol').style.transform=`scaleX(${vol/100})`;$('dShuf').textContent='Shuffle '+(shuf?'on':'off');
  $('dIcon').setAttribute('d',play?'M28 264l16 10-16 10z':'M27 264h6v20h-6zM38 264h6v20h-6z');
  $('dBar').style.transform=`scaleX(${pos/s[3]})`;$('dTime').textContent=t(pos)+' / '+t(s[3]);
}
function press(k){
  if(k==='up')vol+=10;
  if(k==='down'){if(now)vol-=10;else sel++}
  if(k==='x'){cur=sel;pos=0;play=true;now=true}
  if(k==='R'){cur=(cur+1)%4;pos=0}
  if(k==='sq')play=!play;
  if(k==='tri')shuf=!shuf;
  if(k==='o'){now=false;sel=0}
}
function tick(){
  if(play)pos+=.7;
  pad.querySelectorAll('.hit').forEach(e=>e.classList.remove('hit'));
  if(++beat%3===0){const [k,say]=steps[step];step=(step+1)%steps.length;press(k);pad.querySelector(`[data-k="${k}"]`).classList.add('hit');$('dCap').textContent=say}
  draw();
}
function run(){clearInterval(timer);if(seen&&!calm.matches)timer=setInterval(tick,700)}
if(calm.matches)now=true;
$('dCap').textContent=calm.matches?'':'Pick a song from Liked Songs';
const showIO=new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting;run()});showIO.observe(pad);
calm.addEventListener('change',run);
draw();
}

{
// Carries the unlocked packets from the TLS box to the decoder, in step with the packets inside both boxes.
const route=document.getElementById('route'),cpu=route.parentNode,tls=document.getElementById('tlsArt'),dec=document.getElementById('decArt');
const hop=cpu.querySelector('.hop'),line=route.querySelector('path'),group=route.querySelector('g'),calm=matchMedia('(prefers-reduced-motion:reduce)');
const NS='http://www.w3.org/2000/svg';
function lay(){
  const o=cpu.getBoundingClientRect(),box=e=>{const r=e.getBoundingClientRect();return{l:r.left-o.left,r:r.right-o.left,t:r.top-o.top,w:r.width,h:r.height}};
  // Side by side, line both drawings up so the packets cross on a level path.
  tls.style.margin=dec.style.margin='';
  if(box(dec.closest('.chip')).l>box(tls.closest('.chip')).r){
    tls.style.margin=dec.style.margin='0 0 auto';
    const p=box(tls),q=box(dec),d=p.t+p.h*58/80-q.t-q.h/2;
    (d>0?dec:tls).style.marginTop=Math.abs(d)+'px';
  }
  const A=box(tls),B=box(dec),a=box(tls.closest('li')).r,b=box(dec.closest('li')).l,c1=box(tls.closest('.chip')),c2=box(dec.closest('.chip')),h=box(hop);
  if(!A.w||!B.w)return;
  const k=A.w/320,y0=A.t+A.h*58/80,y1=B.t+B.h/2,x0=A.r-20*k,x1=B.l+20*B.w/320;
  let mid;
  if(c2.l>c1.r){
    const m=(a+b)/2;mid=`C${m} ${y0} ${m} ${y1} ${b} ${y1}`;
    hop.style.setProperty('--label',Math.max(y0,y1)+24*k+'px');
  }else{
    const g1=(a+c1.r)/2,g2=(b+c2.l)/2,y=h.t+28,r=8,q=14;
    mid=`H${g1-r}Q${g1} ${y0} ${g1} ${y0+r}V${y-q}Q${g1} ${y} ${g1-q} ${y}H${g2+q}Q${g2} ${y} ${g2} ${y+q}V${y1-r}Q${g2} ${y1} ${g2+r} ${y1}H${b}`;
  }
  const full=document.createElementNS(NS,'path');full.setAttribute('d',`M${x0} ${y0}H${a}${mid}H${x1}`);
  line.setAttribute('d',`M${a} ${y0}${mid}`);
  const len=full.getTotalLength(),n=Math.max(1,Math.round(len/(40*k))),step=len/n;
  const at=d=>{const p=full.getPointAtLength(d);return`translate(${p.x}px,${p.y}px) scale(${k})`};
  group.replaceChildren();
  for(let i=0;i<n;i++){
    const g=document.createElementNS(NS,'g'),u=document.createElementNS(NS,'use');
    u.setAttribute('href','#pkOne');u.setAttribute('x',-20);u.setAttribute('y',-36);g.append(u);group.append(g);
    g.style.transform=at(i*step);
    if(!calm.matches)g.animate(Array.from({length:9},(_,j)=>({transform:at((i+j/8)*step)})),{duration:1300,iterations:Infinity}).startTime=0;
  }
  document.querySelectorAll('#how .flow').forEach(e=>e.getAnimations().forEach(m=>{m.startTime=0}));
}
const routeRO=new ResizeObserver(lay);[cpu,tls,dec].forEach(e=>routeRO.observe(e));
calm.addEventListener('change',lay);
}

{
// XMB-style wave: a thin luminous sheet seen almost edge-on. It glows where it folds.
const cv=document.getElementById('waves'),still=matchMedia('(prefers-reduced-motion:reduce)');
const gl=cv.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
if(gl){
const wave=`
uniform float t,seed,mid,amp,fr;
float wy(float u,float v){float s=seed;
  return mid+amp*(.150*sin(u*1.7+t*.30+v*.9+s)+.070*sin(u*2.9-t*.23+v*2.1+s*2.)+.028*sin(u*5.1+t*.41-v*3.3+s*3.)
  +v*.15*sin(u*1.25-t*.17+s*1.7));}
`;
const sheetV=`attribute vec2 p;varying float g,v,x;`+wave+`
void main(){float u=p.x*1.05;v=p.y;x=p.x;float d=(wy(u*fr,v+.01)-wy(u*fr,v-.01))/.02;
  g=.030/sqrt(d*d+.0016);gl_Position=vec4(u,wy(u*fr,v),0.,1.);}`;
const sheetF=`precision mediump float;varying float g,v,x;uniform vec3 col;uniform float pow_;
void main(){float i=g*pow_*pow(1.-v,.7)*(.75+.25*cos(x*1.4));vec3 c=mix(col,vec3(.78,1.,.86),smoothstep(.25,.85,g)*.55);gl_FragColor=vec4(c*i,i*.5);}`;
const dotV=`attribute vec3 p;varying float o;uniform float px;`+wave+`
void main(){float u=mod(p.x+t*.012*(.5+p.z)+1.,2.)-1.;float y=wy(u*fr,p.y)+(p.z-.5)*.22+.02*sin(t*.5+p.z*40.);
  o=pow(.5+.5*sin(t*(.5+p.z)+p.y*50.),3.)*.75;gl_PointSize=px*(1.5+2.5*fract(p.z*7.));gl_Position=vec4(u,y,0.,1.);}`;
const dotF=`precision mediump float;varying float o;void main(){float d=1.-smoothstep(.0,.5,length(gl_PointCoord-.5));float i=d*o;gl_FragColor=vec4(vec3(.7,1.,.8)*i,i);}`;
function prog(vs,fs){const p=gl.createProgram();for(const [k,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const q=gl.createShader(k);gl.shaderSource(q,(k===gl.VERTEX_SHADER?'precision highp float;':'')+s);gl.compileShader(q);if(!gl.getShaderParameter(q,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(q));gl.attachShader(p,q)}gl.linkProgram(p);
  const c={};return{p,u:n=>c[n]??(c[n]=gl.getUniformLocation(p,n)),a:gl.getAttribLocation(p,'p')}}
const N=220,M=56,DOTS=70;let sheet,dots,vb,ib,db,raf=0,seen=true,scale=1;
function init(){
  sheet=prog(sheetV,sheetF);dots=prog(dotV,dotF);
  const v=[],ix=[],d=[];
  for(let j=0;j<=M;j++)for(let i=0;i<=N;i++)v.push(i/N*2-1,j/M);
  for(let j=0;j<M;j++)for(let i=0;i<N;i++){const k=j*(N+1)+i;ix.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1)}
  for(let i=0;i<DOTS;i++)d.push(Math.random()*2-1,Math.random(),Math.random());
  const buf=(kind,data)=>{const b=gl.createBuffer();gl.bindBuffer(kind,b);gl.bufferData(kind,data,gl.STATIC_DRAW);return b};
  vb=buf(gl.ARRAY_BUFFER,new Float32Array(v));ib=buf(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix));db=buf(gl.ARRAY_BUFFER,new Float32Array(d));
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
}
// seed, height, amplitude, brightness, colour
const sheets=[[0,-.20,1.15,1.15,[.118,.843,.376]],[2.6,-.26,.95,.6,[.10,.70,.34]],[4.4,-.16,1.35,.36,[.45,.95,.62]]];
function paint(t){
  gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(sheet.p);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.enableVertexAttribArray(sheet.a);gl.vertexAttribPointer(sheet.a,2,gl.FLOAT,false,0,0);
  const set=(q,s)=>{gl.uniform1f(q.u('t'),t);gl.uniform1f(q.u('fr'),Math.max(.75,Math.min(1.7,cv.width/cv.height*1.2)));gl.uniform1f(q.u('seed'),s[0]);gl.uniform1f(q.u('mid'),s[1]);gl.uniform1f(q.u('amp'),s[2])};
  for(const s of sheets){set(sheet,s);gl.uniform1f(sheet.u('pow_'),s[3]);gl.uniform3fv(sheet.u('col'),s[4]);gl.drawElements(gl.TRIANGLES,N*M*6,gl.UNSIGNED_SHORT,0)}
  gl.useProgram(dots.p);gl.bindBuffer(gl.ARRAY_BUFFER,db);gl.enableVertexAttribArray(dots.a);gl.vertexAttribPointer(dots.a,3,gl.FLOAT,false,0,0);
  set(dots,sheets[0]);gl.uniform1f(dots.u('px'),scale);gl.drawArrays(gl.POINTS,0,DOTS);
}
const loop=ms=>{paint(ms/1000+20);raf=requestAnimationFrame(loop)};
function run(){cancelAnimationFrame(raf);if(gl.isContextLost())return;if(still.matches)paint(23);else if(seen)raf=requestAnimationFrame(loop)}
init();
const sizeRO=new ResizeObserver(()=>{const r=cv.getBoundingClientRect();scale=Math.min(devicePixelRatio||1,2);cv.width=Math.max(1,r.width*scale);cv.height=Math.max(1,r.height*scale);run()});sizeRO.observe(cv);
const seeIO=new IntersectionObserver(e=>{seen=e[0].isIntersecting;run()});seeIO.observe(cv);
still.addEventListener('change',run);
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(raf)});
cv.addEventListener('webglcontextrestored',()=>{init();run()});
}
}

{
// Fixed menu: gets a backdrop once scrolled and marks the section in view.
const bar=document.querySelector('.bar'),links=[...bar.querySelectorAll('li a')],root=document.documentElement;
const of={how:'how',themes:'themes',editor:'themes','theme-help':'themes',consoles:'consoles',install:'install'};
const secs=['demo','how','themes','editor','theme-help','consoles','install'].map(id=>document.getElementById(id)).filter(Boolean);
new ResizeObserver(()=>root.style.setProperty('--navh',bar.offsetHeight+'px')).observe(bar);
let busy=false;
function spy(){
  busy=false;bar.classList.toggle('stuck',scrollY>8);
  const line=bar.offsetHeight+innerHeight*.3;let cur=null;
  for(const s of secs)if(s.getBoundingClientRect().top<=line)cur=of[s.id]||null;
  for(const a of links){const on=a.getAttribute('href')==='#'+cur;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')}
}
addEventListener('scroll',()=>{if(!busy){busy=true;requestAnimationFrame(spy)}},{passive:true});
addEventListener('resize',spy);spy();
}
