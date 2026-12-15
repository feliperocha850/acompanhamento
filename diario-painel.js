// Diário alimentar e hidratação — painel (ficha do paciente): seção recolhível, calendário mensal e curtida do Felipe
const dLit=ml=>`${(ml/1000).toLocaleString('pt-BR',{maximumFractionDigits:2})} L`;
const dSpDay=d=>new Date(d).toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'});
const dSpTime=d=>new Date(d).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit',timeZone:'America/Sao_Paulo'});
const fmtKg=v=>(+v).toLocaleString('pt-BR',{maximumFractionDigits:1});
const dMonthStep=(ym,n)=>{let [y,m]=ym.split('-').map(Number); m+=n; while(m>12){m-=12;y++} while(m<1){m+=12;y--} return `${y}-${String(m).padStart(2,'0')}`};
const dMonthName=ym=>{const t=new Date(ym+'-15T12:00:00').toLocaleDateString('pt-BR',{month:'long',year:'numeric'});return t[0].toUpperCase()+t.slice(1)};

const DS={pid:null,open:false,ym:null,sel:null,es:[],water:{},kg:null,unseen:0,urls:{}};

(()=>{const old=document.getElementById('diaCss'); if(old) old.remove(); const s=document.createElement('style'); s.id='diaCss'; s.textContent=`
.dcal-wrap{margin-top:14px;padding:18px 18px 20px;border-radius:22px;border:1px solid var(--line);background:linear-gradient(160deg,var(--panel2),var(--panel) 62%);box-shadow:0 18px 40px -26px #000}
.dcal-nav{display:flex;align-items:center;gap:12px;margin:0 0 16px}
.dcal-nav h3{margin:0;flex:1;text-align:center;font:600 30px/1 "Cormorant Garamond",serif;letter-spacing:.01em;color:var(--bone)}
.dcal-arrow{all:unset;cursor:pointer;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;border:1px solid var(--line);color:var(--gold2);font-size:20px;line-height:1;transition:border-color .15s,background .15s}
.dcal-arrow:hover{border-color:var(--gold);background:color-mix(in srgb,var(--gold) 12%,transparent)}
.dcal-arrow:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
.dcal-arrow[disabled]{opacity:.3;cursor:default;pointer-events:none}
.dcal{display:grid;grid-template-columns:repeat(7,1fr);gap:7px}
.dcal-h{font-size:12px;font-weight:700;letter-spacing:.14em;color:var(--mute);text-align:center;padding:0 0 4px}
.dcal-d{all:unset;box-sizing:border-box;cursor:pointer;position:relative;min-height:66px;border:1px solid color-mix(in srgb,var(--line) 70%,transparent);border-radius:14px;padding:8px 9px 9px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;
  background:color-mix(in srgb,var(--gold) var(--h,0%),var(--panel));transition:transform .15s,border-color .15s,box-shadow .15s}
.dcal-d:hover{border-color:var(--gold2);transform:translateY(-2px)}
.dcal-d:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
.dcal-d.off{visibility:hidden;pointer-events:none}
.dcal-d b{font:600 18px/1 "Barlow Condensed",sans-serif;color:var(--soft)}
.dcal-d.has b{color:var(--bone)}
.dcal-d.today b{color:var(--onacc);background:var(--gold);border-radius:999px;min-width:26px;height:26px;padding:0 7px;display:inline-grid;place-items:center;margin:-3px 0 0 -4px;align-self:flex-start}
.dcal-d.sel{border-color:var(--gold);box-shadow:0 0 0 1px var(--gold),0 10px 26px -10px color-mix(in srgb,var(--gold) 70%,transparent)}
.dcal-d .dots{display:flex;gap:3px;flex-wrap:wrap;min-height:6px}
.dcal-d .dots i{width:6px;height:6px;border-radius:50%;background:var(--gold2);opacity:.85}
.dcal-d .dots i.n{background:var(--gold);opacity:1;box-shadow:0 0 6px var(--gold)}
.dcal-d .wb{position:absolute;left:0;right:0;bottom:0;height:3px;background:transparent}
.dcal-d .wb::after{content:"";display:block;height:100%;width:var(--w,0%);background:linear-gradient(90deg,var(--gold2),var(--gold));border-radius:0 3px 3px 0}
.dcal-leg{display:flex;gap:16px;flex-wrap:wrap;margin-top:14px;font-size:12.5px;color:var(--mute)}
.dcal-leg span{display:inline-flex;align-items:center;gap:6px}
.dcal-leg i{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--gold2)}
.dcal-leg i.n{background:var(--gold);box-shadow:0 0 6px var(--gold)}
.dcal-leg u{display:inline-block;width:16px;height:3px;border-radius:3px;background:linear-gradient(90deg,var(--gold2),var(--gold))}
.dday{margin-top:16px;padding:20px;border-radius:22px;border:1px solid var(--line);background:linear-gradient(160deg,var(--panel2),var(--panel) 62%)}
.dday-h{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:6px}
.dday-h h3{margin:0;font:600 28px/1 "Cormorant Garamond",serif;text-transform:capitalize;color:var(--bone)}
.dwat{margin-left:auto;display:flex;align-items:center;gap:10px;font-size:13.5px;color:var(--soft)}
.dwat .bar{width:110px;height:5px;border-radius:5px;background:var(--line);overflow:hidden}
.dwat .bar i{display:block;height:100%;width:var(--w,0%);background:linear-gradient(90deg,var(--gold2),var(--gold));border-radius:5px}
.dm{display:flex;gap:18px;flex-wrap:wrap;padding:18px 0;border-top:1px solid color-mix(in srgb,var(--line) 80%,transparent);margin-top:12px}
.dm-ph{width:150px;height:150px;flex:none;border-radius:18px;overflow:hidden;border:1px solid var(--line);box-shadow:0 14px 28px -18px #000;transition:transform .15s}
.dm-ph:hover{transform:scale(1.02)}
.dm-ph img{width:100%;height:100%;object-fit:cover;display:block}
.dm-b{flex:1;min-width:230px}
.dm-t{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.dm-t b{font:600 22px/1.1 "Barlow Condensed",sans-serif;color:var(--bone)}
.dm-t span{color:var(--mute);font-size:13.5px}
.dm-t em{font-style:normal;font-size:11.5px;font-weight:700;padding:1px 9px;border-radius:999px;background:var(--gold);color:var(--onacc);box-shadow:0 0 10px color-mix(in srgb,var(--gold) 60%,transparent)}
.dm-d{white-space:pre-line;margin-top:6px;color:var(--soft)}
.dm textarea{margin-top:10px;border-radius:12px}
.dm-f{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:8px}
.dlike{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border:1px solid var(--line);border-radius:999px;color:var(--soft);font-size:13.5px;font-weight:700;transition:all .12s}
.dlike svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round}
.dlike:hover{border-color:var(--red);color:var(--red)}
.dlike:focus-visible{outline:2px solid var(--gold)}
.dlike.on{color:var(--red);border-color:var(--red)}
.dlike.on svg{fill:currentColor}
@media (max-width:600px){.dday{padding:14px}.dm-ph{width:100%;height:200px}.dwat{margin-left:0}.dcal-wrap{padding:12px 10px 14px;border-radius:18px}.dcal{gap:4px}.dcal-d{min-height:52px;padding:5px 5px 7px;border-radius:10px}.dcal-d b{font-size:15px}.dcal-d .dots i{width:5px;height:5px}.dcal-nav h3{font-size:24px}}
@media (prefers-reduced-motion:reduce){.dcal-d{transition:none}.dcal-d:hover{transform:none}}
`; document.head.appendChild(s)})();

