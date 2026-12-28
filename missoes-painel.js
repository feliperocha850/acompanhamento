// Missões Elite — painel do nutricionista (usa sb, q, esc, toast, dlg, view, waLink, patientView de index.html)
let msTab='andamento', msCat='';
(()=>{const s=document.createElement('style');s.textContent=`
.ms-banner{display:flex;justify-content:space-between;align-items:center;gap:20px;flex-wrap:wrap;padding:28px 30px}
.ms-banner .ms-title{font-size:46px;margin:8px 0 6px}.ms-banner p{color:var(--mute)}
.ms-stat{display:flex;gap:12px;flex-wrap:wrap;position:relative}
.ms-stat div{min-width:104px;padding:12px 16px;border-radius:16px;border:1px solid color-mix(in srgb,var(--mg) 35%,transparent);background:var(--mtile);text-align:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 12px 20px -14px #000}
.ms-stat b{display:block;font:700 30px/1 "Barlow Condensed",sans-serif;color:var(--mg2)}.ms-stat span{font-size:11.5px;color:var(--mute)}
.ms-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:18px 0}
.ms-tabs .btn{padding:9px 18px}
.ms-nav{display:inline-flex;gap:4px;padding:5px;border:1px solid var(--line);border-radius:999px;background:var(--panel);margin:20px 0 6px;flex-wrap:wrap}
.ms-nav .btn{border-color:transparent;background:transparent;padding:9px 20px}
.ms-tabs .btn[aria-pressed=true],.ms-nav .btn[aria-pressed=true]{background:var(--mmetal);border-color:var(--mg2);color:var(--onacc);box-shadow:inset 0 1px 0 rgba(255,255,255,.7),0 8px 18px -10px color-mix(in srgb,var(--mg) 90%,transparent)}
.ms-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:18px}
.ms-card{padding:22px 20px 18px;display:flex;flex-direction:column;gap:12px;transition:transform .18s,box-shadow .18s}
.ms-card:hover{transform:translateY(-4px);box-shadow:0 28px 46px -24px #000,0 0 44px -18px color-mix(in srgb,var(--mg) 80%,transparent)}
.ms-card h3{margin:4px 0 0;font:italic 700 25px/1.05 "Barlow Condensed",sans-serif;letter-spacing:.02em}.ms-card p{margin:0;font-size:13.5px;position:relative}
.ms-card .ms-for{padding-top:10px;border-top:1px solid color-mix(in srgb,var(--mg) 20%,transparent);color:var(--mute)}
.ms-card .row{margin-top:auto;position:relative}.ms-h{display:flex;gap:14px;align-items:center}
.list.ms-list{border:0;display:grid;gap:10px}
.list.ms-list .item{padding:14px 18px;border:1px solid color-mix(in srgb,var(--mg) 24%,var(--line));border-radius:18px;background:var(--mcard);box-shadow:0 14px 26px -22px #000}
.ms-list .item .btn{border-color:color-mix(in srgb,var(--mg) 55%,transparent)}
.ms-list .ms-seg{max-width:260px;margin:8px 0 0}
dialog.dlg-pronta.dlg-missao{width:min(700px,94vw);max-height:92vh;overflow:auto;padding:30px 28px 24px;border-color:color-mix(in srgb,var(--mg) 50%,var(--line));box-shadow:0 30px 80px rgba(0,0,0,.6),0 0 60px -22px color-mix(in srgb,var(--mg) 60%,transparent)}
.dlg-missao::before{content:"";position:absolute;left:28px;top:0;width:46px;height:3px;border-radius:0 0 3px 3px;background:var(--mmetal)}
.dlg-missao h2{margin:4px 0 8px;font:italic 700 32px/1 "Barlow Condensed",sans-serif;letter-spacing:.02em}
.dlg-missao h4{margin:18px 0 5px;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:var(--mg2)}
.dlg-missao p{margin:0;white-space:pre-line}.dlg-missao .f{display:grid;gap:6px;margin-top:14px}
.dlg-missao input,.dlg-missao select,.dlg-missao textarea{width:100%}.dlg-missao textarea{min-height:64px;resize:vertical}
.dlg-missao input[type=checkbox]{width:auto;accent-color:var(--mg)}
.ms-warn{border:1px solid color-mix(in srgb,var(--mg) 60%,transparent);border-radius:16px;padding:14px 16px;margin-top:14px;font-size:13.5px;background:var(--mcard)}
.ms-day{padding:12px 14px;margin-top:8px;border:1px solid var(--line);border-radius:14px;background:var(--panel)}
.ms-day.on{border-color:color-mix(in srgb,var(--mg) 55%,transparent);background:var(--mcard)}
.ms-kpis{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:14px;margin:12px 0 24px}
.ms-kpis .ms-lux{padding:20px 18px}.ms-kpis .score{text-align:left;color:var(--mg2);font:700 44px/1 "Barlow Condensed",sans-serif;margin-bottom:6px}
`;document.head.appendChild(s)})();

