// Comparação de fotos entre datas — usada no app do paciente e no painel.
// sessions: [{id, taken_on, weight_kg, photos:{frente,lado,costas: url}}], mais recente primeiro.
const FT_POSES=[['frente','Frente'],['lado','Lado dir.'],['lado_esq','Lado esq.'],['costas','Costas']];
const ftDate=d=>new Date(d+'T12:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'});
const ftEsc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ftKg=v=>v==null?'':`${(+v).toLocaleString('pt-BR',{maximumFractionDigits:1})} kg`;

const FT_CSS=`.ftc{margin-top:12px}.ftc-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}
.ftc select{font:inherit;font-size:15px;color:inherit;background:transparent;border:1px solid var(--line);border-radius:10px;padding:7px 10px}
.ftc-pair{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ftc-fig{margin:0;position:relative;border-radius:12px;overflow:hidden;background:#0b0a08;aspect-ratio:3/4}
.ftc-fig img{width:100%;height:100%;object-fit:contain;display:block}
.ftc-fig figcaption{position:absolute;left:0;right:0;bottom:0;padding:8px 10px;font-size:13px;font-weight:700;color:#fff;background:linear-gradient(transparent,rgba(0,0,0,.75))}
.ftc-grid::after{content:"";position:absolute;inset:0;pointer-events:none;background-image:linear-gradient(rgba(255,255,255,.22) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.22) 1px,transparent 1px);background-size:12.5% 8.333%}
.ftc-none{display:flex;align-items:center;justify-content:center;height:100%;color:#8a8273;font-size:14px;text-align:center;padding:12px}
.ftc-slide{position:relative;border-radius:12px;overflow:hidden;background:#0b0a08;aspect-ratio:3/4;max-width:520px;margin:0 auto;touch-action:none;user-select:none}
.ftc-slide img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.ftc-slide .top{clip-path:inset(0 0 0 var(--x,50%))}
.ftc-slide .hand{position:absolute;top:0;bottom:0;left:var(--x,50%);width:2px;background:#fff;transform:translateX(-1px);pointer-events:none}
.ftc-slide .hand::after{content:"";position:absolute;top:50%;left:50%;width:30px;height:30px;border-radius:50%;background:#fff;transform:translate(-50%,-50%);box-shadow:0 1px 6px rgba(0,0,0,.5)}
.ftc-slide .lbl{position:absolute;top:8px;font-size:12px;font-weight:700;color:#fff;background:rgba(0,0,0,.55);padding:3px 8px;border-radius:99px}
.ftc-slide input[type=range]{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:ew-resize;margin:0}
.ftc-delta{font-size:14px;margin-top:8px}
.ftc [aria-pressed=true]{background:var(--gold,#c9a45c);color:#141210;border-color:var(--gold,#c9a45c)}`;
(()=>{const s=document.createElement('style');s.textContent=FT_CSS;document.head.appendChild(s)})();

function ftCompare(box,sessions,o={}){
  const st=Object.assign({a:null,b:null,pose:'frente',mode:'lado',grid:false},box._ft||{});
  const ids=sessions.map(s=>s.id);
  if(!ids.includes(st.a)) st.a=sessions[sessions.length-1]?.id;
  if(!ids.includes(st.b)) st.b=sessions[0]?.id;
  box._ft=st;
  const A=sessions.find(s=>s.id===st.a), B=sessions.find(s=>s.id===st.b);
  const opt=sel=>sessions.map(s=>`<option value="${s.id}" ${s.id===sel?'selected':''}>${ftDate(s.taken_on)}${s.weight_kg?` · ${ftKg(s.weight_kg)}`:''}</option>`).join('');
  const fig=(s,lbl)=>{const u=s?.photos?.[st.pose];
    return `<figure class="ftc-fig ${st.grid?'ftc-grid':''}">${u?`<img src="${ftEsc(u)}" alt="${lbl}: ${FT_POSES.find(p=>p[0]===st.pose)[1]} em ${s?ftDate(s.taken_on):''}">`:'<div class="ftc-none">Sem foto desta posição nesta data</div>'}
      <figcaption>${lbl} · ${s?ftDate(s.taken_on):'—'}${s?.weight_kg?` · ${ftKg(s.weight_kg)}`:''}</figcaption></figure>`};
  const ua=A?.photos?.[st.pose], ub=B?.photos?.[st.pose];
  const days=A&&B?Math.round((new Date(B.taken_on)-new Date(A.taken_on))/864e5):0;
  const dw=A?.weight_kg!=null&&B?.weight_kg!=null?(+B.weight_kg-+A.weight_kg):null;
  box.innerHTML=`<div class="ftc">
    <div class="ftc-bar"><label class="${o.lblClass||''}">Antes <select data-f="a">${opt(st.a)}</select></label>
      <label class="${o.lblClass||''}">Depois <select data-f="b">${opt(st.b)}</select></label></div>
    <div class="ftc-bar" role="group" aria-label="Posição">${FT_POSES.map(([k,l])=>`<button class="${o.btnClass||'ot'}" data-pose="${k}" aria-pressed="${st.pose===k}" aria-current="${st.pose===k}">${l}</button>`).join('')}
      <span style="flex:1"></span>
      <button class="${o.btnClass||'ot'}" data-mode="${st.mode==='lado'?'deslizar':'lado'}">${st.mode==='lado'?'Sobrepor com deslizador':'Ver lado a lado'}</button>
      ${st.mode==='lado'?`<button class="${o.btnClass||'ot'}" data-grid aria-pressed="${st.grid}" aria-current="${st.grid}">Grade</button>`:''}</div>
    ${st.mode==='lado'?`<div class="ftc-pair">${fig(A,'Antes')}${fig(B,'Depois')}</div>`
      :(ua&&ub?`<div class="ftc-slide" style="--x:50%"><img src="${ftEsc(ua)}" alt="Antes"><img class="top" src="${ftEsc(ub)}" alt="Depois"><div class="hand"></div>
        <span class="lbl" style="left:8px">Antes · ${ftDate(A.taken_on)}</span><span class="lbl" style="right:8px">Depois · ${ftDate(B.taken_on)}</span>
        <input type="range" min="0" max="100" value="50" aria-label="Deslizar entre antes e depois"></div>`
        :'<p class="ftc-none" style="height:auto;padding:20px 0">Para sobrepor, as duas datas precisam ter foto desta posição.</p>')}
    ${A&&B&&A.id!==B.id?`<p class="ftc-delta">${days} dias entre as fotos${dw!=null?` · peso ${dw>0?'+':''}${dw.toLocaleString('pt-BR',{maximumFractionDigits:1})} kg`:''}</p>`:''}</div>`;
  box.querySelectorAll('select[data-f]').forEach(s=>s.onchange=()=>{st[s.dataset.f]=s.value;ftCompare(box,sessions,o)});
  box.querySelectorAll('[data-pose]').forEach(b=>b.onclick=()=>{st.pose=b.dataset.pose;ftCompare(box,sessions,o)});
  const m=box.querySelector('[data-mode]'); if(m) m.onclick=()=>{st.mode=m.dataset.mode;ftCompare(box,sessions,o)};
  const g=box.querySelector('[data-grid]'); if(g) g.onclick=()=>{st.grid=!st.grid;ftCompare(box,sessions,o)};
  const r=box.querySelector('.ftc-slide input'); if(r) r.oninput=()=>r.parentElement.style.setProperty('--x',r.value+'%');
}
