// ---------- Pacientes › Aniversariantes do mês ----------
let nivMes=new Date().getMonth()+1, nivStatus='active', nivBusca='';
const NIV_K='niver_enviados';
const nivLer=()=>{try{return JSON.parse(localStorage.getItem(NIV_K)||'{}')}catch{return {}}};
function nivMarcar(id){try{const m=nivLer();m[new Date().getFullYear()+':'+id]=Date.now();localStorage.setItem(NIV_K,JSON.stringify(m))}catch{}}
const nivFoiEnviado=id=>!!nivLer()[new Date().getFullYear()+':'+id];
const nivFone=p=>{const d=digits(p.whatsapp);return d.length>=12?d:d.length>=10?'55'+d:''};
const nivEmail=p=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(p.email||'').trim())?p.email.trim():'';
const nivTexto=p=>`Oi, ${p.full_name.trim().split(' ')[0]}! Passando para te desejar um feliz aniversário! 🎉 Que o seu novo ciclo venha com muita saúde, disposição e boas conquistas.\n\nUm abraço,\nFelipe Rocha`;

// Troca entre a lista de pacientes e os aniversariantes
function pacientesAbas(atual){return `<div class="row" style="gap:8px;margin:0 0 18px">
  <button type="button" class="btn ${atual==='lista'?'gold':''}" data-pv="lista" aria-pressed="${atual==='lista'}">Lista de pacientes</button>
  <button type="button" class="btn ${atual==='niver'?'gold':''}" data-pv="niver" aria-pressed="${atual==='niver'}">🎂 Aniversariantes do mês</button></div>`}
function pacientesAbasBind(){view().querySelectorAll('[data-pv]').forEach(b=>b.onclick=()=>{pView=b.dataset.pv;pacientes()})}

async function aniversariantes(){
  let todos=[];
  for(let de=0;;de+=1000){
    const lote=await q(sb.from('patients').select('id,full_name,whatsapp,email,birth_date,status').not('birth_date','is',null).order('id').range(de,de+999));
    todos=todos.concat(lote); if(lote.length<1000) break;
  }
  if(tab!=='pacientes'||pView!=='niver') return;
  const hoje=new Date(), ano=hoje.getFullYear();
  const meses=Array.from({length:12},(_,i)=>new Date(2000,i,1).toLocaleDateString('pt-BR',{month:'long'}));
  view().innerHTML=`<h1>Pacientes</h1><p class="sub" id="nivSub"></p>${pacientesAbas('niver')}
   <div class="row" style="margin-bottom:16px">
    <select id="nivM" style="width:auto" aria-label="Mês">${meses.map((n,i)=>`<option value="${i+1}" ${nivMes===i+1?'selected':''}>${n[0].toUpperCase()+n.slice(1)}</option>`).join('')}</select>
    <select id="nivS" style="width:auto" aria-label="Situação">${[['active','Ativos'],['inactive','Inativos'],['todos','Todos']].map(([v,n])=>`<option value="${v}" ${nivStatus===v?'selected':''}>${n}</option>`).join('')}</select>
    <input id="nivB" placeholder="Buscar pelo nome" style="max-width:280px" value="${esc(nivBusca)}"></div>
   <div class="list" id="nivL"></div>`;
  const $=id=>document.getElementById(id);
  const desenhar=()=>{
    const doMes=todos.filter(p=>+p.birth_date.slice(5,7)===nivMes&&(nivStatus==='todos'||p.status===nivStatus))
      .sort((a,b)=>a.birth_date.slice(8).localeCompare(b.birth_date.slice(8))||a.full_name.localeCompare(b.full_name,'pt-BR'));
    const s=nivBusca.toLowerCase(), f=doMes.filter(p=>p.full_name.toLowerCase().includes(s));
    $('nivSub').textContent=`${doMes.length} ${doMes.length===1?'aniversariante':'aniversariantes'} em ${meses[nivMes-1]}`;
    $('nivL').innerHTML=f.length?f.map(p=>{
      const dia=+p.birth_date.slice(8,10), ehHoje=dia===hoje.getDate()&&nivMes===hoje.getMonth()+1, idade=ano-+p.birth_date.slice(0,4);
      const canais=[nivFone(p)&&'WhatsApp',nivEmail(p)&&'e-mail'].filter(Boolean).join(' e ');
      return `<div class="item"><div><div class="name" data-p="${p.id}">${esc(p.full_name)}</div>
        <div class="meta">${String(dia).padStart(2,'0')}/${String(nivMes).padStart(2,'0')}${ehHoje?' · <span class="pill partial">Hoje</span>':''} · faz ${idade} anos${p.status==='inactive'?' · inativo':''} · ${canais||'sem contato cadastrado'}${nivFoiEnviado(p.id)?' · <span class="pill answered">Mensagem aberta</span>':''}</div></div>
        ${canais?`<button type="button" class="btn gold" data-msg="${p.id}">Enviar mensagem</button>`:''}</div>`}).join('')
      :`<div class="empty">${nivBusca?'Ninguém com esse nome.':'Nenhum aniversariante neste mês com esse filtro.'}</div>`;
    bindNames();
    $('nivL').querySelectorAll('[data-msg]').forEach(b=>b.onclick=()=>nivMensagem(todos.find(p=>p.id===b.dataset.msg),desenhar));
  };
  pacientesAbasBind(); desenhar();
  $('nivM').onchange=e=>{nivMes=+e.target.value;desenhar()};
  $('nivS').onchange=e=>{nivStatus=e.target.value;desenhar()};
  $('nivB').oninput=e=>{nivBusca=e.target.value;desenhar()};
}

function nivMensagem(p,depois){
  const fone=nivFone(p), mail=nivEmail(p), assunto='Feliz aniversário! 🎉';
  dlg.classList.add('dlg-pronta','dlg-mid'); dlg.onclose=()=>{dlg.classList.remove('dlg-pronta','dlg-mid');depois()};
  const link=(id,nome,cls)=>`<a class="btn ${cls}" id="${id}" target="_blank" rel="noopener" href="#">${nome}</a>`;
  dlg.innerHTML=`<form method="dialog" class="pronta"><div class="pronta-head"><div class="pronta-eyebrow">Aniversário</div><h2>${esc(p.full_name)}</h2></div>
   <div class="pronta-list pf-body"><label class="f">Mensagem (pode editar antes de enviar)<textarea id="nivTx" rows="7">${esc(nivTexto(p))}</textarea></label>
   <p class="meta" style="margin-top:8px">${fone?'':'Sem WhatsApp cadastrado. '}${mail?esc(mail):'Sem e-mail cadastrado.'}</p></div>
   <div class="pronta-foot" style="flex-wrap:wrap"><button class="btn ghost" value="cancel">Fechar</button>
    ${mail?link('nivGm','E-mail pelo Gmail','')+link('nivMt','Outro app de e-mail',''):''}${fone?link('nivWa','WhatsApp','gold'):''}</div></form>`;
  const tx=document.getElementById('nivTx');
  const atualizar=()=>{const t=encodeURIComponent(tx.value), a=encodeURIComponent(assunto), set=(id,u)=>{const e=document.getElementById(id);if(e)e.href=u};
    set('nivWa',`https://wa.me/${fone}?text=${t}`);
    set('nivGm',`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(mail)}&su=${a}&body=${t}`);
    set('nivMt',`mailto:${mail}?subject=${a}&body=${t}`)};
  tx.oninput=atualizar; atualizar();
  dlg.querySelectorAll('a.btn').forEach(a=>a.addEventListener('click',()=>{nivMarcar(p.id);setTimeout(()=>dlg.close(),100)}));
  dlg.showModal();
}