const msDlg=html=>{
  if(!dlg.open){dlg.classList.add('dlg-pronta','dlg-missao');dlg.addEventListener('close',()=>dlg.classList.remove('dlg-pronta','dlg-missao'),{once:true})}
  dlg.innerHTML=html; if(!dlg.open) dlg.showModal(); dlg.scrollTop=0;
  dlg.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>dlg.close());
};
const msLib=()=>q(sb.from('mission_templates').select('*, mission_template_activities(*)').order('category').order('code'))
  .then(l=>l.map(t=>({...t,acts:t.mission_template_activities.sort((a,b)=>a.day-b.day)})));
async function msAll(patientId){
  let out=[];
  for(let from=0;;from+=1000){
    let b=sb.from('patient_missions').select('*, patients(full_name,whatsapp,access_token), patient_mission_activities(*), mission_feedback(*)').order('created_at',{ascending:false}).range(from,from+999);
    if(patientId) b=b.eq('patient_id',patientId);
    const r=await q(b); out=out.concat(r); if(r.length<1000) break;
  }
  out.forEach(m=>{m.acts=m.patient_mission_activities.sort((a,b)=>a.day-b.day);m.acts.forEach(a=>a.done=!!a.completed_at);
    m.done=m.acts.filter(a=>a.done).length;
    m.last=m.acts.map(a=>a.answered_at).filter(Boolean).sort().at(-1)||null});
  return out;
}
const msOpenStatus=s=>s==='active'||s==='paused';
const msPhase=m=>{if(m.status!=='active') return MS_STATUS[m.status];const d=msDiff(msToday(),m.start_date);
  return d<0?`Começa em ${msDate(m.start_date)}`:d>6?'Prazo terminou: avaliar e encerrar':`Dia ${d+1} de 7`};
const msRow=(m,name)=>`<div class="item"><div class="ms-h">${msMedal(m.code,48)}<div style="min-width:0"><span class="name" data-msopen="${m.id}">${esc(name?m.patients.full_name:m.name)}</span>
  <div class="meta">${name?esc(m.name)+' · ':''}${msPhase(m)} · ${m.done}/7 (${msPct(m.done)}%)${m.last?` · último registro ${dth(m.last)}`:''}</div>${msBar(m.acts)}</div></div>
  <button class="btn" data-msopen="${m.id}">Acompanhar</button></div>`;

