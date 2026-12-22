// Fase 2 — plano alimentar, cardápios prontos, alimentos, metas
// Usa globais de index.html: sb, q, esc, toast, dlg, view, dt, waLink, render, tab, patientView

const R=(n,d=0)=>{const f=10**d;return Math.round((+n||0)*f)/f};
const fmt=(n,d=0)=>R(n,d).toLocaleString('pt-BR',{maximumFractionDigits:d});
const nutr=(f,g)=>({kcal:f.kcal*g/100,p:f.protein*g/100,c:f.carbs*g/100,g:f.fat*g/100});
const addN=(a,b)=>({kcal:a.kcal+b.kcal,p:a.p+b.p,c:a.c+b.c,g:a.g+b.g});
const ZERO={kcal:0,p:0,c:0,g:0};
const MEALS_DEFAULT=[['Café da manhã','07:00'],['Lanche da manhã','10:00'],['Almoço','12:30'],['Lanche da tarde','16:00'],['Jantar','20:00']];
const patientUrl=(token)=>new URL(`paciente.html?t=${token}`,location.href).href;

// ---------- Busca de alimentos (componente) ----------
const SRC_LBL={taco:'TACO',ibge:'IBGE',proprio:'Meu'};
let FOOD_SRC=(()=>{try{return localStorage.getItem('foodSrc')||''}catch{return ''}})();
function foodPicker(onPick,placeholder='Buscar alimento (ex.: arroz, frango, banana)'){
  const wrap=document.createElement('div'); wrap.className='picker';
  wrap.innerHTML=`<div class="row" style="gap:6px;flex-wrap:nowrap"><input placeholder="${placeholder}" autocomplete="off" style="flex:1">
    <select class="pk-src" aria-label="Tabela" style="width:auto">${[['','Todas as tabelas'],['taco','TACO'],['ibge','IBGE (POF)'],['proprio','Meus alimentos']].map(([v,l])=>`<option value="${v}" ${v===FOOD_SRC?'selected':''}>${l}</option>`).join('')}</select></div><div class="pk-list" hidden></div>`;
  const inp=wrap.querySelector('input'), list=wrap.querySelector('.pk-list'), src=wrap.querySelector('.pk-src'); let t, res=[];
  const run=()=>{clearTimeout(t); const v=inp.value.trim(); if(v.length<2){list.hidden=true;return}
    t=setTimeout(async()=>{const {data}=await sb.rpc('search_foods',{p_q:v,p_limit:30,p_source:src.value||null}); res=data||[];
      list.innerHTML=res.length?res.map((f,k)=>`<button type="button" data-k="${k}"><span>${esc(f.name)} <em>${SRC_LBL[f.source]||''}</em></span><small>${fmt(f.kcal)} kcal · P ${fmt(f.protein,1)} · C ${fmt(f.carbs,1)} · G ${fmt(f.fat,1)} /100 g</small></button>`).join(''):'<p class="meta" style="padding:10px">Nada encontrado. Tente outra tabela ou cadastre em Alimentos.</p>';
      list.hidden=false;
      list.querySelectorAll('button').forEach(b=>b.onclick=()=>{list.hidden=true;inp.value='';onPick(res[+b.dataset.k])});
    },220)};
  if(typeof foodForm==='function'){const nb=document.createElement('button');nb.type='button';nb.className='linkbtn';nb.textContent='+ Cadastrar alimento que não está nas tabelas';nb.style.marginTop='4px';
    nb.onclick=()=>{const prev=dlg.open?dlg.innerHTML:null; foodForm(null,f=>{onPick(f)})}; wrap.append(nb)}
  inp.oninput=run;
  src.onchange=()=>{FOOD_SRC=src.value; try{localStorage.setItem('foodSrc',FOOD_SRC)}catch{} run()};
  inp.onkeydown=e=>{if(e.key==='Escape')list.hidden=true};
  return wrap;
}

// ---------- Seção na ficha do paciente ----------
function goalPicker(sel){return `<div class="gpicks">${MI.list.map(k=>`<button type="button" class="gpk" data-ik="${k}" aria-pressed="${k===sel}">${MI.svg(k)}<span>${MI.label(k)}</span></button>`).join('')}</div>`}
const DIAS=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
function daysLabel(w){if(!w||!w.length||w.length===7)return 'Todos os dias';const s=[...w].sort((a,b)=>a-b);
  if(s.length>2&&s[s.length-1]-s[0]===s.length-1)return DIAS[s[0]-1]+' a '+DIAS[s.at(-1)-1];return s.map(d=>DIAS[d-1]).join(', ')}
async function planSection(p){
  const box=document.getElementById('planSec'); if(!box) return;
  const [plans,goals]=await Promise.all([
    q(sb.from('meal_plans').select('id,name,status,starts_on,published_at,target_kcal,updated_at,weekdays').eq('patient_id',p.id).order('created_at',{ascending:false})),
    q(sb.from('patient_goals').select('*').eq('patient_id',p.id).neq('status','dropped').order('created_at'))]);
  const ST={draft:'Inativo (paciente não vê)',published:'Publicado',archived:'Arquivado'};
  const gbox=document.getElementById('goalsSec');
  box.innerHTML=`<h2>Plano alimentar</h2>
  <div class="row" style="margin-bottom:12px"><button class="btn gold" id="npl">Novo plano</button><button class="btn" id="fpl">Usar cardápio pronto</button><span class="spacer"></span>
   <button class="btn" id="acs">Enviar acesso ao app</button><button class="btn ghost" id="cpl">Copiar link da área do paciente</button></div>
  <div class="list">${plans.length?plans.map(x=>`<div class="item"><div><div class="name" data-plan="${x.id}">${esc(x.name)}</div><div class="meta">${ST[x.status]}${x.weekdays?.length?` · ${daysLabel(x.weekdays)}`:''}${x.published_at?` em ${dt(x.published_at)}`:''}${x.target_kcal?` · meta ${fmt(x.target_kcal)} kcal`:''}</div></div>
   <div class="row"><button class="btn ghost" data-dupl="${x.id}">Duplicar</button>${x.status==='published'?`<button class="btn ghost" data-inat="${x.id}">Inativar</button>`:x.status==='draft'?`<button class="btn ghost" data-ativ="${x.id}">Ativar</button>`:''}${x.status==='published'?`<a class="btn" target="_blank" rel="noopener" href="${waLink(p,`Oi, ${p.full_name.split(' ')[0]}! Seu plano alimentar está aqui: ${patientUrl(p.access_token)}`)}">Enviar no WhatsApp</a>`:''}</div></div>`).join(''):'<div class="empty">Nenhum plano ainda. Comece do zero ou a partir de um cardápio pronto.</div>'}</div>`;
  const gb=gbox||box;
  gb.innerHTML=`<h2>Metas</h2><div class="list">${goals.length?goals.map(g=>`<div class="item gitem"><button type="button" class="gicon" data-gicon="${g.id}" title="Trocar ícone" aria-label="Trocar ícone">${MI.of(g)}</button><div style="flex:1"><div style="${g.status==='done'?'text-decoration:line-through;color:var(--mute)':''}">${esc(g.title)}</div><div class="meta">${esc(g.details||'')}${g.due_on?` · até ${new Date(g.due_on+'T12:00').toLocaleDateString('pt-BR')}`:''}</div></div>
   <div class="row">${g.status==='active'?`<button class="btn ghost" data-gdone="${g.id}">Concluída</button>`:''}<button class="btn ghost" data-gdrop="${g.id}">Remover</button></div></div>`).join(''):'<div class="empty">Nenhuma meta.</div>'}</div>
  <form id="gform" class="row" style="margin-top:12px"><input name="title" placeholder="Nova meta (ex.: beber 2,5 L de água por dia)" required style="flex:2;min-width:220px"><input name="due" type="date" style="width:auto"><button class="btn">Adicionar meta</button><input type="hidden" name="icon"><div class="gpick" style="flex-basis:100%">${goalPicker('')}</div></form>`;
  npl.onclick=async()=>{const id=await createBlankPlan({patient_id:p.id,name:`Plano ${new Date().toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}`});planEditor(id)};
  fpl.onclick=()=>pickTemplate(async t=>{const id=await q(sb.rpc('copy_meal_plan',{p_plan:t.id,p_patient:p.id,p_name:t.name}));planEditor(id)});
  acs.onclick=()=>{ if(!/\d{8,}/.test(String(p.whatsapp||'').replace(/\D/g,''))){toast('Este paciente está sem WhatsApp cadastrado');return} const f=p.full_name.split(' ')[0];
    window.open(waLink(p,`Oi, ${f}! Este é o seu acesso ao app do Método ELITE, com seu plano, avaliações e histórico: ${patientUrl(p.access_token)}\n\nPara instalar como aplicativo: no iPhone, abra o link no Safari, toque em Compartilhar e em "Adicionar à Tela de Início". No Android, abra no Chrome, toque nos três pontinhos e em "Instalar app".\n\nEsse link é só seu, não compartilhe com outras pessoas.`),'_blank','noopener')};
  cpl.onclick=()=>{navigator.clipboard.writeText(patientUrl(p.access_token));toast('Link copiado')};
  box.querySelectorAll('[data-plan]').forEach(n=>n.onclick=()=>planEditor(n.dataset.plan));
  box.querySelectorAll('[data-inat]').forEach(b=>b.onclick=async()=>{await q(sb.from('meal_plans').update({status:'draft'}).eq('id',b.dataset.inat));toast('Cardápio inativado: o paciente não vê mais');planSection(p)});
  box.querySelectorAll('[data-ativ]').forEach(b=>b.onclick=async()=>{await q(sb.rpc('publish_meal_plan',{p_plan:b.dataset.ativ}));toast('Cardápio ativado: o paciente já vê');planSection(p)});
  box.querySelectorAll('[data-dupl]').forEach(b=>b.onclick=async()=>{const id=await q(sb.rpc('copy_meal_plan',{p_plan:b.dataset.dupl,p_patient:p.id}));toast('Plano duplicado');planEditor(id)});
  gb.querySelectorAll('[data-gdone]').forEach(b=>b.onclick=async()=>{await q(sb.from('patient_goals').update({status:'done'}).eq('id',b.dataset.gdone));planSection(p)});
  gb.querySelectorAll('[data-gdrop]').forEach(b=>b.onclick=async()=>{await q(sb.from('patient_goals').update({status:'dropped'}).eq('id',b.dataset.gdrop));planSection(p)});
  let manual='';
  const mark=k=>gform.querySelectorAll('[data-ik]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.ik===k));
  gform.querySelectorAll('[data-ik]').forEach(b=>b.onclick=()=>{manual=b.dataset.ik;gform.elements.icon.value=manual;mark(manual)});
  gform.elements.title.oninput=()=>{if(!manual) mark(gform.elements.title.value.trim()?MI.auto(gform.elements.title.value):'')};
  gb.querySelectorAll('[data-gicon]').forEach(b=>b.onclick=()=>{const g=goals.find(x=>x.id===b.dataset.gicon);
    dlg.innerHTML=`<form method="dialog" class="grid"><h2 style="margin:0">Ícone da meta</h2><p class="meta" style="margin:0">${esc(g.title)}</p><div>${goalPicker(g.icon||MI.auto(g.title))}</div><div class="row" style="justify-content:flex-end"><button type="button" class="btn gold" id="shsv">Salvar</button><button class="btn ghost">Fechar</button></div></form>`;
    dlg.showModal();
    dlg.querySelectorAll('[data-ik]').forEach(x=>x.onclick=async()=>{await q(sb.from('patient_goals').update({icon:x.dataset.ik}).eq('id',g.id));dlg.close();planSection(p)})});
  gform.onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(gform));
    await q(sb.from('patient_goals').insert({patient_id:p.id,title:f.title.trim(),due_on:f.due||null,icon:f.icon||null}));toast('Meta adicionada');planSection(p)};
}

async function createBlankPlan(row){
  const pl=await q(sb.from('meal_plans').insert(row).select('id').single());
  await q(sb.from('plan_meals').insert(MEALS_DEFAULT.map(([n,t],k)=>({plan_id:pl.id,position:k+1,name:n,time_hint:t}))));
  return pl.id;
}

async function pickTemplate(onPick){
  const ts=await q(sb.from('meal_plans').select('id,name,target_kcal').eq('is_template',true).order('name'));
  dlg.innerHTML=`<form method="dialog"><h2 style="margin:0 0 12px">Escolher cardápio pronto</h2><div class="list">${ts.length?ts.map(t=>`<div class="item"><div><div class="name" data-t="${t.id}">${esc(t.name)}</div><div class="meta">${t.target_kcal?fmt(t.target_kcal)+' kcal':''}</div></div></div>`).join(''):'<div class="empty">Nenhum cardápio pronto. Crie na aba Cardápios ou salve um plano como cardápio.</div>'}</div>
   <div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn ghost">Cancelar</button></div></form>`;
  dlg.showModal();
  dlg.querySelectorAll('[data-t]').forEach(n=>n.onclick=()=>{dlg.close();onPick(ts.find(t=>t.id===n.dataset.t))});
}

