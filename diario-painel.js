// Diário alimentar e hidratação — painel (ficha do paciente): seção recolhível, calendário mensal e curtida do Felipe
const dLit=ml=>`${(ml/1000).toLocaleString('pt-BR',{maximumFractionDigits:2})} L`;
const dSpDay=d=>new Date(d).toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'});
const dSpTime=d=>new Date(d).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit',timeZone:'America/Sao_Paulo'});
const fmtKg=v=>(+v).toLocaleString('pt-BR',{maximumFractionDigits:1});
const dMonthStep=(ym,n)=>{let [y,m]=ym.split('-').map(Number); m+=n; while(m>12){m-=12;y++} while(m<1){m+=12;y--} return `${y}-${String(m).padStart(2,'0')}`};
const dMonthName=ym=>{const t=new Date(ym+'-15T12:00:00').toLocaleDateString('pt-BR',{month:'long',year:'numeric'});return t[0].toUpperCase()+t.slice(1)};

const DS={pid:null,open:false,ym:null,sel:null,es:[],water:{},kg:null,unseen:0,urls:{}};

(()=>{if(document.getElementById('diaCss')) return; const s=document.createElement('style'); s.id='diaCss'; s.textContent=`
.dcal{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}
.dcal-h{font-size:12px;font-weight:700;color:var(--mute);text-align:center;text-transform:uppercase;padding:2px 0}
.dcal-d{all:unset;box-sizing:border-box;cursor:pointer;min-height:58px;border:1px solid var(--line);border-radius:12px;padding:6px 8px;display:flex;flex-direction:column;justify-content:space-between;background:var(--panel);transition:border-color .12s,background .12s}
.dcal-d:hover{border-color:var(--gold2)}
.dcal-d:focus-visible{outline:2px solid var(--gold);outline-offset:1px}
.dcal-d.off{visibility:hidden;pointer-events:none}
.dcal-d.today b{color:var(--gold2)}
.dcal-d.has{background:var(--panel2)}
.dcal-d.sel{border-color:var(--gold);box-shadow:inset 0 0 0 1px var(--gold)}
.dcal-d b{font-size:14px}
.dcal-d .m{display:flex;gap:4px;align-items:center;font-size:11.5px;color:var(--soft);flex-wrap:wrap}
.dcal-d .m em{font-style:normal;background:var(--line);border-radius:999px;padding:0 7px;font-weight:700}
.dcal-d .m em.new{background:var(--gold);color:var(--onacc)}
.dcal-d .m u{text-decoration:none;color:var(--gold2);font-weight:700}
.dcal-nav{display:flex;align-items:center;gap:10px;margin:12px 0 10px}
.dcal-nav h3{margin:0;flex:1;text-align:center}
.dlike{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border:1px solid var(--line);border-radius:999px;color:var(--soft);font-size:13.5px;font-weight:700;transition:all .12s}
.dlike svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round}
.dlike:hover{border-color:var(--red);color:var(--red)}
.dlike:focus-visible{outline:2px solid var(--gold)}
.dlike.on{color:var(--red);border-color:var(--red)}
.dlike.on svg{fill:currentColor}
@media (max-width:600px){.dcal{gap:4px}.dcal-d{min-height:48px;padding:4px 5px}.dcal-d .m u{display:none}}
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
    cells+=`<button class="dcal-d${k===today?' today':''}${es.length||w?' has':''}${k===DS.sel?' sel':''}" data-d="${k}" aria-label="${n} do mês${es.length?`, ${es.length} refeições`:''}${nw?', com novidade':''}"><b>${n}</b><span class="m">${es.length?`<em class="${nw?'new':''}">${es.length}</em>`:''}${w?`<u>${dLit(w)}</u>`:''}</span></button>`}
  const es=byDay[DS.sel]||[];
  box.innerHTML=`<details class="fold" id="diaFold" ${DS.open?'open':''}><summary><h2>Diário e água${DS.unseen?` <span class="pill open" id="dpill">${DS.unseen} ${DS.unseen===1?'novo':'novos'}</span>`:''}</h2></summary>
   <div class="box"><div class="row" style="flex-wrap:wrap;gap:16px;align-items:flex-end">
     <div><div class="meta">Meta de água por dia</div><div class="row" style="gap:6px"><input id="wg" inputmode="numeric" value="${goal||''}" placeholder="${sug||2500}" style="width:100px"><span class="meta">ml</span><button class="btn" id="wgs">Salvar meta</button></div>
       <div class="meta" style="margin-top:4px">${sug?`Referência de 35 ml/kg com ${fmtKg(kg)} kg: ${sug.toLocaleString('pt-BR')} ml.`:'Com uma antropometria registrada, aparece a referência de 35 ml/kg.'}</div></div>
     <span class="spacer"></span>
     <div><div class="meta">Média de água no mês</div><b>${wDays?dLit(wAvg):'—'}</b>${goal&&wDays?` <span class="meta">(${Math.round(wAvg/goal*100)}% da meta)</span>`:''}</div>
     <div><div class="meta">Refeições no mês</div><b>${DS.es.length}</b></div></div></div>
   <div class="dcal-nav"><button class="btn ghost" id="dprev" aria-label="Mês anterior">‹</button><h3>${dMonthName(DS.ym)}</h3><button class="btn ghost" id="dnext" aria-label="Próximo mês" ${DS.ym>=today.slice(0,7)?'disabled':''}>›</button></div>
   <div class="dcal">${cells}</div>
   ${DS.sel?`<div class="box" style="margin-top:14px"><div class="row"><h3 style="margin:0;text-transform:capitalize">${dLbl(DS.sel)}</h3><span class="spacer"></span><span class="meta">água ${DS.water[DS.sel]?dLit(DS.water[DS.sel]):'não registrada'}${goal&&DS.water[DS.sel]?` · ${Math.round(DS.water[DS.sel]/goal*100)}%`:''}</span></div>
     ${es.map(e=>`<div style="display:flex;gap:14px;padding:12px 0;border-top:1px solid var(--line);margin-top:10px;flex-wrap:wrap">
       ${e.photo_path&&DS.urls[e.photo_path]?`<a href="${esc(DS.urls[e.photo_path])}" target="_blank" rel="noopener"><img src="${esc(DS.urls[e.photo_path])}" alt="Foto da refeição" style="width:150px;height:150px;object-fit:cover;border-radius:12px"></a>`:''}
       <div style="flex:1;min-width:220px"><div><b>${esc(e.meal||'Refeição')}</b> <span class="meta">${dSpTime(e.eaten_at)}${!e.seen_at?' · novo':''}</span></div>
         ${e.description?`<div style="white-space:pre-line;margin-top:4px">${esc(e.description)}</div>`:''}
         <textarea data-cn="${e.id}" rows="2" placeholder="Comentário para o paciente (ele vê no diário)" style="margin-top:8px">${esc(e.coach_note||'')}</textarea>
         <div class="row" style="margin-top:6px"><button class="dlike${e.coach_liked_at?' on':''}" data-lk="${e.id}" aria-pressed="${e.coach_liked_at?'true':'false'}" title="${e.coach_liked_at?'Remover curtida':'Curtir (o paciente vê)'}">${HEART}<span>${e.coach_liked_at?'Curtido':'Curtir'}</span></button><span class="meta">${e.coach_note_at?`Comentado ${dth(e.coach_note_at)}`:''}</span><span class="spacer"></span><button class="btn ghost" data-cs="${e.id}">Salvar comentário</button></div></div></div>`).join('')||'<p class="meta" style="margin:8px 0 0">Sem refeições registradas neste dia.</p>'}</div>`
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
