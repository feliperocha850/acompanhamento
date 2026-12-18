// Antropometria — circunferências, dobras cutâneas (vários protocolos), bioimpedância e evolução
// Usa globais: sb, q, esc, toast, view, patientView, fmt, R, charts, Chart, ageYears

const FOLDS=[['tr','Tríceps'],['bi','Bíceps'],['se','Subescapular'],['pe','Peitoral'],['ax','Axilar média'],['si','Suprailíaca'],['ab','Abdominal'],['cx','Coxa'],['pm','Panturrilha medial']];
const CIRCS=[['pescoco','Pescoço'],['ombro','Ombro'],['torax','Tórax'],['braco_rel_d','Braço relaxado direito'],['braco_rel_e','Braço relaxado esquerdo'],['braco_con_d','Braço contraído direito'],['braco_con_e','Braço contraído esquerdo'],['antebraco','Antebraço'],['cintura','Cintura'],['abdomen','Abdômen'],['quadril','Quadril'],['coxa_d','Coxa direita'],['coxa_e','Coxa esquerda'],['panturrilha_d','Panturrilha direita'],['panturrilha_e','Panturrilha esquerda']];
// medidas antigas (importadas) que não têm lado definido; só aparecem se existirem na avaliação
const CIRCS_OLD=[['braco_rel','Braço relaxado (registro antigo, sem lado)'],['braco_con','Braço contraído (registro antigo, sem lado)'],['coxa','Coxa (registro antigo, sem lado)'],['panturrilha','Panturrilha (registro antigo, sem lado)']];
const BIAF=[['bf_pct','% de gordura'],['massa_gorda','Massa de gordura (kg)'],['massa_magra','Massa livre de gordura (kg)'],['massa_muscular','Massa muscular esquelética (kg)'],
  ['agua_l','Água corporal (L)'],['agua_intracelular_l','Água intracelular (L)'],['agua_extracelular_l','Água extracelular (L)'],['agua_pct','Água corporal (%)'],
  ['proteina_kg','Proteína (kg)'],['minerais_kg','Minerais (kg)'],['visceral','Gordura visceral (nível)'],['idade_metabolica','Idade metabólica (anos)'],
  ['tmb','TMB do aparelho (kcal)'],['indice_apendicular','Índice apendicular (kg/m²)'],['angulo_fase','Ângulo de fase (°)']];
const SEGS=[['braco_d','Braço direito'],['braco_e','Braço esquerdo'],['tronco','Tronco'],['perna_d','Perna direita'],['perna_e','Perna esquerda']];
const siri=D=>(4.95/D-4.50)*100;
const sum=(f,ks)=>ks.reduce((a,k)=>a+f[k],0);
const lg=Math.log10;

// Cada protocolo: sites por sexo; calc → {D} (densidade, converte por Siri) ou {bf} direto
const PROTOCOLS=[
  {id:'jp7',name:'Jackson & Pollock 7 dobras',ref:'Jackson & Pollock (1978) e Jackson, Pollock & Ward (1980). Adultos 18–61 anos.',
   sites:{M:['pe','ax','tr','se','ab','si','cx'],F:['pe','ax','tr','se','ab','si','cx']},
   calc:(f,s,a)=>{const S=sum(f,['pe','ax','tr','se','ab','si','cx']);return {D:s==='M'?1.112-0.00043499*S+0.00000055*S*S-0.00028826*a:1.097-0.00046971*S+0.00000056*S*S-0.00012828*a}}},
  {id:'jp3',name:'Jackson & Pollock 3 dobras',ref:'Homens: peitoral, abdominal, coxa. Mulheres: tríceps, suprailíaca, coxa.',
   sites:{M:['pe','ab','cx'],F:['tr','si','cx']},
   calc:(f,s,a)=>{if(s==='M'){const S=sum(f,['pe','ab','cx']);return {D:1.10938-0.0008267*S+0.0000016*S*S-0.0002574*a}}
     const S=sum(f,['tr','si','cx']);return {D:1.0994921-0.0009929*S+0.0000023*S*S-0.0001392*a}}},
  {id:'dw',name:'Durnin & Womersley 4 dobras',ref:'Durnin & Womersley (1974). Bíceps, tríceps, subescapular, suprailíaca. A partir de 17 anos.',
   sites:{M:['bi','tr','se','si'],F:['bi','tr','se','si']},
   calc:(f,s,a)=>{const L=lg(sum(f,['bi','tr','se','si']));
     const t=s==='M'?[[20,1.1620,0.0630],[30,1.1631,0.0632],[40,1.1422,0.0544],[50,1.1620,0.0700],[999,1.1715,0.0779]]:[[20,1.1549,0.0678],[30,1.1599,0.0717],[40,1.1423,0.0632],[50,1.1333,0.0612],[999,1.1339,0.0645]];
     const [,c,m]=t.find(r=>a<r[0]);return {D:c-m*L}}},
  {id:'petroski',name:'Petroski 4 dobras',ref:'Petroski (1995), população brasileira, 18–66 anos. Homens: subescapular, tríceps, suprailíaca, panturrilha. Mulheres: axilar média, suprailíaca, coxa, panturrilha.',
   sites:{M:['se','tr','si','pm'],F:['ax','si','cx','pm']},
   calc:(f,s,a)=>{if(s==='M'){const S=sum(f,['se','tr','si','pm']);return {D:1.10726863-0.00081201*S+0.00000212*S*S-0.00041761*a}}
     return {D:1.19547130-0.07513507*lg(sum(f,['ax','si','cx','pm']))-0.00041072*a}}},
  {id:'guedes',name:'Guedes 3 dobras',ref:'Guedes (1985), universitários brasileiros. Homens: tríceps, suprailíaca, abdominal. Mulheres: coxa, suprailíaca, subescapular.',
   sites:{M:['tr','si','ab'],F:['cx','si','se']},
   calc:(f,s)=>s==='M'?{D:1.17136-0.06706*lg(sum(f,['tr','si','ab']))}:{D:1.16650-0.07063*lg(sum(f,['cx','si','se']))}},
  {id:'faulkner',name:'Faulkner 4 dobras',ref:'Faulkner (1968). Tríceps, subescapular, suprailíaca, abdominal. Muito usada em atletas.',
   sites:{M:['tr','se','si','ab'],F:['tr','se','si','ab']},
   calc:f=>({bf:sum(f,['tr','se','si','ab'])*0.153+5.783})},
];
const PROTO_NAME=id=>id==='bia'?'Bioimpedância':id==='manual'?'Informado manualmente':(PROTOCOLS.find(p=>p.id===id)?.name||id||'—');

