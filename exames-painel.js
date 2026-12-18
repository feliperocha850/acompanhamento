// Pedido de exames — painel (ficha do paciente)
const EXAM_NOTES_DEFAULT='Jejum de 8 a 12 horas (água liberada).\nEvitar treino intenso nas 24 horas anteriores e bebida alcoólica nas 72 horas anteriores.\nManter a alimentação habitual nos dias anteriores.';
let PROF=null;
async function loadProf(){ if(PROF) return PROF; const {data}=await sb.from('professional_settings').select('*').maybeSingle(); PROF=data||{}; return PROF }
const profForDoc=()=>({name:PROF?.display_name,crn:PROF?.crn,phone:PROF?.phone,city:PROF?.city});

async function examSection(p){
  const box=document.getElementById('examSec'); if(!box) return;
  const [rs,res,files]=await Promise.all([q(sb.from('exam_requests').select('*').eq('patient_id',p.id).order('requested_on',{ascending:false}).order('created_at',{ascending:false})),
    q(sb.from('exam_results').select('*').eq('patient_id',p.id).order('collected_on',{ascending:false}).order('created_at')),
    q(sb.from('exam_files').select('*').eq('patient_id',p.id).order('created_at')),loadProf()]);
  box.innerHTML=`<div class="row" style="margin-top:34px"><h2 style="margin:0">Pedidos de exames</h2><span class="spacer"></span>${PROF?.crn?'<button class="btn ghost" id="exprof">Meus dados no pedido</button>':''}<button class="btn" id="exn">Novo pedido</button></div>
   <div class="list" style="margin-top:12px">${rs.length?rs.map(r=>`<div class="item"><div><div class="name" data-exo="${r.id}">${new Date(r.requested_on+'T12:00').toLocaleDateString('pt-BR')} · ${r.exams.length} ${r.exams.length===1?'exame':'exames'}</div>
      <div class="meta">${esc(r.exams.slice(0,5).join(', '))}${r.exams.length>5?'…':''}${r.visible_to_patient?'':' · oculto para o paciente'}</div></div>
      <div class="row"><button class="btn ghost" data-exe="${r.id}">Editar</button><button class="btn ghost" data-exw="${r.id}">WhatsApp</button><button class="btn" data-exo="${r.id}">Abrir para imprimir</button></div></div>`).join('')
     :'<div class="empty">Nenhum pedido ainda.</div>'}</div>${resHtml(res,files)}`;
  exn.onclick=()=>examForm(p,null);
  box.querySelectorAll('[data-exf]').forEach(b=>b.onclick=()=>openExamFile(files.find(f=>f.id===b.dataset.exf)));
  const ep=document.getElementById('exprof'); if(ep) ep.onclick=()=>profForm(()=>examSection(p));
  document.getElementById('exrn').onclick=()=>resForm(p,null,res,files);
  box.querySelectorAll('[data-exre]').forEach(b=>b.onclick=()=>resForm(p,b.dataset.exre,res,files));
  box.querySelectorAll('[data-exrw]').forEach(b=>b.onclick=()=>{const first=p.full_name.split(' ')[0];
    const url=new URL(`paciente.html?t=${p.access_token}&v=exames`,location.href).href;
    window.open(waLink(p,`Oi, ${first}! Seus resultados de exames já estão no app, com a leitura de cada marcador: ${url}`),'_blank','noopener')});
  box.querySelectorAll('[data-exo]').forEach(b=>b.onclick=()=>{const r=rs.find(x=>x.id===b.dataset.exo);openExamDoc(r,p.full_name,profForDoc())});
  box.querySelectorAll('[data-exe]').forEach(b=>b.onclick=()=>examForm(p,rs.find(x=>x.id===b.dataset.exe)));
  box.querySelectorAll('[data-exw]').forEach(b=>b.onclick=()=>{const first=p.full_name.split(' ')[0];
    const url=new URL(`paciente.html?t=${p.access_token}&v=exames`,location.href).href;
    window.open(waLink(p,`Oi, ${first}! Seu pedido de exames está aqui: ${url}\n\nNa aba "Exames" você abre o pedido para imprimir ou salvar em PDF e ver as orientações de preparo. Quando sair o resultado, me manda por aqui.`),'_blank','noopener')});
}