// Texto livre da refeição (importado do Dietbox): um alimento por linha, observação e substitutas separadas
function splitOu(l){const o=[];let d=0,s=0;for(let i=0;i<l.length;i++){const c=l[i];if(c==='(')d++;else if(c===')')d=Math.max(0,d-1);else if(!d&&l.startsWith(' ou ',i)){o.push(l.slice(s,i));s=i+4;i+=3}}o.push(l.slice(s));return o.map(x=>x.trim()).filter(Boolean)}
function foodLineAdm(l){const p=splitOu(l);if(p.length<2)return `<li style="margin:3px 0">${esc(l)}</li>`;
  return `<li style="margin:3px 0"><details><summary style="cursor:pointer;list-style:none">${esc(p[0])} <span class="meta" style="color:var(--gold);font-weight:700;border:1px solid var(--line);border-radius:999px;padding:1px 9px;margin-left:6px;white-space:nowrap">+${p.length-1} ${p.length>2?'opções':'opção'} ▾</span></summary><div class="meta" style="margin:4px 0 2px;padding-left:12px;border-left:2px solid var(--line)">${p.slice(1).map(x=>`<div style="padding:2px 0">ou ${esc(x)}</div>`).join('')}</div></details></li>`}
function mealTextHtml(t,mid){
  const lines=String(t).split('\n'), sIdx=lines.findIndex(l=>/^Refeições substitutas:\s*$/.test(l));
  const ctl=k=>mid?` <span class="lctl" style="white-space:nowrap"><button type="button" class="linkbtn" data-ledit="${mid}:${k}">editar</button> <button type="button" class="linkbtn danger" data-ldel="${mid}:${k}">excluir</button></span>`:'';
  const li=([l,k])=>l.startsWith('Observação:')?`<p class="meta" style="margin:6px 0 0">${esc(l)}${ctl(k)}</p>`:/^— Opção/.test(l)?`<h4 style="margin:12px 0 2px;color:var(--gold)">${esc(l.slice(2))}${ctl(k)}</h4>`:foodLineAdm(l).replace(/<\/li>$/,ctl(k)+'</li>');
  const block=arr=>arr.filter(([l])=>l.trim()).map(li).join('').replace(/(<li[^>]*>.*?<\/li>)+/gs,m=>`<ul style="margin:6px 0;padding-left:20px">${m}</ul>`);
  const idx=lines.map((l,k)=>[l,k]), main=sIdx<0?idx:idx.slice(0,sIdx), subs=sIdx<0?[]:idx.slice(sIdx+1);
  return `<div class="mtxt">${block(main)}${subs.some(([l])=>l.trim())?`<details style="margin-top:10px"><summary class="meta" style="cursor:pointer;font-weight:700">Refeições substitutas</summary>${block(subs)}</details>`:''}
   ${mid?`<p style="margin:10px 0 0"><button type="button" class="btn gold sm" data-lconv="${mid}">Converter em alimentos (calcular kcal)</button> <button type="button" class="btn ghost sm" data-ltxt="${mid}">Editar texto da refeição</button></p>`:''}</div>`}


// ---------- Converter refeição em texto (Dietbox) em alimentos ----------
const _nz=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const _num=v=>+String(v).replace(',','.');
function parseMealText(txt){
  const lines=String(txt||'').split('\n').map(l=>l.trim()), out={opts:{},obs:[]}; let opt=1, sub=false;
  for(const l of lines){ if(!l) continue;
    if(/^Refeições substitutas:?$/i.test(l)){sub=true; opt=2; continue}
    const mo=l.match(/^[—-]?\s*Opção\s*(\d+)/i); if(mo){opt=+mo[1]+1; sub=true; continue}
    if(/^Observação:/i.test(l)){out.obs.push({opt,l}); continue}
    (out.opts[opt]=out.opts[opt]||[]).push(l)}
  return out}
