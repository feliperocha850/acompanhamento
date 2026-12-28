// Comemoração (animação e som) — usada nas Missões Elite e na Análise de Evolução ELITE
(()=>{const s=document.createElement('style');s.textContent=`
.ms-party{position:fixed;inset:0;z-index:200;display:grid;place-items:center;padding:24px;background:color-mix(in srgb,var(--ink) 72%,transparent);animation:msIn .2s both}
.ms-party.out{opacity:0;transition:opacity .25s}
.ms-party canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.ms-win{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;width:min(300px,100%);box-sizing:border-box;padding:28px 22px 24px;animation:msPop .5s cubic-bezier(.2,1.7,.4,1) both}
.ms-win b{font:italic 700 34px/1.05 "Barlow Condensed",sans-serif;margin-top:12px}.ms-win>span:last-child{color:var(--soft);font-weight:600}
.ms-check{position:relative;display:grid;place-items:center;width:96px;height:96px;border-radius:50%;background:var(--mmetal);box-shadow:0 0 34px -4px var(--mg2),inset 0 2px 0 rgba(255,255,255,.6)}
.ms-check svg{width:58px;height:58px;fill:none;stroke:var(--onacc);stroke-width:3.2;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:24;animation:msDraw .45s .2s ease-out both}
.ms-check i{position:absolute;inset:0;border-radius:50%;border:2px solid var(--mg2);animation:msRipple 1s .25s ease-out both}.ms-check i+i{animation-delay:.55s}
.big .ms-check{width:116px;height:116px}.big .ms-win b{font-size:40px}
@keyframes msIn{from{opacity:0}}@keyframes msPop{from{opacity:0;transform:scale(.5)}}
@keyframes msDraw{from{stroke-dashoffset:24}to{stroke-dashoffset:0}}
@keyframes msRipple{from{opacity:.9}to{opacity:0;transform:scale(1.9)}}
@media (prefers-reduced-motion:reduce){.ms-party *,.ms-party{animation:none!important}.ms-check i{display:none}}
`;document.head.appendChild(s)})();
// som de conquista, gerado no próprio aparelho (sem arquivo de áudio)
let msAC=null;
const msSoundOn=()=>{try{return localStorage.getItem('ms_som')!=='0'}catch{return true}};
// precisa ser chamado dentro do toque, senão o celular bloqueia o áudio
function msAudio(){if(!msSoundOn())return;try{msAC||=new (window.AudioContext||window.webkitAudioContext)();if(msAC.state!=='running')msAC.resume().catch(()=>{})}catch{}}
function msSound(big,ctx=msAC){
  if(!ctx) return;
  const t0=ctx.currentTime+.02,out=ctx.createGain(); out.gain.value=.5; out.connect(ctx.destination);
  const nota=(f,quando,dur,vol,tipo='sine')=>{const o=ctx.createOscillator(),g=ctx.createGain(),t=t0+quando;o.type=tipo;o.frequency.setValueAtTime(f,t);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(out);o.start(t);o.stop(t+dur+.05)};
  const sino=(f,quando,dur,vol)=>{nota(f,quando,dur,vol,'triangle');nota(f*2,quando,dur*.6,vol*.35);nota(f*3,quando,dur*.3,vol*.12)};
  // estouro grave + brilho
  const estouro=quando=>{const o=ctx.createOscillator(),g=ctx.createGain(),t=t0+quando;o.frequency.setValueAtTime(170,t);o.frequency.exponentialRampToValueAtTime(45,t+.22);
    g.gain.setValueAtTime(.5,t);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(g);g.connect(out);o.start(t);o.stop(t+.35)};
  estouro(0);
  if(!big){sino(659.25,0,.35,.35);sino(987.77,.09,.4,.35);sino(1318.5,.18,.8,.4);return}
  [523.25,659.25,783.99].forEach((f,i)=>sino(f,i*.11,.4,.34));
  [1046.5,1318.5,1567.98].forEach(f=>sino(f,.36,1.5,.2));
  estouro(.36);[2093,2637,3136,2637,3136,4186].forEach((f,i)=>nota(f,.7+i*.09,.3,.07));
}
// comemoração ao concluir uma tarefa (big = missão inteira)
function msCelebrate(title,sub,big){
  document.querySelector('.ms-party')?.remove();
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const o=document.createElement('div'); o.className='ms-party'+(big?' big':''); o.setAttribute('role','status');
  o.innerHTML=`<canvas aria-hidden="true"></canvas><div class="ms-win ms-lux"><span class="ms-check"><i></i><i></i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span><b>${title}</b><span>${sub}</span></div>`;
  document.body.appendChild(o);
  let raf=0; const close=()=>{cancelAnimationFrame(raf);clearTimeout(t);o.classList.add('out');setTimeout(()=>o.remove(),260)};
  const t=setTimeout(close,big?4600:2500); o.onclick=close;
  if(msSoundOn()) try{msSound(big)}catch{}
  if(calm) return;
  try{navigator.vibrate?.(big?[40,60,40,60,120]:[35,50,70])}catch{}
  const c=o.querySelector('canvas'),x=c.getContext('2d'),k=Math.min(2,devicePixelRatio||1),W=innerWidth,H=innerHeight;
  c.width=W*k;c.height=H*k;x.scale(k,k);
  const css=getComputedStyle(document.documentElement),cor=['--gold','--gold2','--gold2','--bone'].map(v=>css.getPropertyValue(v).trim()||'#2fe08b');
  const P=[],boom=(px,py,n,v)=>{for(let i=0;i<n;i++){const a=Math.random()*6.283,f=v*(.35+Math.random()*.75);P.push({x:px,y:py,vx:Math.cos(a)*f,vy:Math.sin(a)*f-2.5,s:3+Math.random()*5,r:a,vr:(Math.random()-.5)*.4,c:cor[i%4],l:1,d:.008+Math.random()*.01,q:i%3})}};
  boom(W/2,H*.4,big?150:90,big?12:10);
  const later=big?[[350,.22,.28],[700,.78,.24],[1100,.5,.18],[1600,.3,.55],[1900,.72,.5]]:[];
  let ini=0,ant=0;
  const step=now=>{ini||=now;const dt=Math.min(3,(now-(ant||now))/16.7)||1;ant=now;
    while(later.length&&now-ini>later[0][0]){const [,a,b]=later.shift();boom(W*a,H*b,60,8)}
    x.clearRect(0,0,W,H);
    const onda=(now-ini)/550; if(onda<1){x.globalAlpha=1-onda;x.strokeStyle=cor[1];x.lineWidth=6*(1-onda)+1;x.beginPath();x.arc(W/2,H*.4,40+onda*W*.7,0,6.283);x.stroke()}
    for(const p of P){ if(p.l<=0)continue; p.vx*=.975;p.vy=p.vy*.975+.22*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.vr*dt;p.l-=p.d*dt;
      x.save();x.globalAlpha=Math.max(0,Math.min(1,p.l*1.6));x.translate(p.x,p.y);x.rotate(p.r);x.fillStyle=x.strokeStyle=p.c;x.shadowColor=p.c;x.shadowBlur=8;
      if(p.q===0)x.fillRect(-p.s/2,-p.s,p.s,p.s*2);else if(p.q===1){x.beginPath();x.arc(0,0,p.s/2,0,6.283);x.fill()}else{x.lineWidth=2;x.beginPath();x.moveTo(-p.s*1.6,0);x.lineTo(p.s*1.6,0);x.stroke()}
      x.restore()}
    if(o.isConnected&&(later.length||P.some(p=>p.l>0))) raf=requestAnimationFrame(step);
  };
  raf=requestAnimationFrame(step);
}
