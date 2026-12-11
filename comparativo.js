// Analisar comparativo de avaliações: escolhe duas avaliações e compara composição corporal e circunferências.
// Usa globais: sb, q, esc, fmt, CIRCS, CIRC_LEGACY (antropo.js)
async function comparativoSection(p){
  const box=document.getElementById('cmpSec'); if(!box) return;
  const list=await q(sb.from('anthropometry').select('*').eq('patient_id',p.id).order('measured_on',{ascending:false}).order('created_at',{ascending:false}));
  if(list.length<2){box.innerHTML=`<h2>Analisar comparativo de avaliações</h2><div class="empty">Precisa de pelo menos duas avaliações para comparar.</div>`;return}
  const dstr=v=>new Date(v+'T12:00').toLocaleDateString('pt-BR');
  const N=Math.min(4,list.length);
  // avaliações completas (com % de gordura ou circunferências); as só com peso ficam de fora do padrão
  const full=list.map((e,i)=>i).filter(i=>list[i].body_fat_pct!=null||Object.values(list[i].circumferences||{}).some(v=>v!=null));
  const pick4=()=>(full.length>=2?full:list.map((_,i)=>i)).slice(0,4);
  let sel=pick4(); // índices (0 = mais recente); mostra em ordem cronológica
  const val=(e,k)=>e[k]==null?null:+e[k];
  const circ=(e,k)=>{const c=e.circumferences||{}; if(c[k]!=null) return {v:+c[k],old:false}; const o=CIRC_LEGACY[k]; if(o&&c[o]!=null) return {v:+c[o],old:true}; return null};
  const M=[['Peso','weight_kg','kg',1,null],['% de gordura','body_fat_pct','%',1,'down'],['Massa de gordura','fat_mass_kg','kg',1,'down'],['Massa magra','lean_mass_kg','kg',1,'up']];
  const fm=(v,d=1)=>fmt(Math.abs(v),d);
  const chip=(a,b,u,dec,good)=>{if(a==null||b==null) return '<span class="cp-d">sem dado para comparar</span>'; const v=b-a; if(Math.abs(v)<10**-dec/2) return '<span class="cp-d">■ igual</span>';
    const cls=good?((v<0)===(good==='down')?' good':' bad'):''; return `<span class="cp-d${cls}">${v>0?'▲ +':'▼ −'}${fm(v,dec)} ${u}</span>`};
  let gid=0;
  function spark(pts,dec,u){ // pts: [{t,y,label}] cronológico
    const id='cpg'+(gid++), W=320,H=118,px=26,top=26,bot=26, ys=pts.map(p=>p.y), lo=Math.min(...ys), hi=Math.max(...ys), pad=(hi-lo)||Math.abs(hi)*.05||1;
    const t0=pts[0].t,t1=pts.at(-1).t, X=t=>pts.length===1||t1===t0?W/2:px+(t-t0)/(t1-t0)*(W-2*px), Y=y=>top+(1-(y-(lo-pad*.5))/((hi+pad*.5)-(lo-pad*.5)))*(H-top-bot);
    const P=pts.map(p=>[X(p.t),Y(p.y)]);
    const line=P.length>1?egCurve(P):'';
    const area=P.length>1?`${line}L${P.at(-1)[0]},${H-bot}L${P[0][0]},${H-bot}Z`:'';
    return `<svg viewBox="0 0 ${W} ${H}" class="cp-svg" role="img" aria-label="Evolução entre as avaliações escolhidas"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" style="stop-color:var(--gold2);stop-opacity:.34"/><stop offset="100%" style="stop-color:var(--gold2);stop-opacity:0"/></linearGradient></defs>
      ${area?`<path d="${area}" fill="url(#${id})"/><path d="${line}" fill="none" style="stroke:var(--gold2)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`:''}
      ${P.map((q,i)=>`<circle cx="${q[0]}" cy="${q[1]}" r="${i===P.length-1?5.5:4}" style="fill:var(--gold2);stroke:var(--panel)" stroke-width="2"/>
        <text x="${q[0]}" y="${q[1]-10}" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--bone)">${fmt(pts[i].y,dec)}</text>
        <text x="${q[0]}" y="${H-8}" text-anchor="middle" font-size="11" style="fill:var(--mute)">${pts[i].label}</text>`).join('')}</svg>`}
  function content(){
    const cols=[...new Set(sel)].sort((x,y)=>y-x).map(i=>list[i]); // cronológico (antigo → recente)
    if(cols.length<2) return '<div class="empty">Escolha pelo menos duas avaliações diferentes.</div>';
    const A=cols[0],B=cols.at(-1), days=Math.round((new Date(B.measured_on)-new Date(A.measured_on))/864e5);
    const cards=M.map(([l,k,u,dec,good])=>{
      const pts=cols.map(e=>({t:new Date(e.measured_on+'T12:00').getTime(),y:val(e,k),label:dstr(e.measured_on).slice(0,5)+'/'+dstr(e.measured_on).slice(8)})).filter(p=>p.y!=null);
      if(!pts.length) return `<div class="cp-card"><div class="cp-l">${l}</div><div class="cp-na">sem dado nessas avaliações</div></div>`;
      return `<div class="cp-card"><div class="cp-top"><div><div class="cp-l">${l}</div><div class="cp-big">${fmt(pts.at(-1).y,dec)}<small>${u}</small></div></div>${chip(pts[0].y,pts.at(-1).y,u,dec,good)}</div>${spark(pts,dec,u)}</div>`}).join('');
    const rows=CIRCS.map(([k,l])=>({l,v:cols.map(e=>circ(e,k))})).filter(r=>r.v.some(Boolean));
    const old=rows.some(r=>r.v.some(x=>x?.old));
    const tr=rows.map(r=>{const first=r.v.find(Boolean), last=[...r.v].reverse().find(Boolean); let d='—';
      if(first&&last&&first!==last){const v=last.v-first.v;d=Math.abs(v)<0.05?'<span class="cmp-eq">igual</span>':`<b>${v>0?'▲ +':'▼ −'}${fm(v,1)}</b>`}
      return `<tr><td>${esc(r.l)}</td>${r.v.map(x=>`<td class="cmp-n">${x?fmt(x.v,1)+(x.old?'<span class="cmp-old">*</span>':''):'<span class="cmp-na">—</span>'}</td>`).join('')}<td class="cmp-n cp-var">${d}</td></tr>`}).join('');
    const vg=k=>{const a=val(A,k),b=val(B,k);return a!=null&&b!=null?b-a:null};
    const bits=[],w=vg('weight_kg'),g=vg('body_fat_pct'),m=vg('lean_mass_kg'),gm=vg('fat_mass_kg');
    if(w!=null) bits.push(`peso ${w<0?'caiu':'subiu'} ${fm(w)} kg`); if(g!=null) bits.push(`% de gordura ${g<0?'caiu':'subiu'} ${fm(g)} p.p.`); if(gm!=null) bits.push(`massa de gordura ${gm<0?'caiu':'subiu'} ${fm(gm)} kg`); if(m!=null) bits.push(`massa magra ${m<0?'caiu':'subiu'} ${fm(m)} kg`);
    return `${bits.length?`<p class="cp-sum">De ${dstr(A.measured_on)} a ${dstr(B.measured_on)} (${days} dia${days===1?'':'s'}): ${esc(bits.join(', '))}.</p>`:''}
      <div class="cp-grid">${cards}</div>
      <h3 style="margin:18px 0 8px;font-size:15px">Circunferências (cm)</h3>
      ${rows.length?`<div class="box abox cp-tb" style="padding:0;overflow-x:auto"><table class="cmp"><thead><tr><th>Medida</th>${cols.map(e=>`<th class="cmp-n">${dstr(e.measured_on)}</th>`).join('')}<th class="cmp-n">Variação total</th></tr></thead><tbody>${tr}</tbody></table></div>
      ${old?'<p class="meta" style="margin:8px 0 0">* Medida de antes, registrada sem lado (direito ou esquerdo). Mostrada nas duas linhas para comparar.</p>':''}`:'<div class="empty">Nenhuma das avaliações escolhidas tem circunferências.</div>'}`}
  function draw(){box.querySelector('#cpOut').innerHTML=content()}
  function present(){
    const ov=document.createElement('div'); ov.id='cpView'; ov.setAttribute('role','dialog'); ov.setAttribute('aria-label','Comparativo de avaliações');
    ov.innerHTML=`<div class="cpv-bar"><button class="btn" id="cpvPrint">Imprimir ou salvar em PDF</button><button class="btn gold" id="cpvClose">Fechar</button></div>
      <div class="cpv-page"><div class="cpv-h"><div class="cpv-brand">Método ELITE</div><h1>${esc(p.full_name)}</h1><p>Comparativo de avaliações</p></div>${content()}</div>`;
    document.body.appendChild(ov); document.body.style.overflow='hidden';
    const close=()=>{ov.remove();document.body.style.overflow='';document.removeEventListener('keydown',key)};
    const key=e=>{if(e.key==='Escape') close()};
    document.addEventListener('keydown',key);
    ov.querySelector('#cpvClose').onclick=close; ov.querySelector('#cpvPrint').onclick=()=>window.print(); ov.querySelector('#cpvClose').focus();
  }
  const optsHtml=cur=>`<option value="-1" ${cur<0?'selected':''}>— nenhuma —</option>`+list.map((e,i)=>`<option value="${i}" ${i===cur?'selected':''}>${dstr(e.measured_on)}</option>`).join('');
  box.innerHTML=`<h2>Analisar comparativo de avaliações</h2>
   <p class="meta" style="margin:0 0 10px">Compare até 4 avaliações lado a lado.</p>
   <div class="row cp-sel">${[0,1,2,3].map(n=>`<label class="f">Avaliação ${n+1}<select data-cp="${n}">${optsHtml(sel[n]??-1)}</select></label>`).join('')}
    <button class="btn" id="cpLast4">Últimas 4 completas</button><button class="btn" id="cpSpread">Primeira + 3 mais recentes</button><span class="spacer"></span><button class="btn gold" id="cpPresent">Visualizar</button></div><div id="cpOut"></div>`;
  const sels=[...box.querySelectorAll('[data-cp]')];
  const apply=arr=>{sels.forEach((x,n)=>x.value=String(arr[n]??-1));sel=arr.slice(0,4);draw()};
  sels.forEach(x=>x.onchange=()=>{sel=sels.map(y=>+y.value).filter(v=>v>=0);draw()});
  box.querySelector('#cpLast4').onclick=()=>apply(pick4());
  box.querySelector('#cpSpread').onclick=()=>apply((()=>{const b=full.length>=2?full:list.map((_,i)=>i);return [...new Set([b.at(-1),...b.slice(0,3)])]})());
  box.querySelector('#cpPresent').onclick=present;
  draw();
}
(()=>{const st=document.createElement('style');st.textContent='.cp-sel{align-items:flex-end;gap:12px;margin-bottom:14px;flex-wrap:wrap}.cp-sel label.f{min-width:150px}.cp-sum{font-weight:600;color:var(--bone);margin:0 0 12px}.cp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px}.cp-card{background:var(--panel);border:2px solid var(--bone);border-radius:14px;padding:14px 16px}.cp-l{font-weight:700;font-size:13px;color:var(--bone)}.cp-v{display:flex;align-items:baseline;gap:10px;margin:6px 0 8px;font-family:"Barlow Condensed",sans-serif}.cp-v span{font-size:24px;color:var(--mute)}.cp-v i{font-style:normal;color:var(--mute)}.cp-v b{font-size:38px;line-height:1;color:var(--bone)}.cp-v small{font:600 13px Manrope,sans-serif;color:var(--mute);margin-left:4px}.cp-d{display:inline-flex;height:26px;align-items:center;padding:0 10px;border-radius:999px;background:var(--panel2);font:700 13px Manrope,sans-serif;color:var(--soft)}.cp-d.good{color:var(--green)}.cp-d.bad{color:var(--red)}.cp-card{background:linear-gradient(160deg,rgba(70,201,131,.16),rgba(70,201,131,.03) 60%,var(--panel))}.cp-top{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}.cp-big{font:700 40px/1 "Barlow Condensed",sans-serif;color:var(--bone);margin-top:4px}.cp-big small{font:600 13px Manrope,sans-serif;color:var(--mute);margin-left:4px}.cp-svg{width:100%;height:auto;display:block;margin-top:8px;overflow:visible}.cp-na{color:var(--mute);font-size:13px;margin-top:10px}.cp-tb thead th{background:linear-gradient(90deg,rgba(70,201,131,.28),rgba(70,201,131,.08))}.cp-var{font-weight:700}#cpView{position:fixed;inset:0;z-index:1000;background:var(--ink);overflow:auto;padding:0 24px 60px}.cpv-bar{position:sticky;top:0;display:flex;justify-content:flex-end;gap:10px;padding:14px 0;background:var(--ink);z-index:2}.cpv-page{max-width:1000px;margin:0 auto}.cpv-h{margin:6px 0 22px;border-bottom:2px solid var(--bone);padding-bottom:14px}.cpv-brand{font:700 14px Manrope,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--gold2)}.cpv-h h1{font-size:44px;margin:4px 0 0}.cpv-h p{margin:2px 0 0;color:var(--mute)}#cpView .cp-big{font-size:52px}#cpView .cp-grid{grid-template-columns:repeat(2,1fr);gap:18px}#cpView .cmp{font-size:17px}#cpView .cmp th,#cpView .cmp td{padding:12px 16px}#cpView .cp-sum{font-size:18px}@media print{body>*:not(#cpView){display:none!important}#cpView{position:static;overflow:visible;padding:0}.cpv-bar{display:none}}';document.head.appendChild(st)})();