// Registro só com peso (ex.: pesos importados dos relatórios semanais) não é avaliação física:
// fica fora das comparações e aparece em lista própria.
const SO_PESO=e=>!e.protocol&&e.body_fat_pct==null&&e.lean_mass_kg==null&&e.fat_mass_kg==null
  &&![e.circumferences,e.skinfolds,e.bia].some(o=>Object.values(o||{}).some(v=>v!=null&&v!==''));

// ---------- Seção na ficha ----------
async function anthroSection(p){
  const box=document.getElementById('anthroSec'); if(!box) return;
  const todos=await q(sb.from('anthropometry').select('*').eq('patient_id',p.id).order('measured_on',{ascending:false}).order('created_at',{ascending:false}));
  const list=todos.filter(e=>!SO_PESO(e)), pesos=todos.filter(SO_PESO); // list = avaliações físicas; pesos = relatório semanal
  const d=(a,b,k,dec=1,inv=false)=>{if(a?.[k]==null||b?.[k]==null)return '';const v=a[k]-b[k];if(Math.abs(v)<10**-dec/2)return '';
    return ` <span class="${(v<0)!==inv?'up':'down'}">${v>0?'+':''}${fmt(v,dec)}</span>`};
  box.innerHTML=`<h2>Antropometria</h2>
   <div class="row" style="margin-bottom:12px;gap:8px;flex-wrap:wrap"><button class="btn gold" id="nan">Nova avaliação</button><span class="spacer"></span>${list.length>1?'<button class="btn" data-cmpgo="dobras">Comparar dobras e circunferências</button>':''}${list.filter(e=>e.bia&&(e.bia.bf_pct!=null||e.bia.massa_magra!=null||e.bia.agua_l!=null)).length>1?'<button class="btn" data-cmpgo="bia">Comparar bioimpedância</button>':''}</div>
   ${todos.length>1?'<details class="fold sub"><summary><h2>Gráficos de evolução</h2></summary><div class="charts" id="anCh"></div></details>':''}
   <details class="fold sub"><summary><h2>Avaliações registradas (${list.length})</h2></summary><div class="list">${list.length?list.map((e,k)=>{const prev=list[k+1];const c=e.circumferences||{},pc=prev?.circumferences||{};
     return `<div class="item"><div><div class="name" data-an="${e.id}">${new Date(e.measured_on+'T12:00').toLocaleDateString('pt-BR')}${k===0?' <span class="pill answered">última</span>':''}</div>
     <div class="meta">${e.weight_kg!=null?`${fmt(e.weight_kg,1)} kg${d(e,prev,'weight_kg')}`:''}${e.body_fat_pct!=null?` · ${fmt(e.body_fat_pct,1)}% gordura${e.protocol==='bia'?' (bioimpedância)':e.protocol&&e.protocol!=='manual'?' (dobras)':''}`:''}${e.protocol!=='bia'&&e.bia?.bf_pct!=null?` · ${fmt(e.bia.bf_pct,1)}% gordura (bioimpedância)`:''}${e.lean_mass_kg!=null?` · massa magra ${fmt(e.lean_mass_kg,1)} kg${d(e,prev,'lean_mass_kg',1,true)}`:''}${c.cintura!=null?` · cintura ${fmt(c.cintura,1)} cm${d(c,pc,'cintura')}`:''}${e.protocol?` · ${esc(PROTO_NAME(e.protocol))}`:''}${e.protocol!=='bia'&&e.bia&&Object.keys(e.bia).length?' + Bioimpedância':''}</div></div></div>`}).join(''):'<div class="empty">Nenhuma avaliação ainda.</div>'}</div></details>
   ${pesos.length?`<details class="fold sub"><summary><h2>Pesos do relatório semanal (${pesos.length})</h2></summary><div class="list">${pesos.map((e,k)=>`<div class="item"><div><div class="name" data-an="${e.id}">${new Date(e.measured_on+'T12:00').toLocaleDateString('pt-BR')}</div><div class="meta">${fmt(e.weight_kg,1)} kg${d(e,pesos[k+1],'weight_kg')}</div></div></div>`).join('')}</div></details>`:''}
   <div id="anBia"></div><div id="anCirc"></div><div id="cmpSec"></div>`;
  const hKnown=todos.find(e=>e.height_cm!=null)?.height_cm;
  biaDetail(list,p); circCompare(list); if(typeof comparativoSection==='function') comparativoSection(p);
  nan.onclick=()=>anthroForm(p,null,{...list[0],height_cm:hKnown});
  box.querySelectorAll('[data-cmpgo]').forEach(b=>b.onclick=()=>document.getElementById('cmpSec')?._setMode?.(b.dataset.cmpgo,true));
  box.querySelectorAll('[data-an]').forEach(n=>n.onclick=()=>anthroForm(p,todos.find(e=>e.id===n.dataset.an),{height_cm:hKnown}));
  if(todos.length>1&&typeof eliteEvolution==='function'){const asc=[...todos].reverse(), T=e=>new Date(e.measured_on+'T12:00').getTime();
    const mk=(title,unit,dec,get)=>({title,unit,dec,pts:asc.map(e=>({t:T(e),y:get(e)})).filter(x=>x.y!=null&&!isNaN(x.y))});
    eliteEvolution(document.getElementById('anCh'),[mk('Peso','kg',1,e=>e.weight_kg!=null?+e.weight_kg:null),mk('% de gordura','%',1,e=>e.body_fat_pct!=null?+e.body_fat_pct:null),
      mk('Massa magra','kg',1,e=>e.lean_mass_kg!=null?+e.lean_mass_kg:null),mk('Cintura','cm',1,e=>e.circumferences?.cintura!=null?+e.circumferences.cintura:null)].filter(sp=>sp.pts.length))}
}