function parseAlt(a){
  a=a.replace(/\s+/g,' ').trim().replace(/[.;]+$/,'');
  const i=a.indexOf(' ('); const name=(i>0?a.slice(0,i):a).replace(/[®™]/g,'').trim(); const rest=i>0?a.slice(i+2).replace(/\)+\s*$/,''):'';
  let grams=null,count=null,unit='';
  const mg=a.match(/(\d+(?:[.,]\d+)?)\s*(?:g|gr|gramas?)\b/i), ml=a.match(/(\d+(?:[.,]\d+)?)\s*ml\b/i);
  if(mg) grams=_num(mg[1]); else if(ml) grams=_num(ml[1]);
  const mcad=a.match(/^[^(]*\((\d+(?:[.,]\d+)?)\s*[a-zA-Zçã ]*?-\s*\d/); if(grams!=null&&/cada/i.test(a)&&mcad) grams=Math.round(grams*_num(mcad[1])*10)/10;
  const mc=rest.match(/^(\d+(?:[.,]\d+)?)\s*([^\d(-]*)/); if(mc){count=_num(mc[1]);unit=_nz(mc[2]).replace(/[^a-z ]/g,'').trim()}
  return {orig:a,name,grams,count,unit}}
function pickMeasure(ms,unit){ if(!unit) return ms.find(m=>/unidade|^1 /i.test(m.name))||null;
  const u=unit.replace(/s$/,'').replace(/\b(cheia|rasa|pequena|media|grande|de)\b/g,'').replace(/\s+/g,' ').trim();
  return ms.find(m=>_nz(m.name).includes(unit))||ms.find(m=>u&&_nz(m.name).includes(u))||null}
async function convertDialog(m){
  dlg.innerHTML=`<div style="min-width:min(760px,92vw)"><h2 style="margin:0">${esc(m.name)}</h2><p class="meta">Lendo a refeição e procurando cada alimento nas tabelas…</p></div>`; dlg.showModal();
  const P=parseMealText(m.notes), rows=[];
  for(const [o,ls] of Object.entries(P.opts)) for(const l of ls){ l.split(/\s+ou\s+/i).forEach((a,k)=>{ if(a.trim()) rows.push({opt:+o,sub:k>0,...parseAlt(a)}) }) }
  await Promise.all(rows.map(async r=>{const qn=r.name.replace(/\s*\(.*$/,'').slice(0,60); const tryQ=[qn,qn.split(/[ ,]+/).slice(0,2).join(' '),qn.split(/[ ,]+/)[0]].filter((x,i,ar)=>x.length>=3&&ar.indexOf(x)===i); let data=[]; for(const t of tryQ){const rs=await sb.rpc('search_foods',{p_q:t,p_limit:6,p_source:null}); if(rs.data?.length){data=rs.data;break}} r.cand=data||[]; r.food=r.cand[0]||null}));
  const ids=[...new Set(rows.flatMap(r=>r.cand.map(c=>c.id)))];
  const meas=ids.length?await q(sb.from('food_measures').select('*').in('food_id',ids)):[];
  const gOf=r=>{ if(!r.food) return null; if(r.grams!=null) return r.grams; if(r.count==null) return null;
    const mm=pickMeasure(meas.filter(x=>x.food_id===r.food.id),r.unit); return mm?Math.round(r.count*mm.grams*10)/10:null};
  rows.forEach(r=>{r.g=gOf(r)});
  const draw=()=>{
    dlg.innerHTML=`<form method="dialog" id="cv" style="min-width:min(820px,94vw)"><h2 style="margin:0 0 4px">${esc(m.name)} · converter em alimentos</h2>
     <p class="meta" style="margin:0 0 8px">Confira o alimento encontrado e os gramas de cada linha. "ou" vira substituição do alimento de cima. Linhas ignoradas continuam no texto da refeição.</p>
     <div style="max-height:56vh;overflow:auto"><table class="items"><thead><tr><th>Texto original</th><th>Alimento</th><th>g</th><th class="num">kcal</th></tr></thead><tbody>
     ${rows.map((r,i)=>{const n=r.food&&r.g?nutr(r.food,r.g):null;return `<tr><td style="font-size:13px">${r.opt>1?`<span class="meta">Opção ${r.opt}${r.sub?' · ou':''}</span><br>`:r.sub?'<span class="meta">ou</span><br>':''}${esc(r.orig)}</td>
      <td><select data-f="${i}" style="max-width:260px"><option value="">— ignorar —</option>${r.cand.map(c=>`<option value="${c.id}" ${r.food&&c.id===r.food.id?'selected':''}>${esc(c.name)} (${SRC_LBL[c.source]||''}, ${fmt(c.kcal)} kcal)</option>`).join('')}</select> <button type="button" class="linkbtn" data-s="${i}">buscar outro</button></td>
      <td><input data-g="${i}" inputmode="decimal" value="${r.g??''}" placeholder="?" style="width:70px"></td><td class="num">${n?fmt(n.kcal):'—'}</td></tr>`}).join('')}</tbody></table></div>
     <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn ghost" value="cancel" formnovalidate>Cancelar</button><button class="btn gold" value="ok">Converter</button></div></form>`;
    cv.querySelectorAll('[data-f]').forEach(sl=>sl.onchange=()=>{const r=rows[+sl.dataset.f]; r.food=r.cand.find(c=>String(c.id)===sl.value)||null; r.g=gOf(r)??r.g; draw()});
    cv.querySelectorAll('[data-g]').forEach(inp=>inp.onchange=()=>{rows[+inp.dataset.g].g=inp.value.trim()===''?null:_num(inp.value); draw()});
    cv.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{const r=rows[+b.dataset.s]; const box=document.createElement('div'); b.parentElement.append(box);
      box.append(foodPicker(async f=>{r.cand=[f,...r.cand.filter(c=>c.id!==f.id)]; r.food=f; const ms=await q(sb.from('food_measures').select('*').eq('food_id',f.id)); meas.push(...ms); r.g=gOf(r)??r.g; draw()},'Buscar alimento'))});
    cv.onsubmit=async e=>{if(e.submitter?.value!=='ok')return; e.preventDefault();
      const ok=rows.filter(r=>r.food&&r.g>0), bad=rows.filter(r=>!(r.food&&r.g>0));
      if(!ok.length){toast('Nenhuma linha com alimento e gramas');return}
      const pos={}; let last=null, lastOpt=null;
      for(const r of rows){ if(!(r.food&&r.g>0)) continue;
        if(r.sub&&last&&lastOpt===r.opt){ await q(sb.from('plan_item_substitutes').insert({item_id:last,position:99,food_id:r.food.id,grams:r.g})) }
        else { pos[r.opt]=(pos[r.opt]||0)+1; const it=await q(sb.from('plan_items').insert({meal_id:m.id,option_no:r.opt,position:pos[r.opt],food_id:r.food.id,grams:r.g}).select('id').single()); last=it.id; lastOpt=r.opt } }
      const keep=[...bad.map(r=>r.orig),...P.obs.map(o=>o.l)].join('\n');
      await q(sb.from('plan_meals').update({notes:keep||null}).eq('id',m.id));
      dlg.close(); toast(`${ok.length} alimentos criados${bad.length?` · ${bad.length} linhas ficaram no texto`:''}`); planEditor(PE.plan.id)};
  };
  draw();
}


// ---------- Aba Nutrientes (macros e micros) ----------
const MICROS=[['Fibras','g','fiber','min'],['Sódio','mg','sodium','max'],['Cálcio','mg','calcium'],['Ferro','mg','iron'],['Magnésio','mg','magnesium'],['Fósforo','mg','phosphorus'],['Potássio','mg','potassium'],['Zinco','mg','zinc'],['Cobre','mg','copper'],['Manganês','mg','manganese'],['Vitamina A (RAE)','µg','rae'],['Vitamina B1 (tiamina)','mg','thiamin'],['Vitamina B2 (riboflavina)','mg','riboflavin'],['Vitamina B3 (niacina)','mg','niacin'],['Vitamina B6 (piridoxina)','mg','pyridoxine'],['Vitamina C','mg','vitaminC'],['Colesterol','mg','cholesterol','max']];
function driFor(sex,age){
  const m=/^m/i.test(sex||''), o=age>=51, y=age<31;
  return m?{fiber:o?30:38,sodium:2300,calcium:age>=71?1200:1000,iron:8,magnesium:y?400:420,phosphorus:700,potassium:3400,zinc:11,copper:.9,manganese:2.3,rae:900,thiamin:1.2,riboflavin:1.3,niacin:16,pyridoxine:o?1.7:1.3,vitaminC:90,cholesterol:300}
   :{fiber:o?21:25,sodium:2300,calcium:o?1200:1000,iron:o?8:18,magnesium:y?310:320,phosphorus:700,potassium:2600,zinc:8,copper:.9,manganese:1.8,rae:700,thiamin:1.1,riboflavin:1.1,niacin:14,pyridoxine:o?1.5:1.3,vitaminC:75,cholesterol:300}}
const _col=k=>k==='g'?'var(--green)':k==='y'?'#d9a521':'var(--red)';
function nutTotals(){
  const T={fiber:0,sodium:0},cov={micro:0,fib:0,kcal:0}; MICROS.forEach(([,,k])=>T[k]=T[k]||0);
  for(const m of PE.meals){ const its=PE.items.filter(i=>i.meal_id===m.id); const opts=[...new Set(its.map(i=>i.option_no))].sort(); if(!opts.length) continue;
    for(const i of its.filter(i=>i.option_no===opts[0])){ const f=i.foods, g=i.grams/100, kc=f.kcal*g; cov.kcal+=kc;
      const ex=f.extra||{}; if(ex.calcium!=null||ex.iron!=null||ex.potassium!=null) cov.micro+=kc; if(f.fiber!=null) cov.fib+=kc;
      for(const [,,k] of MICROS){ const v=(k==='fiber'||k==='sodium')?f[k]:ex[k]; if(v!=null&&!isNaN(+v)) T[k]+=(+v)*g } } }
  return {T,cov}}
function nutHtml(total){
  const pat=PE.plan.patients, age=pat?.birth_date?Math.floor((Date.now()-new Date(pat.birth_date))/31557600000):35, dri=driFor(pat?.sex,age), tg=PE.plan;
  const {T,cov}=nutTotals();
  const bar=(lbl,v,ref,unit,mode,dec=0)=>{ const r=ref?v/ref:null; let c='g';
    if(r==null) c='y'; else if(mode==='max') c=r<=1?'g':r<=1.2?'y':'r'; else if(mode==='macro') c=(r>=.9&&r<=1.1)?'g':(r>=.75&&r<=1.25)?'y':'r'; else c=r>=.9?'g':r>=.7?'y':'r';
    return `<div class="tbar" style="margin:8px 0"><div class="row"><span>${lbl}</span><span class="spacer"></span><b>${fmt(v,dec)}${ref?` / ${mode==='max'?'máx. ':''}${fmt(ref,dec)}`:''} ${unit}</b>${r!=null?`<span class="meta" style="min-width:44px;text-align:right">${fmt(r*100)}%</span>`:''}</div>
      <div class="track"><i style="width:${r==null?0:Math.min(100,r*100)}%;background:${_col(c)}"></i></div></div>`};
  const pc=cov.kcal?cov.micro/cov.kcal*100:0, fc=cov.kcal?cov.fib/cov.kcal*100:0;
  return `<div class="box" style="margin-top:6px"><h2 style="margin-top:0">Macronutrientes <small class="meta">(por dia, Opção 1 de cada refeição, contra a meta do plano)</small></h2>
   ${bar('Energia',total.kcal,tg.target_kcal,'kcal','macro')}${bar('Proteína',total.p,tg.target_protein,'g','macro',1)}${bar('Carboidrato',total.c,tg.target_carbs,'g','macro',1)}${bar('Gordura',total.g,tg.target_fat,'g','macro',1)}
   <p class="meta" style="margin:6px 0 0"><span style="color:var(--green)">●</span> dentro de ±10% da meta · <span style="color:#d9a521">●</span> até ±25% · <span style="color:var(--red)">●</span> fora disso${tg.target_kcal?'':' · defina as metas acima para ver as cores'}</p></div>
  <div class="box" style="margin-top:12px"><h2 style="margin-top:0">Micronutrientes e fibras</h2>
   <p class="meta" style="margin:0 0 8px">Referência: DRI (Institute of Medicine) para ${/^m/i.test(pat?.sex||'')?'homem':'mulher'} de ${age} anos${pat?.sex?'':' (sexo não cadastrado: usando mulher)'}. Sódio e colesterol são limites máximos.</p>
   ${MICROS.map(([l,u,k,mode])=>bar(l,T[k],dri[k],u,mode||'min',(dri[k]<5?2:0))).join('')}
   <p class="meta" style="margin:8px 0 0"><span style="color:var(--green)">●</span> atingiu 90% ou mais · <span style="color:#d9a521">●</span> 70 a 90% · <span style="color:var(--red)">●</span> abaixo de 70%</p>
   <p class="meta" style="margin:6px 0 0;${pc<85?'color:var(--red)':''}">${fmt(pc)}% das calorias do plano vêm de alimentos com micronutrientes cadastrados (TACO ou alimentos próprios com micros). ${pc<85?'Os valores abaixo estão subestimados: alimentos das tabelas IBGE, receitas e alimentos próprios sem micros contam zero. ':''}Vitaminas B12, D, E, K e folato não estão nas tabelas e não aparecem aqui.</p></div>`}

// ---------- Editor do plano ----------
let PE=null; // estado do editor
async function planEditor(planId){
  const plan=await q(sb.from('meal_plans').select('*, patients(id,full_name,whatsapp,access_token,sex,birth_date)').eq('id',planId).single());
  const meals=await q(sb.from('plan_meals').select('*').eq('plan_id',planId).order('position'));
  const mids=meals.map(m=>m.id);
  const items=mids.length?await q(sb.from('plan_items').select('*, foods(*)').in('meal_id',mids).order('option_no').order('position')):[];
  const iids=items.map(i=>i.id);
  const subs=iids.length?await q(sb.from('plan_item_substitutes').select('*, foods(*)').in('item_id',iids).order('position')):[];
  const fids=[...new Set(items.map(i=>i.food_id).concat(subs.map(s=>s.food_id)))];
  const measures=fids.length?await q(sb.from('food_measures').select('*').in('food_id',fids)):[];
  let wkg=null; if(plan.patient_id){const an=await q(sb.from('anthropometry').select('weight_kg').eq('patient_id',plan.patient_id).not('weight_kg','is',null).order('measured_on',{ascending:false}).limit(1)); wkg=an[0]?.weight_kg?+an[0].weight_kg:null}
  const sups=await q(sb.from('plan_supplements').select('*').eq('plan_id',planId).order('position'));
  navSave({pid:plan.patient_id||null,plan:planId});
  const prev=(PE&&PE.plan&&PE.plan.id===planId)?PE:null, sy=prev?window.scrollY:0;
  PE={plan,meals,items,subs,measures,sups,opt:prev?{...prev.opt}:{},tab:prev?.tab,pnOpen:prev?.pnOpen,tgMode:prev?.tgMode,wkg:(prev&&prev.wkgSet)?prev.wkg:wkg,wkgSet:prev?.wkgSet};
  drawEditor(); if(sy) requestAnimationFrame(()=>window.scrollTo(0,sy));
}

function measureOf(id){return PE.measures.find(m=>m.id===id)}
function qtyLabel(x){const m=measureOf(x.measure_id); if(m&&m.name==='ml') return `${fmt(x.measure_qty,2)} ml`; return m?`${fmt(x.measure_qty,2)} ${esc(m.name)} (${fmt(x.grams)} g)`:`${fmt(x.grams)} g`}

function planNotesHtml(n){return /<(p|div|ul|ol|li|h3|b|i|strong|em|u|br)\b/i.test(n||'')?notaClean(n):esc(n||'').replace(/\n/g,'<br>')}
function drawEditor(){
  const {plan,meals,items,subs,sups}=PE;
  const isT=plan.is_template, pat=plan.patients;
  let total=ZERO;
  const mealHtml=meals.map(m=>{
    const its=items.filter(i=>i.meal_id===m.id);
    const opts=[...new Set(its.map(i=>i.option_no))].sort(); if(!opts.length) opts.push(1);
    const cur=PE.opt[m.id]&&opts.includes(PE.opt[m.id])?PE.opt[m.id]:opts[0]; PE.opt[m.id]=cur;
    const shown=its.filter(i=>i.option_no===cur);
    const mt=its.filter(i=>i.option_no===opts[0]).reduce((a,i)=>addN(a,nutr(i.foods,i.grams)),ZERO);
    total=addN(total,mt);
    const st=shown.reduce((a,i)=>addN(a,nutr(i.foods,i.grams)),ZERO);
    return `<section class="meal" data-m="${m.id}">
     <div class="meal-h"><input class="mn" value="${esc(m.name)}" aria-label="Nome da refeição"><input class="mt" value="${esc(m.time_hint||'')}" placeholder="horário" aria-label="Horário">
      <span class="spacer"></span><span class="meta">${fmt(st.kcal)} kcal · P ${fmt(st.p)} · C ${fmt(st.c)} · G ${fmt(st.g)}</span>
      <button class="btn ghost sm" data-mmenu="${m.id}" aria-label="Mais ações">⋯</button></div>
     <div class="opts-tabs">${opts.map(o=>`<button class="otab" aria-current="${o===cur}" data-o="${o}">Opção ${o}</button>`).join('')}<button class="otab add" data-newopt="${Math.max(...opts)+1}">+ Opção</button>
      ${opts.length>1?`<button class="otab rm" data-rmopt="${cur}">Remover opção ${cur}</button>`:''}</div>
     ${(!its.length&&m.notes)?'':`<table class="items"><thead><tr><th>Alimento</th><th>Quantidade</th><th class="num">kcal</th><th class="num">P</th><th class="num">C</th><th class="num">G</th><th></th></tr></thead><tbody>
     ${shown.map(i=>{const n=nutr(i.foods,i.grams); const ss=subs.filter(s=>s.item_id===i.id);
       const nm=esc(i.display_name||i.foods.name), open=(PE.subsOpen||(PE.subsOpen=new Set())).has(i.id);
       return `<tr data-i="${i.id}"><td>${ss.length?`<details class="psubs" data-subs="${i.id}"${open?' open':''}><summary><span class="fname">${nm}</span> <span class="pmore">+${ss.length} ${ss.length>1?'opções':'opção'}</span></summary>
         <div class="plist">${ss.map(s=>`<div title="${fmt(nutr(s.foods,s.grams).kcal)} kcal"><span data-rnsub="${s.id}" style="cursor:pointer" title="Clique para trocar o alimento ou editar a quantidade e o nome">ou ${esc(s.display_name||s.foods.name)} · <span style="border-bottom:1px dashed var(--gold)">${qtyLabel(s)}</span></span> <button type="button" data-rmsub="${s.id}" aria-label="Remover substituição">×</button></div>`).join('')}</div></details>`:`<div class="fname">${nm}</div>`}
         <div class="subs"><button class="linkbtn" data-addsub="${i.id}">+ substituição</button></div>
         ${i.notes?`<div class="meta">${esc(i.notes)}</div>`:''}</td>
         <td><button class="qtybtn" data-qty="${i.id}">${qtyLabel(i)}</button></td>
         <td class="num">${fmt(n.kcal)}</td><td class="num">${fmt(n.p,1)}</td><td class="num">${fmt(n.c,1)}</td><td class="num">${fmt(n.g,1)}</td>
         <td style="white-space:nowrap"><span class="drag" title="Arraste para cima ou para baixo para reordenar" aria-label="Arrastar para reordenar" style="cursor:grab;user-select:none;font-size:18px;padding:0 8px;opacity:.7">⠿</span> <button class="linkbtn" data-note="${i.id}">obs.</button> <button class="linkbtn danger" data-rmi="${i.id}" aria-label="Remover alimento">remover</button></td></tr>`}).join('')}
     <tr style="border-top:2px solid var(--line);font-weight:700"><td>Total desta opção</td><td>${fmt(shown.reduce((x,i)=>x+(+i.grams||0),0))} g</td><td class="num">${fmt(st.kcal)} kcal</td><td class="num" style="color:#e0453a">${fmt(st.p,1)} g</td><td class="num" style="color:#7a5af8">${fmt(st.c,1)} g</td><td class="num" style="color:#e8920c">${fmt(st.g,1)} g</td><td></td></tr>
     ${cur!==opts[0]?`<tr style="font-weight:700;background:var(--panel2)"><td>🍽 Refeição principal (Opção ${opts[0]})</td><td>${fmt(its.filter(i=>i.option_no===opts[0]).reduce((x,i)=>x+(+i.grams||0),0))} g</td><td class="num">${fmt(mt.kcal)} kcal</td><td class="num" style="color:#e0453a">${fmt(mt.p,1)} g</td><td class="num" style="color:#7a5af8">${fmt(mt.c,1)} g</td><td class="num" style="color:#e8920c">${fmt(mt.g,1)} g</td><td></td></tr>`:''}
     </tbody></table>`}<div class="addfood" data-add="${m.id}" data-o="${cur}"></div>
     <div class="box" style="margin-top:10px;padding:12px 14px"><div class="row" style="align-items:center"><b style="font-size:14px">Observações da Opção ${cur} <span class="meta" style="font-weight:400">(o paciente vê)</span></b><span class="spacer"></span><button class="btn ghost sm" data-onote="${m.id}:${cur}">${(m.option_notes||{})[cur]?'Editar':'Escrever'} observações</button></div>
      ${(m.option_notes||{})[cur]?`<div class="nota-view" style="margin-top:8px;font-size:14px">${notaClean(m.option_notes[cur])}</div>`:'<div class="meta" style="margin-top:4px">Nenhuma orientação escrita para esta opção.</div>'}</div>
     ${m.notes?(its.length?`<div class="box" style="margin-top:10px;padding:12px 14px"><div class="row" style="align-items:center"><b style="font-size:14px">Texto da refeição <span class="meta" style="font-weight:400">(importado, o paciente também vê)</span></b><span class="spacer"></span><button class="btn ghost sm" data-ltxt="${m.id}">Editar</button><button class="btn ghost sm danger" data-nclr="${m.id}">Excluir texto</button></div><p class="meta" style="margin:8px 0 0">${esc(m.notes)}</p></div>`:mealTextHtml(m.notes,m.id)):''}</section>`}).join('');

  const tg=plan, pct=(v,t)=>t?Math.min(100,v/t*100):0;
  const bar=(lbl,v,t,u,c)=>{const r=t?v/t:0, st=!t?'':r>1.05?'over':r>=.95?'hit':r>=.8?'near':'', g=Math.max(0,Math.min(1,(r-.6)/.4));
    return `<div class="tp-bar ${st}" style="--c:${c};--p:${Math.min(100,r*100).toFixed(1)}%;--g:${g.toFixed(2)}"><div class="tp-h"><span class="tp-l"><u></u>${lbl}</span><b>${fmt(v)}${t?`<small> / ${fmt(t)} ${u}</small>`:`<small> ${u}</small>`}</b></div><div class="tp-track"><i></i></div><div class="tp-s">${t?(st==='over'?`acima da meta · ${Math.round(r*100)}%`:st==='hit'?`meta atingida · ${Math.round(r*100)}%`:`${Math.round(r*100)}% da meta`):'defina a meta'}</div></div>`};
  const donut=(()=>{const R=52,C=2*Math.PI*R, parts=[['Proteína',total.p*4,total.p,'#e0453a'],['Carboidrato',total.c*4,total.c,'#7a5af8'],['Gordura',total.g*9,total.g,'#e8920c']], sum=parts.reduce((x,y)=>x+y[1],0); let off=0;
    const seg=sum?parts.map(([n,k,,col])=>{const l=k/sum*C, o=`<circle r="${R}" cx="70" cy="70" fill="none" stroke="${col}" stroke-width="15" stroke-dasharray="${Math.max(0,l-3).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" stroke-linecap="round" transform="rotate(-90 70 70)"/>`; off+=l; return o}).join(''):'';
    const pc=tg.target_kcal?Math.round(total.kcal/tg.target_kcal*100):null;
    return `<div class="tp-donut"><svg viewBox="0 0 140 140" role="img" aria-label="Distribuição de macronutrientes"><circle r="${R}" cx="70" cy="70" fill="none" stroke="var(--line)" stroke-width="15" opacity=".6"/>${seg}<text x="70" y="68" text-anchor="middle" class="tp-n">${fmt(total.kcal)}</text><text x="70" y="86" text-anchor="middle" class="tp-u">${pc!=null?pc+'% da meta':'kcal'}</text></svg>
     <div class="tp-leg">${parts.map(([n,k,g,col])=>`<div><i style="background:${col}"></i><span>${n}</span><b>${sum?Math.round(k/sum*100):0}%</b><small>${fmt(g)} g</small></div>`).join('')}</div></div>`})();
  const wkg=null;
  const KG=PE.tgMode==='kg'&&PE.wkg>0, tgv=f=>tg[f]==null?'':(KG?String(Math.round(tg[f]/PE.wkg*100)/100).replace('.',','):tg[f]);
  view().innerHTML=`<span class="back" id="bk">← ${isT?'Cardápios':esc(pat.full_name)}</span>
  <div class="row"><input id="pname" class="title-input" value="${esc(plan.name)}" aria-label="Nome do plano"><span class="spacer"></span>
   <span class="pill ${plan.status==='published'?'answered':''}">${isT?'Cardápio pronto':({draft:'Inativo (paciente não vê)',published:'Publicado (ativo)',archived:'Arquivado'})[plan.status]}</span></div>
  ${isT?'':`<div class="row" style="margin:10px 0 0;gap:6px;align-items:center"><span class="meta">Dias em que vale:</span>${DIAS.map((n,i)=>`<button class="btn ${(plan.weekdays||[]).includes(i+1)?'gold':'ghost'}" data-wd="${i+1}" style="padding:4px 10px">${n}</button>`).join('')}<span class="meta">${plan.weekdays?.length?daysLabel(plan.weekdays):'Todos os dias (sem restrição)'}</span></div>`}
  <div class="row" style="margin:14px 0 6px">${isT?'':`<button class="btn gold" id="svd">${plan.status==='published'?'Salvar e fechar':'Salvar rascunho e sair'}</button><button class="btn" id="pub">${plan.status==='published'?'Republicar alterações':'Ativar e publicar para o paciente'}</button>${plan.status==='published'?'<button class="btn" id="inat" title="O paciente deixa de ver este cardápio até você ativar de novo">Inativar cardápio</button>':''}`}
   <button class="btn" id="prt">Imprimir / PDF</button><button class="btn" id="shp">Lista de compras</button>${isT?'':'<button class="btn" id="svt">Salvar como cardápio pronto</button>'}<button class="btn ghost" id="addm">Adicionar refeição</button><button class="btn ghost" id="insm">Inserir refeição pronta</button><span class="spacer"></span><button class="btn ghost danger" id="delp">Excluir plano</button></div>
  <div class="meta" style="margin:2px 0 8px">✔ Salvo automaticamente a cada alteração.${isT?'':plan.status==='published'?'':' Este plano é um rascunho: o paciente só vê quando você publicar. Pode fechar e continuar depois.'}</div>
  <div id="efm"></div>
  <div class="totals box tp"><div class="tp-main">${donut}<div class="tp-bars">
   ${bar('Energia',total.kcal,tg.target_kcal,'kcal','var(--gold)')}${bar('Proteína',total.p,tg.target_protein,'g','#e0453a')}${bar('Carboidrato',total.c,tg.target_carbs,'g','#7a5af8')}${bar('Gordura',total.g,tg.target_fat,'g','#e8920c')}</div></div>
   <div class="row meta" style="margin-top:10px">Metas: <input class="tg" data-t="target_kcal" value="${tg.target_kcal??''}" placeholder="kcal">${[['target_protein','P'],['target_carbs','C'],['target_fat','G']].map(([f,l])=>`<input class="tg" data-t="${f}" data-m="1" value="${tgv(f)}" placeholder="${l} ${KG?'g/kg':'g'}">`).join('')}
   <span class="tg-seg" title="Unidade das metas de proteína, carboidrato e gordura"><button type="button" class="${KG?'':'on'}" data-tgm="g">g</button><button type="button" class="${KG?'on':''}" data-tgm="kg">g/kg</button></span>${KG?`<span class="meta">${['target_protein','target_carbs','target_fat'].map(f=>tg[f]!=null?fmt(+tg[f]):'–').join(' · ')} g/dia</span>`:''}${(PE.wkg>0&&['target_protein','target_carbs','target_fat'].some(f=>tg[f]!=null&&+tg[f]>0&&+tg[f]<10))?`<button type="button" class="btn ghost sm" id="tgfix" title="Os valores parecem estar em g/kg. Converte para gramas totais usando o peso informado." style="width:auto;padding:4px 12px">Valores parecem estar em g/kg: converter para gramas</button>`:''}
   <div class="row meta" style="margin-top:8px;align-items:center;gap:10px;flex-wrap:wrap"><span>Por kg de peso:</span><input id="wkg" inputmode="decimal" value="${PE.wkg??''}" placeholder="peso kg" style="width:84px" title="Peso usado no cálculo (último peso da avaliação; você pode alterar aqui)"><span>kg</span>
    ${PE.wkg>0?`<b style="color:#e0453a">PTN ${fmt(total.p/PE.wkg,2)} g/kg</b><b style="color:#7a5af8">CHO ${fmt(total.c/PE.wkg,2)} g/kg</b><b style="color:#e8920c">LIP ${fmt(total.g/PE.wkg,2)} g/kg</b><span>${fmt(total.kcal/PE.wkg,1)} kcal/kg</span>`:'<span>informe o peso para ver g/kg</span>'}</div>
   <span>· Total conta a Opção 1 de cada refeição</span></div></div>
  <div class="row" style="gap:6px;margin:14px 0 6px"><button class="btn ${PE.tab==='nut'?'ghost':'gold'}" data-pt="ref">Refeições</button><button class="btn ${PE.tab==='nut'?'gold':'ghost'}" data-pt="nut">Nutrientes (macros e micros)</button></div>
  ${PE.tab==='nut'?nutHtml(total):mealHtml}
  <details id="pnd" class="box" style="margin-top:14px" ${PE.pnOpen?'open':''}><summary style="cursor:pointer;list-style:none;display:flex;align-items:center;gap:10px"><h2 style="margin:0">Orientações gerais</h2><span class="meta">${plan.notes?'▾ clique para abrir ou fechar':'(vazio)'}</span><span class="spacer"></span><button type="button" class="btn ghost" id="pned">${plan.notes?'Editar orientações':'Escrever orientações'}</button></summary>
  <div class="nota-view" style="margin-top:10px;font-size:14px">${plan.notes?planNotesHtml(plan.notes):'<span class="meta">Aparecem no topo do plano do paciente.</span>'}</div></details>`;
  bindEditor();
}

function bindEditor(){
  const {plan}=PE, pid=plan.id, reload=()=>planEditor(pid);
  bk.onclick=()=>plan.is_template?(tab='cardapios',render()):patientView(plan.patient_id);
  if(window.svd) svd.onclick=()=>{toast('Plano salvo');bk.onclick()};
  if(!plan.is_template&&plan.patient_id&&typeof FORMULAS!=='undefined') q(sb.from('energy_assessments').select('formula,get,target_kcal,assessed_on').eq('patient_id',plan.patient_id).order('assessed_on',{ascending:false}).order('created_at',{ascending:false}).limit(1)).then(a=>{const e=a?.[0],el=document.getElementById('efm'); if(!el) return;
    el.innerHTML=e?`<div class="meta" style="margin:10px 0">Fórmula salva do gasto: <b>${esc(FORMULAS.find(f=>f.id===e.formula)?.name||e.formula)}</b> · gasto ${fmt(e.get)} kcal · meta ${fmt(e.target_kcal)} kcal (calculado em ${new Date(e.assessed_on+'T12:00').toLocaleDateString('pt-BR')})</div>`:'<div class="meta" style="margin:10px 0">Nenhum cálculo de gasto salvo para este paciente.</div>'}).catch(()=>{});
  pname.onchange=async()=>{await q(sb.from('meal_plans').update({name:pname.value.trim()||plan.name}).eq('id',pid));toast('Nome salvo')};
  view().querySelectorAll('[data-wd]').forEach(b=>b.onclick=async()=>{const d=+b.dataset.wd,cur=new Set(plan.weekdays||[]);cur.has(d)?cur.delete(d):cur.add(d);
    const arr=[...cur].sort((a,b)=>a-b);await q(sb.from('meal_plans').update({weekdays:arr.length&&arr.length<7?arr:null}).eq('id',pid));reload()});
  pnd.addEventListener('toggle',()=>{PE.pnOpen=pnd.open});
  pned.onclick=e=>{e.preventDefault();e.stopPropagation();dlg.classList.add('dlg-pronta','dlg-wide'); dlg.onclose=()=>dlg.classList.remove('dlg-pronta','dlg-wide'); dlg.innerHTML=`<form method="dialog" id="pnf" class="pronta"><div class="pronta-head"><div class="pronta-eyebrow">Plano alimentar</div><h2>Orientações gerais</h2><p>Aparecem no topo do plano do paciente. Use <b>Título</b> para separar os assuntos, <b>Lista</b> para os itens e <b>Negrito</b> para o que é mais importante.</p></div>
     <div class="pronta-list"><div class="nota-bar"><button type="button" data-c="bold" title="Negrito"><b>N</b></button><button type="button" data-c="italic" title="Itálico"><i>I</i></button><button type="button" data-c="underline" title="Sublinhado"><u>S</u></button><button type="button" data-c="h3" title="Título">Título</button><button type="button" data-c="insertUnorderedList" title="Lista">• Lista</button><button type="button" data-c="insertOrderedList" title="Lista numerada">1. Lista</button></div>
     <div class="nota-ed" id="pned2" contenteditable="true"></div></div>
     <div class="pronta-foot"><button class="btn ghost" value="cancel" formnovalidate>Cancelar</button><button class="btn gold" value="ok">Salvar</button></div></form>`;
    pned2.innerHTML=planNotesHtml(plan.notes||''); dlg.showModal(); pned2.focus();
    pnf.querySelectorAll('[data-c]').forEach(x=>{x.onmousedown=e=>e.preventDefault();x.onclick=()=>{const c=x.dataset.c;c==='h3'?document.execCommand('formatBlock',false,document.queryCommandValue('formatBlock').toLowerCase()==='h3'?'div':'h3'):document.execCommand(c,false,null)}});
    pned2.addEventListener('paste',e=>{e.preventDefault();const t=(e.clipboardData||window.clipboardData).getData('text/plain');document.execCommand('insertText',false,t)});
    pnf.onsubmit=async e=>{if(e.submitter?.value!=='ok')return;e.preventDefault();const h=notaClean(pned2.innerHTML),empty=!pned2.innerText.trim();
      await q(sb.from('meal_plans').update({notes:empty?null:h}).eq('id',pid));dlg.close();toast('Orientações salvas');reload()}};
  view().querySelectorAll('.tg').forEach(i=>i.onchange=async()=>{let v=i.value.replace(',','.'); if(v&&i.dataset.m&&KG) v=String(Math.round(+v*PE.wkg*10)/10); await q(sb.from('meal_plans').update({[i.dataset.t]:v?+v:null}).eq('id',pid));reload()});
  view().querySelectorAll('[data-tgm]').forEach(b=>b.onclick=()=>{ if(b.dataset.tgm==='kg'&&!(PE.wkg>0)){toast('Informe o peso em "Por kg de peso" primeiro');return} PE.tgMode=b.dataset.tgm; drawEditor()});
  if(window.tgfix) tgfix.onclick=async()=>{const u={}; for(const f of ['target_protein','target_carbs','target_fat']){const v=+PE.plan[f]; if(v>0&&v<10) u[f]=Math.round(v*PE.wkg*10)/10} await q(sb.from('meal_plans').update(u).eq('id',pid)); toast('Convertido para gramas'); reload()};
  if(window.pub) pub.onclick=async()=>{await q(sb.rpc('publish_meal_plan',{p_plan:pid}));toast('Plano publicado');
    const pat=plan.patients; if(confirmSend(pat)) window.open(waLink(pat,`Oi, ${pat.full_name.split(' ')[0]}! Seu plano alimentar ${plan.status==='published'?'foi atualizado':'está pronto'}: ${patientUrl(pat.access_token)}`),'_blank','noopener'); reload()};
  if(window.inat) inat.onclick=async()=>{await q(sb.from('meal_plans').update({status:'draft'}).eq('id',pid));toast('Cardápio inativado: o paciente não vê mais');reload()};
  prt.onclick=()=>printPlan(); shp.onclick=()=>shoppingDialog();
  if(window.svt) svt.onclick=async()=>{const n=prompt('Nome do cardápio pronto',plan.name.replace(/^Plano /,'Cardápio '));if(!n)return;await q(sb.rpc('copy_meal_plan',{p_plan:pid,p_patient:null,p_name:n}));toast('Salvo em Cardápios')};
  addm.onclick=async()=>{const pos=(PE.meals.at(-1)?.position||0)+1;await q(sb.from('plan_meals').insert({plan_id:pid,position:pos,name:'Nova refeição'}));reload()};
  insm.onclick=()=>insertSavedMeal(pid);
  delp.onclick=async()=>{if(!confirm('Excluir este plano? Não dá para desfazer.'))return;await q(sb.from('meal_plans').delete().eq('id',pid));toast('Plano excluído');plan.is_template?(tab='cardapios',render()):patientView(plan.patient_id)};

  view().querySelectorAll('section.meal').forEach(sec=>{
    const mid=sec.dataset.m;
    sec.querySelector('.mn').onchange=e=>sb.from('plan_meals').update({name:e.target.value}).eq('id',mid).then(()=>toast('Salvo'));
    sec.querySelector('.mt').onchange=e=>sb.from('plan_meals').update({time_hint:e.target.value||null}).eq('id',mid).then(()=>toast('Salvo'));
    sec.querySelectorAll('[data-o]:not(.addfood)').forEach(b=>b.onclick=()=>{PE.opt[mid]=+b.dataset.o;drawEditor()});
    sec.querySelector('[data-newopt]').onclick=e=>{PE.opt[mid]=+e.target.dataset.newopt;PE._emptyOpt=mid;drawEditorWithEmpty(mid,+e.target.dataset.newopt)};
    const rmo=sec.querySelector('[data-rmopt]'); if(rmo) rmo.onclick=async()=>{if(!confirm(`Remover a Opção ${rmo.dataset.rmopt} desta refeição?`))return;
      const n=+rmo.dataset.rmopt; await q(sb.from('plan_items').delete().eq('meal_id',mid).eq('option_no',n));
      // as opções restantes voltam a ser 1, 2, 3..., levando junto suas observações
      const rest=[...new Set(PE.items.filter(i=>i.meal_id===mid&&i.option_no!==n).map(i=>i.option_no))].sort((a,b)=>a-b);
      const old=PE.meals.find(m=>m.id===mid).option_notes||{}, on={};
      for(const [k,o] of rest.entries()){ if(old[o]) on[k+1]=old[o]; if(o!==k+1) await q(sb.from('plan_items').update({option_no:k+1}).eq('meal_id',mid).eq('option_no',o)) }
      await q(sb.from('plan_meals').update({option_notes:on}).eq('id',mid));
      PE.opt[mid]=1;reload()};
    sec.querySelector('[data-mmenu]').onclick=()=>mealMenu(PE.meals.find(m=>m.id===mid));
    const add=sec.querySelector('.addfood');
    add.append(foodPicker(async f=>{const opt=+add.dataset.o;const pos=PE.items.filter(i=>i.meal_id===mid&&i.option_no===opt).length+1;
      let g=f.kcal>250?30:100, por=null;
      if(f.category==='Receitas'){const {data}=await sb.from('food_measures').select('id,grams').eq('food_id',f.id).eq('name','Porção').maybeSingle(); if(data){por=data;g=+data.grams}}
      const ni=await q(sb.from('plan_items').insert({meal_id:mid,option_no:opt,position:pos,food_id:f.id,grams:g,measure_id:por?.id||null,measure_qty:por?1:null}).select('id').single());PE.opt[mid]=opt;
      await planEditor(pid); const it=PE.items.find(i=>i.id===ni.id); if(it) qtyDialog(it,'plan_items')},'Adicionar alimento nesta opção'));
  });
  const saveMealText=async(mid,txt)=>{await q(sb.from('plan_meals').update({notes:txt.trim()?txt:null}).eq('id',mid));reload()};
  view().querySelectorAll('[data-ledit]').forEach(b=>b.onclick=()=>{const [mid,k]=b.dataset.ledit.split(':'),m=PE.meals.find(x=>x.id===mid),ls=(m.notes||'').split('\n');
    const g0=(ls[+k].match(/(\d+(?:[.,]\d+)?)\s*g\b/i)||[])[1]; let food=null;
    dlg.innerHTML=`<form method="dialog" id="le" class="grid" style="min-width:min(640px,92vw)"><h2 style="margin:0">Editar linha</h2>
     <label class="f">Texto da linha<input name="t" value="${esc(ls[+k])}"></label>
     <div class="meta">Para trocar o alimento, busque nas tabelas ou nos seus alimentos, informe os gramas e o texto é atualizado:</div>
     <div id="lpk"></div><div class="row"><label class="f" style="width:120px">Gramas<input name="g" inputmode="decimal" value="${g0?g0.replace(',','.'):''}" placeholder="g"></label><span class="meta" id="lpv"></span></div>
     <div class="row" style="justify-content:flex-end"><button class="btn ghost" value="cancel" formnovalidate>Cancelar</button><button class="btn gold" value="ok">Salvar</button></div></form>`;
    dlg.showModal();
    const upd=()=>{const g=_num(le.g.value)||0; if(food){le.t.value=`${food.name} (${g||100}g)`; lpv.textContent=g?`${fmt(nutr(food,g).kcal)} kcal · P ${fmt(nutr(food,g).p,1)} · C ${fmt(nutr(food,g).c,1)} · G ${fmt(nutr(food,g).g,1)}`:''}};
    lpk.append(foodPicker(f=>{food=f; if(!le.g.value) le.g.value='100'; upd()},'Buscar alimento para trocar')); le.g.oninput=upd;
    le.onsubmit=e=>{if(e.submitter?.value!=='ok')return;e.preventDefault();ls[+k]=le.t.value.trim();dlg.close();saveMealText(mid,ls.join('\n'))}});
  view().querySelectorAll('[data-ldel]').forEach(b=>b.onclick=()=>{const [mid,k]=b.dataset.ldel.split(':'),m=PE.meals.find(x=>x.id===mid),ls=(m.notes||'').split('\n');
    if(!confirm('Excluir esta linha da refeição?\n\n'+ls[+k]))return;ls.splice(+k,1);saveMealText(mid,ls.join('\n'))});
  view().querySelectorAll('[data-ltxt]').forEach(b=>b.onclick=()=>{const m=PE.meals.find(x=>x.id===b.dataset.ltxt);
    dlg.innerHTML=`<form method="dialog" id="mtf" class="grid" style="min-width:min(640px,90vw)"><h2 style="margin:0">${esc(m.name)}</h2>
     <p class="meta" style="margin:0">Uma linha por alimento. Para dar opções, separe com " ou ". Linhas "Observação:" aparecem como nota.</p>
     <textarea name="t" style="min-height:260px">${esc(m.notes||'')}</textarea>
     <div class="row" style="justify-content:flex-end"><button class="btn ghost" value="cancel" formnovalidate>Cancelar</button><button class="btn gold" value="ok">Salvar</button></div></form>`;
    dlg.showModal(); mtf.onsubmit=async e=>{if(e.submitter?.value!=='ok')return;e.preventDefault();await q(sb.from('plan_meals').update({notes:mtf.t.value.trim()?mtf.t.value:null}).eq('id',m.id));dlg.close();reload()}});
  if(window.wkg) wkg.onchange=()=>{const v=+String(wkg.value).replace(',','.');PE.wkg=v>0?v:null;PE.wkgSet=true;drawEditor()};
  view().querySelectorAll('[data-pt]').forEach(b=>b.onclick=()=>{PE.tab=b.dataset.pt;drawEditor()});
  view().querySelectorAll('[data-onote]').forEach(b=>b.onclick=()=>{const [mid,o]=b.dataset.onote.split(':'),m=PE.meals.find(x=>x.id===mid),cur=(m.option_notes||{})[o]||'';
    dlg.classList.add('dlg-pronta','dlg-mid'); dlg.onclose=()=>dlg.classList.remove('dlg-pronta','dlg-mid');
    dlg.innerHTML=`<form method="dialog" id="onf" class="pronta"><div class="pronta-head"><div class="pronta-eyebrow">Plano alimentar</div><h2>Observações da Opção ${o}</h2><p>Orientações para o paciente sobre esta opção (aparecem abaixo dos alimentos no app).</p></div>
     <div class="pronta-list"><div class="nota-bar"><button type="button" data-c="bold" title="Negrito"><b>N</b></button><button type="button" data-c="italic" title="Itálico"><i>I</i></button><button type="button" data-c="underline" title="Sublinhado"><u>S</u></button><button type="button" data-c="insertUnorderedList" title="Lista">• Lista</button></div>
     <div class="nota-ed" id="oned" contenteditable="true"></div></div>
     <div class="pronta-foot"><button class="btn ghost" value="cancel" formnovalidate>Cancelar</button><button class="btn gold" value="ok">Salvar</button></div></form>`;
    oned.innerHTML=notaClean(cur); dlg.showModal(); oned.focus();
    onf.querySelectorAll('[data-c]').forEach(x=>{x.onmousedown=e=>e.preventDefault();x.onclick=()=>document.execCommand(x.dataset.c,false,null)});
    oned.addEventListener('paste',e=>{e.preventDefault();const t=(e.clipboardData||window.clipboardData).getData('text/plain');document.execCommand('insertText',false,t)});
    onf.onsubmit=async e=>{if(e.submitter?.value!=='ok')return;e.preventDefault();const h=notaClean(oned.innerHTML),empty=!oned.innerText.trim();
      const on={...(m.option_notes||{})}; if(empty) delete on[o]; else on[o]=h;
      await q(sb.from('plan_meals').update({option_notes:on}).eq('id',mid));dlg.close();toast('Observações salvas');reload()}});
  view().querySelectorAll('[data-nclr]').forEach(b=>b.onclick=async()=>{if(!confirm('Excluir o texto desta refeição? Os alimentos e as observações das opções não são afetados.'))return;await q(sb.from('plan_meals').update({notes:null}).eq('id',b.dataset.nclr));toast('Texto excluído');reload()});
  // arrastar alimento para reordenar dentro da refeição/opção
  {let DR=null; const clr=()=>view().querySelectorAll('tr[data-i]').forEach(r=>{r.style.boxShadow='';r.style.opacity=''});
   view().querySelectorAll('tr[data-i]').forEach(tr=>{const h=tr.querySelector('.drag'); if(!h) return;
    h.onmousedown=()=>{tr.draggable=true}; h.onmouseup=()=>{tr.draggable=false};
    tr.ondragstart=e=>{DR=tr; e.dataTransfer.effectAllowed='move'; e.dataTransfer.setData('text/plain',tr.dataset.i); setTimeout(()=>{tr.style.opacity='.4'},0)};
    tr.ondragend=()=>{DR=null; tr.draggable=false; clr()};
    tr.ondragover=e=>{ if(!DR||DR===tr||DR.closest('tbody')!==tr.closest('tbody')) return; e.preventDefault(); clr(); DR.style.opacity='.4';
      const r=tr.getBoundingClientRect(), below=e.clientY>r.top+r.height/2; tr.style.boxShadow=below?'inset 0 -3px 0 var(--gold)':'inset 0 3px 0 var(--gold)'; tr._below=below};
    tr.ondrop=async e=>{ if(!DR||DR===tr||DR.closest('tbody')!==tr.closest('tbody')) return; e.preventDefault();
      const dr=DR; tr._below?tr.after(dr):tr.before(dr); clr();
      const ids=[...tr.closest('tbody').querySelectorAll('tr[data-i]')].map(r=>r.dataset.i).filter(x=>x!=='__new');
      await Promise.all(ids.map((id,k)=>q(sb.from('plan_items').update({position:-(k+1)}).eq('id',id))));
      await Promise.all(ids.map((id,k)=>q(sb.from('plan_items').update({position:k+1}).eq('id',id))));
      reload()}})}
  view().querySelectorAll('[data-mv]').forEach(b=>b.onclick=async()=>{const [id,d]=b.dataset.mv.split(':'),it=PE.items.find(x=>x.id===id);
    const row=PE.items.filter(x=>x.meal_id===it.meal_id&&x.option_no===it.option_no).sort((a,c)=>a.position-c.position),k=row.findIndex(x=>x.id===id),o=row[k+ +d]; if(!o) return;
    const pa=it.position,pb=o.position;
    if(pa===pb){row.forEach((x,j)=>x.position=j+1);await Promise.all(row.map(x=>q(sb.from('plan_items').update({position:x.position}).eq('id',x.id))));}
    const a2=it.position,b2=o.position;
    await q(sb.from('plan_items').update({position:-1}).eq('id',it.id)); await q(sb.from('plan_items').update({position:a2}).eq('id',o.id)); await q(sb.from('plan_items').update({position:b2}).eq('id',it.id)); reload()});
  view().querySelectorAll('[data-lconv]').forEach(b=>b.onclick=()=>convertDialog(PE.meals.find(x=>x.id===b.dataset.lconv)));
  view().querySelectorAll('[data-rmi]').forEach(b=>b.onclick=async()=>{await q(sb.from('plan_items').delete().eq('id',b.dataset.rmi));reload()});
  view().querySelectorAll('[data-rnsub]').forEach(b=>b.onclick=()=>qtyDialog(PE.subs.find(x=>x.id===b.dataset.rnsub),'plan_item_substitutes'));
  view().querySelectorAll('details[data-subs]').forEach(d=>d.ontoggle=()=>{d.open?PE.subsOpen.add(d.dataset.subs):PE.subsOpen.delete(d.dataset.subs)});
  view().querySelectorAll('[data-rmsub]').forEach(b=>b.onclick=async()=>{await q(sb.from('plan_item_substitutes').delete().eq('id',b.dataset.rmsub));reload()});
  view().querySelectorAll('[data-qty]').forEach(b=>b.onclick=()=>qtyDialog(PE.items.find(i=>i.id===b.dataset.qty),'plan_items'));
  view().querySelectorAll('[data-note]').forEach(b=>b.onclick=async()=>{const it=PE.items.find(i=>i.id===b.dataset.note);const n=prompt('Observação do alimento (aparece para o paciente)',it.notes||'');if(n===null)return;await q(sb.from('plan_items').update({notes:n||null}).eq('id',it.id));reload()});
  view().querySelectorAll('[data-addsub]').forEach(b=>b.onclick=()=>subDialog(PE.items.find(i=>i.id===b.dataset.addsub)));
}
function confirmSend(pat){return pat&&confirm('Plano publicado. Abrir o WhatsApp para avisar o paciente?')}
function drawEditorWithEmpty(mid,opt){
  // mostra a nova opção vazia (só existe no banco quando receber o 1º alimento)
  const fake={id:'__new',meal_id:mid,option_no:opt,position:0,foods:{kcal:0,protein:0,carbs:0,fat:0,name:''},grams:0};
  PE.items.push(fake); drawEditor(); PE.items=PE.items.filter(i=>i.id!=='__new');
  const sec=view().querySelector(`section.meal[data-m="${mid}"]`); sec.querySelector(`tr[data-i="__new"]`)?.remove();
  sec.querySelector('.addfood input')?.focus();
}

// Quantidade: gramas ou medida caseira (cria medida nova se precisar)
function qtyDialog(it,table,swapped){
  const f=it.foods, ms=PE.measures.filter(m=>m.food_id===it.food_id), isMl0=measureOf(it.measure_id)?.name==='ml';
dlg.classList.add('dlg-pronta','dlg-plano'); dlg.onclose=()=>dlg.classList.remove('dlg-pronta','dlg-plano');
  dlg.innerHTML=`<form method="dialog" id="qd" class="pronta"><div class="pronta-head"><div class="pronta-eyebrow">Quantidade</div><h2>${esc(f.name)}</h2><p>Defina a quantidade em gramas, ml ou medida caseira.</p></div>
   <div class="pronta-list" style="padding:18px 28px">
   <div><button type="button" class="btn ghost sm" id="qswap">Trocar alimento</button><div id="qpick" style="margin-top:8px"></div></div>
   ${swapped?'<p class="meta" style="margin:0">Alimento trocado. A quantidade já vem equivalente em calorias; ajuste se quiser e salve.</p>':''}
   <label class="f">Nome que aparece no plano e para o paciente<input name="dname" value="${esc(it.display_name||f.name)}" placeholder="${esc(f.name)}"></label>
   <p class="meta" style="margin:-4px 0 4px">Pode tirar a marca (ex.: "Pão integral") para o paciente escolher a que preferir. Os valores nutricionais continuam os do alimento escolhido.</p>
   <div class="row"><label class="f" style="flex:1">Quantidade<input name="qty" inputmode="decimal" value="${it.measure_id?fmt(it.measure_qty,2):fmt(it.grams)}"></label>
   <label class="f" style="flex:2">Unidade<select name="unit"><option value="">gramas (g)</option><option value="__ml" ${isMl0?'selected':''}>mililitros (ml)</option>${ms.filter(m=>m.name!=='ml').map(m=>`<option value="${m.id}" ${m.id===it.measure_id?'selected':''}>${esc(m.name)} (${fmt(m.grams,1)} g)</option>`).join('')}<option value="__new">+ nova medida caseira…</option></select></label></div>
   <div class="row" id="nm" hidden><input name="mname" placeholder="Nome (ex.: colher de sopa cheia)" style="flex:2"><input name="mgrams" inputmode="decimal" placeholder="g por unidade" style="flex:1"></div>
   <div id="sugg"></div>
   <p class="meta" id="qprev"></p>
   </div>
   <div class="pronta-foot"><div class="row" style="justify-content:flex-end;gap:10px"><button class="btn ghost" value="cancel" formnovalidate>Cancelar</button><button class="btn gold" value="ok">Salvar</button></div></div></form>`;
  if(!dlg.open) dlg.showModal();
  qswap.onclick=()=>{qswap.hidden=true; qpick.append(foodPicker(async nf=>{
    const ref=table==='plan_item_substitutes'?PE.items.find(i=>i.id===it.item_id):it;
    const kcal=nutr(ref.foods,ref.grams).kcal, per=nutr(nf,100).kcal;
    const grams=(kcal>0&&per>0)?Math.max(5,Math.round(kcal/per*100/5)*5):it.grams;
    const nms=await q(sb.from('food_measures').select('*').eq('food_id',nf.id).order('name'));
    PE.measures.push(...nms.filter(m=>!measureOf(m.id)));
    qtyDialog({...it,food_id:nf.id,foods:nf,grams,measure_id:null,measure_qty:null,display_name:null},table,true);
  },'Buscar o novo alimento')); qpick.querySelector('input').focus()};
  const fm=qd, sel=fm.unit, prev=()=>{const qn=+fm.qty.value.replace(',','.')||0; let g=qn;
    if(sel.value==='__new') g=qn*(+fm.mgrams.value.replace(',','.')||0); else if(sel.value==='__ml') g=qn; else if(sel.value) g=qn*measureOf(sel.value).grams;
    const n=nutr(f,g); qprev.textContent=`${fmt(g)} ${sel.value==='__ml'?'ml':'g'} · ${fmt(n.kcal)} kcal · P ${fmt(n.p,1)} · C ${fmt(n.c,1)} · G ${fmt(n.g,1)}`; return g};
  let lastG=it.grams;
  sel.onchange=()=>{nm.hidden=sel.value!=='__new';
    if(sel.value===''||sel.value==='__ml') fm.qty.value=fmt(lastG); else if(sel.value!=='__new'){const mg=measureOf(sel.value).grams; fm.qty.value=String(Math.max(0.5,Math.round(lastG/mg*2)/2)).replace('.',',')} else fm.qty.value='1';
    prev()};
  fm.qty.oninput=()=>{lastG=prev()}; fm.mgrams.oninput=prev; prev();
  if(!ms.length) sb.rpc('suggest_measures',{p_food:it.food_id}).then(({data})=>{ if(!data?.length||!dlg.open) return;
    sugg.innerHTML=`<div class="box" style="padding:12px 14px"><div class="meta" style="margin-bottom:6px">Este alimento não tem medidas caseiras na tabela. Medidas de alimentos parecidos do IBGE (toque para usar):</div>
      ${data.map(s=>`<div style="margin:6px 0"><b style="font-size:13px">${esc(s.food)}</b><div class="subs">${s.measures.map(m=>`<button type="button" class="chip" data-mn="${esc(m.name)}" data-mg="${m.grams}" style="cursor:pointer;padding-right:10px">${esc(m.name)} · ${fmt(m.grams,1)} g</button>`).join('')}</div></div>`).join('')}</div>`;
    sugg.querySelectorAll('[data-mn]').forEach(b=>b.onclick=()=>{sel.value='__new';nm.hidden=false;fm.mname.value=b.dataset.mn;fm.mgrams.value=String(b.dataset.mg).replace('.',',');if(!fm.qty.value||+fm.qty.value.replace(',','.')>20)fm.qty.value='1';prev()})});
  fm.onsubmit=async e=>{if(e.submitter?.value!=='ok')return;e.preventDefault();
    const qn=+fm.qty.value.replace(',','.'); if(!(qn>0)){toast('Informe uma quantidade');return}
    let mid=sel.value||null;
    if(mid==='__ml'){const m=await q(sb.from('food_measures').upsert({food_id:it.food_id,name:'ml',grams:1},{onConflict:'owner_id,food_id,name'}).select().single()); mid=m.id; if(!measureOf(mid)) PE.measures.push(m)}
    if(mid==='__new'){const g=+fm.mgrams.value.replace(',','.');if(!fm.mname.value.trim()||!(g>0)){toast('Preencha nome e gramas da medida');return}
      const m=await q(sb.from('food_measures').upsert({food_id:it.food_id,name:fm.mname.value.trim(),grams:g},{onConflict:'owner_id,food_id,name'}).select().single()); mid=m.id; PE.measures.push(m)}
    const grams=R(mid?qn*measureOf(mid).grams:qn,1);
    const dn=fm.dname.value.trim(); await q(sb.from(table).update({food_id:it.food_id,grams,measure_id:mid,measure_qty:mid?qn:null,display_name:(dn&&dn!==f.name)?dn:null}).eq('id',it.id));
    dlg.close(); planEditor(PE.plan.id)};
}

// Substituição: escolhe alimento, calcula gramas equivalentes
function subDialog(it){
  const base=nutr(it.foods,it.grams);
dlg.classList.add('dlg-pronta','dlg-plano'); dlg.onclose=()=>dlg.classList.remove('dlg-pronta','dlg-plano');
  dlg.innerHTML=`<form method="dialog" id="sd" class="pronta"><div class="pronta-head"><div class="pronta-eyebrow">Substituição</div><h2>${esc(it.foods.name)}</h2><p>${qtyLabel(it)} · ${fmt(base.kcal)} kcal · P ${fmt(base.p,1)} · C ${fmt(base.c,1)} · G ${fmt(base.g,1)}</p></div>
   <div class="pronta-list" style="padding:18px 28px">
   <label class="f">Equivalência por<select name="by"><option value="kcal">Calorias</option><option value="c">Carboidrato</option><option value="p">Proteína</option><option value="g">Gordura</option></select></label>
   <div id="sp"></div><div id="sres"></div></div>
   <div class="pronta-foot"><button class="btn ghost" value="cancel" formnovalidate>Fechar</button></div></form>`;
  dlg.showModal();
  let picked=null, pms=[];
  const calc=()=>{if(!picked) return; const by=sd.by.value; const per=nutr(picked,100)[by];
    const gEq=per>0?base[by]/per*100:it.grams; const g=Math.max(5,Math.round(gEq/5)*5);
    sres.innerHTML=`<div class="box" style="margin-top:8px"><b>${esc(picked.name)}</b> <span class="meta">equivalente: ${fmt(gEq)} g</span>
      <label class="f" style="margin-top:8px">Nome que aparece (pode tirar a marca)<input id="sdn" value="${esc(picked.name)}"></label>
      <div class="row" style="margin-top:8px"><label class="f" style="flex:1">Quantidade<input id="sq" inputmode="decimal" value="${g}"></label>
      <label class="f" style="flex:2">Unidade<select id="su"><option value="">gramas (g)</option><option value="__ml">mililitros (ml)</option>${pms.filter(m=>m.name!=='ml').map(m=>`<option value="${m.id}">${esc(m.name)} (${fmt(m.grams,1)} g)</option>`).join('')}</select></label></div>
      <p class="meta" id="sn"></p>
     <div class="row" style="justify-content:flex-end;margin-top:10px"><button type="button" class="btn gold" id="sok">Adicionar substituição</button></div></div>`;
    const grams=()=>{const qn=+sq.value.replace(',','.')||0; const m=pms.find(x=>x.id===su.value); return m?qn*m.grams:qn};
    const upd=()=>{const gg=grams(), x=nutr(picked,gg);sn.textContent=`${fmt(gg)} g · ${fmt(x.kcal)} kcal · P ${fmt(x.p,1)} · C ${fmt(x.c,1)} · G ${fmt(x.g,1)}`};
    su.onchange=()=>{const m=pms.find(x=>x.id===su.value); if(su.value==='__ml'){sq.value=String(g);upd();return} sq.value=m?String(Math.max(0.5,Math.round(gEq/m.grams*2)/2)).replace('.',','):String(g); upd()};
    sq.oninput=upd; upd();
    sok.onclick=async()=>{const gg=R(grams(),1);if(!(gg>0))return; let m=pms.find(x=>x.id===su.value);
      if(su.value==='__ml'){m=await q(sb.from('food_measures').upsert({food_id:picked.id,name:'ml',grams:1},{onConflict:'owner_id,food_id,name'}).select().single()); PE.measures.push(m)}
      await q(sb.from('plan_item_substitutes').insert({item_id:it.id,position:PE.subs.filter(s=>s.item_id===it.id).length+1,food_id:picked.id,grams:gg,measure_id:m?.id||null,measure_qty:m?+sq.value.replace(',','.'):null,display_name:(sdn.value.trim()&&sdn.value.trim()!==picked.name)?sdn.value.trim():null}));
      toast('Substituição adicionada'); dlg.close(); planEditor(PE.plan.id)}};
  sd.by.onchange=calc;
  sp.append(foodPicker(async f=>{picked=f; pms=await q(sb.from('food_measures').select('*').eq('food_id',f.id).order('name')); calc()},'Buscar o alimento substituto'));
}

function mealMenu(m){
  dlg.classList.add('dlg-pronta'); dlg.onclose=()=>dlg.classList.remove('dlg-pronta');
  dlg.innerHTML=`<form method="dialog" id="mm" class="pronta"><div class="pronta-head"><div class="pronta-eyebrow">Refeição</div><h2>${esc(m.name)}</h2><p>Organize, duplique ou adicione outra refeição ao plano.</p></div>
   <div class="pronta-list">
    <button type="button" class="pm-opt feat" id="msi"><b>Inserir refeição pronta</b><span>Adiciona uma refeição salva logo depois desta</span></button>
    <div class="pm-grid"><button type="button" class="pm-opt" id="mup">Mover para cima</button><button type="button" class="pm-opt" id="mdn">Mover para baixo</button><button type="button" class="pm-opt" id="mdp">Duplicar refeição</button><button type="button" class="pm-opt" id="msv">Salvar como refeição pronta</button></div>
    <label class="f">Observação da refeição<textarea name="notes">${esc(m.notes||'')}</textarea></label>
   </div>
   <div class="pronta-foot pm-foot"><button type="button" class="btn ghost danger" id="mdel">Excluir refeição</button><span class="spacer"></span><button class="btn ghost" value="cancel" formnovalidate>Fechar</button><button class="btn gold" value="ok">Salvar</button></div></form>`;
  dlg.showModal(); const pid=PE.plan.id;
  msi.onclick=()=>insertSavedMeal(pid,m);
  const swap=async d=>{const ms=PE.meals; const k=ms.findIndex(x=>x.id===m.id), o=ms[k+d]; if(!o) return;
    await q(sb.from('plan_meals').update({position:-1}).eq('id',m.id)); await q(sb.from('plan_meals').update({position:m.position}).eq('id',o.id)); await q(sb.from('plan_meals').update({position:o.position}).eq('id',m.id)); dlg.close(); planEditor(pid)};
  mup.onclick=()=>swap(-1); mdn.onclick=()=>swap(1);
  mdel.onclick=async()=>{if(!confirm('Excluir a refeição e todos os alimentos dela?'))return;await q(sb.from('plan_meals').delete().eq('id',m.id));dlg.close();planEditor(pid)};
  mdp.onclick=async()=>{mdp.disabled=true;
    const nm=await q(sb.from('plan_meals').insert({plan_id:PE.plan.id,position:(PE.meals.at(-1)?.position||0)+1,name:m.name,time_hint:m.time_hint,notes:m.notes,option_notes:m.option_notes||{}}).select().single());
    for(const i of PE.items.filter(x=>x.meal_id===m.id)){
      const ni=await q(sb.from('plan_items').insert({meal_id:nm.id,option_no:i.option_no,position:i.position,food_id:i.food_id,grams:i.grams,measure_id:i.measure_id,measure_qty:i.measure_qty,notes:i.notes,display_name:i.display_name}).select('id').single());
      const ss=PE.subs.filter(x=>x.item_id===i.id); if(ss.length) await q(sb.from('plan_item_substitutes').insert(ss.map(x=>({item_id:ni.id,position:x.position,food_id:x.food_id,grams:x.grams,measure_id:x.measure_id,measure_qty:x.measure_qty,display_name:x.display_name}))))}
    dlg.close();toast('Refeição duplicada no fim do plano. Use "Mover para cima" para posicionar.');planEditor(PE.plan.id)};
  msv.onclick=async()=>{const all=PE.items.filter(i=>i.meal_id===m.id), opts=[...new Set(all.map(i=>i.option_no))].sort((a,b)=>a-b), cur=(PE.opt[m.id]&&opts.includes(PE.opt[m.id]))?PE.opt[m.id]:opts[0];
    const n=prompt(opts.length>1?`Nome da refeição pronta (salva só a Opção ${cur})`:'Nome da refeição pronta',m.name);if(!n)return;
    const its=all.filter(i=>i.option_no===cur).sort((a,b)=>a.position-b.position).map(i=>({food_id:i.food_id,grams:i.grams,option_no:1,measure_id:i.measure_id,measure_qty:i.measure_qty,notes:i.notes,
      substitutes:PE.subs.filter(s=>s.item_id===i.id).map(s=>({food_id:s.food_id,grams:s.grams,measure_id:s.measure_id,measure_qty:s.measure_qty}))}));
    await q(sb.from('saved_meals').insert({name:n,items:its}));toast(opts.length>1?`Refeição pronta salva (Opção ${cur})`:'Refeição pronta salva')};
  mm.onsubmit=async e=>{if(e.submitter?.value!=='ok')return;e.preventDefault();await q(sb.from('plan_meals').update({notes:mm.notes.value||null}).eq('id',m.id));dlg.close();planEditor(pid)};
}

async function insertSavedMeal(pid,after){
  const sm=await q(sb.from('saved_meals').select('*').order('name'));
  dlg.classList.add('dlg-pronta'); dlg.onclose=()=>dlg.classList.remove('dlg-pronta');
  const nextOpt=after?Math.max(0,...PE.items.filter(i=>i.meal_id===after.id).map(i=>+i.option_no||1))+1:0;
  const acts=s=>after?`<span class="pronta-acts"><button type="button" class="btn gold" data-s="${s.id}" data-mode="opt">Como Opção ${nextOpt} de ${esc(after.name)}</button><button type="button" class="btn ghost" data-s="${s.id}" data-mode="new">Nova refeição</button></span>`:`<span class="btn gold">Usar</span>`;
  dlg.innerHTML=`<form method="dialog" class="pronta"><div class="pronta-head"><div class="pronta-eyebrow">Biblioteca</div><h2>Inserir refeição pronta</h2><p>${after?`Escolha se a refeição entra como nova opção de <b>${esc(after.name)}</b> ou como uma nova refeição no plano.`:'Toque em uma refeição salva para adicioná-la ao plano.'}</p></div>
   <div class="pronta-list">${sm.length?sm.map(s=>`<div class="pronta-item${after?' two':''}" ${after?'':`role="button" tabindex="0" data-s="${s.id}" data-mode="new"`}><div class="nm">${esc(s.name)}<span class="meta">${s.items.length} ${s.items.length===1?'item':'itens'}</span></div>${acts(s)}</div>`).join(''):'<div class="pronta-empty">Nenhuma refeição pronta ainda. No menu ⋯ de uma refeição, use "Salvar como refeição pronta".</div>'}</div>
   <div class="pronta-foot"><button class="btn ghost" value="cancel" formnovalidate>Cancelar</button></div></form>`;
  if(!dlg.open) dlg.showModal();
  dlg.querySelectorAll('.pronta-item[data-s]').forEach(n=>n.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();n.click()}});
  dlg.querySelectorAll('[data-s]').forEach(n=>n.onclick=async()=>{const s=sm.find(x=>x.id===n.dataset.s),mode=n.dataset.mode;dlg.close();
    let mid,base=0,opts=[...new Set(s.items.map(i=>i.option_no||1))].sort((x,y)=>x-y);
    if(mode==='opt'&&after){mid=after.id;base=nextOpt-1;
}
    else{
      let pos=(PE.meals.at(-1)?.position||0)+1;
      if(after){pos=after.position+1; for(const x of PE.meals.filter(x=>x.position>after.position).sort((a,b)=>b.position-a.position)) await q(sb.from('plan_meals').update({position:x.position+1}).eq('id',x.id))}
      mid=(await q(sb.from('plan_meals').insert({plan_id:pid,position:pos,name:s.name}).select().single())).id;
    }
    const cnt={};
    for(const i of s.items){const on=mode==='opt'?base+opts.indexOf(i.option_no||1)+1:(i.option_no||1);
      cnt[on]=(cnt[on]||(mode==='opt'?0:0))+1;
      const it=await q(sb.from('plan_items').insert({meal_id:mid,option_no:on,position:cnt[on],food_id:i.food_id,grams:i.grams,measure_id:i.measure_id||null,measure_qty:i.measure_qty||null,notes:i.notes||null}).select('id').single());
      if(i.substitutes?.length) await q(sb.from('plan_item_substitutes').insert(i.substitutes.map((x,j)=>({item_id:it.id,position:j+1,...x}))))}
    if(mode==='opt'){PE.opt[mid]=nextOpt}
    toast(mode==='opt'?`Inserida como Opção ${nextOpt}`:'Refeição inserida'); planEditor(pid)});
}