function examForm(p,r){
  const sel=new Set(r?.exams||[]), known=new Set(EXAM_GROUPS.flatMap(g=>g[1]));
  const others=(r?.exams||[]).filter(e=>!known.has(e));
  const needProf=!PROF?.crn;
  dlg.innerHTML=`<form method="dialog" id="exf" class="grid" style="max-width:760px"><h2 style="margin:0">${r?'Editar pedido de exames':'Novo pedido de exames'}</h2>
   ${needProf?`<div class="box"><b>Seus dados no cabeçalho do pedido</b><p class="meta" style="margin:4px 0 8px">Preencha uma vez; ficam salvos para os próximos pedidos.</p>
     <div class="row" style="flex-wrap:wrap;gap:8px"><input name="pn" placeholder="Nome no pedido" value="${esc(PROF?.display_name||'Felipe Rocha')}" style="flex:2;min-width:180px"><input name="pc" placeholder="CRN (ex.: 4-12345)" value="${esc(PROF?.crn||'')}" style="flex:1;min-width:120px">
     <input name="pp" placeholder="Telefone (opcional)" value="${esc(PROF?.phone||'')}" style="flex:1;min-width:140px"><input name="pci" placeholder="Cidade" value="${esc(PROF?.city||'')}" style="flex:1;min-width:120px"></div></div>`:''}
   <div class="row" style="gap:10px"><label class="f">Data<input type="date" name="dt" value="${r?.requested_on||new Date().toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'})}"></label><span class="spacer"></span><span class="meta" id="exc"></span></div>
   <div><div class="meta" style="margin-bottom:6px">Pacotes prontos (somam aos marcados)</div><div class="subs">${Object.keys(EXAM_PACKS).map(k=>`<button type="button" class="chip" data-pack="${esc(k)}" style="cursor:pointer;padding-right:10px">${esc(k)}</button>`).join('')}<button type="button" class="chip" id="exclr" style="cursor:pointer;padding-right:10px">Desmarcar tudo</button></div></div>
   <div id="exg" style="max-height:42vh;overflow:auto;border:1px solid var(--line);border-radius:12px;padding:4px 12px"></div>
   <label class="f">Outros exames (um por linha)<textarea name="oth" rows="2">${esc(others.join('\n'))}</textarea></label>
   <label class="f">Indicação clínica (opcional)<input name="ind" value="${esc(r?.indication||'')}" placeholder="Ex.: avaliação do estado nutricional"></label>
   <label class="f">Orientações de preparo<textarea name="nts" rows="3">${esc(r?r.notes||'':EXAM_NOTES_DEFAULT)}</textarea></label>
   <label class="row meta"><input type="checkbox" name="vis" ${r?.visible_to_patient===false?'':'checked'} style="width:auto"> Mostrar na área do paciente</label>
   <div class="row" style="justify-content:flex-end">${r?'<button type="button" class="btn ghost danger" id="exdel">Excluir</button><span class="spacer"></span>':''}<button class="btn ghost" value="cancel" formnovalidate>Cancelar</button><button class="btn" value="save">Salvar</button><button class="btn gold" value="print">Salvar e abrir para imprimir</button></div></form>`;
  dlg.showModal();
  const drawGroups=()=>{exg.innerHTML=EXAM_GROUPS.map(([g,xs])=>{const n=xs.filter(x=>sel.has(x)).length;
    return `<details ${n?'open':''} style="padding:6px 0;border-bottom:1px solid var(--line)"><summary style="cursor:pointer;font-weight:700">${esc(g)}${n?` <span class="meta">(${n})</span>`:''}</summary>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:2px 14px;margin:6px 0 4px">${xs.map(x=>`<label class="row meta" style="gap:8px;color:inherit;cursor:pointer"><input type="checkbox" data-ex="${esc(x)}" ${sel.has(x)?'checked':''} style="width:auto">${esc(x)}</label>`).join('')}</div></details>`}).join('');
    exg.querySelectorAll('[data-ex]').forEach(c=>c.onchange=()=>{c.checked?sel.add(c.dataset.ex):sel.delete(c.dataset.ex);count()}); count()};
  const list=()=>{const oth=exf.oth.value.split('\n').map(s=>s.trim()).filter(Boolean); const ord=EXAM_GROUPS.flatMap(g=>g[1]).filter(x=>sel.has(x)); return [...ord,...oth.filter(o=>!sel.has(o))]};
  const count=()=>{const n=list().length; exc.textContent=n?`${n} ${n===1?'exame marcado':'exames marcados'}`:''};
  exf.oth.oninput=count; drawGroups();
  dlg.querySelectorAll('[data-pack]').forEach(b=>b.onclick=()=>{EXAM_PACKS[b.dataset.pack].forEach(x=>sel.add(x));drawGroups()});
  exclr.onclick=()=>{sel.clear();drawGroups()};
  if(r) exdel.onclick=async()=>{if(!confirm('Excluir este pedido de exames?'))return; await q(sb.from('exam_requests').delete().eq('id',r.id)); dlg.close(); toast('Pedido excluído'); examSection(p)};
  exf.onsubmit=async e=>{const act=e.submitter?.value; if(act==='cancel') return; e.preventDefault();
    const exams=list(); if(!exams.length){toast('Marque pelo menos um exame');return}
    if(needProf&&!exf.pc.value.trim()){toast('Informe seu CRN para o cabeçalho');return}
    const win=act==='print'?window.open('','_blank'):null;
    if(needProf){const crn=exf.pc.value.trim();
      PROF=await q(sb.from('professional_settings').upsert({display_name:exf.pn.value.trim()||'Felipe Rocha',crn,phone:exf.pp.value.trim()||null,city:exf.pci.value.trim()||null,updated_at:new Date().toISOString()}).select().single())}
    const row={patient_id:p.id,requested_on:exf.dt.value,exams,indication:exf.ind.value.trim()||null,notes:exf.nts.value.trim()||null,visible_to_patient:exf.vis.checked};
    const saved=r?await q(sb.from('exam_requests').update(row).eq('id',r.id).select().single()):await q(sb.from('exam_requests').insert(row).select().single());
    dlg.close(); toast('Pedido salvo'); if(act==='print') openExamDoc(saved,p.full_name,profForDoc(),win); examSection(p)};
}