// ---------- Formulário ----------
function anthroForm(p,ev,last){
  const sex0=ev?.sex||last?.sex||(p.sex==='masculino'?'M':p.sex==='feminino'?'F':'');
  const on=ev?.measured_on||new Date().toISOString().slice(0,10);
  const age0=ev?.age_years??ageYears(p.birth_date,on);
  const S={on,sex:sex0,age:age0!=null?R(age0,1):'',w:ev?.weight_kg??'',h:ev?.height_cm??last?.height_cm??'',
    c:{...(ev?.circumferences||{})},f:{...(ev?.skinfolds||{})},
    bia:Object.fromEntries(Object.entries(ev?.bia||{}).filter(([,v])=>v==null||typeof v!=='object')),
    segM:{...(ev?.bia?.segmentar_magra_kg||{})},segG:{...(ev?.bia?.segmentar_gordura_kg||{})},
    protocol:ev?.protocol||null,manual:ev?.protocol==='manual'?ev.body_fat_pct:'',notes:ev?.notes||''};
  const num=v=>{const n=+String(v??'').replace(',','.');return String(v??'').trim()!==''&&isFinite(n)?n:null};

  function compute(){
    const s=S.sex,a=num(S.age),w=num(S.w),h=num(S.h);
    const f=Object.fromEntries(FOLDS.map(([k])=>[k,num(S.f[k])]));
    const rows=PROTOCOLS.map(pr=>{const need=s?pr.sites[s]:[]; const miss=need.filter(k=>f[k]==null);
      if(!s) return {pr,why:'informe o sexo'}; if(miss.length) return {pr,miss,why:'faltam: '+miss.map(k=>FOLDS.find(x=>x[0]===k)[1].toLowerCase()).join(', ')};
      if(a==null&&pr.id!=='faulkner'&&pr.id!=='guedes') return {pr,why:'informe a idade'};
      const r=pr.calc(f,s,a); const bf=r.bf??siri(r.D); return {pr,D:r.D??null,bf,sum:sum(f,need)}});
    const biaBf=num(S.bia.bf_pct), manual=num(S.manual);
    let chosen=S.protocol;
    const avail=id=>id==='bia'?biaBf!=null:id==='manual'?manual!=null:rows.some(r=>r.pr.id===id&&r.bf!=null);
    if(!chosen||!avail(chosen)) chosen=rows.find(r=>r.bf!=null)?.pr.id||(biaBf!=null?'bia':manual!=null?'manual':null);
    const bf=chosen==='bia'?biaBf:chosen==='manual'?manual:rows.find(r=>r.pr.id===chosen)?.bf??null;
    const D=rows.find(r=>r.pr.id===chosen)?.D??null;
    const fm=bf!=null&&w?w*bf/100:null, lm=fm!=null?w-fm:(num(S.bia.massa_magra));
    const c=Object.fromEntries(CIRCS.map(([k])=>[k,num(S.c[k])]));
    const bmi=w&&h?w/((h/100)**2):null, rcq=c.cintura&&c.quadril?c.cintura/c.quadril:null, rce=c.cintura&&h?c.cintura/h:null;
    return {s,a,w,h,f,rows,chosen,bf,D,fm,lm,c,bmi,rcq,rce};
  }
  const bmiLbl=b=>b<18.5?'baixo peso':b<25?'eutrofia':b<30?'sobrepeso':b<35?'obesidade grau I':b<40?'obesidade grau II':'obesidade grau III';

  function draw(){
    const r=compute();
    const inp=(grp,k,l,ph='')=>`<label class="f">${l}<input data-g="${grp}" data-k="${k}" inputmode="decimal" value="${esc(grp?S[grp][k]??'':S[k]??'')}" placeholder="${ph}"></label>`;
    const needSet=new Set(r.s?PROTOCOLS.flatMap(pr=>pr.sites[r.s]):[]);
    view().innerHTML=`<div class="apage"><span class="back" id="bk">← ${esc(p.full_name)}</span>
    <div class="row apage-top"><h1 class="apage-h">${ev?'Avaliação antropométrica':'Nova avaliação antropométrica'}</h1><span class="spacer"></span>${ev?'<button class="btn ghost danger" id="adel">Excluir</button>':''}</div>
    <h2 class="asec">Dados gerais</h2>
    <div class="box abox"><div class="grid" style="grid-template-columns:repeat(5,1fr)">
      <label class="f">Data<input type="date" data-g="" data-k="on" value="${S.on}"></label>
      <label class="f">Sexo<select data-g="" data-k="sex"><option value="">—</option><option value="F" ${S.sex==='F'?'selected':''}>Feminino</option><option value="M" ${S.sex==='M'?'selected':''}>Masculino</option></select></label>
      ${inp('','age','Idade (anos)')}${inp('','w','Peso (kg)')}${inp('','h','Altura (cm)')}</div>
     <p class="meta" style="margin:10px 0 0">${r.bmi?`IMC ${fmt(r.bmi,1)} kg/m² (${bmiLbl(r.bmi)})`:''}${r.rcq?` · RCQ ${fmt(r.rcq,2)}`:''}${r.rce?` · cintura/estatura ${fmt(r.rce,2)}${r.rce>=0.5?' <span class="risk">(≥ 0,5)</span>':''}`:''}</p></div>

    <h2 class="asec">Circunferências (cm)</h2>
    <div class="box abox"><div class="grid" style="grid-template-columns:repeat(5,1fr)">${CIRCS.map(([k,l])=>inp('c',k,l)).join('')}</div>
     ${CIRCS_OLD.some(([k])=>S.c[k]!=null&&S.c[k]!=='')?`<p class="meta" style="margin:14px 0 8px">Medidas de antes, sem lado definido. Pode mover para direito ou esquerdo e apagar daqui.</p><div class="grid" style="grid-template-columns:repeat(3,1fr)">${CIRCS_OLD.filter(([k])=>S.c[k]!=null&&S.c[k]!=='').map(([k,l])=>inp('c',k,l)).join('')}</div>`:''}</div>

    <h2 class="asec">Dobras cutâneas (mm)</h2>
    <div class="box abox"><div class="grid" style="grid-template-columns:repeat(5,1fr)">${FOLDS.map(([k,l])=>inp('f',k,l)).join('')}</div>
     <p class="meta" style="margin:10px 0 0">Preencha só as dobras do protocolo que for usar. ${r.s?'Usadas em algum protocolo para este sexo: '+FOLDS.filter(([k])=>needSet.has(k)).map(x=>x[1].toLowerCase()).join(', ')+'.':''}</p></div>

    <h2 class="asec">Bioimpedância (opcional, na mesma avaliação)</h2>
    <div class="box abox"><div class="grid" style="grid-template-columns:repeat(4,1fr)">${BIAF.map(([k,l])=>inp('bia',k,l)).join('')}</div>
     <p class="meta" style="margin:14px 0 8px">Análise segmentar (se o aparelho fizer)</p>
     <div class="grid" style="grid-template-columns:repeat(5,1fr)">${SEGS.map(([k,l])=>inp('segM',k,l+' · magra (kg)')).join('')}${SEGS.map(([k,l])=>inp('segG',k,l+' · gordura (kg)')).join('')}</div>
     ${SEGS.some(([k])=>num(S.segM[k])!=null||num(S.segG[k])!=null)?'<div class="row" style="margin-top:12px;justify-content:flex-end"><button type="button" class="btn gold" id="biaBodyForm">Ver análise de massa magra e gordura</button></div>':''}</div>

    <details class="fold" id="fxd" ${S._fx?'open':''}><summary><h2>Percentual de gordura${r.bf!=null?` · ${fmt(r.bf,1)}%`:''}</h2></summary>
    <div class="fxlist">${r.rows.map(o=>{const on=r.chosen===o.pr.id;
      return `<div class="fx${on?' open':''}"><button type="button" class="fxh" data-pr="${o.pr.id}" ${o.bf==null?'aria-disabled="true"':''}><span class="fxn">${esc(o.pr.name)}<div class="meta" style="font-weight:400">${o.bf!=null?`soma ${fmt(o.sum,1)} mm${o.D?` · densidade ${fmt(o.D,4)}`:''}`:esc(o.why)}</div></span>${o.bf!=null?`<span class="fxk">${fmt(o.bf,1)}%</span>`:'<span class="meta">—</span>'}<span class="chev">${on?'✓':''}</span></button>
       ${on?`<div class="fxb"><p class="meta" style="margin:0">${esc(o.pr.ref)}${o.D?' Conversão de densidade para % de gordura por Siri (1961).':''}</p></div>`:''}</div>`}).join('')}
     <div class="fx${r.chosen==='bia'?' open':''}"><button type="button" class="fxh" data-pr="bia"><span class="fxn">Bioimpedância<div class="meta" style="font-weight:400">${num(S.bia.bf_pct)!=null?'valor do aparelho':'preencha o % de gordura da bioimpedância'}</div></span>${num(S.bia.bf_pct)!=null?`<span class="fxk">${fmt(num(S.bia.bf_pct),1)}%</span>`:'<span class="meta">—</span>'}<span class="chev">${r.chosen==='bia'?'✓':''}</span></button></div>
     <div class="fx${r.chosen==='manual'?' open':''}"><div class="fxh" style="cursor:default"><span class="fxn">Outro método (DEXA, pesagem hidrostática…)</span><input data-g="" data-k="manual" inputmode="decimal" value="${S.manual??''}" placeholder="%" style="width:80px;padding:4px 8px"><span class="chev">${r.chosen==='manual'?'✓':''}</span></div></div>
    </div></details>
    ${r.bf!=null?`<div class="box" style="margin-top:12px"><div class="row"><div><div class="meta">Resultado (${esc(PROTO_NAME(r.chosen))})</div><div class="score" style="text-align:left;color:var(--gold2)">${fmt(r.bf,1)}<small style="font-size:16px">% de gordura</small></div></div>
      <span class="spacer"></span><div class="meta" style="text-align:right">${r.fm!=null?`Massa gorda ${fmt(r.fm,1)} kg<br>Massa magra ${fmt(r.lm,1)} kg`:''}</div></div>
      ${r.chosen!=='bia'&&num(S.bia.bf_pct)!=null?`<p class="meta" style="margin:10px 0 0">Bioimpedância desta mesma avaliação: ${fmt(num(S.bia.bf_pct),1)}% de gordura${num(S.bia.massa_magra)!=null?` · massa livre de gordura ${fmt(num(S.bia.massa_magra),1)} kg`:''}. Fica guardada junto e aparece em "Comparar bioimpedância".</p>`:''}</div>`:''}

    <label class="f" style="margin-top:16px">Observações<textarea data-g="" data-k="notes">${esc(S.notes)}</textarea></label>
    <div class="row" style="margin-top:14px;justify-content:flex-end"><button class="btn ghost" id="acan">Cancelar</button><button class="btn gold" id="asave">${ev?'Salvar alterações':'Salvar avaliação'}</button></div></div>`;
    bind();
  }

  function bind(){
    const fxd=view().querySelector('#fxd'); if(fxd) fxd.ontoggle=()=>{S._fx=fxd.open};
    bk.onclick=acan.onclick=()=>patientView(p.id);
    view().querySelectorAll('[data-k]').forEach(el=>{const g=el.dataset.g,k=el.dataset.k, tgt=g?S[g]:S;
      if(el.tagName==='SELECT'||el.type==='date') el.onchange=()=>{tgt[k]=el.value; if(k==='on'&&p.birth_date) S.age=R(ageYears(p.birth_date,el.value),1); draw()};
      else if(k==='notes') el.oninput=()=>{S.notes=el.value};
      else el.oninput=()=>{tgt[k]=el.value; if(k==='manual'&&num(el.value)!=null) S.protocol='manual'; clearTimeout(el._t); el._t=setTimeout(()=>{const pos=el.selectionStart; draw();
        const n=view().querySelector(`[data-g="${g}"][data-k="${k}"]`); if(n){n.focus(); try{n.setSelectionRange(pos,pos)}catch{}}},450)}});
    view().querySelectorAll('[data-pr]').forEach(b=>b.onclick=()=>{if(b.getAttribute('aria-disabled')){toast('Este protocolo precisa de mais dados');return} S.protocol=b.dataset.pr; draw()});
    const bbf=view().querySelector('#biaBodyForm'); if(bbf) bbf.onclick=()=>{const cl=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,num(v)]).filter(([,v])=>v!=null));
      biaBodyView(p,{measured_on:S.on,weight_kg:num(S.w),bia:{...cl(S.bia),segmentar_magra_kg:cl(S.segM),segmentar_gordura_kg:cl(S.segG)}})};
    if(window.adel) adel.onclick=async()=>{if(!confirm('Excluir esta avaliação? Não dá para desfazer.'))return; await q(sb.from('anthropometry').delete().eq('id',ev.id)); toast('Avaliação excluída'); patientView(p.id)};
    asave.onclick=async()=>{const r=compute(); asave.disabled=true;
      const clean=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,num(v)]).filter(([,v])=>v!=null));
      // mantém o que o formulário não edita (ex.: impedâncias por frequência) e grava a parte segmentar
      const biaRow=()=>{const b={...Object.fromEntries(Object.entries(ev?.bia||{}).filter(([,v])=>v!=null&&typeof v==='object')),...clean(S.bia)};
        const m=clean(S.segM),g=clean(S.segG); delete b.segmentar_magra_kg; delete b.segmentar_gordura_kg;
        if(Object.keys(m).length) b.segmentar_magra_kg=m; if(Object.keys(g).length) b.segmentar_gordura_kg=g; return b};
      const row={patient_id:p.id,measured_on:S.on,sex:r.s||null,age_years:r.a,weight_kg:r.w,height_cm:r.h,circumferences:clean(S.c),skinfolds:clean(S.f),bia:biaRow(),
        protocol:r.bf!=null?r.chosen:null,body_density:r.D!=null?R(r.D,5):null,body_fat_pct:r.bf!=null?R(r.bf,1):null,fat_mass_kg:r.fm!=null?R(r.fm,1):null,lean_mass_kg:r.lm!=null?R(r.lm,1):null,notes:S.notes||null};
      try{ if(ev) await q(sb.from('anthropometry').update(row).eq('id',ev.id)); else await q(sb.from('anthropometry').insert(row));
        toast('Avaliação salva'); patientView(p.id) }catch{asave.disabled=false}};
  }
  draw();
}

