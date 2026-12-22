// Gráficos de evolução padrão ELITE: SVG próprio (sem biblioteca), com número do momento, variação,
// linha suave com área, média de referência, dica ao passar o mouse/teclado, filtro de período e tabela de dados.
// Uso: eliteEvolution(host, specs) | specs = [{title, unit, dec, min, max, wide, goodUp, pts:[{t:ms, y:number}]}]

const EG_RANGES=[['all','Tudo',null],['120','120 dias',120],['90','90 dias',90],['60','60 dias',60],['30','30 dias',30],['custom','Data específica',null]];
let EG_RANGE='all', EG_FROM='', EG_TO='';
const EG_NS='http://www.w3.org/2000/svg';
const egNum=(v,d=1)=>v==null||isNaN(v)?'—':(+v).toLocaleString('pt-BR',{minimumFractionDigits:0,maximumFractionDigits:d});
const egDate=(t,long)=>new Date(t).toLocaleDateString('pt-BR',long?{day:'2-digit',month:'2-digit',year:'numeric'}:{day:'2-digit',month:'2-digit'});

(()=>{const s=document.createElement('style');s.textContent=`
:root{--eg-line:var(--gold2)}
.eg-filters{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:2px}.eg-dates{display:inline-flex;align-items:center;gap:8px;font:600 12.5px Manrope,sans-serif;color:var(--mute)}.eg-dates input{width:auto;height:30px;padding:0 10px;border-radius:10px;font:600 13px Manrope,sans-serif}
.eg-chip{all:unset;cursor:pointer;box-sizing:border-box;height:30px;padding:0 14px;border:1px solid var(--line);border-radius:999px;font:700 13px Manrope,sans-serif;color:var(--soft);display:inline-flex;align-items:center;transition:background .12s,border-color .12s}
.eg-chip:hover{border-color:var(--gold2);color:var(--gold2)}.eg-chip[aria-pressed=true]{background:var(--eg-line);border-color:var(--eg-line);color:var(--onacc,#fff)}
.eg-chip:focus-visible{outline:2px solid var(--gold2);outline-offset:2px}
.eg{grid-column:auto;background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:16px 18px 12px;position:relative;min-width:0}
.eg.wide{grid-column:1/-1}
.eg-h{display:flex;align-items:flex-start;gap:12px;justify-content:space-between}
.eg-t{font:700 14px Manrope,sans-serif;color:var(--soft);margin:2px 0 0}
.eg-v{font:700 40px/1 'Barlow Condensed',sans-serif;color:var(--bone);letter-spacing:.01em;margin-top:6px}
.eg-v small{font:600 14px Manrope,sans-serif;color:var(--mute);margin-left:5px}
.eg-d{display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px;border-radius:999px;background:var(--accsoft,var(--panel2,#efece4));font:700 13px Manrope,sans-serif;color:var(--soft);white-space:nowrap}
.eg-d.good{color:var(--green,#2f8f57)}.eg-d.bad{color:var(--red,#c4443c)}
.eg-sub{font:500 12px Manrope,sans-serif;color:var(--mute);margin-top:4px;text-align:right}
.eg-plot{position:relative;margin-top:8px}
.eg-plot svg{display:block;width:100%;height:auto;overflow:visible;outline:none}
.eg-plot svg:focus-visible{outline:2px solid var(--gold2);outline-offset:4px;border-radius:8px}
.eg-tip{position:absolute;pointer-events:none;z-index:3;background:#1f1d1a;color:#fff;border-radius:10px;padding:8px 12px;font:500 12px Manrope,sans-serif;white-space:nowrap;box-shadow:0 6px 18px rgba(0,0,0,.22);opacity:0;transition:opacity .08s;transform:translate(-50%,-100%)}
.eg-tip b{display:block;font:700 22px/1.1 'Barlow Condensed',sans-serif;letter-spacing:.01em}.eg-tip i{font-style:normal;color:#b9c0bd}
.eg-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;border-top:1px solid var(--line);margin-top:8px;padding-top:10px}
.eg-stats div{font:500 12px Manrope,sans-serif;color:var(--mute)}.eg-stats b{display:block;font:700 15px Manrope,sans-serif;color:var(--bone);margin-top:1px}
.eg-tb{margin-top:6px}.eg-tb>summary{cursor:pointer;font:700 12px Manrope,sans-serif;color:var(--mute);list-style:none}.eg-tb>summary:hover{color:var(--gold2)}
.eg-tb>summary::-webkit-details-marker{display:none}.eg-tb table{width:100%;margin-top:6px;font-size:13px}.eg-tb td,.eg-tb th{padding:4px 6px;text-align:left}.eg-tb td:last-child,.eg-tb th:last-child{text-align:right}
.eg-empty{padding:26px 6px;text-align:center;color:var(--mute);font:500 13px Manrope,sans-serif}
@media (prefers-reduced-motion:no-preference){.eg-line{stroke-dasharray:var(--len);stroke-dashoffset:var(--len);animation:egdraw .9s ease-out forwards}@keyframes egdraw{to{stroke-dashoffset:0}}}
`;document.head.appendChild(s)})();