const HEART='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 3.6 4.5 6.8 4.5c2 0 3.6 1.1 5.2 3 1.6-1.9 3.2-3 5.2-3 3.2 0 5.2 3.1 4 6.6-1.7 4.8-9.2 9.4-9.2 9.4z"/></svg>';

async function diarySection(p){
  const box=document.getElementById('diarySec'); if(!box) return;
  if(DS.pid!==p.id) Object.assign(DS,{pid:p.id,open:false,ym:dSpDay(Date.now()).slice(0,7),sel:null,urls:{}});
  await diaryLoad(p);
  const byDay=dDays();
  if(!DS.sel||DS.sel.slice(0,7)!==DS.ym){ // seleciona hoje (se for o mês) ou o último dia com registro do mês
    const t=dSpDay(Date.now()), ks=Object.keys(byDay).sort();
    DS.sel=(t.slice(0,7)===DS.ym&&(byDay[t]||DS.water[t]))?t:(ks.length?ks[ks.length-1]:null)}
  await diaryUrls();
  diaryDraw(p);
}

async function diaryLoad(p){
  const a=`${DS.ym}-01T00:00:00-03:00`, b=`${dMonthStep(DS.ym,1)}-01T00:00:00-03:00`;
  const [es,ws,an,un]=await Promise.all([
    q(sb.from('food_diary').select('*').eq('patient_id',p.id).gte('eaten_at',a).lt('eaten_at',b).order('eaten_at',{ascending:true})),
    q(sb.from('water_log').select('logged_at,ml').eq('patient_id',p.id).gte('logged_at',a).lt('logged_at',b)),
    q(sb.from('anthropometry').select('weight_kg').eq('patient_id',p.id).order('measured_on',{ascending:false}).limit(1)),
    sb.from('food_diary').select('id',{count:'exact',head:true}).eq('patient_id',p.id).is('seen_at',null)]);
  DS.es=es; DS.kg=an[0]?.weight_kg; DS.unseen=un.count||0;
  DS.water={}; for(const w of ws){const k=dSpDay(w.logged_at); DS.water[k]=(DS.water[k]||0)+w.ml}
}
function dDays(){const m={}; for(const e of DS.es)(m[dSpDay(e.eaten_at)] ||= []).push(e); return m}
async function diaryUrls(){
  const byDay=dDays(), paths=(byDay[DS.sel]||[]).map(e=>e.photo_path).filter(x=>x&&!DS.urls[x]);
  if(!paths.length) return;
  const {data}=await sb.storage.from('diario').createSignedUrls(paths,3600); for(const x of data||[]) if(x.signedUrl) DS.urls[x.path]=x.signedUrl;
}