(()=>{const st=document.createElement('style');st.textContent='.abox{border:2px solid var(--bone)}.abox label.f{color:var(--bone);font-weight:600}.abox .meta{color:var(--soft)}.abox input,.abox select{color:var(--bone);border:1.5px solid #8d887c}.abox input:focus,.abox select:focus{border-color:var(--bone);outline:none}';document.head.appendChild(st)})();

// Comparação das circunferências ao longo das avaliações. Medidas antigas sem lado (braço, coxa) entram nas linhas
// direito/esquerdo marcadas com * para dar para comparar com as novas.
const CIRC_LEGACY={braco_rel_d:'braco_rel',braco_rel_e:'braco_rel',braco_con_d:'braco_con',braco_con_e:'braco_con',coxa_d:'coxa',coxa_e:'coxa',panturrilha_d:'panturrilha',panturrilha_e:'panturrilha'};
function circCompare(list){
  const host=document.getElementById('anCirc'); if(!host) return;
  const cols=list.filter(e=>e.circumferences&&Object.values(e.circumferences).some(v=>v!=null)).slice(0,10);
  if(cols.length<1){host.innerHTML='';return}
  const get=(e,k)=>{const c=e.circumferences||{}; if(c[k]!=null) return {v:+c[k],old:false}; const o=CIRC_LEGACY[k]; if(o&&c[o]!=null) return {v:+c[o],old:true}; return null};
  const rows=CIRCS.filter(([k])=>cols.some(e=>get(e,k)));
  const hasOld=cols.some(e=>rows.some(([k])=>get(e,k)?.old));
  const dstr=v=>new Date(v+'T12:00').toLocaleDateString('pt-BR');
  const cell=(e,k)=>{const x=get(e,k); return x?`<td class="cmp-n">${fmt(x.v,1)}${x.old?'<span class="cmp-old">*</span>':''}</td>`:'<td class="cmp-n cmp-na">—</td>'};
  host.innerHTML=`<details class="fold sub"><summary><h2>Comparação de medidas (cm)</h2></summary>
   <div class="box abox" style="padding:0;overflow-x:auto"><table class="cmp"><thead><tr><th>Medida</th>${cols.map(e=>`<th class="cmp-n">${dstr(e.measured_on)}</th>`).join('')}${cols.length>1?'<th class="cmp-n">Última vs anterior</th>':''}</tr></thead><tbody>
   ${rows.map(([k,l])=>{let dl='';if(cols.length>1){const a=get(cols[0],k),b=cols.slice(1).map(e=>get(e,k)).find(Boolean);if(a&&b){const v=a.v-b.v;dl=Math.abs(v)<0.05?'<span class="cmp-eq">igual</span>':`<b>${v>0?'+':'−'}${fmt(Math.abs(v),1)}</b>`}else dl='—'}
     return `<tr><td>${esc(l)}</td>${cols.map(e=>cell(e,k)).join('')}${cols.length>1?`<td class="cmp-n">${dl}</td>`:''}</tr>`}).join('')}
   </tbody></table></div>
   ${hasOld?'<p class="meta" style="margin:8px 0 0">* Medida de antes, registrada sem lado (direito ou esquerdo). Mostrada nas duas linhas para você poder comparar.</p>':''}</details>`;
}
(()=>{const st=document.createElement('style');st.textContent='.cmp{width:100%;border-collapse:collapse;font-size:14px;color:var(--bone)}.cmp th,.cmp td{padding:9px 12px;border-bottom:1px solid var(--line);text-align:left;white-space:nowrap}.cmp thead th{font-weight:700;background:var(--panel2)}.cmp .cmp-n{text-align:right}.cmp td:first-child{font-weight:600}.cmp .cmp-old{color:var(--mute);margin-left:2px}.cmp .cmp-na{color:var(--mute)}.cmp tr:last-child td{border-bottom:0}.cmp tbody tr:hover{background:var(--panel2)}.cmp .cmp-eq{color:var(--mute)}';document.head.appendChild(st)})();