async function missoes(){
  const [lib,all]=await Promise.all([msLib(),msAll()]);
  const open=all.filter(m=>msOpenStatus(m.status)), hist=all.filter(m=>!msOpenStatus(m.status));
  const cats=[...new Set(lib.map(t=>t.category))].sort();
  let body='';
  if(msTab==='andamento'){
    body=`<div class="list ms-list">${open.length?open.map(m=>msRow(m,true)).join(''):'<div class="empty">Nenhuma missão em andamento. Escolha uma na Biblioteca.</div>'}</div>
     ${hist.length?`<h3 style="margin:22px 0 6px">Finalizadas</h3><div class="list ms-list">${hist.map(m=>msRow(m,true)).join('')}</div>`:''}`;
  }else if(msTab==='biblioteca'){
    body=`<div class="ms-tabs">${['',...cats].map(c=>`<button class="btn" data-cat="${esc(c)}" aria-pressed="${msCat===c}">${c?esc(c):'Todas'}</button>`).join('')}</div>
     <div class="ms-grid">${lib.filter(t=>!msCat||t.category===msCat).map(t=>`<article class="ms-card ms-lux"><span class="ms-mark" aria-hidden="true">${msIcon(t.code)}</span><div class="ms-h">${msMedal(t.code,58)}<div><div class="ms-k">${esc(t.code)} · ${esc(t.category)}</div><h3>${esc(t.name)}</h3></div></div>
       <p>${esc(t.objective)}</p><p class="meta ms-for"><b>Indicado para:</b> ${esc(t.indicated)}</p>
       <div class="row"><button class="btn" data-det="${t.id}">Ver detalhes</button><button class="btn ms-metal" data-atr="${t.id}">Ativar</button></div></article>`).join('')}</div>`;
  }else body=msMetrics(all);
  view().innerHTML=`<header class="ms-banner ms-lux"><div><div class="ms-k">Método Elite</div><h1 class="ms-title">Missões Elite</h1><p>Intervenções de 7 dias, prescritas individualmente.</p></div>
     <div class="ms-stat">${[[lib.length,'na biblioteca'],[open.length,'em aberto'],[all.filter(m=>m.status==='completed').length,'concluídas']].map(([v,l])=>`<div><b>${v}</b><span>${l}</span></div>`).join('')}</div></header>
   <div class="ms-nav">${[['andamento',`Acompanhamento${open.length?` (${open.length})`:''}`],['biblioteca','Biblioteca'],['numeros','Números']].map(([k,l])=>`<button class="btn" data-mt="${k}" aria-pressed="${msTab===k}">${l}</button>`).join('')}</div>${body}`;
  view().querySelectorAll('[data-mt]').forEach(b=>b.onclick=()=>{msTab=b.dataset.mt;missoes()});
  view().querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>{msCat=b.dataset.cat;missoes()});
  view().querySelectorAll('[data-det]').forEach(b=>b.onclick=()=>msDetails(lib.find(t=>t.id===b.dataset.det),missoes));
  view().querySelectorAll('[data-atr]').forEach(b=>b.onclick=()=>msAssign({templateId:b.dataset.atr,after:()=>{msTab='andamento';missoes()}}));
  view().querySelectorAll('[data-msopen]').forEach(b=>b.onclick=()=>msFollow(b.dataset.msopen,missoes));
}

