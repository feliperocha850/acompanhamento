// Teste de avaliação por fotos — cálculo puro (sem tela nem banco). Usado no painel e nos testes (node --test).
(function(){
const SITIOS=['cintura','abdomen','quadril'];
// Ramanujan, com largura (frente) e profundidade (lado) como eixos da elipse
function perimetroElipse(larg,prof){const a=larg/2,b=prof/2;return Math.PI*(3*(a+b)-Math.sqrt((3*a+b)*(a+3*b)))}
// trecho contínuo do corpo que contém o centro (deixa de fora braço afastado do tronco)
function larguraCentral(linha,xc){const c=Math.round(xc);if(!(linha[c]>0.5))return 0;let i=c,f=c;
  while(i>0&&linha[i-1]>0.5)i--; while(f<linha.length-1&&linha[f+1]>0.5)f++; return f-i+1}
function limites(m){let topo=-1,base=-1;for(let y=0;y<m.height;y++){let n=0;for(let x=0;x<m.width;x++)if(m.data[y*m.width+x]>0.5)n++;
  if(n>=2){if(topo<0)topo=y;base=y}} return {topo,base}}
function preparar(m,alturaCm){const {topo,base}=limites(m);
  if(topo<0) throw new Error('Não encontrei a pessoa na foto. Refaça a foto.');
  if(topo<=1||base>=m.height-2) throw new Error('A foto precisa mostrar o corpo inteiro, com folga acima da cabeça e abaixo dos pés.');
  return (base-topo+1)/alturaCm} // pixels por cm
function largura(m,y,xc){const r=Math.min(m.height-1,Math.max(0,Math.round(y)));return larguraCentral(m.data.subarray(r*m.width,(r+1)*m.width),xc)}
// percorre uma faixa do trecho ombro→quadril e devolve a linha escolhida
function varrer(m,p,de,ate,melhor){const t=p.quadrilY-p.ombroY;let res=null;
  for(let y=Math.round(p.ombroY+de*t);y<=Math.round(p.ombroY+ate*t);y++){const w=largura(m,y,p.centroX); if(w>0&&(!res||melhor(w,res.w))) res={y,w,f:(y-p.ombroY)/t}}
  if(!res) throw new Error('Não consegui medir o tronco. Refaça a foto.'); return res}
const naFracao=(m,p,f)=>{const y=Math.round(p.ombroY+f*(p.quadrilY-p.ombroY));const w=largura(m,y,p.centroX);
  if(!w) throw new Error('Não consegui medir o tronco. Refaça a foto.'); return {y,w,f}};

// niveis (opcional): altura de cada linha marcada pelo nutricionista, como fração ombro → quadril
function estimar({mascaraFrente:mf,mascaraLado:ml,pontosFrente:pf,pontosLado:pl,alturaCm,niveis:marcados}){
  if(!(alturaCm>50&&alturaCm<250)) throw new Error('Informe a altura na antropometria antes de calcular.');
  const ef=preparar(mf,alturaCm), el=preparar(ml,alturaCm);
  // sugestão inicial; cintura e abdômen precisam ser conferidos na foto (costela e umbigo não são detectados).
  // quadril: maior projeção do glúteo na foto de lado
  const cf=varrer(mf,pf,0.45,0.85,(a,b)=>a<b), ab=naFracao(mf,pf,0.85), ql=varrer(ml,pl,0.95,1.35,(a,b)=>a>b);
  const niveis={cintura:[cf,naFracao(ml,pl,cf.f)],abdomen:[ab,naFracao(ml,pl,0.85)],quadril:[naFracao(mf,pf,ql.f),ql]};
  const out={};
  for(const s of SITIOS){const m=marcados?.[s];const [a,b]=m!=null?[naFracao(mf,pf,m),naFracao(ml,pl,m)]:niveis[s];
    const f=m??(s==='quadril'?b.f:a.f);const lc=a.w/ef,pc=b.w/el;
    out[s]={largura:lc,profundidade:pc,cm:Math.round(perimetroElipse(lc,pc)*10)/10,yFrente:a.y,yLado:b.y,f}}
  return out}

const media=v=>v.reduce((a,b)=>a+b,0)/v.length;
const erroMedio=(est,fita)=>media(est.map((v,i)=>Math.abs(v-fita[i])));
const offset=(est,fita)=>media(est.map((v,i)=>fita[i]-v));
const corrigir=(cm,sexo,sitio,offsets)=>cm+(offsets?.[sexo]?.[sitio]||0);

// linhas: [{grupo, patient_id, taken_on, sexo, est:{cintura..}, fita:{cintura..}}]
function relatorio(linhas){
  const offsets={}, validacao={}, repeticao={};
  const com=(g,s)=>linhas.filter(l=>l.grupo===g&&l.est[s]!=null&&l.fita[s]!=null);
  for(const s of SITIOS){
    for(const sx of ['F','M']){const c=com('calibracao',s).filter(l=>l.sexo===sx); if(c.length) (offsets[sx]??={})[s]=offset(c.map(l=>+l.est[s]),c.map(l=>+l.fita[s]))}
    const v=com('validacao',s);
    if(v.length) validacao[s]={n:v.length,erro:erroMedio(v.map(l=>corrigir(+l.est[s],l.sexo,s,offsets)),v.map(l=>+l.fita[s]))};
    const g={}; for(const l of linhas) if(l.grupo==='repeticao'&&l.est[s]!=null) (g[l.patient_id+'|'+l.taken_on]??=[]).push(+l.est[s]);
    const difs=Object.values(g).filter(x=>x.length>1).map(x=>Math.max(...x)-Math.min(...x));
    if(difs.length) repeticao[s]={n:difs.length,dif:Math.max(...difs)};
  }
  return {offsets,validacao,repeticao}}

const api={SITIOS,perimetroElipse,larguraCentral,limites,estimar,erroMedio,offset,corrigir,relatorio};
if(typeof module!=='undefined') module.exports=api; else window.FotoMedidas=api;
})();