// Bioimpedância complementar: detalhes da última bioimpedância (água, composição, metabólico, segmentar)
// comparados com a bioimpedância anterior, quando houver.
function biaDetail(list,pt){
  const host=document.getElementById('anBia'); if(!host) return;
  const has=e=>e.bia&&Object.keys(e.bia).some(k=>k!=='bf_pct'&&k!=='massa_gorda'&&k!=='massa_magra');
  const all=list.filter(e=>e.protocol==='bia'||has(e)).filter(e=>e.bia&&Object.keys(e.bia).length);
  if(!all.length){host.innerHTML='';return}
  const [e,prev]=all, b=e.bia, pb=prev?.bia||{};
  const n=v=>v==null||v===''||isNaN(+v)?null:+v;
  const pick=(x,ev,k)=>{switch(k){case 'peso':return n(ev?.weight_kg);case 'bf':return n(x.bf_pct)??(ev?.protocol==='bia'?n(ev.body_fat_pct):null);
    case 'mg':return n(x.massa_gorda)??(ev?.protocol==='bia'?n(ev.fat_mass_kg):null);case 'mlg':return n(x.massa_magra)??(ev?.protocol==='bia'?n(ev.lean_mass_kg):null);
    case 'rec':{const t=n(x.agua_l),ex=n(x.agua_extracelular_l);return t&&ex!=null?ex/t:null}
    case 'aguapct':{if(n(x.agua_pct)!=null)return n(x.agua_pct);const t=n(x.agua_l),w=n(ev?.weight_kg);return t&&w?t/w*100:null}
    default:return n(x[k])}};
  const dstr=v=>new Date(v+'T12:00').toLocaleDateString('pt-BR');
  // good: 1 = subir é bom, -1 = descer é bom, 0 = neutro
  const groups=[
    ['Composição',[['peso','Peso','kg',1,0],['bf','Gordura','%',1,-1],['mg','Massa de gordura','kg',1,-1],['mlg','Massa livre de gordura','kg',1,1],['massa_muscular','Massa muscular esquelética','kg',1,1],['proteina_kg','Proteína','kg',1,1],['minerais_kg','Minerais','kg',1,0]]],
    ['Água corporal',[['agua_l','Água total','L',1,0],['aguapct','Água em relação ao peso','%',1,0],['agua_intracelular_l','Água intracelular','L',1,1],['agua_extracelular_l','Água extracelular','L',1,0],['rec','Extracelular / total','',3,0]]],
    ['Metabólico',[['tmb','TMB do aparelho','kcal',0,0],['idade_metabolica','Idade metabólica','anos',0,-1],['visceral','Gordura visceral','nível',0,-1],['indice_apendicular','Índice apendicular','kg/m²',2,1],['angulo_fase','Ângulo de fase','°',1,1]]]];
  const delta=(a,c,dec,good)=>{if(a==null||c==null)return '';const v=a-c;if(Math.abs(v)<10**-dec/2)return '<span class="bia-eq">igual</span>';
    const cls=good===0?'bia-neu':(v>0)===(good>0)?'bia-up':'bia-dn';return `<span class="${cls}">${v>0?'+':'−'}${fmt(Math.abs(v),dec)}</span>`};
  const tiles=groups.map(([t,items])=>{const rows=items.map(([k,l,u,dec,g])=>({k,l,u,dec,g,v:pick(b,e,k),pv:prev?pick(pb,prev,k):null})).filter(r=>r.v!=null);
    if(!rows.length)return '';
    return `<div class="bia-card"><div class="bia-t">${t}</div>${rows.map(r=>`<div class="bia-r"><span>${esc(r.l)}</span><span class="bia-v">${fmt(r.v,r.dec)}${r.u?` <small>${r.u}</small>`:''}${prev?` ${delta(r.v,r.pv,r.dec,r.g)}`:''}</span></div>`).join('')}</div>`}).join('');
  const sm=b.segmentar_magra_kg||{}, sg=b.segmentar_gordura_kg||{}, psm=pb.segmentar_magra_kg||{}, psg=pb.segmentar_gordura_kg||{};
  const hasSeg=SEGS.some(([k])=>n(sm[k])!=null||n(sg[k])!=null);
  const asym=(d,s2)=>{const a=n(d),c=n(s2);if(a==null||c==null||!(a+c))return null;return Math.abs(a-c)/((a+c)/2)*100};
  const segTable=hasSeg?`<div class="bia-card bia-wide"><div class="bia-t">Análise segmentar</div>
    <table class="cmp"><thead><tr><th>Segmento</th><th class="cmp-n">Massa magra (kg)</th>${prev&&Object.keys(psm).length?'<th class="cmp-n">vs anterior</th>':''}<th class="cmp-n">Gordura (kg)</th>${prev&&Object.keys(psg).length?'<th class="cmp-n">vs anterior</th>':''}</tr></thead><tbody>
    ${SEGS.map(([k,l])=>`<tr><td>${l}</td><td class="cmp-n">${n(sm[k])!=null?fmt(+sm[k],1):'—'}</td>${prev&&Object.keys(psm).length?`<td class="cmp-n">${delta(n(sm[k]),n(psm[k]),1,1)||'—'}</td>`:''}<td class="cmp-n">${n(sg[k])!=null?fmt(+sg[k],1):'—'}</td>${prev&&Object.keys(psg).length?`<td class="cmp-n">${delta(n(sg[k]),n(psg[k]),1,-1)||'—'}</td>`:''}</tr>`).join('')}
    </tbody></table>
    ${(()=>{const ab=asym(sm.braco_d,sm.braco_e),ap=asym(sm.perna_d,sm.perna_e);const t=[];
      if(ab!=null)t.push(`braços ${fmt(ab,1)}%`);if(ap!=null)t.push(`pernas ${fmt(ap,1)}%`);
      return t.length?`<p class="meta" style="margin:10px 12px 4px">Diferença de massa magra entre direito e esquerdo: ${t.join(' · ')}.</p>`:''})()}</div>`:'';
  const imp=b.impedancias_ohm&&typeof b.impedancias_ohm==='object'?b.impedancias_ohm:null;
  const fq=imp?Object.keys(imp).sort((x,y)=>parseFloat(x)-parseFloat(y)):[];
  const impTable=imp&&fq.length?`<details class="bia-card bia-wide bia-imp"><summary class="bia-t">Impedâncias Z (Ω)</summary>
    <table class="cmp"><thead><tr><th>Frequência</th><th class="cmp-n">Braço D</th><th class="cmp-n">Braço E</th><th class="cmp-n">Tronco</th><th class="cmp-n">Perna D</th><th class="cmp-n">Perna E</th></tr></thead><tbody>
    ${fq.map(f=>`<tr><td>${esc(f.replace('khz',' kHz'))}</td>${['bd','be','tr','pd','pe'].map(k=>`<td class="cmp-n">${imp[f]?.[k]??'—'}</td>`).join('')}</tr>`).join('')}</tbody></table></details>`:'';
  host.innerHTML=`<details class="fold sub"><summary><h2>Bioimpedância complementar</h2></summary>
   <div class="row" style="margin:-4px 0 10px;gap:10px;flex-wrap:wrap"><p class="meta" style="margin:0">Avaliação de ${dstr(e.measured_on)}${prev?` comparada com a de ${dstr(prev.measured_on)}`:''}.</p><span class="spacer"></span>${hasSeg?'<button class="btn gold" id="biaBodyBtn">Ver análise de massa magra e gordura</button>':''}</div>
   <div class="bia-grid">${tiles}${segTable}${impTable}</div></details>`;
  const bb=host.querySelector('#biaBodyBtn'); if(bb) bb.onclick=()=>biaBodyView(pt,e,all.slice(1).find(x=>x.bia?.segmentar_magra_kg||x.bia?.segmentar_gordura_kg));
}
(()=>{const st=document.createElement('style');st.textContent='.bia-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.bia-card{border:2px solid var(--bone);border-radius:14px;padding:14px 16px;background:var(--ink)}.bia-wide{grid-column:1/-1;padding:14px 4px 8px}.bia-wide .bia-t{padding:0 12px}.bia-t{font:italic 700 20px/1.1 "Barlow Condensed",sans-serif;color:var(--gold2);margin-bottom:8px;letter-spacing:.02em}.bia-r{display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid var(--line);font-size:14px}.bia-r:last-child{border-bottom:0}.bia-r>span:first-child{color:var(--soft)}.bia-v{font-weight:700;white-space:nowrap}.bia-v small{font-weight:500;color:var(--mute)}.bia-up{color:var(--green);font-weight:700;font-size:12px}.bia-dn{color:var(--red);font-weight:700;font-size:12px}.bia-neu{color:var(--mute);font-weight:700;font-size:12px}.bia-eq{color:var(--mute);font-size:12px}.bia-imp summary{cursor:pointer;list-style:none}.bia-imp summary::after{content:" ▾";font-size:14px;color:var(--mute)}.bia-imp[open] summary::after{content:" ▴"}@media(max-width:900px){.bia-grid{grid-template-columns:1fr}}';document.head.appendChild(st)})();