function printPlan(){
  const {plan,meals,items,subs,sups}=PE;
  const w=window.open('','_blank'); if(!w){toast('Permita pop-ups para imprimir');return}
  const body=meals.map(m=>{const its=items.filter(i=>i.meal_id===m.id); const opts=[...new Set(its.map(i=>i.option_no))].sort();
    return `<section><h2>${esc(m.name)}${m.time_hint?` <small>${esc(m.time_hint)}</small>`:''}</h2>${opts.map(o=>`${opts.length>1?`<h3>Opção ${o}</h3>`:''}<ul>${its.filter(i=>i.option_no===o).map(i=>`<li><b>${esc(i.display_name||i.foods.name)}</b> — ${qtyLabel(i)}${i.notes?` <em>(${esc(i.notes)})</em>`:''}${subs.filter(s=>s.item_id===i.id).map(s=>`<div class="sub">ou ${esc(s.display_name||s.foods.name)} — ${qtyLabel(s)}</div>`).join('')}</li>`).join('')}</ul>${(m.option_notes||{})[o]?`<div class="on">${notaClean(m.option_notes[o])}</div>`:''}`).join('')}${m.notes?(its.length?`<p class="n">${esc(m.notes)}</p>`:mealTextHtml(m.notes)):''}</section>`}).join('');
  w.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(plan.name)}</title><link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600&family=Manrope:wght@400;700&display=swap" rel="stylesheet">
   <style>body{font:12pt/1.5 Manrope,sans-serif;color:#111;max-width:720px;margin:28px auto;padding:0 20px}h1{font:600 28pt "Barlow Condensed",sans-serif;margin:0}h2{font:600 17pt "Barlow Condensed",sans-serif;border-bottom:1px solid #c9a45c;padding-bottom:4px;margin:22px 0 8px}h2 small{font:11pt Manrope;color:#777}h3{font-size:11pt;color:#8a6d2f;margin:10px 0 4px}ul{margin:0;padding-left:18px}li{margin:4px 0}.on{margin:6px 0 0;padding-left:10px;border-left:3px solid #c9a45c;color:#333;font-size:11pt}.sub{color:#555;font-size:11pt;margin-left:10px}.n,.or{color:#444}.or h3{font-size:12pt;margin:12px 0 4px;color:#8a6d2f}.or ul{margin:2px 0 6px}.top{display:flex;justify-content:space-between;align-items:end;border-bottom:2px solid #111;padding-bottom:10px}section{break-inside:avoid}</style></head><body>
   <div class="top"><div><div style="color:#8a6d2f;font-weight:700">Felipe Rocha Nutrição</div><h1>${esc(plan.name)}</h1></div><div>${plan.patients?esc(plan.patients.full_name):''}</div></div>
   ${plan.notes?`<div class="or">${planNotesHtml(plan.notes)}</div>`:''}${body}
   ${sups.length?`<section><h2>Suplementos</h2><ul>${sups.map(s=>`<li><b>${esc(s.name)}</b>${s.dose?` — ${esc(s.dose)}`:''}${s.timing?` · ${esc(s.timing)}`:''}</li>`).join('')}</ul></section>`:''}
   <script>onload=()=>setTimeout(()=>print(),400)<\/script></body></html>`);
  w.document.close();
}

// ---------- Aba Cardápios (modelos) ----------
async function cardapios(){
  const [ts,sm]=await Promise.all([q(sb.from('meal_plans').select('id,name,target_kcal,updated_at').eq('is_template',true).order('name')),q(sb.from('saved_meals').select('id,name,items').order('name'))]);
  view().innerHTML=`<h1>Cardápios</h1><p class="sub">Cardápios prontos viram ponto de partida para o plano de qualquer paciente. Refeições prontas entram em qualquer plano.</p>
  <div class="row"><button class="btn gold" id="nt">Novo cardápio pronto</button></div>
  <h2>Cardápios prontos</h2><div class="list">${ts.length?ts.map(t=>`<div class="item"><div><div class="name" data-plan="${t.id}">${esc(t.name)}</div><div class="meta">${t.target_kcal?fmt(t.target_kcal)+' kcal':'sem meta'}</div></div></div>`).join(''):'<div class="empty">Nenhum cardápio pronto ainda.</div>'}</div>
  <h2>Refeições prontas</h2><div class="list">${sm.length?sm.map(s=>`<div class="item"><div>${esc(s.name)}<div class="meta">${s.items.length} itens</div></div><button class="btn ghost" data-rms="${s.id}">Remover</button></div>`).join(''):'<div class="empty">Nenhuma refeição pronta. Salve uma pelo menu ⋯ de qualquer refeição no editor.</div>'}</div>`;
  nt.onclick=async()=>{const n=prompt('Nome do cardápio pronto','Cardápio 1.800 kcal');if(!n)return;const id=await createBlankPlan({is_template:true,name:n});planEditor(id)};
  view().querySelectorAll('[data-plan]').forEach(n=>n.onclick=()=>planEditor(n.dataset.plan));
  view().querySelectorAll('[data-rms]').forEach(b=>b.onclick=async()=>{if(!confirm('Remover esta refeição pronta?'))return;await q(sb.from('saved_meals').delete().eq('id',b.dataset.rms));cardapios()});
}

// ---------- Aba Alimentos (próprios + medidas) ----------
async function alimentos(){
  const own=(await q(sb.from('foods').select('*').not('owner_id','is',null).order('name'))).filter(f=>f.category!=='Receitas');
  view().innerHTML=`<h1>Alimentos</h1><p class="sub">Duas tabelas já estão no sistema: TACO 4ª ed. (NEPA-UNICAMP, 597 alimentos) e IBGE POF 2008-2009 (1.971 alimentos e preparações, com medidas caseiras). Cadastre aqui os seus (whey, pastas, industrializados) com os valores do rótulo, por 100 g. Receitas ficam na aba Receitas.</p>
  <div class="row"><button class="btn gold" id="nf">Cadastrar alimento</button></div>
  <h2>Seus alimentos</h2><div class="list">${own.length?own.map(f=>`<div class="item"><div><div class="name" data-f="${f.id}">${esc(f.name)}</div><div class="meta">${fmt(f.kcal)} kcal · P ${fmt(f.protein,1)} · C ${fmt(f.carbs,1)} · G ${fmt(f.fat,1)} por 100 g</div></div></div>`).join(''):'<div class="empty">Nenhum alimento próprio ainda.</div>'}</div>
  <h2>Consultar as tabelas</h2><div id="tq"></div><div id="tqr"></div>`;
  nf.onclick=()=>foodForm();
  view().querySelectorAll('[data-f]').forEach(n=>n.onclick=()=>foodForm(own.find(f=>f.id==n.dataset.f)));
  tq.append(foodPicker(async f=>{const ms=await q(sb.from('food_measures').select('*').eq('food_id',f.id).order('name'));
    tqr.innerHTML=`<div class="box" style="margin-top:10px"><b>${esc(f.name)}</b> <span class="meta">${SRC_LBL[f.source]||''} · ${esc(f.category||'')}</span><p class="meta">Por 100 g: ${fmt(f.kcal)} kcal · P ${fmt(f.protein,1)} g · C ${fmt(f.carbs,1)} g · G ${fmt(f.fat,1)} g${f.fiber!=null?` · fibra ${fmt(f.fiber,1)} g`:''}${f.sodium!=null?` · sódio ${fmt(f.sodium)} mg`:''}</p>
     <p class="meta">Medidas caseiras: ${ms.length?ms.map(m=>`${esc(m.name)} = ${fmt(m.grams,1)} g`).join(' · '):'nenhuma (cadastre ao usar no plano)'}</p></div>`}));
}
function foodForm(f,cb){
  dlg.innerHTML=`<form method="dialog" id="ff" class="grid" style="grid-template-columns:repeat(4,1fr)"><h2 style="grid-column:1/-1;margin:0">${f?'Editar alimento':'Cadastrar alimento'}</h2>
   <label class="f" style="grid-column:1/-1">Nome<input name="name" required value="${esc(f?.name)}" placeholder="Whey protein concentrado (marca)"></label>
   <p class="meta" style="grid-column:1/-1;margin:0">Valores por 100 g (no rótulo, use a coluna de 100 g ou converta a porção).</p>
   <label class="f">kcal<input name="kcal" inputmode="decimal" required value="${f?.kcal??''}"></label><label class="f">Proteína (g)<input name="protein" inputmode="decimal" required value="${f?.protein??''}"></label>
   <label class="f">Carboidrato (g)<input name="carbs" inputmode="decimal" required value="${f?.carbs??''}"></label><label class="f">Gordura (g)<input name="fat" inputmode="decimal" required value="${f?.fat??''}"></label>
   <label class="f">Fibra (g)<input name="fiber" inputmode="decimal" value="${f?.fiber??''}"></label><label class="f">Sódio (mg)<input name="sodium" inputmode="decimal" value="${f?.sodium??''}"></label>
   <details style="grid-column:1/-1"><summary class="meta" style="cursor:pointer;font-weight:700">Micronutrientes (opcional, por 100 g)</summary><div class="grid" style="grid-template-columns:repeat(4,1fr);margin-top:8px">
   ${MICROS.filter(x=>x[2]!=='fiber'&&x[2]!=='sodium').map(([l,u,k])=>`<label class="f">${l} (${u})<input name="mx_${k}" inputmode="decimal" value="${f?.extra?.[k]??''}"></label>`).join('')}</div></details>
   <div class="row" style="grid-column:1/-1;justify-content:flex-end">${f?'<button type="button" class="btn ghost danger" id="fdel">Excluir</button><span class="spacer"></span>':''}<button class="btn ghost" value="cancel" formnovalidate>Cancelar</button><button class="btn gold" value="ok">Salvar alimento</button></div></form>`;
  dlg.showModal();
  const n=v=>v===''?null:+String(v).replace(',','.');
  if(f) fdel.onclick=async()=>{const {error}=await sb.from('foods').delete().eq('id',f.id); if(error){toast('Este alimento está em algum plano e não pode ser excluído');return} dlg.close();alimentos()};
  ff.onsubmit=async e=>{if(e.submitter?.value!=='ok')return;e.preventDefault();const d=Object.fromEntries(new FormData(ff));
    const row={name:d.name.trim(),kcal:n(d.kcal),protein:n(d.protein),carbs:n(d.carbs),fat:n(d.fat),fiber:n(d.fiber),sodium:n(d.sodium)};
    const ex={...(f?.extra||{})}; MICROS.forEach(([,,k])=>{ if(k==='fiber'||k==='sodium') return; const v=n(d['mx_'+k]??''); if(v==null) delete ex[k]; else ex[k]=v}); row.extra=ex;
    let saved; if(f) await q(sb.from('foods').update(row).eq('id',f.id)); else saved=await q(sb.from('foods').insert({...row,source:'proprio'}).select('*').single());
    dlg.close();toast('Alimento salvo'); if(cb&&saved) cb(saved); else alimentos()};
}

// ---------- Lista de compras (a partir do plano) ----------
const shopClean=n=>String(n).replace(/\s*[–-]\s*(cozid|assad|grelhad|refogad|frit|ensopad)[^,]*(?=,|$)/gi,'').replace(/,?\s*(cozid|assad|grelhad|refogad|frit|ensopad)[a-zçãé()\/]*(\s*\/\s*[a-zçãé]+)*/gi,'').replace(/\s+/g,' ').replace(/[,\s]+$/,'').trim();
async function shoppingDialog(days=7){
  const {plan,meals,items,measures}=PE;
  const rec=PE._rec||(PE._rec=await recipeIngredientsFor([...new Set(items.filter(i=>i.foods?.category==='Receitas').map(i=>i.food_id))]));
  const unitG=fid=>{const m=measures.filter(x=>x.food_id===fid&&/^unidade/i.test(x.name)).sort((a,b)=>(b.name==='Unidade')-(a.name==='Unidade'))[0];return m?+m.grams:null};
  const data=meals.map(m=>({items:items.filter(i=>i.meal_id===m.id).flatMap(i=>{
    const ss=(PE.subs||[]).filter(x=>x.item_id===i.id&&x.foods), k=1+ss.length;
    return [{option_no:i.option_no,food_id:i.food_id,food:i.display_name||i.foods.name,category:i.foods.category,grams:(+i.grams||0)/k,unit_g:unitG(i.food_id),recipe:rec[i.food_id]||null},
      ...ss.map(x=>({option_no:i.option_no,food_id:x.food_id,food:x.display_name||x.foods.name,category:x.foods.category,grams:(+x.grams||0)/k,unit_g:unitG(x.food_id),recipe:null}))]})}));
  const list=shoppingList(data,days);
  const pat=plan.patients;
  dlg.classList.add('dlg-pronta','dlg-plano'); dlg.onclose=()=>dlg.classList.remove('dlg-pronta','dlg-plano');
  const ED=PE._shopEd&&PE._shopEd.plan===plan.id?PE._shopEd:(PE._shopEd={plan:plan.id,ren:{},del:{},qty:{},extra:[],...(plan.shop_edits||{})});
  const saveED=async()=>{const {error}=await sb.from('meal_plans').update({shop_edits:{ren:ED.ren,del:ED.del,qty:ED.qty,extra:ED.extra}}).eq('id',plan.id); if(error) toast('Não consegui salvar as edições da lista'); else {plan.shop_edits={ren:ED.ren,del:ED.del,qty:ED.qty,extra:ED.extra}; toast('Lista salva')}};
  const cur=()=>{const secs=list.map(sec=>({section:sec.section,items:sec.items.filter(i=>!ED.del[i.food]).map(i=>({k:i.food,food:ED.ren[i.food]??shopClean(i.food),qty:ED.qty[days+'|'+i.food]??shopQty(i),cooked:false}))})).filter(x=>x.items.length);
    if(ED.extra.length) secs.push({section:'Itens adicionados',items:ED.extra.map((x,n)=>({x:n,food:x.food,qty:x.qty}))});
    return secs};
  const text=()=>`${plan.name||'Lista de compras'} (${days} dias)\n`+cur().map(s=>`\n*${s.section}*\n`+s.items.map(i=>`• ${i.food}${i.qty?' — '+i.qty:''}`).join('\n')).join('\n');
  const rows=()=>{const c=cur(); return c.length?c.map(sec=>`<h3 class="shop-sec">${esc(sec.section)}</h3>${sec.items.map(i=>`<div class="shop-row" ${i.x!=null?`data-x="${i.x}"`:`data-k="${esc(i.k)}"`}><input class="shop-n" value="${esc(i.food)}" aria-label="Item">${i.cooked?'<span class="shop-tag">pronto</span>':'<span></span>'}<input class="shop-q" value="${esc(i.qty)}" aria-label="Quantidade"><button type="button" class="shop-x" title="Remover da lista" aria-label="Remover">×</button></div>`).join('')}`).join(''):'<div class="pronta-empty">A lista está vazia.</div>'};
  const draw=()=>{
    dlg.innerHTML=`<form method="dialog" id="shf" class="pronta"><div class="pronta-head"><div class="pronta-eyebrow">Plano alimentar</div><h2>Lista de compras</h2><p>Soma as opções de cada refeição e os alimentos substitutos, divididos em partes iguais. <b>Você pode editar nomes e quantidades, remover ou adicionar itens:</b> as alterações ficam salvas neste plano e valem para copiar e enviar no WhatsApp; a lista que o paciente vê na área dele continua automática.</p>
     <div class="row shop-per">${[7,15,30].map(d=>`<button type="button" class="otab" data-d="${d}" aria-current="${d===days}">${d} dias</button>`).join('')}<span class="spacer"></span><button type="button" class="otab" id="shreset">Restaurar lista original</button></div></div>
     <div class="pronta-list shop-list" id="shl">${rows()}</div>
     <div class="shop-add"><input id="shan" placeholder="Adicionar item (ex.: papel toalha)"><input id="shaq" placeholder="Quantidade"><button type="button" class="btn ghost" id="shab">Adicionar</button></div>
     <div class="pronta-foot" style="gap:8px"><button type="button" class="btn" id="shc">Copiar texto</button>${pat?`<a class="btn" id="shw" target="_blank" rel="noopener" href="#">Enviar no WhatsApp</a>`:''}<button class="btn ghost">Fechar</button></div></form>`;
    dlg.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>shoppingDialog(+b.dataset.d));
    const wire=()=>{
      shl.querySelectorAll('.shop-row').forEach(r=>{const k=r.dataset.k, x=r.dataset.x;
        r.querySelector('.shop-n').onchange=e=>{const v=e.target.value.trim(); if(x!=null) ED.extra[+x].food=v||ED.extra[+x].food; else if(v&&v!==k) ED.ren[k]=v; else delete ED.ren[k]; saveED()};
        r.querySelector('.shop-q').onchange=e=>{const v=e.target.value.trim(); if(x!=null) ED.extra[+x].qty=v; else ED.qty[days+'|'+k]=v; saveED()};
        r.querySelector('.shop-x').onclick=()=>{if(x!=null) ED.extra.splice(+x,1); else ED.del[k]=true; saveED(); shl.innerHTML=rows(); wire()}});
    };
    wire();
    shab.onclick=()=>{const n=shan.value.trim(); if(!n){shan.focus();return} ED.extra.push({food:n,qty:shaq.value.trim()}); shan.value='';shaq.value=''; saveED(); shl.innerHTML=rows(); wire(); shl.scrollTop=shl.scrollHeight};
    shan.onkeydown=shaq.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();shab.click()}};
    if(window.shsv) shsv.onclick=()=>saveED();
    shreset.onclick=()=>{ED.ren={};ED.del={};ED.qty={};ED.extra=[]; saveED(); shl.innerHTML=rows(); wire()};
    shc.onclick=()=>{navigator.clipboard.writeText(text());toast('Lista copiada')};
    if(pat) shw.onclick=e=>{shw.href=waLink(pat,text())};
  };
  draw();
  if(!dlg.open) dlg.showModal();
}
