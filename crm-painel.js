// ---------- CRM (aba do painel; só para o Felipe) ----------
let crmCarregando=null;
function crmCarregar(){
  if(window.crmMontar) return Promise.resolve();
  if(!crmCarregando) crmCarregando=new Promise((ok,erro)=>{
    const s=document.createElement('script'); s.src='crm.js?v=202612231900';
    s.onload=ok; s.onerror=()=>{crmCarregando=null;erro(new Error('Não consegui carregar o CRM.'))};
    document.head.append(s)});
  return crmCarregando;
}
async function crmTab(){
  const v=document.getElementById('view');
  v.innerHTML=`<h1>CRM</h1><p class="sub">Contatos do WhatsApp, follow-up e consultas</p><div id="crmhost"><p class="meta">Abrindo o CRM…</p></div>`;
  try{ await crmCarregar();
    if(tab!=='crm') return;
    const host=document.getElementById('crmhost'); host.innerHTML='';
    await window.crmMontar(host,sb);
  }catch(e){ document.getElementById('crmhost').innerHTML=`<div class="empty">${esc(e.message||e)}</div>` }
}