function diaryDraw(p){
  const box=document.getElementById('diarySec'); if(!box) return;
  const byDay=dDays(), goal=p.water_goal_ml, kg=DS.kg, sug=kg?Math.round(kg*35/50)*50:null;
  const wDays=Object.keys(DS.water).length, wAvg=wDays?Object.values(DS.water).reduce((a,b)=>a+b,0)/wDays:0;
  const today=dSpDay(Date.now()), [Y,M]=DS.ym.split('-').map(Number);
  const lead=new Date(`${DS.ym}-01T12:00:00`).getDay(), nd=new Date(Y,M,0).getDate();
  const dLbl=k=>{const y=dSpDay(Date.now()-864e5);return k===today?'Hoje':k===y?'Ontem':new Date(k+'T12:00').toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'2-digit'})};
  let cells=['D','S','T','Q','Q','S','S'].map(x=>`<div class="dcal-h">${x}</div>`).join('')+'<span class="dcal-d off"></span>'.repeat(lead);
  for(let n=1;n<=nd;n++){const k=`${DS.ym}-${String(n).padStart(2,'0')}`, es=byDay[k]||[], nw=es.filter(e=>!e.seen_at).length, w=DS.water[k];
    const dots=es.slice(0,8).map(e=>`<i${e.seen_at?'':' class="n"'}></i>`).join('');
    cells+=`<button class="dcal-d${k===today?' today':''}${es.length||w?' has':''}${k===DS.sel?' sel':''}" data-d="${k}" style="--h:${Math.min(es.length*4,24)}%;--w:${w?Math.min(100,Math.round(w/(goal||2500)*100)):0}%" aria-label="${n} do mês${es.length?`, ${es.length} refeições`:''}${nw?', com novidade':''}${w?`, água ${dLit(w)}`:''}"><b>${n}</b><span class="dots">${dots}</span>${w?'<span class="wb"></span>':''}</button>`}
  const es=byDay[DS.sel]||[];
  box.innerHTML=`<details class="fold" id="diaFold" ${DS.open?'open':''}><summary><h2>Diário e água${DS.unseen?` <span class="pill open" id="dpill">${DS.unseen} ${DS.unseen===1?'novo':'novos'}</span>`:''}</h2></summary>
   <div class="box"><div class="row" style="flex-wrap:wrap;gap:16px;align-items:flex-end">
     <div><div class="meta">Meta de água por dia</div><div class="row" style="gap:6px"><input id="wg" inputmode="numeric" value="${goal||''}" placeholder="${sug||2500}" style="width:100px"><span class="meta">ml</span><button class="btn" id="wgs">Salvar meta</button></div>
       <div class="meta" style="margin-top:4px">${sug?`Referência de 35 ml/kg com ${fmtKg(kg)} kg: ${sug.toLocaleString('pt-BR')} ml.`:'Com uma antropometria registrada, aparece a referência de 35 ml/kg.'}</div></div>
     <span class="spacer"></span>
     <div><div class="meta">Média de água no mês</div><b>${wDays?dLit(wAvg):'—'}</b>${goal&&wDays?` <span class="meta">(${Math.round(wAvg/goal*100)}% da meta)</span>`:''}</div>
     <div><div class="meta">Refeições no mês</div><b>${DS.es.length}</b></div></div></div>
   <div class="dcal-wrap"><div class="dcal-nav"><button class="dcal-arrow" id="dprev" aria-label="Mês anterior">‹</button><h3>${dMonthName(DS.ym)}</h3><button class="dcal-arrow" id="dnext" aria-label="Próximo mês" ${DS.ym>=today.slice(0,7)?'disabled':''}>›</button></div>
   <div class="dcal">${cells}</div>
   <div class="dcal-leg"><span><i></i>refeição registrada</span><span><i class="n"></i>novidade</span><span><u></u>água em relação à meta</span></div></div>
   ${DS.sel?`<div class="dday"><div class="dday-h"><h3>${dLbl(DS.sel)}</h3>${DS.water[DS.sel]?`<div class="dwat"><span>água ${dLit(DS.water[DS.sel])}${goal?` · ${Math.round(DS.water[DS.sel]/goal*100)}%`:''}</span>${goal?`<div class="bar"><i style="--w:${Math.min(100,Math.round(DS.water[DS.sel]/goal*100))}%"></i></div>`:''}</div>`:'<span class="meta dwat">água não registrada</span>'}</div>
     ${es.map(e=>`<div class="dm">
       ${e.photo_path&&DS.urls[e.photo_path]?`<a class="dm-ph" href="${esc(DS.urls[e.photo_path])}" target="_blank" rel="noopener"><img src="${esc(DS.urls[e.photo_path])}" alt="Foto da refeição"></a>`:''}
       <div class="dm-b"><div class="dm-t"><b>${esc(e.meal||'Refeição')}</b><span>${dSpTime(e.eaten_at)}</span>${!e.seen_at?'<em>novo</em>':''}</div>
         ${e.description?`<div class="dm-d">${esc(e.description)}</div>`:''}
         <textarea data-cn="${e.id}" rows="2" placeholder="Comentário para o paciente (ele vê no diário)">${esc(e.coach_note||'')}</textarea>
         <div class="dm-f"><button class="dlike${e.coach_liked_at?' on':''}" data-lk="${e.id}" aria-pressed="${e.coach_liked_at?'true':'false'}" title="${e.coach_liked_at?'Remover curtida':'Curtir (o paciente vê)'}">${HEART}<span>${e.coach_liked_at?'Curtido':'Curtir'}</span></button><span class="meta">${e.coach_note_at?`Comentado ${dth(e.coach_note_at)}`:''}</span><span class="spacer"></span><button class="btn ghost" data-cs="${e.id}">Salvar comentário</button></div></div></div>`).join('')||'<p class="meta" style="margin:12px 0 0">Sem refeições registradas neste dia.</p>'}</div>`
     :'<p class="meta" style="margin-top:12px">Nenhum registro neste mês. Ele acessa pela aba "Diário" no link do plano.</p>'}</details>`;
  const fold=box.querySelector('#diaFold'); fold.addEventListener('toggle',()=>{DS.open=fold.open});
  box.querySelector('#wgs').onclick=async()=>{const wg=box.querySelector('#wg'), v=wg.value.trim()?+wg.value.replace(/\D/g,''):null;
    if(v!=null&&(v<500||v>8000)){toast('Use um valor entre 500 e 8000 ml');return}
    await q(sb.from('patients').update({water_goal_ml:v}).eq('id',p.id)); p.water_goal_ml=v; toast(v?'Meta de água salva':'Meta de água removida'); diaryDraw(p)};
  const go=async ym=>{DS.ym=ym; DS.sel=null; await diarySection(p)};
  box.querySelector('#dprev').onclick=()=>go(dMonthStep(DS.ym,-1));
  box.querySelector('#dnext').onclick=()=>go(dMonthStep(DS.ym,1));
  box.querySelectorAll('[data-d]').forEach(b=>b.onclick=async()=>{DS.sel=b.dataset.d; await diaryUrls(); diaryDraw(p); diarySeen(p)});
  box.querySelectorAll('[data-cs]').forEach(b=>b.onclick=async()=>{const e=DS.es.find(x=>x.id===b.dataset.cs), t=box.querySelector(`[data-cn="${b.dataset.cs}"]`).value.trim(), at=t?new Date().toISOString():null;
    await q(sb.from('food_diary').update({coach_note:t||null,coach_note_at:at}).eq('id',e.id)); e.coach_note=t||null; e.coach_note_at=at; toast(t?'Comentário salvo':'Comentário removido'); diaryDraw(p)});
  box.querySelectorAll('[data-lk]').forEach(b=>b.onclick=async()=>{const e=DS.es.find(x=>x.id===b.dataset.lk), at=e.coach_liked_at?null:new Date().toISOString();
    await q(sb.from('food_diary').update({coach_liked_at:at}).eq('id',e.id)); e.coach_liked_at=at; toast(at?'Curtido — o paciente vê':'Curtida removida'); diaryDraw(p)});
  if(DS.open) diarySeen(p);
  fold.addEventListener('toggle',()=>{if(fold.open) diarySeen(p)});
}

// marca como vistas as refeições do dia aberto (a etiqueta "novo" some só na próxima abertura)
async function diarySeen(p){
  const ids=(dDays()[DS.sel]||[]).filter(e=>!e.seen_at).map(e=>e.id); if(!ids.length) return;
  const at=new Date().toISOString();
  await sb.from('food_diary').update({seen_at:at}).in('id',ids);
  for(const e of DS.es) if(ids.includes(e.id)) e.seen_at=at;
  DS.unseen=Math.max(0,DS.unseen-ids.length);
  const pl=document.getElementById('dpill'); if(pl){if(DS.unseen) pl.textContent=`${DS.unseen} ${DS.unseen===1?'novo':'novos'}`; else pl.remove()}
}
