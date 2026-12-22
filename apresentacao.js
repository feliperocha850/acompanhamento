// Tela de apresentação da evolução (para mostrar ao paciente): semanas lado a lado + gráficos.
// Não exibe telefone, valores pagos nem anotações de revisão. Usa: esc, carinha, eliteEvolution
(()=>{const s=document.createElement('style');s.textContent=`
#apr{position:fixed;inset:0;z-index:1000;overflow-x:hidden;overflow-y:auto;background:var(--bg,#0d0b06);color:var(--bone);padding:22px 28px 40px;box-sizing:border-box}
#apr .top{display:flex;flex-wrap:wrap;gap:12px;align-items:center}#apr h1{margin:0}#apr .sp{flex:1}
#apr .cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin:18px 0}
#apr .cd{border:1px solid var(--line);border-radius:16px;padding:14px 16px;background:var(--panel)}
#apr .cd>b{display:block;font:700 34px/1.15 "Barlow Condensed",sans-serif}#apr .cd span{color:var(--mute);font-size:13px}
#apr .two{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px;margin-bottom:18px}
#apr .two ul{margin:8px 0 0;padding-left:18px}#apr .two li{margin:4px 0;font-size:14px}
#apr .bar{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 12px;align-items:center}
#apr .wrap{overflow-x:auto;border:1px solid var(--line);border-radius:16px}
#apr table{color:var(--bone);border-collapse:separate;border-spacing:0;width:100%}
#apr th,#apr td{padding:10px 12px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top;min-width:150px;font-size:14px}
#apr th:first-child,#apr td:first-child{position:sticky;left:0;z-index:1;background:var(--panel2,var(--panel));min-width:190px;max-width:240px;font-weight:700}
#apr thead th{background:var(--panel2,var(--panel))}
#apr .g{background:rgba(34,197,94,.22)}#apr .y{background:rgba(234,179,8,.22)}#apr .r{background:rgba(239,68,68,.24)}
#apr .dl{display:block;color:var(--mute);font-size:12px;margin-top:3px}
#apr .egrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(420px,1fr));gap:14px}#apr .egrid .wide,#apr .egrid .eg-filters{grid-column:1/-1}
@media (max-width:700px){#apr{padding:14px}#apr .egrid{grid-template-columns:1fr}}
`;document.head.appendChild(s)})();

