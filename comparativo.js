// Analisar comparativo de avaliações: escolhe duas avaliações e compara composição corporal e circunferências.
// Usa globais: sb, q, esc, fmt, CIRCS, CIRC_LEGACY, FOLDS (antropo.js)
async function comparativoSection(p){
  const box=document.getElementById('cmpSec'); if(!box) return;
  const all=(await q(sb.from('anthropometry').select('*').eq('patient_id',p.id).order('measured_on',{ascending:false}).order('created_at',{ascending:false}))).filter(e=>!SO_PESO(e)); // só avaliações físicas; pesos do relatório semanal ficam de fora
  const dstr=v=>new Date(v+'T12:00').toLocaleDateString('pt-BR');
  // Dois modos: 'dobras' (dobras cutâneas + circunferências) e 'bia' (bioimpedância). A mesma avaliação pode ter os dois.
  let mode=window.CMP_MODE==='bia'?'bia':'dobras';
  const nn=v=>v==null||v===''||isNaN(+v)?null:+v;
  const B=e=>e.bia||{};
  const hasBia=e=>nn(B(e).bf_pct)!=null||nn(B(e).massa_magra)!=null||nn(B(e).agua_l)!=null||(e.protocol==='bia'&&e.body_fat_pct!=null);
  // valores conforme o modo: nas dobras, o % vem do protocolo de dobras; na bioimpedância, do aparelho
  const V={
    dobras:(e,k)=>{if(k==='weight_kg')return nn(e.weight_kg); if(e.protocol==='bia')return null; return nn(e[k])},
    bia:(e,k)=>{const b=B(e),isb=e.protocol==='bia';switch(k){case 'weight_kg':return nn(e.weight_kg);
      case 'body_fat_pct':return nn(b.bf_pct)??(isb?nn(e.body_fat_pct):null);case 'fat_mass_kg':return nn(b.massa_gorda)??(isb?nn(e.fat_mass_kg):null);
      case 'lean_mass_kg':return nn(b.massa_magra)??(isb?nn(e.lean_mass_kg):null);default:return nn(b[k])}}};
  let list,full,sel;
  function setup(){
    list=mode==='bia'?all.filter(hasBia):all;
    // avaliações completas; as só com peso ficam de fora do padrão
    full=list.map((e,i)=>i).filter(i=>mode==='bia'||V.dobras(list[i],'body_fat_pct')!=null||Object.values(list[i].circumferences||{}).some(v=>v!=null));
    sel=pick4();
  }
  const pick4=()=>(full.length>=2?full:list.map((_,i)=>i)).slice(0,4);
  const val=(e,k)=>V[mode](e,k);
  const circ=(e,k)=>{const c=e.circumferences||{}; if(c[k]!=null) return {v:+c[k],old:false}; const o=CIRC_LEGACY[k]; if(o&&c[o]!=null) return {v:+c[o],old:true}; return null};
  const M0=[['Peso','weight_kg','kg',1,null],['% de gordura','body_fat_pct','%',1,'down'],['Massa de gordura','fat_mass_kg','kg',1,'down'],['Massa magra','lean_mass_kg','kg',1,'up']];
  const MB=[['Massa muscular esquelética','massa_muscular','kg',1,'up'],['Água corporal','agua_l','L',1,null]];
  const BX=[['Água intracelular','agua_intracelular_l','L',1,'up'],['Água extracelular','agua_extracelular_l','L',1,null],['Proteína','proteina_kg','kg',1,'up'],['Minerais','minerais_kg','kg',1,null],
    ['Gordura visceral (nível)','visceral','',0,'down'],['Idade metabólica (anos)','idade_metabolica','',0,'down'],['TMB do aparelho (kcal)','tmb','',0,null],['Índice apendicular (kg/m²)','indice_apendicular','',2,'up'],['Ângulo de fase (°)','angulo_fase','',1,'up']];
  const SG=[['braco_d','Braço direito'],['braco_e','Braço esquerdo'],['tronco','Tronco'],['perna_d','Perna direita'],['perna_e','Perna esquerda']];
  const fm=(v,d=1)=>fmt(Math.abs(v),d);
  const chip=(a,b,u,dec,good)=>{if(a==null||b==null) return '<span class="cp-d">sem dado para comparar</span>'; const v=b-a; if(Math.abs(v)<10**-dec/2) return '<span class="cp-d">■ igual</span>';
    const cls=good?((v<0)===(good==='down')?' good':' bad'):''; return `<span class="cp-d${cls}">${v>0?'▲ +':'▼ −'}${fm(v,dec)} ${u}</span>`};
  let gid=0;
  function spark(pts,dec,u){ // pts: [{t,y,label}] cronológico
    const id='cpg'+(gid++), W=320,H=118,px=26,top=26,bot=26, ys=pts.map(p=>p.y), lo=Math.min(...ys), hi=Math.max(...ys), pad=(hi-lo)||Math.abs(hi)*.05||1;
    const n=pts.length, X=i=>n===1?W/2:px+i/(n-1)*(W-2*px), Y=y=>top+(1-(y-(lo-pad*.5))/((hi+pad*.5)-(lo-pad*.5)))*(H-top-bot);
    const P=pts.map((p,i)=>[X(i),Y(p.y)]); // espaçamento igual entre avaliações, para as datas não se sobreporem
    const line=P.length>1?egCurve(P):'';
    const area=P.length>1?`${line}L${P.at(-1)[0]},${H-bot}L${P[0][0]},${H-bot}Z`:'';
    return `<svg viewBox="0 0 ${W} ${H}" class="cp-svg" role="img" aria-label="Evolução entre as avaliações escolhidas"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" style="stop-color:var(--gold2);stop-opacity:.34"/><stop offset="100%" style="stop-color:var(--gold2);stop-opacity:0"/></linearGradient></defs>
      ${area?`<path d="${area}" fill="url(#${id})"/><path d="${line}" fill="none" style="stroke:var(--gold2)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`:''}
      ${P.map((q,i)=>`<circle cx="${q[0]}" cy="${q[1]}" r="${i===P.length-1?5.5:4}" style="fill:var(--gold2);stroke:var(--panel)" stroke-width="2"/>
        <text x="${q[0]}" y="${q[1]-10}" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--bone)">${fmt(pts[i].y,dec)}</text>
        <text x="${q[0]}" y="${H-8}" text-anchor="middle" font-size="11" style="fill:var(--mute)">${pts[i].label}</text>`).join('')}</svg>`}
  function content(){
    const cols=[...new Set(sel)].sort((x,y)=>y-x).map(i=>list[i]); // cronológico (antigo → recente)
    if(list.length<2) return `<div class="empty">${mode==='bia'?'Precisa de pelo menos duas avaliações com bioimpedância para comparar.':'Precisa de pelo menos duas avaliações para comparar.'}</div>`;
    if(cols.length<2) return '<div class="empty">Escolha pelo menos duas avaliações diferentes.</div>';
    const M=mode==='bia'?[...M0,...MB]:M0;
    const A=cols[0],Z=cols.at(-1), days=Math.round((new Date(Z.measured_on)-new Date(A.measured_on))/864e5);
    const head=()=>{const vg=k=>{const a=val(A,k),b=val(Z,k);return a!=null&&b!=null?b-a:null};
      const bits=[],w=vg('weight_kg'),g=vg('body_fat_pct'),m=vg('lean_mass_kg'),gm=vg('fat_mass_kg');
      if(w!=null) bits.push(`peso ${w<0?'caiu':'subiu'} ${fm(w)} kg`); if(g!=null) bits.push(`% de gordura ${g<0?'caiu':'subiu'} ${fm(g)} p.p.`); if(gm!=null) bits.push(`massa de gordura ${gm<0?'caiu':'subiu'} ${fm(gm)} kg`); if(m!=null) bits.push(`massa magra ${m<0?'caiu':'subiu'} ${fm(m)} kg`);
      if(mode==='bia'){const mm=vg('massa_muscular'); if(mm!=null) bits.push(`massa muscular ${mm<0?'caiu':'subiu'} ${fm(mm)} kg`)}
      return `${bits.length?`<p class="cp-sum">${mode==='bia'?'Bioimpedância · ':'Dobras cutâneas · '}de ${dstr(A.measured_on)} a ${dstr(Z.measured_on)} (${days} dia${days===1?'':'s'}): ${esc(bits.join(', '))}.</p>`:''}<div class="cp-grid">${cards}</div>`};
    const cards=M.map(([l,k,u,dec,good])=>{
      const pts=cols.map(e=>({t:new Date(e.measured_on+'T12:00').getTime(),y:val(e,k),label:dstr(e.measured_on).slice(0,6)+dstr(e.measured_on).slice(8)})).filter(p=>p.y!=null);
      if(!pts.length) return `<div class="cp-card"><div class="cp-l">${l}</div><div class="cp-na">sem dado nessas avaliações</div></div>`;
      return `<div class="cp-card"><div class="cp-top"><div><div class="cp-l">${l}</div><div class="cp-big">${fmt(pts.at(-1).y,dec)}<small>${u}</small></div></div>${pts.length>1?chip(pts[0].y,pts.at(-1).y,u,dec,good):'<span class="cp-d">só nesta avaliação</span>'}</div>${spark(pts,dec,u)}</div>`}).join('');
    const varTxt=(vs,dec)=>{const f=vs.find(x=>x!=null),l=[...vs].reverse().find(x=>x!=null);if(f==null||l==null||vs.filter(x=>x!=null).length<2)return '—';const v=l-f;return Math.abs(v)<10**-dec/2?'<span class="cmp-eq">igual</span>':`<b>${v>0?'▲ +':'▼ −'}${fm(v,dec)}</b>`};
    const tbl=(title,rws)=>rws.length?`<h3 style="margin:18px 0 8px;font-size:15px">${title}</h3><div class="box abox cp-tb" style="padding:0;overflow-x:auto"><table class="cmp"><thead><tr><th>Medida</th>${cols.map(e=>`<th class="cmp-n">${dstr(e.measured_on)}</th>`).join('')}<th class="cmp-n">Variação total</th></tr></thead><tbody>
      ${rws.map(([l,vs,dec])=>`<tr><td>${esc(l)}</td>${vs.map(x=>`<td class="cmp-n">${x!=null?fmt(x,dec):'<span class="cmp-na">—</span>'}</td>`).join('')}<td class="cmp-n cp-var">${varTxt(vs,dec)}</td></tr>`).join('')}</tbody></table></div>`:'';
    if(mode==='bia'){
      const ex=BX.map(([l,k,,dec])=>[l,cols.map(e=>val(e,k)),dec]).filter(r=>r[1].some(x=>x!=null));
      const sgm=SG.map(([k,l])=>[l+' · massa magra (kg)',cols.map(e=>nn(B(e).segmentar_magra_kg?.[k])),1]).concat(SG.map(([k,l])=>[l+' · gordura (kg)',cols.map(e=>nn(B(e).segmentar_gordura_kg?.[k])),1])).filter(r=>r[1].some(x=>x!=null));
      return head()+tbl('Outros dados da bioimpedância',ex)+tbl('Análise segmentar',sgm);
    }
    const rows=CIRCS.map(([k,l])=>({l,v:cols.map(e=>circ(e,k))})).filter(r=>r.v.some(Boolean));
    const old=rows.some(r=>r.v.some(x=>x?.old));
    const tr=rows.map(r=>{const first=r.v.find(Boolean), last=[...r.v].reverse().find(Boolean); let d='—';
      if(first&&last&&first!==last){const v=last.v-first.v;d=Math.abs(v)<0.05?'<span class="cmp-eq">igual</span>':`<b>${v>0?'▲ +':'▼ −'}${fm(v,1)}</b>`}
      return `<tr><td>${esc(r.l)}</td>${r.v.map(x=>`<td class="cmp-n">${x?fmt(x.v,1)+(x.old?'<span class="cmp-old">*</span>':''):'<span class="cmp-na">—</span>'}</td>`).join('')}<td class="cmp-n cp-var">${d}</td></tr>`}).join('');
    return `${head()}
      <h3 style="margin:18px 0 8px;font-size:15px">Circunferências (cm)</h3>
      ${rows.length?`<div class="box abox cp-tb" style="padding:0;overflow-x:auto"><table class="cmp"><thead><tr><th>Medida</th>${cols.map(e=>`<th class="cmp-n">${dstr(e.measured_on)}</th>`).join('')}<th class="cmp-n">Variação total</th></tr></thead><tbody>${tr}</tbody></table></div>
      ${old?'<p class="meta" style="margin:8px 0 0">* Medida de antes, registrada sem lado (direito ou esquerdo). Mostrada nas duas linhas para comparar.</p>':''}`:'<div class="empty">Nenhuma das avaliações escolhidas tem circunferências.</div>'}
      ${(()=>{const fr=FOLDS.map(([k,l])=>[l,cols.map(e=>nn((e.skinfolds||{})[k])),1]).filter(r=>r[1].some(x=>x!=null));
        if(!fr.length) return '<h3 style="margin:18px 0 8px;font-size:15px">Dobras cutâneas (mm)</h3><div class="empty">Nenhuma das avaliações escolhidas tem dobras cutâneas.</div>';
        const sum=cols.map(e=>{const f=e.skinfolds||{},v=FOLDS.map(([k])=>nn(f[k])).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0):null});
        return tbl('Dobras cutâneas (mm)',fr)+(sum.filter(x=>x!=null).length?`<p class="meta" style="margin:8px 0 0">Soma das dobras: ${cols.map((e,i)=>`${dstr(e.measured_on)} <b>${sum[i]!=null?fmt(sum[i],1)+' mm':'—'}</b>`).join(' · ')}. Compare a soma só entre avaliações com as mesmas dobras.</p>`:'')})()}`}
  function draw(){box.querySelector('#cpOut').innerHTML=content()}
  function present(){
    const ov=document.createElement('div'); ov.id='cpView'; ov.setAttribute('role','dialog'); ov.setAttribute('aria-label','Comparativo de avaliações');
    ov.innerHTML=`<div class="cpv-bar"><button class="btn" id="cpvPrint">Imprimir ou salvar em PDF</button><button class="btn gold" id="cpvClose">Fechar</button></div>
      <div class="cpv-page"><div class="cpv-h"><div class="cpv-brand">Método ELITE</div><h1>${esc(p.full_name)}</h1><p>Comparativo de avaliações · ${mode==='bia'?'bioimpedância':'dobras cutâneas e circunferências'}</p></div>${content()}</div>`;
    document.body.appendChild(ov); document.body.style.overflow='hidden';
    const close=()=>{ov.remove();document.body.style.overflow='';document.removeEventListener('keydown',key)};
    const key=e=>{if(e.key==='Escape') close()};
    document.addEventListener('keydown',key);
    ov.querySelector('#cpvClose').onclick=close; ov.querySelector('#cpvPrint').onclick=()=>window.print(); ov.querySelector('#cpvClose').focus();
  }
  const optsHtml=cur=>`<option value="-1" ${cur<0?'selected':''}>— nenhuma —</option>`+list.map((e,i)=>`<option value="${i}" ${i===cur?'selected':''}>${dstr(e.measured_on)}</option>`).join('');
  function build(){
    setup();
    let host=box.querySelector('details.fold');
    if(!host){box.innerHTML='<details class="fold sub"><summary><h2>Analisar comparativo de avaliações</h2></summary></details>'; host=box.querySelector('details.fold')}
    // mantém o título (dentro do recolhível) e troca só o conteúdo
    host.querySelectorAll(':scope > :not(summary)').forEach(n=>n.remove());
    host.insertAdjacentHTML('beforeend',`<div class="cp-modes" role="tablist"><button class="btn${mode==='dobras'?' gold':''}" data-mode="dobras" role="tab" aria-selected="${mode==='dobras'}">Comparar dobras e circunferências</button><button class="btn${mode==='bia'?' gold':''}" data-mode="bia" role="tab" aria-selected="${mode==='bia'}">Comparar bioimpedância</button></div>
     <p class="meta" style="margin:0 0 10px">Compare até 4 avaliações lado a lado.${mode==='bia'?' Aparecem só as avaliações que têm bioimpedância.':''}</p>
     <div class="row cp-sel">${[0,1,2,3].map(n=>`<label class="f">Avaliação ${n+1}<select data-cp="${n}">${optsHtml(sel[n]??-1)}</select></label>`).join('')}
      <button class="btn" id="cpLast4">Últimas 4 completas</button><button class="btn" id="cpSpread">Primeira + 3 mais recentes</button><span class="spacer"></span><button class="btn gold" id="cpPresent">Visualizar</button></div><div id="cpOut"></div>`);
    host.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>box._setMode(b.dataset.mode));
    const sels=[...host.querySelectorAll('[data-cp]')];
    const apply=arr=>{sels.forEach((x,n)=>x.value=String(arr[n]??-1));sel=arr.slice(0,4);draw()};
    sels.forEach(x=>x.onchange=()=>{sel=sels.map(y=>+y.value).filter(v=>v>=0);draw()});
    host.querySelector('#cpLast4').onclick=()=>apply(pick4());
    host.querySelector('#cpSpread').onclick=()=>apply((()=>{const b=full.length>=2?full:list.map((_,i)=>i);return [...new Set([b.at(-1),...b.slice(0,3)])]})());
    host.querySelector('#cpPresent').onclick=present;
    draw();
  }
  box._setMode=(m,open)=>{mode=window.CMP_MODE=m; build();
    if(open){const d=box.querySelector('details.fold'); if(d) d.open=true; box.scrollIntoView({behavior:'smooth',block:'start'})}};
  build();
}
(()=>{const st=document.createElement('style');st.textContent='.cp-modes{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px}.cp-sel{align-items:flex-end;gap:12px;margin-bottom:14px;flex-wrap:wrap}.cp-sel label.f{min-width:150px}.cp-sum{font-weight:600;color:var(--bone);margin:0 0 12px}.cp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px}.cp-card{background:var(--panel);border:2px solid var(--bone);border-radius:14px;padding:14px 16px}.cp-l{font-weight:700;font-size:13px;color:var(--bone)}.cp-v{display:flex;align-items:baseline;gap:10px;margin:6px 0 8px;font-family:"Barlow Condensed",sans-serif}.cp-v span{font-size:24px;color:var(--mute)}.cp-v i{font-style:normal;color:var(--mute)}.cp-v b{font-size:38px;line-height:1;color:var(--bone)}.cp-v small{font:600 13px Manrope,sans-serif;color:var(--mute);margin-left:4px}.cp-d{display:inline-flex;height:26px;align-items:center;padding:0 10px;border-radius:999px;background:var(--panel2);font:700 13px Manrope,sans-serif;color:var(--soft)}.cp-d.good{color:var(--green)}.cp-d.bad{color:var(--red)}.cp-card{background:linear-gradient(160deg,rgba(70,201,131,.16),rgba(70,201,131,.03) 60%,var(--panel))}.cp-top{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}.cp-big{font:700 40px/1 "Barlow Condensed",sans-serif;color:var(--bone);margin-top:4px}.cp-big small{font:600 13px Manrope,sans-serif;color:var(--mute);margin-left:4px}.cp-svg{width:100%;height:auto;display:block;margin-top:8px;overflow:visible}.cp-na{color:var(--mute);font-size:13px;margin-top:10px}.cp-tb thead th{background:linear-gradient(90deg,rgba(70,201,131,.28),rgba(70,201,131,.08))}.cp-var{font-weight:700}#cpView{position:fixed;inset:0;z-index:1000;background:var(--ink);overflow:auto;padding:0 24px 60px}.cpv-bar{position:sticky;top:0;display:flex;justify-content:flex-end;gap:10px;padding:14px 0;background:var(--ink);z-index:2}.cpv-page{max-width:1000px;margin:0 auto}.cpv-h{margin:6px 0 22px;border-bottom:2px solid var(--bone);padding-bottom:14px}.cpv-brand{font:700 14px Manrope,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--gold2)}.cpv-h h1{font-size:44px;margin:4px 0 0}.cpv-h p{margin:2px 0 0;color:var(--mute)}#cpView .cp-big{font-size:52px}#cpView .cp-grid{grid-template-columns:repeat(2,1fr);gap:18px}#cpView .cmp{font-size:17px}#cpView .cmp th,#cpView .cmp td{padding:12px 16px}#cpView .cp-sum{font-size:18px}@media print{html,body{overflow:visible!important;height:auto!important}body>*:not(#cpView):not(#bbView){display:none!important}#cpView{position:static;overflow:visible;padding:0}.cpv-bar{display:none}#cpView .cp-tb{overflow:visible!important}#cpView .cmp{font-size:12.5px!important;table-layout:auto}#cpView .cmp th,#cpView .cmp td{padding:6px 7px!important}#cpView .cmp td:first-child{white-space:normal}#cpView .cpv-h h1{font-size:30px}#cpView .cp-big{font-size:34px}#cpView .cp-grid{gap:10px}#cpView .cp-card{break-inside:avoid}#cpView .cp-sum{font-size:14px}}';document.head.appendChild(st)})();
