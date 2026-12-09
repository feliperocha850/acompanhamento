// Pedido de exames — compartilhado entre painel e área do paciente
const EXAM_GROUPS=[
  ['Hemograma e ferro',['Hemograma completo','Ferritina','Ferro sérico','Transferrina','Índice de saturação da transferrina']],
  ['Glicose e insulina',['Glicemia de jejum','Hemoglobina glicada (HbA1c)','Insulina de jejum','Índice HOMA-IR']],
  ['Perfil lipídico',['Colesterol total','HDL colesterol','LDL colesterol','VLDL colesterol','Triglicerídeos','Lipoproteína (a)','Apolipoproteína B']],
  ['Fígado',['TGO (AST)','TGP (ALT)','Gama GT','Fosfatase alcalina','Bilirrubinas total e frações']],
  ['Rins e eletrólitos',['Ureia','Creatinina','Ácido úrico','Sódio','Potássio','Magnésio','Cálcio total','Cálcio iônico','Fósforo']],
  ['Proteínas',['Proteínas totais e frações','Albumina']],
  ['Tireoide',['TSH','T4 livre','T3 livre','Anti-TPO']],
  ['Vitaminas e minerais',['Vitamina D (25-hidroxivitamina D)','Vitamina B12','Ácido fólico','Zinco','Vitamina A','Vitamina E','Selênio','Homocisteína']],
  ['Inflamação',['PCR ultrassensível','VHS']],
  ['Hormônios',['Testosterona total','Testosterona livre','SHBG','Estradiol','Progesterona','LH','FSH','Prolactina','Cortisol (manhã)','DHEA-S','IGF-1']],
  ['Muscular',['CPK (creatinoquinase)']],
  ['Urina e fezes',['Urina tipo 1 (EAS)','Parasitológico de fezes']],
];
const EXAM_PACKS={
  'Check-up básico':['Hemograma completo','Glicemia de jejum','Hemoglobina glicada (HbA1c)','Colesterol total','HDL colesterol','LDL colesterol','Triglicerídeos','TGO (AST)','TGP (ALT)','Creatinina','Ureia','TSH','Vitamina D (25-hidroxivitamina D)','Vitamina B12','Ferritina','PCR ultrassensível'],
  'Resistência à insulina':['Glicemia de jejum','Insulina de jejum','Índice HOMA-IR','Hemoglobina glicada (HbA1c)','Triglicerídeos','HDL colesterol'],
  'Hormonal masculino':['Testosterona total','Testosterona livre','SHBG','Estradiol','LH','FSH','Prolactina'],
  'Atleta':['Hemograma completo','Ferritina','CPK (creatinoquinase)','Creatinina','Ureia','Vitamina D (25-hidroxivitamina D)','Magnésio','Cortisol (manhã)','Testosterona total'],
};
const exEsc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function examDocHtml(r,patientName,prof){
  const d=new Date(r.requested_on+'T12:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'long',year:'numeric'});
  const name=prof?.name||'Felipe Rocha';
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Pedido de exames · ${exEsc(patientName)}</title>
<style>@page{size:A4;margin:22mm 20mm}*{box-sizing:border-box}body{font:12pt/1.5 Georgia,'Times New Roman',serif;color:#1b1a17;margin:0}
header{border-bottom:1.5px solid #8a6d2f;padding-bottom:10px;margin-bottom:26px}header b{font-size:17pt;letter-spacing:.02em}header div{font-size:10.5pt;color:#555}
h1{font-size:15pt;margin:0 0 18px;font-weight:normal;letter-spacing:.04em}p{margin:4px 0}.lbl{color:#555;font-size:10.5pt}
ol{margin:10px 0 0 0;padding-left:22px;columns:2;column-gap:28px}li{break-inside:avoid;padding:2px 0}
.box{margin-top:18px}.sign{margin-top:70px;text-align:center}.sign .line{width:280px;border-top:1px solid #333;margin:0 auto 6px}
.bar{position:fixed;top:0;left:0;right:0;background:#111;color:#eee;font:14px sans-serif;padding:10px;text-align:center}.bar button{font:inherit;margin-left:10px;padding:6px 14px;border-radius:8px;border:0;cursor:pointer}
@media print{.bar{display:none}}@media screen{body{max-width:780px;margin:70px auto 40px;padding:0 24px}}</style></head><body>
<div class="bar">Use "Imprimir" e escolha "Salvar como PDF" para guardar o arquivo.<button onclick="print()">Imprimir</button></div>
<header><b>${exEsc(name)}</b><div>Nutricionista${prof?.crn?` · CRN ${exEsc(prof.crn)}`:''}${prof?.phone?` · ${exEsc(prof.phone)}`:''}</div></header>
<h1>SOLICITAÇÃO DE EXAMES</h1>
<p><span class="lbl">Paciente:</span> ${exEsc(patientName)}</p>
<div class="box"><span class="lbl">Solicito:</span><ol>${r.exams.map(e=>`<li>${exEsc(e)}</li>`).join('')}</ol></div>
${r.indication?`<div class="box"><span class="lbl">Indicação clínica:</span><p>${exEsc(r.indication)}</p></div>`:''}
${r.notes?`<div class="box"><span class="lbl">Orientações:</span><p style="white-space:pre-line">${exEsc(r.notes)}</p></div>`:''}
<p class="box">${exEsc(prof?.city?prof.city+', ':'')}${d}.</p>
<div class="sign"><div class="line"></div>${exEsc(name)}<br><span class="lbl">Nutricionista${prof?.crn?` · CRN ${exEsc(prof.crn)}`:''}</span></div>
</body></html>`;
}
function openExamDoc(r,patientName,prof,win){
  const w=win||window.open('','_blank'); if(!w){alert('Permita janelas pop-up para abrir o pedido.');return}
  w.document.open(); w.document.write(examDocHtml(r,patientName,prof)); w.document.close();
}

// ===== Resultados de exames: marcadores, faixas de referência e cartões =====
// [grupo, nome, unidade, min masc, max masc, min fem, max fem] — faixas gerais de laboratório, editáveis a cada lançamento
const EXAM_MARKERS=[
  ['Hemograma','Hemácias','milhões/mm³',4.5,5.5,4,5],['Hemograma','Hemoglobina','g/dL',13,17,12,16],['Hemograma','Hematócrito','%',40,50,36,46],
  ['Hemograma','Leucócitos','mil/mm³',4,10,4,10],['Hemograma','Plaquetas','mil/mm³',150,450,150,450],
  ['Ferro','Ferritina','ng/mL',30,400,15,150],['Ferro','Ferro sérico','µg/dL',65,175,50,170],['Ferro','Saturação da transferrina','%',20,50,20,50],
  ['Metabolismo','Glicemia de jejum','mg/dL',70,99,70,99],['Metabolismo','Hemoglobina glicada (HbA1c)','%',4,5.6,4,5.6],['Metabolismo','Insulina basal','µUI/mL',2,10,2,10],['Metabolismo','HOMA-IR','',0,2.5,0,2.5],
  ['Lipídeos','Colesterol total','mg/dL',0,190,0,190],['Lipídeos','HDL colesterol','mg/dL',40,null,50,null],['Lipídeos','LDL colesterol','mg/dL',0,130,0,130],['Lipídeos','VLDL colesterol','mg/dL',0,30,0,30],['Lipídeos','Triglicerídeos','mg/dL',0,150,0,150],
  ['Fígado','TGO (AST)','U/L',0,40,0,32],['Fígado','TGP (ALT)','U/L',0,41,0,33],['Fígado','Gama GT','U/L',10,71,6,42],['Fígado','Fosfatase alcalina','U/L',40,129,35,104],
  ['Rins e eletrólitos','Ureia','mg/dL',15,45,15,45],['Rins e eletrólitos','Creatinina','mg/dL',0.7,1.3,0.5,1.1],['Rins e eletrólitos','Ácido úrico','mg/dL',3.4,7,2.4,5.7],
  ['Rins e eletrólitos','Sódio','mEq/L',135,145,135,145],['Rins e eletrólitos','Potássio','mEq/L',3.5,5.1,3.5,5.1],['Rins e eletrólitos','Magnésio','mg/dL',1.6,2.6,1.6,2.6],['Rins e eletrólitos','Cálcio total','mg/dL',8.6,10.2,8.6,10.2],['Rins e eletrólitos','Fósforo','mg/dL',2.5,4.5,2.5,4.5],
  ['Tireoide','TSH','µUI/mL',0.4,4.5,0.4,4.5],['Tireoide','T4 livre','ng/dL',0.8,1.8,0.8,1.8],['Tireoide','T3 livre','pg/mL',2.3,4.2,2.3,4.2],
  ['Vitaminas e minerais','Vitamina D (25-OH)','ng/mL',30,100,30,100],['Vitaminas e minerais','Vitamina B12','pg/mL',200,900,200,900],['Vitaminas e minerais','Ácido fólico','ng/mL',4,17,4,17],['Vitaminas e minerais','Zinco','µg/dL',70,120,70,120],['Vitaminas e minerais','Homocisteína','µmol/L',5,15,5,15],
  ['Inflamação','PCR ultrassensível','mg/L',0,3,0,3],['Inflamação','VHS','mm/h',0,15,0,20],
  ['Hormônios','Testosterona total','ng/dL',249,836,8,60],['Hormônios','Cortisol (manhã)','µg/dL',6.2,19.4,6.2,19.4],['Hormônios','Prolactina','ng/mL',4,15,4,25],['Hormônios','SHBG','nmol/L',18,54,18,144],
  ['Muscular','CPK','U/L',39,308,26,192],
];
const EXAM_MGROUPS=[...new Set(EXAM_MARKERS.map(m=>m[0]))];
function examStatus(r){const v=+r.value,lo=r.ref_min==null?null:+r.ref_min,hi=r.ref_max==null?null:+r.ref_max;
  if(lo==null&&hi==null) return 'sem'; if(lo!=null&&v<lo) return 'abaixo'; if(hi!=null&&v>hi) return 'acima'; return 'dentro'}
function examNum(n){return n==null?'':(+n).toLocaleString('pt-BR',{maximumFractionDigits:2})}
function examBar(r){const v=+r.value,lo=r.ref_min==null?null:+r.ref_min,hi=r.ref_max==null?null:+r.ref_max; if(lo==null&&hi==null) return '';
  let a,b,sa,sb; if(lo!=null&&hi!=null){const s=(hi-lo)||1;a=lo-s*.6;b=hi+s*.6;sa=lo;sb=hi}else if(hi!=null){a=0;b=hi*1.6;sa=0;sb=hi}else{a=lo*.4;b=lo*1.8;sa=lo;sb=b}
  const pc=x=>Math.max(0,Math.min(100,(x-a)/((b-a)||1)*100));
  return `<div class="exbar"><i style="left:${pc(sa)}%;width:${pc(sb)-pc(sa)}%"></i><b style="left:${pc(v)}%"></b></div>
   <div class="exrng"><span>${lo==null?'':examNum(lo)}</span><span>${hi==null?'':examNum(hi)}</span></div>`}
function examCardHtml(r,prev){const st=examStatus(r),lbl={dentro:'DENTRO',acima:'ACIMA',abaixo:'ABAIXO',sem:''}[st];
  const d=prev?(+r.value-+prev.value):null;
  return `<div class="excard ex-${st}"><div class="exh"><span class="exn">${exEsc(r.marker)}</span>${lbl?`<span class="exbd">${lbl}</span>`:''}</div>
   ${r.grp?`<div class="exg">${exEsc(r.grp)}</div>`:''}
   <div class="exv">${examNum(r.value)}<small>${exEsc(r.unit||'')}</small></div>${examBar(r)}
   ${d!=null&&d!==0?`<div class="exprev">Anterior: ${examNum(prev.value)} (${d>0?'+':''}${examNum(d)})</div>`:''}</div>`}
function examGridHtml(rows,all){ // rows: resultados de uma coleta; all: todos, para achar o valor anterior
  return `<div class="exgrid">${rows.map(r=>{const prev=(all||[]).filter(x=>x.marker===r.marker&&x.collected_on<r.collected_on).sort((a,b)=>b.collected_on.localeCompare(a.collected_on))[0];return examCardHtml(r,prev)}).join('')}</div>`}
(()=>{const s=document.createElement('style');s.textContent=`
.exgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:12px}
@media(min-width:760px){.exgrid{grid-template-columns:repeat(auto-fill,minmax(210px,1fr))}}
.excard{border:1px solid var(--line);border-radius:16px;padding:14px;background:var(--panel);position:relative;overflow:hidden;min-width:0}
.excard.ex-acima,.excard.ex-abaixo{border-top:4px solid #f08a1c}.excard.ex-abaixo{border-top-color:#e0483e}
.exh{display:flex;flex-direction:column;align-items:flex-start;gap:6px}.exn{font-weight:700;font-size:15px;line-height:1.2;color:var(--bone)}
.exbd{font-size:11px;font-weight:800;letter-spacing:.03em;padding:3px 9px;border-radius:99px;background:rgba(47,158,95,.18);color:#2f9e5f}
.ex-acima .exbd{background:rgba(240,138,28,.2);color:#d9760a}.ex-abaixo .exbd{background:rgba(224,72,62,.18);color:#e0483e}
.exg{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--mute);margin-top:8px}
.exv{font-size:30px;font-weight:800;line-height:1.1;margin-top:8px;color:var(--bone);font-family:'Barlow Condensed',sans-serif;letter-spacing:.01em}.exv small{font-size:13px;font-weight:500;color:var(--mute);margin-left:5px;font-family:inherit}
.exbar{position:relative;height:6px;border-radius:9px;background:var(--line);margin:16px 6px 6px}.exbar i{position:absolute;top:0;bottom:0;border-radius:9px;background:rgba(110,170,230,.55)}
.exbar b{position:absolute;top:50%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:#2f9e5f;border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.15)}
.ex-acima .exbar b{background:#f08a1c}.ex-abaixo .exbar b{background:#e0483e}.ex-sem .exbar b{background:#999}
.exrng{display:flex;justify-content:space-between;font-size:12px;color:var(--mute);margin-top:6px}.exprev{font-size:12px;color:var(--mute);margin-top:8px}
`;document.head.appendChild(s)})();