const MS_FIELDS=[['objective','Objetivo técnico'],['behavior','Comportamento a desenvolver'],['indicated','Perfil indicado'],['not_recommended','Não indicar'],['intro_message','Mensagem inicial'],['daily_question','Registro diário'],['guidance','Orientação profissional'],['completion_criteria','Critério de conclusão'],['closing_message','Mensagem de encerramento'],['continuation','Continuidade após os 7 dias']];
function msDetails(t,after){
  msDlg(`<div class="ms-h">${msMedal(t.code)}<div><div class="ms-k">${esc(t.code)} · ${esc(t.category)} · versão ${t.version}</div><h2>${esc(t.name)}</h2></div></div>
   ${MS_FIELDS.map(([k,l])=>`<h4>${l}</h4><p>${esc(t[k])}</p>`).join('')}
   <h4>Atividades</h4>${t.acts.map(a=>`<div class="ms-day"><b>Dia ${a.day} · ${esc(a.title)}</b><div class="meta">${esc(a.instruction)}</div></div>`).join('')}
   <div class="row" style="margin-top:18px"><button class="btn ms-metal" id="msA">Ativar para paciente</button><button class="btn" id="msE">Editar modelo</button><button class="btn ghost" data-x>Fechar</button></div>`);
  msA.onclick=()=>msAssign({templateId:t.id,after});
  msE.onclick=()=>msEdit(t,after);
}
function msEdit(t,after){
  msDlg(`<h2>Editar ${esc(t.code)}</h2><p class="meta">Vale para as próximas ativações. Missões já prescritas não mudam.</p><form id="msF">
   <label class="f">Nome<input name="name" required value="${esc(t.name)}"></label><label class="f">Categoria<input name="category" required value="${esc(t.category)}"></label>
   ${MS_FIELDS.map(([k,l])=>`<label class="f">${l}<textarea name="${k}">${esc(t[k])}</textarea></label>`).join('')}
   ${t.acts.map(a=>`<label class="f">Dia ${a.day} · título<input name="t${a.day}" required value="${esc(a.title)}"></label><label class="f">Dia ${a.day} · instrução<textarea name="i${a.day}" required>${esc(a.instruction)}</textarea></label>`).join('')}
   <div class="row" style="margin-top:16px"><button class="btn ms-metal">Salvar nova versão</button><button type="button" class="btn ghost" data-x>Cancelar</button></div></form>`);
  msF.onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(msF));
    const p={name:f.name,category:f.category,activities:t.acts.map(a=>({day:a.day,title:f['t'+a.day],instruction:f['i'+a.day]}))};
    MS_FIELDS.forEach(([k])=>p[k]=f[k]);
    const v=await q(sb.rpc('mission_save_template',{p_id:t.id,p})); toast(`Modelo salvo (versão ${v})`); dlg.close(); after&&after()};
}
async function msAssign({templateId,patient,after}){
  const lib=(await msLib()).filter(t=>t.published);
  let pats=patient?[patient]:[];
  if(!patient) for(let from=0;;from+=1000){const r=await q(sb.from('patients').select('id,full_name,whatsapp,access_token').eq('status','active').order('full_name').range(from,from+999));pats=pats.concat(r);if(r.length<1000)break}
  const open=await q(sb.from('patient_missions').select('patient_id,name,status').in('status',['active','paused']));
  msDlg(`<div class="ms-k">Nova prescrição</div><h2>Ativar Missão Elite</h2><form id="msF">
   ${patient?`<p><b>${esc(patient.full_name)}</b></p>`:`<label class="f">Paciente<input id="msP" list="msPl" required placeholder="Digite o nome" autocomplete="off"><datalist id="msPl">${pats.map(p=>`<option value="${esc(p.full_name)}">`).join('')}</datalist></label>`}
   <label class="f">Missão<select id="msT">${lib.map(t=>`<option value="${t.id}" ${t.id===templateId?'selected':''}>${esc(t.code)} · ${esc(t.name)}</option>`).join('')}</select></label>
   <div id="msInfo"></div>
   <label class="f">Data de início<input type="date" id="msD" required min="${msToday()}" value="${msToday()}"></label>
   <label class="f">Mensagem inicial (personalize para este paciente)<textarea id="msM" required style="min-height:120px"></textarea></label>
   <div id="msBlock" class="ms-warn" style="display:none"></div>
   <div class="row" style="margin-top:16px"><button class="btn ms-metal" id="msGo">Ativar missão</button><button type="button" class="btn ghost" data-x>Cancelar</button></div></form>`);
  const tpl=()=>lib.find(t=>t.id===msT.value);
  const who=()=>patient||(()=>{const l=pats.filter(p=>p.full_name===msP.value);return l.length===1?l[0]:null})();
  const info=()=>{const t=tpl();msM.value=t.intro_message;
    msInfo.innerHTML=`<h4>Objetivo</h4><p>${esc(t.objective)}</p><h4>Perfil indicado</h4><p>${esc(t.indicated)}</p>
     <div class="ms-warn"><b>Não indicar:</b> ${esc(t.not_recommended)}<label class="row" style="margin-top:8px;gap:8px"><input type="checkbox" required> Avaliei e este paciente não se enquadra</label></div>`};
  const check=()=>{const p=who(),o=p&&open.find(x=>x.patient_id===p.id);
    msBlock.style.display=o?'':'none';msBlock.textContent=o?`Este paciente já tem a missão "${o.name}" ${o.status==='paused'?'pausada':'em andamento'}. Encerre ou cancele antes de ativar outra.`:'';msGo.disabled=!!o};
  msT.onchange=info; if(!patient) msP.oninput=check; info(); check();
  msF.onsubmit=async e=>{e.preventDefault();const p=who();
    if(!p){toast('Escolha um paciente da lista (se houver nomes iguais, ative pela ficha dele)');return}
    msGo.disabled=true;
    try{await q(sb.rpc('mission_assign',{p_template:msT.value,p_patient:p.id,p_start:msD.value,p_intro:msM.value}))}catch(err){msGo.disabled=false;return}
    const link=new URL(`paciente.html?t=${p.access_token}&v=missoes`,location.href).href;
    msDlg(`<h2>Missão ativada</h2><p>Ela já aparece no aplicativo de ${esc(p.full_name)}.</p>
     <div class="row" style="margin-top:16px">${p.whatsapp?`<a class="btn ms-metal" target="_blank" rel="noopener" href="${waLink(p,`Oi, ${p.full_name.split(' ')[0]}! Tem uma novidade para você no aplicativo: ${link}`)}">Avisar no WhatsApp</a>`:''}<button class="btn" data-x>Fechar</button></div>`);
    after&&after()};
}
async function msFollow(id,after){
  const m=(await msAll()).find(x=>x.id===id); if(!m) return;
  const act=async(action,msg)=>{if(msg&&!confirm(msg))return;await q(sb.rpc('mission_set_status',{p_mission:id,p_action:action}));msFollow(id,after);after&&after()};
  msDlg(`<div class="ms-h">${msMedal(m.code)}<div><div class="ms-k">${esc(m.patients.full_name)} · versão ${m.version}</div><h2>${esc(m.name)}</h2></div></div>
   <p class="meta">${msPhase(m)} · ${msDate(m.start_date)} a ${msDate(m.end_date)} · ${m.seen_at?'paciente já abriu':'paciente ainda não abriu'}</p>
   ${msBar(m.acts)}<p><b>${m.done} de 7 · ${msPct(m.done)}%</b></p>
   ${m.acts.map(a=>`<div class="ms-day ${a.done?'on':''}"><b>Dia ${a.day} · ${esc(a.title)}</b><div class="meta">${a.done?'✓ Concluída':'Não concluída'}${a.outcome?' · '+MS_OUT[a.outcome]:''}${a.answered_at?' · '+dth(a.answered_at):''}</div>${a.note?`<p style="margin-top:4px">“${esc(a.note)}”</p>`:''}</div>`).join('')}
   <h4>Seus retornos</h4>${m.mission_feedback.sort((a,b)=>a.created_at<b.created_at?1:-1).map(f=>`<div class="ms-day"><div class="meta">${dth(f.created_at)} · ${f.read_at?'lido':'ainda não lido'}</div><p>${esc(f.body)}</p></div>`).join('')||'<p class="meta">Nenhum ainda.</p>'}
   ${m.status!=='cancelled'?`<form id="msFb"><label class="f">Novo retorno (o paciente vê no app)<textarea id="msFt" maxlength="2000" required></textarea></label><button class="btn ms-metal" style="margin-top:8px">Enviar retorno</button></form>`:''}
   <details style="margin-top:14px"><summary class="meta">Orientação profissional, critério e continuidade</summary>${[['guidance','Orientação'],['completion_criteria','Critério de conclusão'],['not_recommended','Não indicar'],['continuation','Continuidade']].map(([k,l])=>`<h4>${l}</h4><p>${esc(m[k])}</p>`).join('')}</details>
   <div class="row" style="margin-top:18px">${m.status==='active'?'<button class="btn" id="msPa">Pausar</button>':''}${m.status==='paused'?'<button class="btn" id="msRe">Retomar</button>':''}
    ${msOpenStatus(m.status)?'<button class="btn" id="msCl">Encerrar</button><button class="btn" id="msCa">Cancelar missão</button>':''}<button class="btn ghost" data-x>Fechar</button></div>`);
  const fb=document.getElementById('msFb'); if(fb) fb.onsubmit=async e=>{e.preventDefault();if(!msFt.value.trim())return;fb.querySelector('button').disabled=true;
    await q(sb.from('mission_feedback').insert({mission_id:id,body:msFt.value.trim()}));toast('Retorno enviado');msFollow(id,after)};
  const on=(i,f)=>{const b=document.getElementById(i);if(b)b.onclick=f};
  on('msPa',()=>act('pause'));on('msRe',()=>act('resume'));
  on('msCl',()=>act('close','Encerrar a missão agora? O paciente mantém o histórico e vê a mensagem de encerramento.'));
  on('msCa',()=>act('cancel','Cancelar a missão? Ela sai do aplicativo do paciente.'));
}
function msMetrics(all){
  const n=s=>all.filter(m=>m.status===s).length, finished=n('completed')+n('closed')+n('cancelled');
  let due=0,done=0; const hard={}, weeks={};
  all.filter(m=>m.status!=='cancelled').forEach(m=>{
    const end=m.finished_at?m.finished_at.slice(0,10):m.status==='paused'?m.paused_on:msToday();
    const open=Math.max(0,Math.min(7,msDiff(end,m.start_date)+1));
    due+=Math.max(open,m.done);done+=m.done;
    m.acts.forEach(a=>{if(a.outcome!=='dificil'&&a.outcome!=='nao_consegui')return;
      const k=`${m.code} · Dia ${a.day} · ${a.title}`;hard[k]=(hard[k]||0)+1;
      const d=(a.answered_at||'').slice(0,10);if(d){const w=msAddDays(d,-((new Date(d+'T12:00Z').getUTCDay()+6)%7));weeks[w]=(weeks[w]||0)+1}})});
  const kpi=(v,l)=>`<div class="ms-lux"><div class="score">${v}</div><div class="meta">${l}</div></div>`;
  const list=(rows,empty)=>`<div class="list">${rows.length?rows.map(([k,v])=>`<div class="item"><div>${esc(k)}</div><b>${v}</b></div>`).join(''):`<div class="empty">${empty}</div>`}</div>`;
  return `<div class="ms-kpis">${kpi(all.length,'atribuídas')}${kpi(n('completed'),'concluídas (7/7)')}${kpi(finished?Math.round(n('completed')/finished*100)+'%':'—','taxa de conclusão das finalizadas')}${kpi(due?Math.round(done/due*100)+'%':'—','adesão diária (feitas / liberadas)')}${kpi(n('paused'),'pausadas')}${kpi(n('cancelled'),'canceladas')}</div>
   <h3>Atividades com mais dificuldade</h3>${list(Object.entries(hard).sort((a,b)=>b[1]-a[1]).slice(0,8),'Sem dificuldades registradas ainda.')}
   <h3 style="margin-top:18px">Dificuldades relatadas por semana</h3>${list(Object.entries(weeks).sort().slice(-8).map(([w,v])=>['Semana de '+msDate(w),v]),'Aparece conforme os pacientes registram.')}
   <p class="meta" style="margin-top:14px">Estes números mostram adesão à missão. Não medem peso nem resultado clínico.</p>`;
}
// ficha do paciente
async function missionSection(p){
  const host=document.getElementById('missSec'); if(!host) return;
  const all=await msAll(p.id), open=all.find(m=>msOpenStatus(m.status));
  host.innerHTML=`<div class="row" style="justify-content:space-between"><h2>Missões Elite</h2>${!open&&p.status==='active'?'<button class="btn ms-metal" id="msNew">+ Ativar missão</button>':''}</div>
   <div class="list ms-list">${all.length?all.map(m=>msRow(m,false)).join(''):'<div class="empty">Nenhuma missão prescrita ainda.</div>'}</div>`;
  const again=()=>missionSection(p);
  const b=host.querySelector('#msNew'); if(b) b.onclick=()=>msAssign({patient:p,after:again});
  host.querySelectorAll('[data-msopen]').forEach(x=>x.onclick=()=>msFollow(x.dataset.msopen,again));
}
