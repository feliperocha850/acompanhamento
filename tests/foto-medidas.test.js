const test=require('node:test'), assert=require('node:assert');
const M=require('../foto-medidas.js');
const perto=(a,b,t=0.01)=>assert.ok(Math.abs(a-b)<=t,`${a} != ${b}`);

test('perímetro de um círculo',()=>perto(M.perimetroElipse(30,30),94.25));
test('largura central ignora braço separado',()=>assert.strictEqual(M.larguraCentral([0,1,1,0,1,1,1,0,1],5),3));
test('centro fora do corpo dá zero',()=>assert.strictEqual(M.larguraCentral([0,1,0],0),0));
test('erro médio e correção',()=>{perto(M.erroMedio([80,90],[82,87]),2.5); perto(M.offset([80,90],[82,93]),2.5)});

// boneco: 100x200 px, corpo de y=10 a y=189 (180 px = 180 cm, 1 px = 1 cm)
function boneco(larg,w=100,h=200,y0=10,y1=189){const data=new Float32Array(w*h);
  for(let y=y0;y<=y1;y++){const l=larg(y); for(let x=50-Math.floor(l/2);x<50-Math.floor(l/2)+l;x++) data[y*w+x]=1} return {data,width:w,height:h}}
const pts={ombroY:40,quadrilY:100,centroX:50};
test('estima cintura, abdômen e quadril',()=>{
  const r=M.estimar({mascaraFrente:boneco(y=>y===75?24:30),mascaraLado:boneco(y=>y===110?26:20),pontosFrente:pts,pontosLado:pts,alturaCm:180});
  assert.strictEqual(r.cintura.largura,24); assert.strictEqual(r.cintura.profundidade,20);
  assert.strictEqual(r.abdomen.largura,30); assert.strictEqual(r.quadril.profundidade,26);
  perto(r.cintura.cm,M.perimetroElipse(24,20),0.05)});
test('corpo cortado na borda não gera número',()=>{
  assert.throws(()=>M.estimar({mascaraFrente:boneco(()=>30,100,200,0,189),mascaraLado:boneco(()=>20),pontosFrente:pts,pontosLado:pts,alturaCm:180}),/corpo inteiro/)});
test('sem altura não calcula',()=>assert.throws(()=>M.estimar({mascaraFrente:boneco(()=>30),mascaraLado:boneco(()=>20),pontosFrente:pts,pontosLado:pts,alturaCm:0}),/altura/i));

const linha=(grupo,p,est,fita,sexo='M',dia='2026-12-20')=>({grupo,patient_id:p,taken_on:dia,sexo,est:{cintura:est},fita:fita==null?{}:{cintura:fita}});
test('validação nunca entra na correção',()=>{
  const r=M.relatorio([linha('calibracao','a',80,82),linha('validacao','b',90,120)]);
  perto(r.offsets.M.cintura,2); perto(r.validacao.cintura.erro,28); assert.strictEqual(r.validacao.cintura.n,1)});
test('repetição compara sessões da mesma pessoa no mesmo dia',()=>{
  const r=M.relatorio([linha('repeticao','a',80,null),linha('repeticao','a',81.2,null),linha('repeticao','b',70,null)]);
  perto(r.repeticao.cintura.dif,1.2); assert.strictEqual(r.repeticao.cintura.n,1)});
test('grupo vazio não vira zero',()=>{const r=M.relatorio([]); assert.strictEqual(r.validacao.cintura,undefined); assert.strictEqual(r.repeticao.cintura,undefined)});
test('correção é por sexo',()=>{const r=M.relatorio([linha('calibracao','a',80,82,'M'),linha('validacao','b',70,70,'F')]);
  perto(M.corrigir(70,'F','cintura',r.offsets),70); perto(M.corrigir(70,'M','cintura',r.offsets),72)});
test('linha marcada na foto vale para frente e lado',()=>{
  const r=M.estimar({mascaraFrente:boneco(y=>y===88?22:30),mascaraLado:boneco(y=>y===88?18:20),pontosFrente:pts,pontosLado:pts,alturaCm:180,niveis:{abdomen:0.8}});
  assert.strictEqual(r.abdomen.yFrente,88); assert.strictEqual(r.abdomen.yLado,88);
  assert.strictEqual(r.abdomen.largura,22); assert.strictEqual(r.abdomen.profundidade,18); assert.strictEqual(r.abdomen.f,0.8)});