function profForm(done){
  dlg.innerHTML=`<form method="dialog" id="pff" class="grid"><h2 style="margin:0">Meus dados no pedido de exames</h2>
   <label class="f">Nome<input name="pn" value="${esc(PROF?.display_name||'Felipe Rocha')}"></label><label class="f">CRN<input name="pc" required value="${esc(PROF?.crn||'')}"></label>
   <label class="f">Telefone (opcional)<input name="pp" value="${esc(PROF?.phone||'')}"></label><label class="f">Cidade<input name="pci" value="${esc(PROF?.city||'')}"></label>
   <div class="row" style="justify-content:flex-end"><button class="btn ghost" value="cancel" formnovalidate>Cancelar</button><button class="btn gold" value="ok">Salvar</button></div></form>`;
  dlg.showModal();
  pff.onsubmit=async e=>{if(e.submitter?.value!=='ok')return;e.preventDefault();
    PROF=await q(sb.from('professional_settings').upsert({display_name:pff.pn.value.trim()||'Felipe Rocha',crn:pff.pc.value.trim(),phone:pff.pp.value.trim()||null,city:pff.pci.value.trim()||null,updated_at:new Date().toISOString()}).select().single());
    dlg.close();toast('Dados salvos');done&&done()};
}


// ===== Resultados de exames (valores, faixa de referência e selo) =====
async function openExamFile(f){
  if(!f) return; const w=window.open('','_blank');
  const {data,error}=await sb.storage.from('exames-pdf').createSignedUrl(f.file_path,600);
  if(error||!data){w&&w.close();toast('Não consegui abrir o PDF');return} w.location=data.signedUrl}

