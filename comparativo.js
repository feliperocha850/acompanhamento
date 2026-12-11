// Analisar comparativo de avaliações: escolhe duas avaliações e compara composição corporal e circunferências.
// Usa globais: sb, q, esc, fmt, CIRCS, CIRC_LEGACY (antropo.js)
async function comparativoSection(p){
  const box=document.getElementById('cmpSec'); if(!box) return;
  const list=await q(sb.from('anthropometry').select('*').eq('patient_id',p.id).order('measured_on',{ascending:false}).order('created_at',{ascending:false}));
  if(list.length<2){box.innerHTML=`<h2>Analisar comparativo de avaliações</h2><div class="empty">Precisa de pelo menos duas avaliações para comparar.</div>`;return}
  const dstr=v=>new Date(v+'T12:00').toLocaleDateString('pt-BR');
  let ia=1, ib=0; // base = anterior, atual = mais recente
  const val=(e,k)=>e[k]==null?null:+e[k];
  const circ=(e,k)=>{const c=e.circumferences||{}; if(c[k]!=null) return {v:+c[k],old:false}; const o=CIRC_LEGACY[k]; if(o&&c[o]!=null) return {v:+c[o],old:true}; return null};
  const opts=sel=>list.map((e,i)=>`<option value="${i}" ${i===sel?'selected':''}>${dstr(e.measured_on)}</option>`).join('');
  function draw(){
    const A=list[ia],B=list[ib];
    const days=Math.round((new Date(B.measured_on)-new Date(A.measured_on))/864e5);
    // métricas: [rótulo, chave, unidade, casas, "bom quando": 'down'|'up'|null]
    const M=[['Peso','weight_kg','kg',1,null],['% de gordura','body_fat_pct','%',1,'down'],['Massa de gordura','fat_mass_kg','kg',1,'down'],['Massa magra','lean_mass_kg','kg',1,'up']];
    const dchip=(a,b,u,dec,good)=>{if(a==null||b==null) return '<span class="cp-d">sem dado para comparar</span>'; const v=b-a; if(Math.abs(v)<10**-dec/2) return '<span class="cp-d">■ igual</span>';
      const cls=good?((v<0)===(good==='down')?' good':' bad'):''; return `<span class="cp-d${cls}">${v>0?'▲ +':'▼ −'}${fmt(Math.abs(v),dec)} ${u}</span>`};
    const cards=M.map(([l,k,u,dec,good])=>{const a=val(A,k),b=val(B,k);
      return `<div class="cp-card"><div class="cp-l">${l}</div><div class="cp-v"><span>${a==null?'—':fmt(a,dec)}</span><i>→</i><b>${b==null?'—':fmt(b,dec)}<small>${u}</small></b></div>${dchip(a,b,u,dec,good)}</div>`}).join('');
    const rows=CIRCS.map(([k,l])=>({l,a:circ(A,k),b:circ(B,k)})).filter(r=>r.a||r.b);
    const old=rows.some(r=>r.a?.old||r.b?.old);
    const tr=rows.map(r=>{let d='—';if(r.a&&r.b){const v=r.b.v-r.a.v;d=Math.abs(v)<0.05?'<span class="cmp-eq">igual</span>':`<b>${v>0?'▲ +':'▼ −'}${fmt(Math.abs(v),1)}</b>`}
      return `<tr><td>${esc(r.l)}</td><td class="cmp-n">${r.a?fmt(r.a.v,1)+(r.a.old?'<span class="cmp-old">*</span>':''):'—'}</td><td class="cmp-n">${r.b?fmt(r.b.v,1)+(r.b.old?'<span class="cmp-old">*</span>':''):'—'}</td><td class="cmp-n">${d}</td></tr>`}).join('');
    // resumo em frase
    const vg=(k)=>val(A,k)!=null&&val(B,k)!=null?val(B,k)-val(A,k):null, f=(v,d=1)=>fmt(Math.abs(v),d);
    const bits=[]; const w=vg('weight_kg'),g=vg('body_fat_pct'),m=vg('lean_mass_kg'),gm=vg('fat_mass_kg');
    if(w!=null) bits.push(`peso ${w<0?'caiu':'subiu'} ${f(w)} kg`); if(g!=null) bits.push(`% de gordura ${g<0?'caiu':'subiu'} ${f(g)} p.p.`); if(gm!=null) bits.push(`massa de gordura ${gm<0?'caiu':'subiu'} ${f(gm)} kg`); if(m!=null) bits.push(`massa magra ${m<0?'caiu':'subiu'} ${f(m)} kg`);
    const sum=bits.length?`Em ${days} dia${days===1?'':'s'}: ${bits.join(', ')}.`:'';
    box.querySelector('#cpOut').innerHTML=`${sum?`<p class="cp-sum">${esc(sum)}</p>`:''}
      <div class="cp-grid">${cards}</div>
      <h3 style="margin:18px 0 8px;font-size:15px">Circunferências (cm)</h3>
      ${rows.length?`<div class="box abox" style="padding:0;overflow-x:auto"><table class="cmp"><thead><tr><th>Medida</th><th class="cmp-n">${dstr(A.measured_on)}</th><th class="cmp-n">${dstr(B.measured_on)}</th><th class="cmp-n">Variação</th></tr></thead><tbody>${tr}</tbody></table></div>
      ${old?'<p class="meta" style="margin:8px 0 0">* Medida de antes, registrada sem lado (direito ou esquerdo). Mostrada nas duas linhas para comparar.</p>':''}`:'<div class="empty">Nenhuma das duas avaliações tem circunferências.</div>'}`}
  box.innerHTML=`<h2>Analisar comparativo de avaliações</h2>
   <div class="row cp-sel"><label class="f">Avaliação base<select id="cpA">${opts(ia)}</select></label><label class="f">Avaliação atual<select id="cpB">${opts(ib)}</select></label>
    <button class="btn" id="cpFirst">Primeira vs última</button><button class="btn" id="cpPrev">Última vs anterior</button></div><div id="cpOut"></div>`;
  const sA=box.querySelector('#cpA'),sB=box.querySelector('#cpB');
  const sync=()=>{ia=+sA.value;ib=+sB.value;draw()};
  sA.onchange=sB.onchange=()=>{ia=+sA.value;ib=+sB.value;draw()};
  box.querySelector('#cpFirst').onclick=()=>{ia=list.length-1;ib=0;sA.value=ia;sB.value=ib;draw()};
  box.querySelector('#cpPrev').onclick=()=>{ia=1;ib=0;sA.value=ia;sB.value=ib;draw()};
  draw();
}
(()=>{const st=document.createElement('style');st.textContent='.cp-sel{align-items:flex-end;gap:12px;margin-bottom:14px;flex-wrap:wrap}.cp-sel label.f{min-width:150px}.cp-sum{font-weight:600;color:var(--bone);margin:0 0 12px}.cp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}.cp-card{background:var(--panel);border:2px solid var(--bone);border-radius:14px;padding:14px 16px}.cp-l{font-weight:700;font-size:13px;color:var(--bone)}.cp-v{display:flex;align-items:baseline;gap:10px;margin:6px 0 8px;font-family:"Barlow Condensed",sans-serif}.cp-v span{font-size:24px;color:var(--mute)}.cp-v i{font-style:normal;color:var(--mute)}.cp-v b{font-size:38px;line-height:1;color:var(--bone)}.cp-v small{font:600 13px Manrope,sans-serif;color:var(--mute);margin-left:4px}.cp-d{display:inline-flex;height:26px;align-items:center;padding:0 10px;border-radius:999px;background:var(--panel2);font:700 13px Manrope,sans-serif;color:var(--soft)}.cp-d.good{color:var(--green)}.cp-d.bad{color:var(--red)}';document.head.appendChild(st)})();
