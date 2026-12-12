// Relatório nutricional: editor simples + impressão em PDF com assinatura e CRN
// Usa globais: dlg, esc, notaClean (notas.js)
const REL_ASSINATURA={nome:'João Felipe Rocha Barros',cargo:'Nutricionista',crn:'19100518'};
const REL_FONTS=['Georgia','Arial','Times New Roman','Verdana','Calibri','Courier New'], REL_SIZES=['x-small','small','medium','large','x-large','xx-large'];
function relClean(html){
  const doc=new DOMParser().parseFromString('<body>'+(html||'')+'</body>','text/html');
  const walk=n=>{[...n.childNodes].forEach(c=>{
    if(c.nodeType===3) return;
    if(c.nodeType!==1||NOTA_DROP.has(c.tagName)){c.remove();return}
    walk(c);
    if(c.tagName==='SPAN'){const fs=c.style.fontSize, ff=(c.style.fontFamily||'').replace(/["']/g,'').split(',')[0].trim();
      const st=[]; if(REL_SIZES.includes(fs)) st.push('font-size:'+fs); const f=REL_FONTS.find(x=>x.toLowerCase()===ff.toLowerCase()); if(f) st.push(`font-family:'${f}'`);
      [...c.attributes].forEach(a=>c.removeAttribute(a.name)); if(st.length) c.setAttribute('style',st.join(';')); else c.replaceWith(...c.childNodes); return}
    if(!NOTA_OK.has(c.tagName)){c.replaceWith(...c.childNodes);return}
    [...c.attributes].forEach(a=>{if(!(c.tagName==='A'&&a.name==='href'&&/^(https?:|mailto:)/i.test(a.value))) c.removeAttribute(a.name)});
  })};
  walk(doc.body); return doc.body.innerHTML}
async function relatorioList(p){
  const box=document.getElementById('rlist'); if(!box) return;
  const rows=await q(sb.from('nutrition_reports').select('id,title,report_date,body_html').eq('patient_id',p.id).order('report_date',{ascending:false}).order('created_at',{ascending:false}));
  box.innerHTML=rows.length?`<h3 style="margin:14px 0 4px">Relatórios emitidos</h3><div class="list">${rows.map(r=>`<div class="item"><div><div class="name" data-ro="${r.id}" style="cursor:pointer">${esc(r.title)}</div><div class="meta">${new Date(r.report_date+'T12:00').toLocaleDateString('pt-BR')}</div></div><div class="row"><button class="btn ghost" data-ro="${r.id}">Abrir</button><button class="btn ghost danger" data-rx="${r.id}">Excluir</button></div></div>`).join('')}</div>`:'';
  box.querySelectorAll('[data-ro]').forEach(b=>b.onclick=()=>relatorioOpen(p,rows.find(r=>r.id===b.dataset.ro)));
  box.querySelectorAll('[data-rx]').forEach(b=>b.onclick=async()=>{if(!confirm('Excluir este relatório? Não dá para desfazer.'))return;await q(sb.from('nutrition_reports').delete().eq('id',b.dataset.rx));toast('Relatório excluído');relatorioList(p)});
}
function relatorioOpen(p,rep){
  const hoje=new Date().toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'});
  const BAR=[['bold','<b>N</b>','Negrito'],['italic','<i>I</i>','Itálico'],['underline','<u>S</u>','Sublinhado'],['h3','Título','Título'],['insertUnorderedList','• Lista','Lista'],['insertOrderedList','1. Lista','Lista numerada'],['undo','↶','Desfazer'],['redo','↷','Refazer']];
  dlg.innerHTML=`<form method="dialog" id="rf" style="min-width:min(780px,94vw)"><h2 style="margin:0 0 8px">Relatório nutricional · ${esc(p.full_name)}</h2>
   <div class="row" style="gap:10px;margin-bottom:8px"><label class="f" style="flex:2">Título<input name="t" value="${esc(rep?.title||'Relatório nutricional')}"></label><label class="f" style="width:160px">Data<input type="date" name="d" value="${rep?.report_date||hoje}"></label></div>
   <div class="nota-bar">${BAR.map(b=>`<button type="button" data-cmd="${b[0]}" title="${b[2]}">${b[1]}</button>`).join('')}<select id="rfont" title="Fonte" style="width:auto;height:30px"><option value="">Fonte</option>${REL_FONTS.map(f=>`<option>${f}</option>`).join('')}</select><select id="rsize" title="Tamanho da letra" style="width:auto;height:30px"><option value="">Tamanho</option><option value="2">Pequena</option><option value="3">Normal</option><option value="4">Grande</option><option value="5">Muito grande</option><option value="6">Enorme</option></select></div>
   <div class="nota-ed" id="rbody" contenteditable="true" spellcheck="true" style="min-height:300px;max-height:52vh;overflow:auto">${rep?relClean(rep.body_html):'<h3>Avaliação</h3><div><br></div><h3>Conduta nutricional</h3><div><br></div><h3>Orientações</h3><div><br></div>'}</div>
   <p class="meta" style="margin:6px 0 0">O relatório sai com seu nome e CRN no rodapé. Na janela de impressão, escolha "Salvar como PDF".</p>
   <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn ghost" value="cancel" formnovalidate>Fechar</button><button class="btn" value="save">${rep?'Salvar alterações':'Salvar'}</button>${rep?'<button class="btn" value="new">Salvar como novo</button>':''}<button class="btn gold" value="ok">Imprimir / salvar PDF</button></div></form>`;
  dlg.showModal();
  rf.querySelectorAll('[data-cmd]').forEach(b=>{b.addEventListener('mousedown',e=>e.preventDefault());
    b.onclick=()=>{rbody.focus(); const c=b.dataset.cmd; c==='h3'?document.execCommand('formatBlock',false,document.queryCommandValue('formatBlock').toLowerCase()==='h3'?'div':'h3'):document.execCommand(c,false,null)}});
  let saved=null; document.addEventListener('selectionchange',()=>{const sl=getSelection(); if(sl.rangeCount&&rbody.contains(sl.anchorNode)) saved=sl.getRangeAt(0).cloneRange()});
  const fmtSel=(el,cmd)=>{el.onchange=()=>{if(!el.value) return; rbody.focus(); if(saved){const sl=getSelection(); sl.removeAllRanges(); sl.addRange(saved)} document.execCommand('styleWithCSS',false,true); document.execCommand(cmd,false,el.value); el.value=''}};
  fmtSel(rfont,'fontName'); fmtSel(rsize,'fontSize');
  rbody.addEventListener('paste',e=>{e.preventDefault(); const h=e.clipboardData.getData('text/html'), tx=e.clipboardData.getData('text/plain');
    document.execCommand('insertHTML',false,h?relClean(h):esc(tx).replace(/\n/g,'<br>'))});
  const persist=async asNew=>{const row={title:rf.t.value.trim()||'Relatório nutricional',report_date:rf.d.value||hoje,body_html:relClean(rbody.innerHTML),updated_at:new Date().toISOString()};
    if(rep&&!asNew) await q(sb.from('nutrition_reports').update(row).eq('id',rep.id)); else { const r=await q(sb.from('nutrition_reports').insert({...row,patient_id:p.id}).select('*').single()); rep=r }
    relatorioList(p)};
  rf.onsubmit=async e=>{ const v=e.submitter?.value; if(v==='cancel') return; e.preventDefault();
    if(v==='save'||v==='new'){await persist(v==='new');toast('Relatório salvo');return}
    try{await persist(false)}catch{toast('Não salvou o relatório, mas vou imprimir');}
    const dt=new Date(rf.d.value+'T12:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'long',year:'numeric'});
    const html=`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(rf.t.value)} - ${esc(p.full_name)}</title><style>
      @page{size:A4;margin:18mm 18mm 34mm}
      body{font:12.5pt/1.55 Georgia,'Times New Roman',serif;color:#1c1c1c;margin:0}
      h1{font-size:20pt;margin:0 0 4px} .m{color:#555;font-size:11pt;margin:0} hr{border:0;border-top:1.5px solid #222;margin:12px 0 18px}
      h3{font-size:13.5pt;margin:18px 0 4px} p,div,li{orphans:3;widows:3} ul,ol{margin:6px 0 6px 22px}
      .rod{position:fixed;left:0;right:0;bottom:0;text-align:center;border-top:1px solid #888;padding-top:8px;font-size:11pt}
      .rod b{font-size:12pt}
    </style></head><body><h1>${esc(rf.t.value)}</h1><p class="m"><b>Paciente:</b> ${esc(p.full_name)}</p><p class="m"><b>Data:</b> ${dt}</p><hr>
      <div>${relClean(rbody.innerHTML)}</div>
      <div class="rod"><b>${REL_ASSINATURA.nome} - ${REL_ASSINATURA.cargo}</b><br>CRN: ${REL_ASSINATURA.crn}</div></body></html>`;
    let fr=document.getElementById('relfr'); if(fr) fr.remove(); fr=document.createElement('iframe'); fr.id='relfr'; fr.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.append(fr); fr.srcdoc=html; fr.onload=()=>{try{fr.contentWindow.focus(); fr.contentWindow.print()}catch(err){toast('Não consegui abrir a impressão')}} };
}
