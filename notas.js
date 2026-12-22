// Anotações de consultas: editor de texto (estilo Word) por paciente, uma anotação por consulta, salvamento automático
// Usa globais de index.html: sb, q, esc, toast

const NOTA_OK=new Set(['B','STRONG','I','EM','U','S','P','BR','DIV','UL','OL','LI','H3','H4','BLOCKQUOTE','A']);
const NOTA_DROP=new Set(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','LINK','META','SVG','FORM','INPUT','TEXTAREA','BUTTON','SELECT','IMG','VIDEO','AUDIO','CANVAS']);
// Limpa o HTML: só deixa formatação simples (sem scripts, estilos nem imagens)
function notaClean(html){
  const doc=new DOMParser().parseFromString('<body>'+(html||'')+'</body>','text/html');
  const walk=n=>{[...n.childNodes].forEach(c=>{
    if(c.nodeType===3) return;
    if(c.nodeType!==1||NOTA_DROP.has(c.tagName)){c.remove();return}
    walk(c);
    if(!NOTA_OK.has(c.tagName)){c.replaceWith(...c.childNodes);return}
    [...c.attributes].forEach(a=>{if(!(c.tagName==='A'&&a.name==='href'&&/^(https?:|mailto:)/i.test(a.value))) c.removeAttribute(a.name)});
    if(c.tagName==='A'){c.setAttribute('target','_blank');c.setAttribute('rel','noopener')}
  })};
  walk(doc.body); return doc.body.innerHTML;
}

(()=>{ // estilos do editor
  const s=document.createElement('style');
  s.textContent=`.nota-bar{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 10px}
  .nota-bar button{all:unset;cursor:pointer;box-sizing:border-box;height:30px;min-width:32px;padding:0 10px;border:1px solid var(--line);border-radius:8px;background:var(--panel2);font:700 13px Manrope,sans-serif;display:inline-flex;align-items:center;justify-content:center}
  .nota-bar button:hover{border-color:var(--gold);color:var(--gold2)}
  .nota-bar .sep{width:1px;background:var(--line);margin:0 2px}
  .nota-ed{min-height:260px;padding:18px 22px;background:#fff;color:#1d1d1d;border:1px solid var(--line);border-radius:10px;box-shadow:0 1px 4px rgba(0,0,0,.12);font:15px/1.65 Manrope,sans-serif;outline:none;overflow-wrap:anywhere}
  .nota-ed:focus{border-color:var(--gold)}
  .nota-ed ul{list-style:disc;padding-left:26px;margin:6px 0}.nota-ed ol{list-style:decimal;padding-left:26px;margin:6px 0}
  .nota-ed li{padding:1px 0}.nota-ed h3{font:700 18px 'Barlow Condensed',sans-serif;margin:12px 0 4px;letter-spacing:.01em}
  .nota-ed p,.nota-ed div{margin:0 0 4px}.nota-ed a{color:#1a5fb4}
  /* texto longo: caixa com altura de uma folha e rolagem interna */
  #nlist .nota-ed,#pnd .nota-view{max-height:min(70vh,820px);overflow-y:auto}
  #pnd .nota-view{padding-right:10px}
  details.nota>summary{list-style:none}details.nota>summary::-webkit-details-marker{display:none}`;
  document.head.appendChild(s);
})();

async function notasSection(p){
  const box=document.getElementById('notasSec'); if(!box) return;
  const rows=await q(sb.from('consultation_notes').select('*').eq('patient_id',p.id).order('noted_on',{ascending:false}).order('created_at',{ascending:false}));
  const dfmt=d=>new Date(d+'T12:00').toLocaleDateString('pt-BR');
  const snip=h=>{const t=document.createElement('div');t.innerHTML=notaClean(h);return (t.textContent||'').trim().slice(0,90)||'Anotação em branco'};
  const BAR=[['bold','Negrito','<b>N</b>'],['italic','Itálico','<i>I</i>'],['underline','Sublinhado','<u>S</u>'],['|'],
    ['h3','Título','Título'],['insertUnorderedList','Lista com marcadores','• Lista'],['insertOrderedList','Lista numerada','1. Lista'],['|'],
    ['undo','Desfazer','↶'],['redo','Refazer','↷'],['removeFormat','Limpar formatação','Limpar']];
  const card=(r,i)=>`<details class="nota box" data-n="${r.id}" ${i===0?'open':''} style="margin-top:10px;padding:0">
    <summary style="cursor:pointer;padding:12px 16px;display:flex;gap:12px;align-items:center"><b>${dfmt(r.noted_on)}</b><span class="meta nsn" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(snip(r.body_html))}</span></summary>
    <div style="padding:0 16px 16px">
      <div class="row" style="gap:10px;margin-bottom:8px"><label class="row meta" style="gap:8px">Data da consulta <input type="date" class="nd" value="${r.noted_on}" style="width:auto"></label><span class="spacer"></span><span class="meta nst">Salvo</span><button class="btn ghost danger nx">Excluir</button></div>
      <div class="nota-bar">${BAR.map(b=>b[0]==='|'?'<span class="sep"></span>':`<button type="button" data-cmd="${b[0]}" title="${b[1]}" aria-label="${b[1]}">${b[2]}</button>`).join('')}</div>
      <div class="nota-ed" contenteditable="true" spellcheck="true" role="textbox" aria-multiline="true" aria-label="Anotação da consulta de ${dfmt(r.noted_on)}">${notaClean(r.body_html)}</div>
    </div></details>`;
  box.innerHTML=`<div class="row" style="margin-top:34px"><h2 style="margin:0">Anotações de consultas</h2><span class="spacer"></span><button class="btn" id="nrel">Relatório nutricional</button><button class="btn gold" id="nnova">Nova anotação</button></div>
    <div id="rlist"></div><div id="nlist">${rows.length?rows.map(card).join(''):'<div class="empty">Nenhuma anotação ainda. Clique em "Nova anotação" para registrar a consulta de hoje.</div>'}</div>`;

  document.getElementById('nrel').onclick=()=>relatorioOpen(p);
  relatorioList(p);
  document.getElementById('nnova').onclick=async()=>{
    const r=await q(sb.from('consultation_notes').insert({patient_id:p.id}).select('id').single());
    await notasSection(p);
    const d=box.querySelector(`details[data-n="${r.id}"]`); if(d){d.open=true; d.querySelector('.nota-ed').focus()}};

  box.querySelectorAll('details.nota').forEach(d=>{
    const id=d.dataset.n, ed=d.querySelector('.nota-ed'), st=d.querySelector('.nst'), sn=d.querySelector('.nsn');
    let t=null, dirty=false;
    const save=async()=>{clearTimeout(t); if(!dirty) return; dirty=false; st.textContent='Salvando…';
      const html=notaClean(ed.innerHTML);
      try{await q(sb.from('consultation_notes').update({body_html:html,updated_at:new Date().toISOString()}).eq('id',id)); sn.textContent=snip(html); st.textContent='Salvo'}
      catch{dirty=true; st.textContent='Não salvou. Tente de novo'}};
    ed.addEventListener('input',()=>{dirty=true; st.textContent='Digitando…'; clearTimeout(t); t=setTimeout(save,900)});
    ed.addEventListener('blur',save);
    ed.addEventListener('paste',e=>{e.preventDefault(); const h=e.clipboardData.getData('text/html'), tx=e.clipboardData.getData('text/plain');
      document.execCommand('insertHTML',false,h?notaClean(h):esc(tx).replace(/\n/g,'<br>'))});
    ed.addEventListener('keydown',e=>{ if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault(); save()} });
    d.querySelectorAll('[data-cmd]').forEach(b=>{
      b.addEventListener('mousedown',e=>e.preventDefault()); // mantém a seleção do texto
      b.onclick=()=>{ed.focus(); const c=b.dataset.cmd; c==='h3'?document.execCommand('formatBlock',false,document.queryCommandValue('formatBlock').toLowerCase()==='h3'?'div':'h3'):document.execCommand(c,false,null); dirty=true; clearTimeout(t); t=setTimeout(save,900)}});
    d.querySelector('.nd').onchange=async e=>{const v=e.target.value; if(!v) return; await q(sb.from('consultation_notes').update({noted_on:v,updated_at:new Date().toISOString()}).eq('id',id));
      d.querySelector('summary b').textContent=dfmt(v); toast('Data alterada')};
    d.querySelector('.nx').onclick=async()=>{ if(!confirm('Excluir esta anotação? Não dá para desfazer.')) return;
      await q(sb.from('consultation_notes').delete().eq('id',id)); toast('Anotação excluída'); notasSection(p)};
    d.querySelector('summary').addEventListener('click',()=>{ if(d.open) save() });
  });
}
