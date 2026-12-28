// Minhas Missões Elite — área do paciente (usa sb, token, esc, view, draw do paciente.html)
let MS=null, msErr=false, msSel=null, msDay=null, msBusy=false, msMsg='';
const msDraft={};
(()=>{const s=document.createElement('style');s.textContent=`
.ms-hero{margin-top:14px;padding:20px 18px 18px}
.ms-hero h2{font-size:29px;margin-top:3px}.ms-head{display:flex;gap:14px;align-items:center}
.ms-home{display:block;width:100%;box-sizing:border-box;text-align:left;font:inherit;color:inherit;cursor:pointer;transition:transform .15s}
.ms-home:active{transform:scale(.985)}
.ms-home:focus-visible,.ms-dot:focus-visible,.ms-pick button:focus-visible{outline:2px solid var(--mg2);outline-offset:2px}
.ms-note{margin-top:12px;padding-top:12px;border-top:1px solid color-mix(in srgb,var(--mg) 22%,transparent);display:flex;justify-content:space-between;gap:10px;font-weight:700;font-size:14px;color:var(--mg2)}
.ms-stats{display:flex;align-items:center;gap:16px;margin-top:16px}.ms-stats b{display:block;font:700 26px/1.1 "Barlow Condensed",sans-serif}
.ms-quote{margin-top:14px;padding:16px 18px;border-radius:18px;border:1px solid var(--line);border-color:color-mix(in srgb,var(--mg) 26%,transparent);background:var(--mcard);white-space:pre-line}
.ms-quote .ms-k{margin-bottom:8px}
.ms-days{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin:20px 0 6px}
.ms-dot{all:unset;box-sizing:border-box;cursor:pointer;text-align:center;height:50px;border-radius:14px;border:1px solid color-mix(in srgb,var(--mg) 40%,transparent);background:var(--mtile);font:700 21px/48px "Barlow Condensed",sans-serif;box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 8px 14px -10px #000;transition:transform .15s}
.ms-dot.done{background:var(--mmetal);border-color:var(--mg2);color:var(--onacc);box-shadow:inset 0 1px 0 rgba(255,255,255,.7),0 0 14px -4px color-mix(in srgb,var(--mg) 80%,transparent)}
.ms-dot.lock{opacity:.38}.ms-dot[aria-current=true]{transform:translateY(-3px);outline:2px solid var(--mg2);outline-offset:1px}
.ms-act{padding:22px 18px 18px;margin-top:14px}.ms-act h3{font:italic 700 29px/1.1 "Barlow Condensed",sans-serif;margin:8px 0 8px}
.ms-pick{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0 12px}
.ms-pick button{all:unset;box-sizing:border-box;cursor:pointer;display:grid;place-items:center;text-align:center;min-height:54px;padding:8px 4px;border:1px solid var(--line);border-radius:14px;background:var(--panel);font-size:13px;font-weight:700;line-height:1.25}
.ms-pick button[aria-pressed=true]{border-color:var(--mg2);background:var(--mtile);color:var(--mg2);box-shadow:inset 0 1px 0 rgba(255,255,255,.2),0 0 18px -8px color-mix(in srgb,var(--mg) 90%,transparent)}
.ms-act textarea{width:100%;box-sizing:border-box;min-height:100px;font:inherit;font-size:16px;color:var(--bone);background:var(--field);border:1px solid var(--line);border-radius:14px;padding:13px}
.ms-act textarea:focus{outline:none;border-color:var(--mg);box-shadow:0 0 0 3px color-mix(in srgb,var(--mg) 22%,transparent)}
.ms-btn{all:unset;box-sizing:border-box;display:block;width:100%;text-align:center;cursor:pointer;padding:15px;border-radius:14px;margin-top:10px;letter-spacing:.02em}
.ms-btn:disabled{opacity:.6}.ms-btn:focus-visible{outline:2px solid var(--bone);outline-offset:2px}
.ms-done li{padding:10px 0;border-bottom:1px solid var(--line)}
.ms-flag{position:relative}.tab.ms-flag::after{content:"";position:absolute;top:5px;right:calc(50% - 21px);width:10px;height:10px;border-radius:50%;background:var(--mmetal);box-shadow:0 0 8px var(--mg2)}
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

async function msLoad(){
  const {data,error}=await sb.rpc('patient_missions_list',{p_token:token});
  msErr=!!error; if(!error) MS=data.items||[];
}
const msOpen=()=>(MS||[]).find(m=>m.status==='active'||m.status==='paused');
const msCurDay=m=>Math.min(7,Math.max(1,msDiff(msToday(),m.start_date)+1));
const msNewFb=m=>(m.feedback||[]).some(f=>f.new);
const msAlert=()=>(MS||[]).some(m=>msNewFb(m)||(m.status!=='paused'&&!m.seen&&m.status==='active'));
// aviso interno (dentro do app): o mais importante primeiro
function msNotice(m){
  if(msNewFb(m)) return 'Seu Nutri deixou um retorno para você';
  if(m.status==='completed') return 'Missão concluída';
  if(m.status==='paused') return 'Missão pausada por enquanto';
  const d=msDiff(msToday(),m.start_date);
  if(d<0) return `${m.seen?'Começa':'Nova missão: começa'} em ${msDate(m.start_date)}`;
  if(!m.seen) return 'Nova missão para você';
  if(d>6) return 'Período encerrado: você ainda pode completar as atividades';
  const a=m.activities[d], late=m.activities.slice(0,d).filter(x=>!x.done&&!x.outcome).length;
  if(!a.done&&!a.outcome) return (d===6?'Último dia: ':'')+`Atividade do dia ${d+1} disponível`+(late?` e ${late} pendente${late>1?'s':''}`:'');
  if(late) return `${late} atividade${late>1?'s':''} pendente${late>1?'s':''}, se quiser retomar`;
  return d>=5?'Sua missão está chegando ao fim':'Registro de hoje feito';
}
function msHomeCard(){
  const m=msOpen()||(MS||[]).find(x=>x.status==='completed'&&msNewFb(x)); if(!m) return '';
  const n=m.activities.filter(a=>a.done).length;
  return `<button class="ms-hero ms-lux ms-home" data-ms="${m.id}"><span class="ms-mark" aria-hidden="true">${msIcon(m.code)}</span><div class="ms-head">${msMedal(m.code,58)}<div style="flex:1"><div class="ms-k">Missão Elite</div><h2>${esc(m.name)}</h2></div></div>
    ${msBar(m.activities)}<div class="obs">${n} de 7 concluídas · ${msPct(n)}%</div><div class="ms-note"><span>${esc(msNotice(m))}</span><span aria-hidden="true">›</span></div></button>`;
}
function msHtml(){
  if(MS===null) return msErr?'<p class="empty">Não consegui carregar suas missões. Verifique a internet e tente de novo.</p>':'<p class="empty">Carregando…</p>';
  const title='<div class="ms-k">Método Elite</div><h2 class="ms-title">Minhas Missões Elite</h2>';
  if(!MS.length) return title+'<p class="empty">Nenhuma missão por enquanto. Quando seu Nutri ativar uma, ela aparece aqui.</p>';
  const m=MS.find(x=>x.id===msSel)||msOpen()||MS[0]; msSel=m.id;
  const n=m.activities.filter(a=>a.done).length;
  if(!msDay||msDay.m!==m.id) msDay={m:m.id,d:m.status==='active'||m.status==='paused'?msCurDay(m):1};
  const a=m.activities[msDay.d-1], started=msDiff(msToday(),m.start_date)>=0;
  const dr=msDraft[a.id]||(msDraft[a.id]={note:a.note||'',out:a.outcome||null});
  const done=m.activities.filter(x=>x.done||x.outcome||x.note), others=MS.filter(x=>x.id!==m.id);
  return title+`
  <section class="ms-hero ms-lux"><span class="ms-mark" aria-hidden="true">${msIcon(m.code)}</span><div class="ms-head">${msMedal(m.code,64)}<div><div class="ms-k">${esc(m.category)}</div><h2>${esc(m.name)}</h2></div></div>
    <div class="ms-stats">${msRing(n)}<div><b>${n} de 7 atividades</b><div class="obs">${MS_STATUS[m.status]} · ${msDate(m.start_date)} a ${msDate(m.end_date)}</div></div></div>${msBar(m.activities)}</section>
  <div class="ms-quote"><div class="ms-k">Mensagem do seu Nutri</div>${esc(m.intro)}</div>
  <p class="obs" style="margin-top:12px"><b>Objetivo:</b> ${esc(m.objective)}</p>
  ${(m.feedback||[]).map(f=>`<div class="ms-quote"><div class="ms-k">Retorno do Nutri · ${new Date(f.created_at).toLocaleDateString('pt-BR')}${f.new?' · novo':''}</div>${esc(f.body)}</div>`).join('')}
  ${m.closing?`<div class="ms-hero ms-lux"><div class="ms-k">Encerramento</div><p style="margin-top:6px">${esc(m.closing)}</p></div>`:''}
  <div class="ms-days" role="tablist" aria-label="Dias da missão">${m.activities.map(x=>`<button class="ms-dot ${x.done?'done':''} ${x.instruction?'':'lock'}" role="tab" data-msd="${x.day}" aria-current="${x.day===msDay.d}" aria-label="Dia ${x.day}${x.done?', concluído':''}">${x.day}</button>`).join('')}</div>
  <section class="ms-lux ms-act"><div class="ms-k">Dia ${a.day}${started&&m.status==='active'&&a.day===msCurDay(m)&&msDiff(msToday(),m.start_date)<7?' · hoje':''}</div><h3>${esc(a.title)}</h3>
   ${a.instruction?`<p>${esc(a.instruction)}</p>`:`<p class="obs">${m.status==='paused'?'A missão está pausada.':`Libera em ${msDate(msAddDays(m.start_date,a.day-1))}.`}</p>`}
   ${a.open?`<p style="margin-top:16px;font-weight:700">${esc(m.question)}</p>
     <textarea id="msNote" maxlength="2000" placeholder="Escreva o que aconteceu (opcional)">${esc(dr.note)}</textarea>
     <p class="obs" style="margin-top:12px">Como foi a atividade?</p>
     <div class="ms-pick">${Object.entries(MS_OUT).map(([k,l])=>`<button type="button" data-mso="${k}" aria-pressed="${dr.out===k}">${l}</button>`).join('')}</div>
     ${dr.out==='nao_consegui'?'<p class="obs">Tudo bem. Registrar o que dificultou também ajuda no seu acompanhamento.</p>':''}
     <button class="ms-btn ms-metal" id="msSave" ${msBusy?'disabled':''}>${msBusy?'Salvando…':dr.out==='nao_consegui'?'Salvar registro':a.done?'Salvar alterações':'Marcar como concluída'}</button>
     ${a.done?'<p style="text-align:center;margin-top:10px"><button class="dlink" id="msUndo">Desmarcar como concluída</button></p>':''}`
    :(a.done||a.outcome||a.note)?`<p class="obs" style="margin-top:10px">${a.outcome?MS_OUT[a.outcome]:a.done?'Concluída':''}</p>${a.note?`<p style="white-space:pre-line">${esc(a.note)}</p>`:''}`:''}
   <p class="obs" id="msMsg" role="status" style="margin-top:8px">${esc(msMsg)}</p>
   ${a.open?`<p style="text-align:center"><button class="dlink" id="msSom" aria-pressed="${msSoundOn()}">Som da conquista: ${msSoundOn()?'ligado':'desligado'}</button></p>`:''}</section>
  ${done.length?`<details class="card"><summary style="cursor:pointer;font-weight:700">Seus registros (${done.length})</summary><ul class="ms-done">${done.map(x=>`<li><b>Dia ${x.day} · ${esc(x.title)}</b><div class="obs">${[x.done?'Concluída':'Não concluída',x.outcome&&MS_OUT[x.outcome]].filter(Boolean).join(' · ')}</div>${x.note?`<div style="white-space:pre-line">${esc(x.note)}</div>`:''}</li>`).join('')}</ul></details>`:''}
  ${others.length?`<h2 style="font-size:22px;margin-top:22px">Outras missões</h2>${others.map(o=>`<button class="mrow" data-ms="${o.id}">${msMedal(o.code,40)}<span><b>${esc(o.name)}</b><small>${MS_STATUS[o.status]} · ${o.activities.filter(x=>x.done).length} de 7 · ${msDate(o.start_date)}</small></span><span class="go">›</span></button>`).join('')}`:''}`;
}
function msSeen(){
  const m=(MS||[]).find(x=>x.id===msSel); if(!m||(m.seen&&!msNewFb(m))) return;
  m.seen=true; // o selo "novo" some na próxima abertura
  sb.rpc('patient_mission_seen',{p_token:token,p_mission:m.id}).then(({error})=>{if(!error) setTimeout(()=>(m.feedback||[]).forEach(f=>f.new=false),4000)});
}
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
function msBind(){
  app.querySelectorAll('[data-ms]').forEach(b=>b.onclick=()=>{view='missoes';msSel=b.dataset.ms;msDay=null;msMsg='';draw();window.scrollTo(0,0)});
  if(view!=='missoes'||!MS||!MS.length) return;
  msSeen();
  const m=MS.find(x=>x.id===msSel), a=m.activities[msDay.d-1], dr=msDraft[a.id], ta=document.getElementById('msNote');
  if(ta) ta.oninput=()=>{dr.note=ta.value;dr.dirty=true};
  app.querySelectorAll('[data-msd]').forEach(b=>b.onclick=()=>{msDay.d=+b.dataset.msd;msMsg='';draw()});
  app.querySelectorAll('[data-mso]').forEach(b=>b.onclick=()=>{dr.out=dr.out===b.dataset.mso?null:b.dataset.mso;dr.dirty=true;draw()});
  const save=async done=>{
    if(msBusy) return; msBusy=true; msMsg=''; draw();
    const {data,error}=await sb.rpc('patient_mission_save',{p_token:token,p_activity:a.id,p_done:done,p_outcome:dr.out,p_note:dr.note});
    msBusy=false;
    if(error){msMsg='Não consegui salvar. Seu texto continua aqui: verifique a internet e tente de novo.';draw();return}
    const nova=done&&!a.done;
    delete msDraft[a.id]; await msLoad(); msMsg=data==='completed'?'Você completou as 7 atividades.':'Registro salvo.'; draw();
    if(nova){const n=m.activities.filter(x=>x.done&&x.id!==a.id).length+1;
      if(data==='completed') msCelebrate('Missão completa!','Os 7 dias foram concluídos. Parabéns pela constância.',true);
      else msCelebrate('Tarefa concluída!',`Dia ${a.day} feito · ${n} de 7`)}
  };
  const sv=document.getElementById('msSave'); if(sv) sv.onclick=()=>{msAudio();save(dr.out!=='nao_consegui')};
  const som=document.getElementById('msSom'); if(som) som.onclick=()=>{try{localStorage.setItem('ms_som',msSoundOn()?'0':'1')}catch{};msAudio();if(msSoundOn())msSound(false);draw()};
  const un=document.getElementById('msUndo'); if(un) un.onclick=()=>{if(dr.out!=='nao_consegui'&&confirm('Desmarcar esta atividade como concluída?'))save(false)};
}
// recarrega ao voltar para o app (libera o dia novo e mostra retorno)
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&token&&MS!==null) msLoad().then(()=>{if(!msBusy&&!document.activeElement?.matches('textarea,input')) draw()})});