function apresentarEvolucao({name,answered,questions,val,specs}){
  document.getElementById('apr')?.remove();
  const dia=d=>new Date(d.answered_at).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});
  const cor=n=>n==null?'':n>=80?'g':n>=60?'y':'r';
  const num=n=>(+n).toLocaleString('pt-BR',{maximumFractionDigits:1});
  // uma linha por pergunta (mesmo título em modelos diferentes conta como a mesma)
  const usados=new Set(answered.map(d=>d.questionnaire_id)), linhas=new Map();
  questions.filter(x=>x.type!=='info'&&usados.has(x.questionnaire_id)).forEach(x=>{if(!linhas.has(x.title))linhas.set(x.title,[]);linhas.get(x.title).push(x)});
  const cel=(d,title)=>{for(const qq of linhas.get(title)){const v=val(d,qq); if(!v||v.txt==null) continue;
    const an=d.questionnaire_answers.find(y=>y.question_id===qq.id), c=(d.questionnaire_comments||[]).find(y=>y.question_id===qq.id);
    const score=qq.type==='text'||an?.score==null?null:+an.score;
    return {txt:v.txt,score,n:qq.type==='number'?v.n:null,coment:c?.comment}} return null};
  const ult=answered.at(-1), ant=answered.at(-2);
  const nota=d=>d?.score==null?null:Math.round(+d.score);
  const notas=answered.filter(d=>d.score!=null).map(d=>+d.score);
  const media=notas.length?notas.reduce((a,b)=>a+b,0)/notas.length:null;
  const card=(rot,v,sub,cl='')=>`<div class="cd ${cl}"><span>${rot}</span><b>${v}</b><span>${sub}</span></div>`;
  const dif=(a,b)=>a==null||b==null?'—':(a-b>0?'▲ +':a-b<0?'▼ −':'■ ')+num(Math.abs(a-b));
  const melhor=[], atencao=[];
  for(const t of linhas.keys()){const a=cel(ult,t), b=ant&&cel(ant,t); if(a?.score==null) continue;
    const item=`<li><b>${esc(t)}:</b> ${esc(a.txt)}</li>`;
    if(a.score<60||(b?.score!=null&&a.score<b.score)) atencao.push(item); else if(b?.score!=null&&a.score>b.score) melhor.push(item)}
  const el=document.createElement('div'); el.id='apr';
  el.innerHTML=`<div class="top"><div><h1>${esc(name)}</h1><div class="meta">Evolução · ${answered.length} análises · de ${dia(answered[0])} a ${dia(ult)}</div></div><span class="sp"></span>
     <button class="btn" data-full>Tela cheia</button><button class="btn gold" data-x>Fechar</button></div>
   <div class="cards">${card('Última análise',nota(ult)??'—',dia(ult))}${card('Comparado à anterior',dif(nota(ult),nota(ant)),ant?'desde '+dia(ant):'sem anterior')}${card('Média do período',media==null?'—':num(Math.round(media)),'pontos')}${card('Desde o início',dif(nota(ult),nota(answered[0])),'desde '+dia(answered[0]))}</div>
   ${ant?`<div class="two"><div class="cd g"><b style="font-size:22px">O que melhorou</b>${melhor.length?`<ul>${melhor.join('')}</ul>`:'<span>Nada mudou para melhor nesta semana.</span>'}</div>
     <div class="cd ${atencao.length?'y':''}"><b style="font-size:22px">Pontos de atenção</b>${atencao.length?`<ul>${atencao.join('')}</ul>`:'<span>Nenhum ponto de atenção nesta semana.</span>'}</div></div>`:''}
   <div class="bar"><button class="btn gold" data-v="gr">Gráficos</button><button class="btn ghost" data-v="sem">Semana a semana</button><span class="sp"></span>
     <span data-n-box>${[4,8,12,0].map(n=>`<button class="btn ghost sm" data-n="${n}">${n?'Últimas '+n:'Todas'}</button>`).join(' ')}</span></div>
   <div data-body></div>`;
  document.body.appendChild(el); document.documentElement.style.overflow='hidden';
  const body=el.querySelector('[data-body]'); let vista='gr', qtd=4;
  const semanas=()=>{const ds=qtd?answered.slice(-qtd):answered;
    body.innerHTML=`<div class="wrap"><table><thead><tr><th>Pergunta</th>${ds.map(d=>`<th>${dia(d)}</th>`).join('')}</tr></thead><tbody>
     <tr><td>Pontuação da análise</td>${ds.map(d=>`<td class="${cor(nota(d))}"><b style="font-size:22px">${nota(d)??'—'}</b></td>`).join('')}</tr>
     ${[...linhas.keys()].map(t=>{const cs=ds.map(d=>cel(d,t)); if(!cs.some(Boolean)) return '';
       return `<tr><td>${esc(t)}</td>${cs.map((c,i)=>{if(!c) return '<td>—</td>';
         const p=i?cs[i-1]:null, delta=c.n!=null&&p?.n!=null&&c.n!==p.n?`<span class="dl">${dif(c.n,p.n)} que a anterior</span>`:'';
         return `<td class="${cor(c.score)}">${c.score!=null?carinha(c.score)+' ':''}${esc(c.txt)}${delta}${c.coment?`<span class="dl">“${esc(c.coment)}”</span>`:''}</td>`}).join('')}</tr>`}).join('')}
     </tbody></table></div>`;
    const w=body.querySelector('.wrap'); w.scrollLeft=w.scrollWidth};
  const graficos=()=>{body.innerHTML='<div class="egrid"></div>'; eliteEvolution(body.firstChild,specs())};
  const desenhar=()=>{el.querySelectorAll('[data-v]').forEach(b=>b.className='btn '+(b.dataset.v===vista?'gold':'ghost'));
    el.querySelector('[data-n-box]').hidden=vista!=='sem';
    el.querySelectorAll('[data-n]').forEach(b=>b.className='btn sm '+(+b.dataset.n===qtd?'gold':'ghost'));
    vista==='sem'?semanas():graficos()};
  el.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{vista=b.dataset.v;desenhar()});
  el.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{qtd=+b.dataset.n;desenhar()});
  const fechar=()=>{el.remove();document.documentElement.style.overflow='';document.removeEventListener('keydown',esq);if(document.fullscreenElement)document.exitFullscreen()};
  const esq=e=>{if(e.key==='Escape')fechar()}; document.addEventListener('keydown',esq);
  el.querySelector('[data-x]').onclick=fechar;
  el.querySelector('[data-full]').onclick=()=>document.fullscreenElement?document.exitFullscreen():el.requestFullscreen?.();
  desenhar();
}
