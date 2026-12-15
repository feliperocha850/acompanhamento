// ---------- Configurações do painel: tema de cores ----------
const PAINEL_TEMAS=[
  {k:'performance',n:'Elite Performance',d:'Força e performance · grafite com detalhes em verde',c:['#0a0c0d','#1d2124','#2fe08b','#eef1f0']},
  {k:'gold',n:'Elite Gold',d:'Luxo e exclusividade · preto com dourado',c:['#050403','#1a150c','#ffd24a','#f6ecd2']},
  {k:'emerald',n:'Elite Emerald',d:'Tecnologia e sofisticação · preto com verde esmeralda',c:['#020a07','#0d1f18','#19d98b','#eafaf2']},
  {k:'minimal',n:'Elite Minimal',d:'Clean e moderno · preto com traço branco',c:['#000000','#151516','#ffffff','#9a9a9e']},
  {k:'claro',n:'Claro',d:'Fundo branco, para ambientes muito iluminados',c:['#ffffff','#f7f5f0','#46c983','#1f1d1a']}];
const temaPainelAtual=()=>{try{return localStorage.getItem('painel_tema')||'performance'}catch{return 'performance'}};
function setTemaPainel(k){try{localStorage.setItem('painel_tema',k)}catch{}
  if(k==='claro') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme=k}
function configuracoes(){
  const v=document.getElementById('view'), cur=temaPainelAtual();
  v.innerHTML=`<h1>Configurações</h1><p class="sub">Aparência do painel. A escolha fica salva neste aparelho.</p>
  <h2 style="margin:22px 0 12px">Cor do painel</h2>
  <div class="list" id="temas" style="max-width:560px">${PAINEL_TEMAS.map(t=>`<button type="button" class="item tema" data-tema="${t.k}" aria-pressed="${cur===t.k}" style="cursor:pointer;text-align:left;width:100%;align-items:center">
    <div style="display:flex;align-items:center;gap:14px"><span style="display:flex;border-radius:10px;overflow:hidden;border:1px solid var(--line);flex:none">${t.c.map(c=>`<i style="width:22px;height:38px;background:${c};display:block"></i>`).join('')}</span>
    <div><div class="name">${t.n}</div><div class="meta">${t.d}</div></div></div><span class="pill ${cur===t.k?'answered':''}">${cur===t.k?'Em uso':'Usar'}</span></button>`).join('')}</div>`;
  v.querySelectorAll('[data-tema]').forEach(b=>b.onclick=()=>{setTemaPainel(b.dataset.tema);configuracoes()});
}