// Tela "Análise de massa magra e gordura": duas silhuetas com os valores por segmento (kg e % do peso)
function biaBodySVG(seg,tot,kind,w,pseg){
  const n=v=>v==null||v===''||isNaN(+v)?null:+v;
  const col=kind==='magra'?'70,201,131':'232,150,72';
  const max=Math.max(...['braco_d','braco_e','tronco','perna_d','perna_e'].map(k=>n(seg[k])||0))||1;
  // intensidade da cor proporcional ao segmento (tronco e pernas pesam mais)
  const fill=k=>{const v=n(seg[k]);return v==null?'rgba(150,150,150,.18)':`rgba(${col},${(.22+.6*Math.sqrt(v/max)).toFixed(2)})`};
  const pct=v=>w&&v!=null?fmt(v/w*100,1)+'%':'';
  const dl=k=>{const a=n(seg[k]),b=pseg?n(pseg[k]):null;if(a==null||b==null)return '';const v=a-b;if(Math.abs(v)<.05)return '<tspan class="bb-eq"> =</tspan>';
    const good=kind==='magra'?v>0:v<0;return `<tspan class="${good?'bb-up':'bb-dn'}"> ${v>0?'+':'−'}${fmt(Math.abs(v),1)}</tspan>`};
  const lab=(k,name,x,y,anchor)=>{const v=n(seg[k]);return `<text x="${x}" y="${y}" text-anchor="${anchor}" class="bb-name">${name}</text>
    <text x="${x}" y="${y+19}" text-anchor="${anchor}" class="bb-kg">${v!=null?fmt(v,1)+' kg':'—'}${dl(k)}</text>
    <text x="${x}" y="${y+36}" text-anchor="${anchor}" class="bb-pc">${pct(v)}</text>`};
  const ln=(x1,y1,x2,y2)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="bb-ln"/>`;
  // silhueta desenhada com formas simples (lado direito do paciente à esquerda da tela, como no laudo)
  const armR='M150,96 C132,99 124,112 122,132 L114,214 C112,234 108,256 106,276 C104,288 116,291 119,280 L132,214 L141,150 Z';
  const legR='M156,282 L200,282 L198,388 L194,488 C194,500 188,506 178,506 L168,506 C160,505 160,497 162,488 L158,388 Z';
  const body=`<g>
    <circle cx="210" cy="50" r="27" fill="rgba(150,150,150,.28)"/>
    <rect x="199" y="74" width="22" height="18" rx="6" fill="rgba(150,150,150,.28)"/>
    <path d="${armR}" fill="${fill('braco_d')}"/><path d="${armR}" transform="translate(420,0) scale(-1,1)" fill="${fill('braco_e')}"/>
    <path d="M152,94 Q210,82 268,94 L276,150 Q268,206 262,248 L266,284 L154,284 L158,248 Q152,206 144,150 Z" fill="${fill('tronco')}"/>
    <path d="${legR}" fill="${fill('perna_d')}"/><path d="${legR}" transform="translate(420,0) scale(-1,1)" fill="${fill('perna_e')}"/>
    <text x="210" y="160" text-anchor="middle" class="bb-tot">${tot!=null?fmt(tot,1)+' kg':''}</text>
    <text x="210" y="182" text-anchor="middle" class="bb-totp">${pct(tot)}</text></g>`;
  return `<svg viewBox="0 0 420 520" class="bb-svg" role="img" aria-label="Análise de ${kind==='magra'?'massa magra':'gordura'} por segmento">
    ${body}
    ${ln(80,128,128,150)}${ln(340,128,292,150)}${ln(80,262,190,262)}${ln(80,410,172,380)}${ln(340,410,248,380)}
    ${lab('braco_d','Braço',10,96,'start')}${lab('braco_e','Braço',410,96,'end')}${lab('tronco','Tronco',10,232,'start')}
    ${lab('perna_d','Perna',10,404,'start')}${lab('perna_e','Perna',410,404,'end')}
    <text x="10" y="40" class="bb-side">Direito</text><text x="410" y="40" text-anchor="end" class="bb-side">Esquerdo</text></svg>`;
}
function biaBodyView(p,e,prev){
  const b=e.bia||{}, n=v=>v==null||v===''||isNaN(+v)?null:+v, w=n(e.weight_kg);
  const lean=n(b.massa_magra)??(e.protocol==='bia'?n(e.lean_mass_kg):null), fat=n(b.massa_gorda)??(e.protocol==='bia'?n(e.fat_mass_kg):null);
  const pb=prev?.bia||{}, dstr=v=>new Date(v+'T12:00').toLocaleDateString('pt-BR');
  const asym=(a,c)=>{a=n(a);c=n(c);return a==null||c==null||!(a+c)?null:Math.abs(a-c)/((a+c)/2)*100};
  const sm=b.segmentar_magra_kg||{}, sg=b.segmentar_gordura_kg||{};
  const ab=asym(sm.braco_d,sm.braco_e), ap=asym(sm.perna_d,sm.perna_e);
  const ov=document.createElement('div'); ov.id='bbView'; ov.setAttribute('role','dialog'); ov.setAttribute('aria-label','Análise de massa magra e gordura');
  ov.innerHTML=`<div class="cpv-bar"><button class="btn" id="bbPrint">Imprimir ou salvar em PDF</button><button class="btn gold" id="bbClose">Fechar</button></div>
   <div class="bb-page"><div class="cpv-h"><div class="cpv-brand">Método ELITE</div><h1>${esc(p?.full_name||'')}</h1>
    <p>Bioimpedância de ${dstr(e.measured_on)}${w?` · ${fmt(w,1)} kg`:''}${prev?` · diferenças em relação a ${dstr(prev.measured_on)}`:''}</p></div>
    <div class="bb-grid">
     <section class="bb-card"><h2 class="bb-h">Análise de massa magra</h2>${biaBodySVG(sm,lean,'magra',w,prev?pb.segmentar_magra_kg:null)}</section>
     <section class="bb-card"><h2 class="bb-h bb-hf">Análise de gordura</h2>${biaBodySVG(sg,fat,'gordura',w,prev?pb.segmentar_gordura_kg:null)}</section>
    </div>
    <p class="bb-note">Percentuais calculados sobre o peso corporal.${ab!=null||ap!=null?` Diferença de massa magra entre direito e esquerdo: ${[ab!=null?`braços ${fmt(ab,1)}%`:'',ap!=null?`pernas ${fmt(ap,1)}%`:''].filter(Boolean).join(' · ')}.`:''}${prev?' Em verde, mudança favorável; em vermelho, desfavorável.':''}</p></div>`;
  document.body.appendChild(ov); document.body.style.overflow='hidden';
  const close=()=>{ov.remove();document.body.style.overflow='';document.removeEventListener('keydown',key)};
  const key=ev=>{if(ev.key==='Escape') close()};
  document.addEventListener('keydown',key);
  ov.querySelector('#bbClose').onclick=close; ov.querySelector('#bbPrint').onclick=()=>window.print(); ov.querySelector('#bbClose').focus();
}
(()=>{const st=document.createElement('style');st.textContent='#bbView{position:fixed;inset:0;z-index:1000;background:var(--ink);overflow:auto;padding:0 24px 60px}#bbView .cpv-bar{position:sticky;top:0;display:flex;justify-content:flex-end;gap:10px;padding:14px 0;background:var(--ink);z-index:2}#bbView .cpv-h{margin:6px 0 22px;border-bottom:2px solid var(--bone);padding-bottom:14px}#bbView .cpv-brand{font:700 14px Manrope,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--gold2)}#bbView .cpv-h h1{font-size:40px;margin:4px 0 0}#bbView .cpv-h p{margin:2px 0 0;color:var(--mute)}.bb-page{max-width:1040px;margin:0 auto}.bb-grid{display:grid;grid-template-columns:1fr 1fr;gap:18px}.bb-card{border:2px solid var(--bone);border-radius:16px;padding:16px 18px 8px;background:linear-gradient(160deg,rgba(70,201,131,.10),var(--ink) 55%)}.bb-card:nth-child(2){background:linear-gradient(160deg,rgba(232,150,72,.12),var(--ink) 55%)}.bb-h{font:italic 700 28px/1.1 "Barlow Condensed",sans-serif;color:var(--gold2);margin:0 0 4px;text-align:center}.bb-hf{color:#b96a1f}.bb-svg{width:100%;height:auto;display:block}.bb-svg text{font-family:Manrope,sans-serif}.bb-side{font-size:15px;font-weight:700;fill:var(--mute)}.bb-name{font-size:15px;font-weight:700;fill:var(--bone)}.bb-kg{font-size:16px;font-weight:700;fill:var(--bone)}.bb-pc{font-size:14px;fill:var(--mute)}.bb-tot{font:700 26px "Barlow Condensed",sans-serif;fill:var(--bone)}.bb-totp{font-size:15px;font-weight:700;fill:var(--soft)}.bb-ln{stroke:var(--mute);stroke-width:1.4;stroke-dasharray:5 4}.bb-up{fill:var(--green);font-size:13px}.bb-dn{fill:var(--red);font-size:13px}.bb-eq{fill:var(--mute);font-size:13px}.bb-note{color:var(--soft);margin:14px 2px 0}@media(max-width:820px){.bb-grid{grid-template-columns:1fr}}@media print{body>*:not(#bbView):not(#cpView){display:none!important}#bbView{position:static;overflow:visible;padding:0}#bbView .cpv-bar{display:none}.bb-card{break-inside:avoid}}';document.head.appendChild(st)})();