// curva suave que não passa dos valores (monótona)
function egCurve(P){
  const n=P.length; if(n<2) return ''; if(n===2) return `M${P[0][0]},${P[0][1]}L${P[1][0]},${P[1][1]}`;
  const dx=[],m=[],t=[]; for(let i=0;i<n-1;i++){dx[i]=P[i+1][0]-P[i][0]; m[i]=(P[i+1][1]-P[i][1])/(dx[i]||1)}
  t[0]=m[0]; t[n-1]=m[n-2];
  for(let i=1;i<n-1;i++){t[i]=m[i-1]*m[i]<=0?0:(m[i-1]+m[i])/2}
  for(let i=0;i<n-1;i++){ if(m[i]===0){t[i]=0;t[i+1]=0;continue}
    const a=t[i]/m[i], b=t[i+1]/m[i], h=Math.hypot(a,b); if(h>3){const k=3/h; t[i]=k*a*m[i]; t[i+1]=k*b*m[i]} }
  let d=`M${P[0][0]},${P[0][1]}`;
  for(let i=0;i<n-1;i++){const x0=P[i][0],y0=P[i][1],x1=P[i+1][0],y1=P[i+1][1],w=dx[i]/3;
    d+=`C${x0+w},${y0+t[i]*w} ${x1-w},${y1-t[i+1]*w} ${x1},${y1}`}
  return d;
}
function egTicks(lo,hi,n=4){
  const span=hi-lo||1, raw=span/n, pow=Math.pow(10,Math.floor(Math.log10(raw))), f=raw/pow;
  const step=(f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*pow, a=Math.floor(lo/step)*step, out=[];
  for(let v=a;v<=hi+step*0.001;v+=step) out.push(+v.toFixed(10)); return out;
}
const egEl=(tag,attrs={},parent)=>{const e=document.createElementNS(EG_NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(parent)parent.appendChild(e);return e};

const EG_ZONAS=[['#22c55e','80 ou mais: muito bom'],['#eab308','60 a 79: quase bom'],['#ef4444','abaixo de 60: precisa melhorar']];

function egCard(host,sp,pts){
  const card=document.createElement('div'); card.className='eg'+(sp.wide?' wide':'');
  const dec=sp.dec??1, unit=sp.unit||'';
  const last=pts.at(-1), prev=pts.length>1?pts.at(-2):null;
  const head=document.createElement('div'); head.className='eg-h';
  const l=document.createElement('div'); const t=document.createElement('p'); t.className='eg-t'; t.textContent=sp.title; l.appendChild(t);
  const v=document.createElement('div'); v.className='eg-v'; v.textContent=last?egNum(last.y,dec):'—'; if(last&&unit){const u=document.createElement('small'); u.textContent=unit; v.appendChild(u)} l.appendChild(v);
  head.appendChild(l);
  if(last){const r=document.createElement('div'); r.style.textAlign='right';
    if(prev){const dv=last.y-prev.y, zero=Math.abs(dv)<Math.pow(10,-dec)/2; const ch=document.createElement('span');
      ch.className='eg-d'+(sp.goodUp!=null&&!zero?((dv>0)===sp.goodUp?' good':' bad'):'');
      ch.textContent=(zero?'■ ':dv>0?'▲ ':'▼ ')+(zero?'estável':`${dv>0?'+':'−'}${egNum(Math.abs(dv),dec)}${unit?' '+unit:''}`); r.appendChild(ch);
      const s=document.createElement('div'); s.className='eg-sub'; s.textContent='desde '+egDate(prev.t); r.appendChild(s)}
    else{const s=document.createElement('div'); s.className='eg-sub'; s.textContent='em '+egDate(last.t); r.appendChild(s)}
    head.appendChild(r)}
  card.appendChild(head);

  if(pts.length<2){const e=document.createElement('div'); e.className='eg-empty'; e.textContent=pts.length?'Um registro até agora. A linha aparece a partir do segundo.':'Sem registros neste período.'; card.appendChild(e); host.appendChild(card); return}

  const plot=document.createElement('div'); plot.className='eg-plot'; card.appendChild(plot);
  const W=Math.max(260,Math.round(host.clientWidth*(sp.wide||host._cols===1?1:0.5))||520), H=sp.wide?210:170, m={l:38,r:16,t:12,b:24};
  const ys=pts.map(p=>p.y), mean=ys.reduce((a,b)=>a+b,0)/ys.length;
  let lo=sp.min??Math.min(...ys), hi=sp.max??Math.max(...ys);
  if(sp.min==null||sp.max==null){const pad=(hi-lo)||Math.abs(hi)*0.05||1; if(sp.min==null) lo-=pad*0.4; if(sp.max==null) hi+=pad*0.4}
  const ticks=sp.ticks||egTicks(lo,hi,3); if(sp.min==null) lo=Math.min(lo,ticks[0]); if(sp.max==null) hi=Math.max(hi,ticks.at(-1));
  const t0=pts[0].t, t1=pts.at(-1).t, X=t=>m.l+(t1===t0?0.5:(t-t0)/(t1-t0))*(W-m.l-m.r), Y=y=>m.t+(1-(y-lo)/((hi-lo)||1))*(H-m.t-m.b);
  const svg=egEl('svg',{viewBox:`0 0 ${W} ${H}`,role:'img',tabindex:'0','aria-label':`Gráfico de linha de ${sp.title}: ${pts.length} registros, último ${egNum(last.y,dec)} ${unit}`},plot);
  const id='eg'+Math.random().toString(36).slice(2,8);
  const defs=egEl('defs',{},svg), g=egEl('linearGradient',{id:id+'g',x1:0,y1:0,x2:0,y2:1},defs);
  egEl('stop',{offset:'0%',style:'stop-color:var(--eg-line);stop-opacity:.22'},g); egEl('stop',{offset:'100%',style:'stop-color:var(--eg-line);stop-opacity:0'},g);
  ticks.forEach(tk=>{ if(tk<lo-1e-9||tk>hi+1e-9) return; const y=Y(tk);
    egEl('line',{x1:m.l,x2:W-m.r,y1:y,y2:y,style:'stroke:var(--line)','stroke-width':1},svg);
    const tx=egEl('text',{x:m.l-8,y:y+4,'text-anchor':'end','font-size':11,style:'fill:var(--mute)','font-family':'Manrope,sans-serif'},svg); tx.textContent=egNum(tk,dec>1?dec:(Number.isInteger(tk)?0:1))});
  // datas no eixo: primeira, meio e última
  const xi=[0,...(pts.length>4?[Math.floor((pts.length-1)/2)]:[]),pts.length-1];
  [...new Set(xi)].forEach((i,k,arr)=>{const tx=egEl('text',{x:X(pts[i].t),y:H-6,'text-anchor':k===0?'start':k===arr.length-1?'end':'middle','font-size':11,style:'fill:var(--mute)','font-family':'Manrope,sans-serif'},svg); tx.textContent=egDate(pts[i].t)});
  // média de referência (tracejada, com nome e número)
  const ym=Y(mean); egEl('line',{x1:m.l,x2:W-m.r,y1:ym,y2:ym,style:'stroke:var(--mute)','stroke-width':1.5,'stroke-dasharray':'6 4'},svg);
  const mt=egEl('text',{x:m.l+4,y:ym-5,'font-size':11,style:'fill:var(--mute)','font-family':'Manrope,sans-serif','font-weight':700},svg); mt.textContent='média '+egNum(mean,dec);
  const P=pts.map(p=>[X(p.t),Y(p.y)]), d=egCurve(P);
  const area=`${d}L${P.at(-1)[0]},${H-m.b}L${P[0][0]},${H-m.b}Z`;
  // notas (pts): a sombra muda de cor conforme o resultado de cada registro
  const zoned=unit==='pts'&&!!window.EG_SOMBRAS, zona=y=>y>=80?0:y>=60?1:2;
  if(zoned){
    EG_ZONAS.forEach(([cor],z)=>{const gz=egEl('linearGradient',{id:id+'z'+z,x1:0,y1:m.t,x2:0,y2:H-m.b,gradientUnits:'userSpaceOnUse'},defs);
      egEl('stop',{offset:'0%','stop-color':cor,'stop-opacity':.5},gz); egEl('stop',{offset:'100%','stop-color':cor,'stop-opacity':.06},gz)});
    egEl('path',{d:area},egEl('clipPath',{id:id+'c'},defs));
    const faixas=egEl('g',{'clip-path':`url(#${id}c)`},svg);
    // registros seguidos da mesma cor viram um bloco só (sem emendas visíveis)
    let ini=P[0][0];
    P.forEach((p,i)=>{const z=zona(pts[i].y), prox=i<P.length-1?zona(pts[i+1].y):-1; if(z===prox) return;
      const fim=prox<0?p[0]:(P[i+1][0]+p[0])/2;
      egEl('rect',{x:ini,y:0,width:fim-ini,height:H-m.b,fill:`url(#${id}z${z})`},faixas); ini=fim});
  } else egEl('path',{d:area,style:`fill:url(#${id}g)`},svg);
  const line=egEl('path',{d,fill:'none',style:'stroke:var(--eg-line)','stroke-width':2,'stroke-linecap':'round','stroke-linejoin':'round',class:'eg-line'},svg);
  try{line.style.setProperty('--len',Math.ceil(line.getTotalLength()))}catch{}
  // marcadores com anel na cor da superfície; o último em destaque
  P.forEach((p,i)=>{const lastOne=i===P.length-1; egEl('circle',{cx:p[0],cy:p[1],r:lastOne?6:4,style:`fill:${zoned?EG_ZONAS[zona(pts[i].y)][0]:'var(--eg-line)'};stroke:var(--panel)`,'stroke-width':2},svg)});
  const lv=egEl('text',{x:Math.min(P.at(-1)[0],W-m.r-2),y:P.at(-1)[1]-13,'text-anchor':P.at(-1)[0]>W-52?'end':'middle','font-size':12,'font-weight':700,style:'fill:var(--bone)','font-family':'Manrope,sans-serif'},svg); lv.textContent=egNum(last.y,dec);
  // mira (crosshair) + destaque do ponto sob o cursor
  const cross=egEl('line',{y1:m.t,y2:H-m.b,style:'stroke:var(--mute)','stroke-width':1,opacity:0},svg), hot=egEl('circle',{r:7,style:'fill:var(--eg-line);stroke:var(--panel)','stroke-width':2,opacity:0},svg);
  const tip=document.createElement('div'); tip.className='eg-tip'; plot.appendChild(tip);
  const show=i=>{const p=pts[i],pr=pts[i-1],x=P[i][0],y=P[i][1],sx=plot.clientWidth/W;
    cross.setAttribute('x1',x); cross.setAttribute('x2',x); cross.setAttribute('opacity',.6); hot.setAttribute('cx',x); hot.setAttribute('cy',y); hot.setAttribute('opacity',1);
    tip.replaceChildren(); const b=document.createElement('b'); b.textContent=egNum(p.y,dec)+(unit?' '+unit:''); tip.appendChild(b);
    const dd=document.createElement('i'); dd.textContent=egDate(p.t,true)+(pr?`  ·  ${p.y-pr.y>=0?'+':'−'}${egNum(Math.abs(p.y-pr.y),dec)} vs anterior`:''); tip.appendChild(dd);
    tip.style.left=Math.min(Math.max(x*sx,60),plot.clientWidth-60)+'px'; tip.style.top=(y*(plot.clientWidth/W)-12)+'px'; tip.style.opacity=1; svg._i=i};
  const hide=()=>{cross.setAttribute('opacity',0); hot.setAttribute('opacity',0); tip.style.opacity=0};
  const near=ev=>{const r=svg.getBoundingClientRect(), x=(ev.clientX-r.left)*(W/r.width); let b=0,bd=1e9; P.forEach((p,i)=>{const dd=Math.abs(p[0]-x); if(dd<bd){bd=dd;b=i}}); return b};
  svg.addEventListener('pointermove',ev=>show(near(ev))); svg.addEventListener('pointerleave',hide);
  svg.addEventListener('focus',()=>show(svg._i??pts.length-1)); svg.addEventListener('blur',hide);
  svg.addEventListener('keydown',ev=>{if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){ev.preventDefault(); const i=Math.min(pts.length-1,Math.max(0,(svg._i??pts.length-1)+(ev.key==='ArrowLeft'?-1:1))); show(i)}});

  if(zoned){const lg=document.createElement('div'); lg.style.cssText='display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:6px;font:600 11px Manrope,sans-serif;color:var(--mute)';
    EG_ZONAS.forEach(([cor,nome])=>{const x=document.createElement('span'), dot=document.createElement('i'); dot.style.cssText=`display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:5px;background:${cor}`; x.append(dot,nome); lg.appendChild(x)}); card.appendChild(lg)}

  // resumo e tabela de dados (o que a dica mostra também está aqui)
  const st=document.createElement('div'); st.className='eg-stats';
  [['Mínimo',Math.min(...ys)],['Média',mean],['Máximo',Math.max(...ys)],['Registros',pts.length]].forEach(([k,val],i)=>{const c=document.createElement('div'); c.textContent=k; const b=document.createElement('b'); b.textContent=i===3?String(val):egNum(val,dec)+(unit?' '+unit:''); c.appendChild(b); st.appendChild(c)});
  card.appendChild(st);
  const dtl=document.createElement('details'); dtl.className='eg-tb'; const sm=document.createElement('summary'); sm.textContent='Ver dados'; dtl.appendChild(sm);
  const tb=document.createElement('table'); const hd=tb.createTHead().insertRow(); ['Data','Valor'].forEach(x=>{const th=document.createElement('th'); th.textContent=x; hd.appendChild(th)});
  const bd=tb.createTBody(); [...pts].reverse().forEach(p=>{const r=bd.insertRow(); r.insertCell().textContent=egDate(p.t,true); r.insertCell().textContent=egNum(p.y,dec)+(unit?' '+unit:'')}); dtl.appendChild(tb); card.appendChild(dtl);
  host.appendChild(card);
}

function eliteEvolution(host,specs,opts){
  host.replaceChildren(); host._cols=opts?.cols;
  const bar=document.createElement('div'); bar.className='eg-filters'; host.appendChild(bar);
  const draw=()=>{[...host.querySelectorAll('.eg')].forEach(x=>x.remove());
    const days=EG_RANGES.find(r=>r[0]===EG_RANGE)[2]; let from=days?Date.now()-days*864e5:-Infinity, to=Infinity;
    if(EG_RANGE==='custom'){ if(EG_FROM) from=new Date(EG_FROM+'T00:00:00').getTime(); if(EG_TO) to=new Date(EG_TO+'T23:59:59').getTime() }
    dates.hidden=EG_RANGE!=='custom';
    specs.forEach(sp=>egCard(host,sp,sp.pts.filter(p=>p.t>=from&&p.t<=to).sort((a,b)=>a.t-b.t)));
    bar.querySelectorAll('.eg-chip').forEach(c=>c.setAttribute('aria-pressed',c.dataset.r===EG_RANGE))};
  EG_RANGES.forEach(([k,label])=>{const b=document.createElement('button'); b.type='button'; b.className='eg-chip'; b.dataset.r=k; b.textContent=label; b.onclick=()=>{EG_RANGE=k; if(k==='custom'&&!EG_FROM){EG_FROM=new Date(Date.now()-30*864e5).toISOString().slice(0,10); dates.querySelector('[data-df]').value=EG_FROM} draw()}; bar.appendChild(b)});
  const dates=document.createElement('span'); dates.className='eg-dates'; dates.hidden=true;
  dates.innerHTML='<label>De <input type="date" data-df></label><label>até <input type="date" data-dt></label>';
  const fi=dates.querySelector('[data-df]'), ti=dates.querySelector('[data-dt]'); fi.value=EG_FROM; ti.value=EG_TO;
  fi.onchange=()=>{EG_FROM=fi.value; draw()}; ti.onchange=()=>{EG_TO=ti.value; draw()}; bar.appendChild(dates);
  draw();
}
