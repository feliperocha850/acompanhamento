// ---------- Suplementos (prescrições) e Orientações gerais ----------
const SUP_SUGGEST=['Creatina monohidratada','Whey protein','Vitamina D3','Ômega 3','Magnésio','Multivitamínico','Cafeína','Beta-alanina','Colágeno','Probiótico'];
const GL_CATS=['Alimentação','Treino','Sono e rotina','Hidratação','Suplementação','Viagens e eventos','Dia a dia'];
const svDate=s=>new Date(s+'T12:00').toLocaleDateString('pt-BR');

function supDocHtml(items,patientName,prof){
  const e=exEsc, name=prof?.name||'Felipe Rocha', d=new Date().toLocaleDateString('pt-BR',{day:'2-digit',month:'long',year:'numeric'});
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Prescrição de suplementos · ${e(patientName)}</title>
<style>@page{size:A4;margin:22mm 20mm}*{box-sizing:border-box}body{font:12pt/1.5 Georgia,'Times New Roman',serif;color:#1b1a17;margin:0}
header{border-bottom:1.5px solid #17804f;padding-bottom:10px;margin-bottom:26px}header b{font-size:17pt;letter-spacing:.02em}header div{font-size:10.5pt;color:#555}
h1{font-size:15pt;margin:0 0 18px;font-weight:normal;letter-spacing:.04em}p{margin:4px 0}.lbl{color:#555;font-size:10.5pt}
.it{padding:12px 0;border-bottom:1px solid #ddd;break-inside:avoid}.it b{font-size:13pt}.it .m{color:#333;margin-top:2px}.it .n{color:#555;font-size:10.5pt;margin-top:2px;white-space:pre-line}
.sign{margin-top:70px;text-align:center}.sign .line{width:280px;border-top:1px solid #333;margin:0 auto 6px}
.bar{position:fixed;top:0;left:0;right:0;background:#111;color:#eee;font:14px sans-serif;padding:10px;text-align:center}.bar button{font:inherit;margin-left:10px;padding:6px 14px;border-radius:8px;border:0;cursor:pointer}
@media print{.bar{display:none}}@media screen{body{max-width:780px;margin:70px auto 40px;padding:0 24px}}</style></head><body>
<div class="bar">Use "Imprimir" e escolha "Salvar como PDF" para guardar o arquivo.<button onclick="print()">Imprimir</button></div>
<header><b>${e(name)}</b><div>Nutricionista${prof?.crn?` · CRN ${e(prof.crn)}`:''}${prof?.phone?` · ${e(prof.phone)}`:''}</div></header>
<h1>PRESCRIÇÃO DE SUPLEMENTOS</h1>
<p><span class="lbl">Paciente:</span> ${e(patientName)}</p>
<div style="margin-top:16px">${items.map(i=>`<div class="it"><b>${e(i.name)}</b>${(i.dose||i.timing)?`<div class="m">${[i.dose,i.timing].filter(Boolean).map(e).join(' · ')}</div>`:''}${i.notes?`<div class="n">${e(i.notes)}</div>`:''}</div>`).join('')}</div>
<p style="margin-top:18px">${e(prof?.city?prof.city+', ':'')}${d}.</p>
<div class="sign"><div class="line"></div>${e(name)}<br><span class="lbl">Nutricionista${prof?.crn?` · CRN ${e(prof.crn)}`:''}</span></div></body></html>`;
}

async function suplementos(){
  const [rows,models]=await Promise.all([q(sb.from('supplement_prescriptions').select('*,patients(full_name)').order('position').order('created_at')),q(sb.from('supplement_models').select('*').order('name'))]);
  const by={}; for(const r of rows)(by[r.patient_id] ||= {name:r.patients?.full_name||'—',items:[]}).items.push(r);
  const ids=Object.keys(by).sort((a,b)=>by[a].name.localeCompare(by[b].name,'pt'));
  view().innerHTML=`<h1>Suplementos</h1><p class="sub">Prescrição de suplementos por paciente. Ela aparece para o paciente em "Mais", dentro do link dele, e pode ser impressa ou salva em PDF.</p>
   <div class="row"><button class="btn gold" id="spn">Nova prescrição</button></div>
   <h2>Prescrições</h2>
   ${ids.length?`<div class="list">${ids.map(id=>`<div class="item"><div><div class="name" data-sp="${id}">${esc(by[id].name)}</div>
      <div class="meta">${by[id].items.length} ${by[id].items.length===1?'suplemento':'suplementos'}: ${esc(by[id].items.slice(0,4).map(i=>i.name).join(', '))}${by[id].items.length>4?'…':''}</div></div>
      <button class="btn ghost" data-spp="${id}">Imprimir</button></div>`).join('')}</div>`:'<div class="empty">Nenhuma prescrição ainda. Clique em "Nova prescrição" e escolha o paciente.</div>'}
   <div class="row" style="margin-top:30px"><h2 style="margin:0">Modelos</h2><span class="spacer"></span><button class="btn ghost" id="smn">Novo modelo</button></div>
   <p class="meta" style="margin:6px 0 10px">Suplementos que você prescreve com frequência, já com dose e horário. Na prescrição, é só escolher.</p>
   ${models.length?`<div class="list">${models.map(m=>`<div class="item"><div><div class="name" data-sm="${m.id}">${esc(m.name)}</div><div class="meta">${esc([m.dose,m.timing].filter(Boolean).join(' · ')||'sem dose definida')}</div></div></div>`).join('')}</div>`:'<div class="empty">Nenhum modelo ainda.</div>'}`;
  spn.onclick=()=>supPickPatient(by,models);
  smn.onclick=()=>supModelForm(null);
  view().querySelectorAll('[data-sp]').forEach(n=>n.onclick=()=>supEditor(n.dataset.sp,by[n.dataset.sp].name,by[n.dataset.sp].items,models));
  view().querySelectorAll('[data-sm]').forEach(n=>n.onclick=()=>supModelForm(models.find(m=>m.id===n.dataset.sm)));
  view().querySelectorAll('[data-spp]').forEach(b=>b.onclick=async()=>{const w=window.open('','_blank');if(!w){toast('Permita janelas pop-up');return}
    const prof=await loadProf(); w.document.open(); w.document.write(supDocHtml(by[b.dataset.spp].items,by[b.dataset.spp].name,prof)); w.document.close()});
}

async function supPickPatient(by,models){
  const pats=await q(sb.from('patients').select('id,full_name').eq('status','active').order('full_name'));
  dlg.innerHTML=`<form method="dialog" id="pf" class="grid" style="max-width:460px"><h2 style="margin:0">Nova prescrição</h2>
   <label class="f">Paciente<select name="p" required><option value="">Escolha o paciente</option>${pats.map(p=>`<option value="${p.id}">${esc(p.full_name)}${by[p.id]?' (já tem prescrição)':''}</option>`).join('')}</select></label>
   <div class="row" style="justify-content:flex-end"><button class="btn ghost" value="cancel" formnovalidate>Cancelar</button><button class="btn gold" value="ok">Continuar</button></div></form>`;
  dlg.showModal();
  pf.onsubmit=e=>{if(e.submitter?.value!=='ok')return;e.preventDefault();const id=pf.p.value;if(!id){toast('Escolha o paciente');return}
    const p=pats.find(x=>x.id===id);dlg.close();supEditor(id,p.full_name,by[id]?.items||[],models)};
}

async function supEditor(pid,pname,items,models,after=suplementos){
  let list=items.map(i=>({name:i.name,dose:i.dose||'',timing:i.timing||'',notes:i.notes||''}));
  if(!list.length) list=[{name:'',dose:'',timing:'',notes:''}];
  dlg.classList.add('dlg-pronta','dlg-plano'); dlg.onclose=()=>dlg.classList.remove('dlg-pronta','dlg-plano');
  const draw=()=>{
    dlg.innerHTML=`<form method="dialog" id="sf" class="pronta"><div class="pronta-head"><div class="pronta-eyebrow">Suplementos</div><h2>${esc(pname)}</h2><p>Prescreva os suplementos com dose e horário. O paciente vê em "Mais".</p></div>
     <div class="pronta-list" style="padding:18px 28px">
     <datalist id="sugs">${[...new Set([...models.map(m=>m.name),...SUP_SUGGEST])].map(n=>`<option value="${esc(n)}">`).join('')}</datalist>
     <div id="srows">${list.map((it,k)=>`<div class="card" style="padding:12px;display:grid;gap:8px">
       <div class="row" style="gap:8px"><input data-f="name" data-k="${k}" list="sugs" placeholder="Suplemento (ex.: Creatina monohidratada)" value="${esc(it.name)}" style="flex:1"><button type="button" class="btn ghost danger" data-rm="${k}" aria-label="Remover">Remover</button></div>
       <div class="row" style="gap:8px"><input data-f="dose" data-k="${k}" placeholder="Dose (ex.: 5 g)" value="${esc(it.dose)}" style="flex:1"><input data-f="timing" data-k="${k}" placeholder="Quando tomar (ex.: após o treino)" value="${esc(it.timing)}" style="flex:2"></div>
       <textarea data-f="notes" data-k="${k}" rows="2" placeholder="Observações (opcional)">${esc(it.notes)}</textarea></div>`).join('')}</div>
     <div class="row" style="gap:8px"><button type="button" class="btn ghost" id="sadd">Adicionar suplemento</button>
      ${models.length?`<select id="smod" style="max-width:260px"><option value="">Adicionar de um modelo…</option>${models.map(m=>`<option value="${m.id}">${esc(m.name)}</option>`).join('')}</select>`:''}</div>
     <p class="meta" id="sfm"></p></div>
     <div class="pronta-foot pm-foot"><button type="button" class="btn ghost" id="sprint">Imprimir</button><span class="spacer"></span><button class="btn ghost" value="cancel" formnovalidate>Cancelar</button><button class="btn gold" value="ok" id="sok">Salvar</button></div></form>`;
    dlg.querySelectorAll('[data-f]').forEach(i=>i.oninput=()=>{list[+i.dataset.k][i.dataset.f]=i.value});
    dlg.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{list.splice(+b.dataset.rm,1);if(!list.length)list.push({name:'',dose:'',timing:'',notes:''});draw()});
    sadd.onclick=()=>{list.push({name:'',dose:'',timing:'',notes:''});draw()};
    const sm=document.getElementById('smod'); if(sm) sm.onchange=()=>{const m=models.find(x=>x.id===sm.value);if(!m)return;
      const empty=list.length===1&&!list[0].name.trim(); const it={name:m.name,dose:m.dose||'',timing:m.timing||'',notes:m.notes||''}; if(empty) list=[it]; else list.push(it); draw()};
    sprint.onclick=async()=>{const clean=list.filter(i=>i.name.trim());if(!clean.length){toast('Nada para imprimir');return}
      const w=window.open('','_blank');if(!w){toast('Permita janelas pop-up');return}const prof=await loadProf();w.document.open();w.document.write(supDocHtml(clean,pname,prof));w.document.close()};
    sf.onsubmit=async e=>{if(e.submitter?.value!=='ok')return;e.preventDefault();
      const clean=list.map(i=>({name:i.name.trim(),dose:i.dose.trim()||null,timing:i.timing.trim()||null,notes:i.notes.trim()||null})).filter(i=>i.name);
      sok.disabled=true;
      try{
        await q(sb.from('supplement_prescriptions').delete().eq('patient_id',pid));
        if(clean.length) await q(sb.from('supplement_prescriptions').insert(clean.map((i,k)=>({...i,patient_id:pid,position:k}))));
        dlg.close(); toast(clean.length?'Prescrição salva':'Prescrição removida'); after();
      }catch(err){console.error(err);toast('Não foi possível salvar: '+(err.message||err));sok.disabled=false}};
  };
  draw(); dlg.showModal();
}

function supModelForm(m){
  dlg.innerHTML=`<form method="dialog" id="mf2" class="grid" style="max-width:520px"><h2 style="margin:0">${m?'Editar modelo':'Novo modelo'}</h2>
   <label class="f">Suplemento<input name="n" required list="sugs2" value="${esc(m?.name||'')}" placeholder="Creatina monohidratada"><datalist id="sugs2">${SUP_SUGGEST.map(n=>`<option value="${n}">`).join('')}</datalist></label>
   <label class="f">Dose<input name="d" value="${esc(m?.dose||'')}" placeholder="5 g por dia"></label>
   <label class="f">Quando tomar<input name="t" value="${esc(m?.timing||'')}" placeholder="Em qualquer horário, todos os dias"></label>
   <label class="f">Observações (opcional)<textarea name="o" rows="3">${esc(m?.notes||'')}</textarea></label>
   <div class="row" style="justify-content:flex-end">${m?'<button type="button" class="btn ghost danger" id="mdel2">Excluir</button><span class="spacer"></span>':''}<button class="btn ghost" value="cancel" formnovalidate>Cancelar</button><button class="btn gold" value="ok">Salvar</button></div></form>`;
  dlg.showModal();
  if(m) mdel2.onclick=async()=>{if(!confirm(`Excluir o modelo "${m.name}"? As prescrições já feitas não mudam.`))return;await q(sb.from('supplement_models').delete().eq('id',m.id));dlg.close();toast('Modelo excluído');suplementos()};
  mf2.onsubmit=async e=>{if(e.submitter?.value!=='ok')return;e.preventDefault();const n=mf2.n.value.trim();if(!n){toast('Dê um nome');return}
    const row={name:n,dose:mf2.d.value.trim()||null,timing:mf2.t.value.trim()||null,notes:mf2.o.value.trim()||null};
    await q(m?sb.from('supplement_models').update(row).eq('id',m.id):sb.from('supplement_models').insert(row));dlg.close();toast('Modelo salvo');suplementos()};
}

// ---------- Orientações gerais ----------
async function orientacoes(){
  const [gs,links]=await Promise.all([q(sb.from('guidelines').select('*').order('created_at',{ascending:false})),q(sb.from('guideline_patients').select('guideline_id,patients(full_name)'))]);
  const who={}; for(const l of links)(who[l.guideline_id] ||= []).push(l.patients?.full_name);
  const groups={}; for(const g of gs)(groups[g.category||'Sem categoria'] ||= []).push(g);
  view().innerHTML=`<h1>Orientações</h1><p class="sub">Orientações gerais que aparecem para o paciente em "Mais". Cada orientação vai para todos os pacientes ativos ou só para os que você escolher.</p>
   <div class="row"><button class="btn gold" id="gn">Nova orientação</button></div>
   ${gs.length?Object.keys(groups).sort((a,b)=>a.localeCompare(b,'pt')).map(c=>`<h2>${esc(c)}</h2><div class="list">${groups[c].map(g=>{const w=who[g.id]||[];return `<div class="item"><div>
      <div class="name" data-g="${g.id}">${esc(g.title)}</div>
      <div class="meta">${g.audience==='all'?'todos os pacientes':`${w.length} ${w.length===1?'paciente':'pacientes'}: ${esc(w.slice(0,3).join(', '))}${w.length>3?'…':''}`}</div></div></div>`}).join('')}</div>`).join('')
     :'<div class="empty">Nenhuma orientação ainda. Comece pelas que você mais repete nas consultas e no WhatsApp.</div>'}`;
  gn.onclick=()=>guidelineForm(null);
  view().querySelectorAll('[data-g]').forEach(n=>n.onclick=()=>guidelineForm(gs.find(g=>g.id===n.dataset.g)));
}

async function guidelineForm(g){
  const pats=await q(sb.from('patients').select('id,full_name').eq('status','active').order('full_name'));
  const chosen=new Set(g?(await q(sb.from('guideline_patients').select('patient_id').eq('guideline_id',g.id))).map(x=>x.patient_id):[]);
  dlg.classList.add('dlg-pronta','dlg-mid'); dlg.onclose=()=>dlg.classList.remove('dlg-pronta','dlg-mid');
  dlg.innerHTML=`<form method="dialog" id="gf" class="pronta"><div class="pronta-head"><div class="pronta-eyebrow">Orientações</div><h2>${g?'Editar orientação':'Nova orientação'}</h2></div><div class="pronta-list grid">
   <label class="f">Título<input name="title" required value="${esc(g?.title||'')}" placeholder="O que fazer em viagens e eventos"></label>
   <label class="f">Categoria<input name="cat" list="gcats" value="${esc(g?.category||'')}" placeholder="Alimentação"><datalist id="gcats">${GL_CATS.map(c=>`<option value="${c}">`).join('')}</datalist></label>
   <label class="f">Orientação<textarea name="body" rows="14" placeholder="Escreva como falaria com o paciente. Linhas em branco separam os parágrafos.">${esc(g?.body||'')}</textarea></label>
   <div><div class="meta" style="margin-bottom:6px">Quem vê</div>
    <label class="row meta" style="color:inherit"><input type="radio" name="aud" value="all" ${g?.audience!=='selected'?'checked':''} style="width:auto"> Todos os pacientes ativos</label>
    <label class="row meta" style="color:inherit"><input type="radio" name="aud" value="selected" ${g?.audience==='selected'?'checked':''} style="width:auto"> Só pacientes escolhidos</label>
    <div id="gpk" ${g?.audience==='selected'?'':'hidden'} style="margin-top:8px"><input id="gps" placeholder="Buscar paciente" style="margin-bottom:6px">
     <div id="gpl" style="max-height:200px;overflow:auto;border:1px solid var(--line);border-radius:10px;padding:6px 10px"></div></div></div>
   </div><div class="pronta-foot">${g?'<button type="button" class="btn ghost danger" id="gdel">Excluir</button><span class="spacer"></span>':''}<button class="btn ghost" value="cancel" formnovalidate>Cancelar</button><button class="btn gold" value="ok" id="gok">Salvar</button></div></form>`;
  dlg.showModal();
  const drawPats=()=>{const v=(gps.value||'').toLowerCase();
    gpl.innerHTML=pats.filter(p=>!v||p.full_name.toLowerCase().includes(v)||chosen.has(p.id)).map(p=>`<label class="row meta" style="color:inherit;gap:8px;padding:3px 0;cursor:pointer"><input type="checkbox" data-pp="${p.id}" ${chosen.has(p.id)?'checked':''} style="width:auto"> ${esc(p.full_name)}</label>`).join('')||'<span class="meta">Nenhum paciente ativo.</span>';
    gpl.querySelectorAll('[data-pp]').forEach(c=>c.onchange=()=>{c.checked?chosen.add(c.dataset.pp):chosen.delete(c.dataset.pp)})};
  gps.oninput=drawPats; drawPats();
  gf.querySelectorAll('[name=aud]').forEach(r=>r.onchange=()=>{gpk.hidden=gf.aud.value!=='selected'});
  if(g) gdel.onclick=async()=>{if(!confirm(`Excluir "${g.title}"? Os pacientes deixam de ver.`))return;await q(sb.from('guidelines').delete().eq('id',g.id));dlg.close();toast('Orientação excluída');orientacoes()};
  gf.onsubmit=async e=>{if(e.submitter?.value!=='ok')return;e.preventDefault();
    const title=gf.title.value.trim(),aud=gf.aud.value,body=gf.body.value.trim();
    if(!title){toast('Dê um título');return} if(!body){toast('Escreva a orientação');return}
    if(aud==='selected'&&!chosen.size){toast('Escolha pelo menos um paciente');return}
    gok.disabled=true;
    try{
      const row={title,body,category:gf.cat.value.trim()||null,audience:aud,updated_at:new Date().toISOString()};
      const saved=g?await q(sb.from('guidelines').update(row).eq('id',g.id).select().single()):await q(sb.from('guidelines').insert(row).select().single());
      await q(sb.from('guideline_patients').delete().eq('guideline_id',saved.id));
      if(aud==='selected') await q(sb.from('guideline_patients').insert([...chosen].map(pid=>({guideline_id:saved.id,patient_id:pid}))));
      dlg.close(); toast('Orientação salva'); orientacoes();
    }catch(err){console.error(err);toast('Não foi possível salvar: '+(err.message||err));gok.disabled=false}};
}

// Seção "Suplementos" na ficha do paciente
async function supSection(p){
  const box=document.getElementById('supSec'); if(!box) return;
  const [items,models]=await Promise.all([q(sb.from('supplement_prescriptions').select('*').eq('patient_id',p.id).order('position').order('created_at')),q(sb.from('supplement_models').select('*').order('name'))]);
  box.innerHTML=`<h2>Suplementos</h2>
   <div class="row" style="margin-bottom:12px"><button class="btn gold" id="spedit">${items.length?'Editar prescrição':'Prescrever suplementos'}</button>${items.length?'<button class="btn" id="spprint">Imprimir</button>':''}</div>
   <div class="list">${items.length?items.map(i=>`<div class="item"><div><div class="name" style="cursor:default">${esc(i.name)}</div><div class="meta">${esc([i.dose,i.timing].filter(Boolean).join(' · ')||'sem dose definida')}${i.notes?' · '+esc(i.notes):''}</div></div></div>`).join(''):'<div class="empty">Nenhum suplemento prescrito.</div>'}</div>`;
  spedit.onclick=()=>supEditor(p.id,p.full_name,items,models,()=>patientView(p.id));
  const pp=document.getElementById('spprint'); if(pp) pp.onclick=async()=>{const w=window.open('','_blank');if(!w){toast('Permita janelas pop-up');return}
    const prof=await loadProf();w.document.open();w.document.write(supDocHtml(items,p.full_name,prof));w.document.close()};
}
