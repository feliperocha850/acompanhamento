// Relatório nutricional: editor simples + impressão em PDF com assinatura e CRN
// Usa globais: dlg, esc, notaClean (notas.js)
const REL_ASSINATURA={nome:'João Felipe Rocha Barros',cargo:'Nutricionista',crn:'19100518'};
function relatorioOpen(p){
  const hoje=new Date().toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'});
  const BAR=[['bold','<b>N</b>','Negrito'],['italic','<i>I</i>','Itálico'],['underline','<u>S</u>','Sublinhado'],['h3','Título','Título'],['insertUnorderedList','• Lista','Lista'],['insertOrderedList','1. Lista','Lista numerada'],['undo','↶','Desfazer'],['redo','↷','Refazer']];
  dlg.innerHTML=`<form method="dialog" id="rf" style="min-width:min(780px,94vw)"><h2 style="margin:0 0 8px">Relatório nutricional · ${esc(p.full_name)}</h2>
   <div class="row" style="gap:10px;margin-bottom:8px"><label class="f" style="flex:2">Título<input name="t" value="Relatório nutricional"></label><label class="f" style="width:160px">Data<input type="date" name="d" value="${hoje}"></label></div>
   <div class="nota-bar">${BAR.map(b=>`<button type="button" data-cmd="${b[0]}" title="${b[2]}">${b[1]}</button>`).join('')}</div>
   <div class="nota-ed" id="rbody" contenteditable="true" spellcheck="true" style="min-height:300px;max-height:52vh;overflow:auto"><h3>Avaliação</h3><div><br></div><h3>Conduta nutricional</h3><div><br></div><h3>Orientações</h3><div><br></div></div>
   <p class="meta" style="margin:6px 0 0">O relatório sai com seu nome e CRN no rodapé. Na janela de impressão, escolha "Salvar como PDF".</p>
   <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn ghost" value="cancel" formnovalidate>Fechar</button><button class="btn gold" value="ok">Imprimir / salvar PDF</button></div></form>`;
  dlg.showModal();
  rf.querySelectorAll('[data-cmd]').forEach(b=>{b.addEventListener('mousedown',e=>e.preventDefault());
    b.onclick=()=>{rbody.focus(); const c=b.dataset.cmd; c==='h3'?document.execCommand('formatBlock',false,document.queryCommandValue('formatBlock').toLowerCase()==='h3'?'div':'h3'):document.execCommand(c,false,null)}});
  rbody.addEventListener('paste',e=>{e.preventDefault(); const h=e.clipboardData.getData('text/html'), tx=e.clipboardData.getData('text/plain');
    document.execCommand('insertHTML',false,h?notaClean(h):esc(tx).replace(/\n/g,'<br>'))});
  rf.onsubmit=e=>{ if(e.submitter?.value!=='ok') return; e.preventDefault();
    const dt=new Date(rf.d.value+'T12:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'long',year:'numeric'});
    const html=`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(rf.t.value)} - ${esc(p.full_name)}</title><style>
      @page{size:A4;margin:18mm 18mm 34mm}
      body{font:12.5pt/1.55 Georgia,'Times New Roman',serif;color:#1c1c1c;margin:0}
      h1{font-size:20pt;margin:0 0 4px} .m{color:#555;font-size:11pt;margin:0} hr{border:0;border-top:1.5px solid #222;margin:12px 0 18px}
      h3{font-size:13.5pt;margin:18px 0 4px} p,div,li{orphans:3;widows:3} ul,ol{margin:6px 0 6px 22px}
      .rod{position:fixed;left:0;right:0;bottom:0;text-align:center;border-top:1px solid #888;padding-top:8px;font-size:11pt}
      .rod b{font-size:12pt}
    </style></head><body><h1>${esc(rf.t.value)}</h1><p class="m"><b>Paciente:</b> ${esc(p.full_name)}</p><p class="m"><b>Data:</b> ${dt}</p><hr>
      <div>${notaClean(rbody.innerHTML)}</div>
      <div class="rod"><b>${REL_ASSINATURA.nome} - ${REL_ASSINATURA.cargo}</b><br>CRN: ${REL_ASSINATURA.crn}</div></body></html>`;
    let fr=document.getElementById('relfr'); if(fr) fr.remove(); fr=document.createElement('iframe'); fr.id='relfr'; fr.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.append(fr); fr.srcdoc=html; fr.onload=()=>{try{fr.contentWindow.focus(); fr.contentWindow.print()}catch(err){toast('Não consegui abrir a impressão')}} };
}