function resHtml(res,files=[]){
  const dates=[...new Set([...res.map(r=>r.collected_on),...files.map(f=>f.collected_on)])].sort().reverse();
  const hidden=d=>res.filter(r=>r.collected_on===d).every(r=>!r.visible_to_patient);
  return `<div class="row" style="margin-top:34px"><h2 style="margin:0">Resultados de exames</h2><span class="spacer"></span><button class="btn" id="exrn">Lançar resultados</button></div>
   ${dates.length?dates.map((d,i)=>{const rows=res.filter(r=>r.collected_on===d);const out=rows.filter(r=>['acima','abaixo'].includes(examStatus(r))).length;
     return `<details ${i===0?'open':''} style="margin-top:14px"><summary style="cursor:pointer;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b>Coleta de ${new Date(d+'T12:00').toLocaleDateString('pt-BR')}</b>
       <span class="meta">${rows.length} ${rows.length===1?'marcador':'marcadores'}${out?` · <b style="color:#d9760a">${out} fora da faixa</b>`:''}${rows.length&&hidden(d)?' · oculto para o paciente':''}</span></summary>
       <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn ghost" data-exre="${d}">Editar</button>${rows.length?`<button class="btn ghost" data-exrw="${d}">Avisar no WhatsApp</button>`:''}${files.filter(f=>f.collected_on===d).map(f=>`<button class="btn ghost" data-exf="${f.id}" title="Abrir PDF do laudo">📄 ${esc(f.file_name)}</button>`).join('')}</div>${rows.length?examGridHtml(rows,res):''}</details>`}).join('')
     :'<div class="list" style="margin-top:12px"><div class="empty">Nenhum resultado lançado ainda.</div></div>'}`;
}

function resForm(p,date,res,files=[]){
  const curFiles=date?files.filter(f=>f.collected_on===date):[], delFiles=new Set();
  const fem=/fem/i.test(p.sex||''), cur=date?res.filter(r=>r.collected_on===date):[];
  const byName=Object.fromEntries(cur.map(r=>[r.marker,r])), known=new Set(EXAM_MARKERS.map(m=>m[1]));
  const customs=cur.filter(r=>!known.has(r.marker));
  const refOf=m=>fem?[m[5],m[6]]:[m[3],m[4]];
  const rowHtml=(m,i)=>{const c=byName[m[1]],[lo,hi]=c?[c.ref_min,c.ref_max]:refOf(m);
    return `<div class="rr" data-m="${i}" style="display:grid;grid-template-columns:minmax(110px,1.6fr) minmax(70px,90px) 62px minmax(54px,66px) minmax(54px,66px);gap:6px;align-items:center;padding:3px 0">
     <span style="font-size:13px">${esc(m[1])}</span><input type="number" step="any" name="v${i}" value="${c?c.value:''}" placeholder="Valor" style="padding:6px 8px">
     <span class="meta" style="font-size:12px">${esc(m[2])}</span><input type="number" step="any" name="lo${i}" value="${lo??''}" placeholder="mín" style="padding:6px 6px"><input type="number" step="any" name="hi${i}" value="${hi??''}" placeholder="máx" style="padding:6px 6px"></div>`};
  const cRow=(c={},k)=>`<div class="cr" style="display:grid;grid-template-columns:minmax(110px,1.6fr) minmax(70px,90px) 62px minmax(54px,66px) minmax(54px,66px);gap:6px;align-items:center;padding:3px 0">
     <input data-c="n" value="${esc(c.marker||'')}" placeholder="Nome do exame" style="padding:6px 8px"><input data-c="v" type="number" step="any" value="${c.value??''}" placeholder="Valor" style="padding:6px 8px">
     <input data-c="u" value="${esc(c.unit||'')}" placeholder="unid." style="padding:6px 6px"><input data-c="lo" type="number" step="any" value="${c.ref_min??''}" placeholder="mín" style="padding:6px 6px"><input data-c="hi" type="number" step="any" value="${c.ref_max??''}" placeholder="máx" style="padding:6px 6px"></div>`;
  dlg.innerHTML=`<form method="dialog" id="rsf" style="display:flex;flex-direction:column;gap:12px"><h2 style="margin:0">${date?'Editar resultados':'Lançar resultados de exames'}</h2>
   <p class="meta" style="margin:0">Preencha só os exames que vieram no laudo. As faixas já vêm sugeridas${p.sex?` para o sexo ${fem?'feminino':'masculino'}`:''}; ajuste pela faixa do laboratório quando for diferente.</p>
   <div class="row" style="gap:10px"><label class="f">Data da coleta<input type="date" name="dt" required value="${date||new Date().toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'})}"></label><span class="spacer"></span><span class="meta" id="rsc"></span></div>
   <div id="rsg" style="max-height:46vh;overflow:auto;border:1px solid var(--line);border-radius:12px;padding:4px 12px">
    ${EXAM_MGROUPS.map(g=>{const ms=EXAM_MARKERS.map((m,i)=>[m,i]).filter(([m])=>m[0]===g), n=ms.filter(([m])=>byName[m[1]]).length;
     return `<details ${n?'open':''} style="padding:6px 0;border-bottom:1px solid var(--line)"><summary style="cursor:pointer;font-weight:700">${esc(g)}${n?` <span class="meta">(${n})</span>`:''}</summary>${ms.map(([m,i])=>rowHtml(m,i)).join('')}</details>`}).join('')}
    <details ${customs.length?'open':''} style="padding:6px 0"><summary style="cursor:pointer;font-weight:700">Outros exames</summary><div id="rsco">${customs.map(c=>cRow(c)).join('')}</div><button type="button" class="btn ghost" id="rsadd" style="margin-top:6px">Adicionar outro exame</button></details></div>
   <div class="box" id="rspdf"><b>Laudo em PDF</b><p class="meta" style="margin:4px 0 8px">Anexe o PDF do laboratório desta coleta; ele fica guardado aqui, só para você.</p>
    <div id="rspl">${curFiles.map(f=>`<div class="row" data-fid="${f.id}" style="gap:8px;padding:3px 0"><span style="flex:1;word-break:break-all">📄 ${esc(f.file_name)}</span><button type="button" class="btn ghost" data-fo="${f.id}">Abrir</button><button type="button" class="btn ghost danger" data-fr="${f.id}">Remover</button></div>`).join('')}</div>
    <input type="file" id="rsfile" accept="application/pdf,.pdf" multiple style="margin-top:6px"></div>
   <label class="row meta"><input type="checkbox" name="vis" ${cur.length&&cur.every(r=>!r.visible_to_patient)?'':'checked'} style="width:auto"> Mostrar na área do paciente (valores lançados)</label>
   <div class="row" style="justify-content:flex-end">${date?'<button type="button" class="btn ghost danger" id="rsdel">Excluir coleta</button><span class="spacer"></span>':''}<button class="btn ghost" value="cancel" formnovalidate>Cancelar</button><button class="btn gold" value="save">Salvar resultados</button></div></form>`;
  dlg.style.width='min(760px,94vw)'; dlg.addEventListener('close',()=>{dlg.style.width=''},{once:true}); dlg.showModal();
  const count=()=>{const n=EXAM_MARKERS.filter((m,i)=>rsf['v'+i].value!=='').length+[...rsco.querySelectorAll('.cr')].filter(r=>r.querySelector('[data-c=n]').value.trim()&&r.querySelector('[data-c=v]').value!=='').length; rsc.textContent=n?`${n} ${n===1?'resultado':'resultados'}`:''};
  rsg.addEventListener('input',count); count();
  rspl.querySelectorAll('[data-fo]').forEach(b=>b.onclick=()=>openExamFile(curFiles.find(f=>f.id===b.dataset.fo)));
  rspl.querySelectorAll('[data-fr]').forEach(b=>b.onclick=()=>{delFiles.add(b.dataset.fr); b.closest('[data-fid]').remove()});
  rsadd.onclick=()=>{rsco.insertAdjacentHTML('beforeend',cRow());rsco.lastElementChild.querySelector('input').focus()};
  if(date) rsdel.onclick=async()=>{if(!confirm('Excluir todos os resultados desta coleta?'))return; await q(sb.from('exam_results').delete().eq('patient_id',p.id).eq('collected_on',date)); dlg.close(); toast('Coleta excluída'); examSection(p)};
  rsf.onsubmit=async e=>{if(e.submitter?.value==='cancel')return; e.preventDefault();
    const num=v=>v===''||v==null?null:+v, dt=rsf.dt.value, vis=rsf.vis.checked, rows=[];
    EXAM_MARKERS.forEach((m,i)=>{const v=rsf['v'+i].value; if(v==='')return; rows.push({patient_id:p.id,collected_on:dt,marker:m[1],grp:m[0],value:+v,unit:m[2]||null,ref_min:num(rsf['lo'+i].value),ref_max:num(rsf['hi'+i].value),visible_to_patient:vis})});
    rsco.querySelectorAll('.cr').forEach(r=>{const g=k=>r.querySelector(`[data-c=${k}]`).value, n=g('n').trim(); if(!n||g('v')==='')return;
      rows.push({patient_id:p.id,collected_on:dt,marker:n,grp:'Outros',value:+g('v'),unit:g('u').trim()||null,ref_min:num(g('lo')),ref_max:num(g('hi')),visible_to_patient:vis})});
    const pdfs=[...(rsfile.files||[])], bad=pdfs.find(f=>!/\.pdf$/i.test(f.name)&&f.type!=='application/pdf');
    if(bad){toast('Só PDF: '+bad.name);return}
    if(!rows.length&&!pdfs.length&&!delFiles.size){toast('Preencha pelo menos um valor ou anexe o PDF');return}
    const btn=e.submitter; if(btn) btn.disabled=true;
    try{
      if(rows.length){
        if(date) await q(sb.from('exam_results').delete().eq('patient_id',p.id).eq('collected_on',date));
        else await q(sb.from('exam_results').delete().eq('patient_id',p.id).eq('collected_on',dt).in('marker',rows.map(r=>r.marker)));
        await q(sb.from('exam_results').insert(rows))}
      if(pdfs.length){const {data:{user}}=await sb.auth.getUser();
        for(const f of pdfs){const safe=f.name.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\w.-]+/g,'-').slice(-80), path=`${user.id}/${p.id}/${crypto.randomUUID()}-${safe}`;
          const {error}=await sb.storage.from('exames-pdf').upload(path,f,{contentType:'application/pdf'}); if(error) throw error;
          const {error:e2}=await sb.from('exam_files').insert({patient_id:p.id,collected_on:dt,file_path:path,file_name:f.name,size_bytes:f.size}); if(e2){await sb.storage.from('exames-pdf').remove([path]); throw e2}}}
      if(delFiles.size){const gone=files.filter(f=>delFiles.has(f.id));
        await q(sb.from('exam_files').delete().in('id',[...delFiles])); await sb.storage.from('exames-pdf').remove(gone.map(f=>f.file_path))}
      dlg.close(); toast(pdfs.length?'Resultados e PDF salvos':'Resultados salvos'); examSection(p)
    }catch(err){console.error(err); toast('Não foi possível salvar: '+(err.message||err)); if(btn) btn.disabled=false}};
}
