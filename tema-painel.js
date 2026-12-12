// ---------- Configurações do painel: tema de cores ----------
const PAINEL_TEMAS=[
  {k:'claro',n:'Claro',d:'Fundo branco, o visual de sempre',c:['#ffffff','#f7f5f0','#46c983','#1f1d1a']},
  {k:'cinza',n:'Cinza',d:'Fundo cinza suave, descansa a vista',c:['#e4e6e8','#f2f3f4','#1f9d62','#17191a']},
  {k:'preto',n:'Preto',d:'Fundo escuro com verde neon',c:['#0b0c0d','#16181a','#5fdc98','#f2f4f3']},
  {k:'dourado',n:'Dourado',d:'Fundo preto com letras douradas',c:['#0a0a09','#16130d','#f0b92e','#fbf3df']}];
const temaPainelAtual=()=>{try{return localStorage.getItem('painel_tema')||'claro'}catch{return 'claro'}};
function setTemaPainel(k){try{k==='claro'?localStorage.removeItem('painel_tema'):localStorage.setItem('painel_tema',k)}catch{}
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
