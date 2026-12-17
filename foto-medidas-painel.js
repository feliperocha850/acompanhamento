// Teste de medidas por fotos — painel (ficha do paciente). Experimental: não aparece para o paciente.
// As fotos são processadas no navegador. Usa sb, q, toast, esc, ftDate, FotoMedidas.
const FM_CDN='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const FM_MODELO='https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task';
const FM_NOMES={cintura:'Cintura',abdomen:'Abdômen',quadril:'Quadril'};
const FM_GRUPOS={repeticao:'Repetição',calibracao:'Calibração',validacao:'Validação'};
const FM_METAS={erro:3,dif:1.5};
let fmDetector=null;
const fmN=v=>v==null?'—':(+v).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1});

async function fmCarregar(){
  fmDetector??=(async()=>{const v=await import(FM_CDN+'/vision_bundle.mjs');
    const files=await v.FilesetResolver.forVisionTasks(FM_CDN+'/wasm');
    return v.PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:FM_MODELO},runningMode:'IMAGE',numPoses:1,outputSegmentationMasks:true})})();
  try{return await fmDetector}catch(e){fmDetector=null; throw new Error('Não consegui carregar o leitor de fotos. Confira a internet e tente de novo.')}
}
async function fmLer(path,nome){
  const {data,error}=await sb.storage.from('fotos').download(path); if(error) throw error;
  const img=await createImageBitmap(data), det=await fmCarregar(), r=det.detect(img);
  try{const p=r.landmarks?.[0], m=r.segmentationMasks?.[0];
    if(!p||!m) throw new Error(`Não encontrei a pessoa na foto ${nome}.`);
    const dentro=i=>p[i].x>=0&&p[i].x<=1&&p[i].y>=0&&p[i].y<=1;
    if(!dentro(0)||!(dentro(27)||dentro(28))) throw new Error(`A foto ${nome} precisa mostrar a cabeça e os pés.`);
    const mascara={data:Float32Array.from(m.getAsFloat32Array()),width:m.width,height:m.height};
    const Y=i=>p[i].y*m.height, X=i=>p[i].x*m.width;
    const pontos={ombroY:(Y(11)+Y(12))/2,quadrilY:(Y(23)+Y(24))/2,centroX:(X(11)+X(12)+X(23)+X(24))/4};
    return {img,mascara,pontos}
  }finally{r.close?.()}
}
// desenha a foto e o contorno uma vez; devolve a função que redesenha as linhas (só o trecho que entra na conta)
function fmDesenhar(cv,{img,mascara:m,pontos}){
  cv.width=m.width; cv.height=m.height; const c=cv.getContext('2d'); c.drawImage(img,0,0,m.width,m.height);
  const d=c.getImageData(0,0,m.width,m.height);
  for(let i=0;i<m.data.length;i++) if(m.data[i]>0.5){d.data[i*4+1]=Math.min(255,d.data[i*4+1]+60)}
  return linhas=>{ c.putImageData(d,0,0); c.strokeStyle='#ff2d55'; c.lineWidth=Math.max(2,m.width/300); c.fillStyle='#fff'; c.font=`bold ${Math.round(m.width/28)}px sans-serif`;
    for(const [y,nome] of linhas){const r=Math.round(y), linha=m.data.subarray(r*m.width,(r+1)*m.width), x0=Math.round(pontos.centroX);
      if(!(linha[x0]>0.5)) continue; let i=x0,f=x0; while(i>0&&linha[i-1]>0.5)i--; while(f<m.width-1&&linha[f+1]>0.5)f++;
      c.beginPath(); c.moveTo(i,r); c.lineTo(f,r); c.stroke(); c.fillText(nome,f+4,r+4)}}
}
// arrastar (mouse ou dedo): pega a linha mais próxima e move nas duas fotos
function fmArrastar(cv,foto,ladoY,niveis,mover){
  let ativo=null; const t=foto.pontos.quadrilY-foto.pontos.ombroY;
  const y=e=>{const r=cv.getBoundingClientRect();return (e.clientY-r.top)*cv.height/r.height};
  cv.style.touchAction='none'; cv.style.cursor='ns-resize';
  cv.onpointerdown=e=>{const py=y(e);ativo=FotoMedidas.SITIOS.reduce((a,b)=>Math.abs(ladoY(b)-py)<Math.abs(ladoY(a)-py)?b:a);
    if(Math.abs(ladoY(ativo)-py)>cv.height*0.05){ativo=null;return} cv.setPointerCapture(e.pointerId)};
  cv.onpointermove=e=>{if(ativo) mover(ativo,(y(e)-foto.pontos.ombroY)/t)};
  cv.onpointerup=cv.onpointercancel=()=>{ativo=null};
}

// envio das duas fotos e da fita direto nesta seção (grava nas mesmas tabelas das fotos e da antropometria)
function fmFormulario(altura,sexo,aberto){
  const hoje=new Date().toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'});
  const campo=(id,l,extra='')=>`<label class="meta">${l}<br><input id="${id}" inputmode="decimal" style="width:110px" ${extra}></label>`;
  return `<details ${aberto?'open':''} style="margin-bottom:12px"><summary style="cursor:pointer;font-weight:700">Nova medição (fotos e fita)</summary>
    <div class="row" style="gap:10px;flex-wrap:wrap;margin-top:10px;align-items:flex-end">
      <label class="meta">Foto de frente<br><input type="file" accept="image/*" id="fmFf"></label>
      <label class="meta">Foto do lado direito<br><input type="file" accept="image/*" id="fmFl"></label></div>
    <div class="row" style="gap:10px;flex-wrap:wrap;margin-top:10px;align-items:flex-end">
      <label class="meta">Data<br><input type="date" id="fmData" value="${hoje}"></label>
      <label class="meta">Sexo<br><select id="fmSexo"><option value="">—</option><option value="F" ${sexo==='F'?'selected':''}>Feminino</option><option value="M" ${sexo==='M'?'selected':''}>Masculino</option></select></label>
      ${campo('fmAlt','Altura (cm)',`value="${altura??''}"`)}${campo('fmPeso','Peso (kg)')}
      ${FotoMedidas.SITIOS.map(k=>campo('fm_'+k,FM_NOMES[k]+' na fita (cm)')).join('')}
      <button class="btn gold" id="fmEnviar">Salvar medição</button></div></details>`;
}
async function fmEnviar(p,box,botao){
  const v=id=>box.querySelector('#'+id), num=id=>{const t=v(id).value.replace(',','.').trim(); return t&&isFinite(+t)?+t:null};
  const fotos=[['frente',v('fmFf').files[0]],['lado',v('fmFl').files[0]]], data=v('fmData').value, sexo=v('fmSexo').value, alt=num('fmAlt'), peso=num('fmPeso');
  if(fotos.some(f=>!f[1])){toast('Escolha a foto de frente e a de lado.');return}
  if(!data||!sexo||!(alt>50&&alt<250)){toast('Preencha data, sexo e altura em centímetros.');return}
  const fita=Object.fromEntries(FotoMedidas.SITIOS.map(k=>[k,num('fm_'+k)]).filter(x=>x[1]!=null));
  botao.disabled=true; botao.textContent='Salvando…'; const enviados=[]; let sessao=null;
  try{const uid=(await sb.auth.getUser()).data.user.id;
    for(const [pose,arq] of fotos){const blob=await fpShrink(arq), path=`${uid}/${p.id}/${crypto.randomUUID()}.jpg`;
      const {error}=await sb.storage.from('fotos').upload(path,blob,{contentType:'image/jpeg'}); if(error) throw error; enviados.push({pose,path})}
    sessao=await q(sb.from('photo_sessions').insert({patient_id:p.id,taken_on:data,source:'coach',weight_kg:peso,seen_at:new Date().toISOString()}).select('id').single());
    await q(sb.from('photos').insert(enviados.map(f=>({session_id:sessao.id,...f}))));
    // se já existe antropometria nesse dia, completa sem apagar o que estava lá
    const [ja]=await q(sb.from('anthropometry').select('id,circumferences').eq('patient_id',p.id).eq('measured_on',data).order('created_at',{ascending:false}).limit(1));
    const linha={sex:sexo,height_cm:alt,circumferences:{...(ja?.circumferences||{}),...fita},...(peso!=null?{weight_kg:peso}:{})};
    await q(ja?sb.from('anthropometry').update(linha).eq('id',ja.id):sb.from('anthropometry').insert({patient_id:p.id,measured_on:data,...linha}));
    toast('Medição salva. Toque em Calcular.'); fotoMedSection(p); photoSection(p); anthroSection(p);
  }catch(err){
    if(sessao) await sb.from('photo_sessions').delete().eq('id',sessao.id);
    if(enviados.length) await sb.storage.from('fotos').remove(enviados.map(f=>f.path));
    toast('Não foi possível salvar: '+(err.message||err)); botao.disabled=false; botao.textContent='Salvar medição'}
}

async function fotoMedSection(p){
  const box=document.getElementById('fotoMedSec'); if(!box) return;
  const [ses,ant,testes]=await Promise.all([
    q(sb.from('photo_sessions').select('id,taken_on,photos(pose,path)').eq('patient_id',p.id).order('taken_on',{ascending:false}).limit(30)),
    q(sb.from('anthropometry').select('measured_on,sex,height_cm,circumferences').eq('patient_id',p.id).order('measured_on',{ascending:false})),
    q(sb.from('photo_estimates').select('session_id,grupo,consentimento_em,medidas,photo_sessions!inner(patient_id)').eq('photo_sessions.patient_id',p.id))]);
  const prontas=ses.map(s=>({...s,f:Object.fromEntries(s.photos.map(x=>[x.pose,x.path]))})).filter(s=>s.f.frente&&s.f.lado);
  const altura=ant.find(a=>a.height_cm!=null)?.height_cm, porSessao=Object.fromEntries(testes.map(t=>[t.session_id,t]));
  const consent=testes[0]?.consentimento_em||'';
  box.innerHTML=`<h2>Medidas por fotos (teste)</h2>
   <div class="box"><p class="meta" style="margin:0 0 10px">Experimental e só seu. Usa as fotos de frente e de lado direito. Os números ainda não servem para o paciente.</p>
   ${fmFormulario(altura,ant.find(a=>a.sex)?.sex||(p.sex==='masculino'?'M':p.sex==='feminino'?'F':''),!prontas.length)}
   ${!prontas.length?'':
     !altura?'<p class="meta">Informe a altura numa avaliação antropométrica para calcular.</p>':
     `<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><select id="fmS">${prontas.map(s=>`<option value="${s.id}">${ftDate(s.taken_on)}${porSessao[s.id]?' · no teste ('+FM_GRUPOS[porSessao[s.id].grupo]+')':''}</option>`).join('')}</select>
      <button class="btn gold" id="fmC">Calcular</button></div>`}
   <div id="fmR"></div>
   <div class="row" style="margin-top:12px"><button class="btn" id="fmRel">Ver resultado do teste (todos os pacientes)</button></div><div id="fmRelBox"></div></div>`;
  const sel=box.querySelector('#fmS'), saida=box.querySelector('#fmR');
  if(sel){ sel.onchange=()=>{saida.innerHTML=''};
  box.querySelector('#fmC').onclick=async e=>{
    const b=e.currentTarget, s=prontas.find(x=>x.id===sel.value); b.disabled=true; sel.disabled=true; b.textContent='Calculando…'; saida.innerHTML='';
    try{
      const fr=await fmLer(s.f.frente,'de frente'), la=await fmLer(s.f.lado,'de lado');
      const t=porSessao[s.id];
      const calc=niveis=>FotoMedidas.estimar({mascaraFrente:fr.mascara,mascaraLado:la.mascara,pontosFrente:fr.pontos,pontosLado:la.pontos,alturaCm:+altura,niveis});
      let r=calc(t?.medidas?.niveis);
      const niveis=Object.fromEntries(FotoMedidas.SITIOS.map(k=>[k,r[k].f]));
      const fita=ant.find(a=>a.measured_on===s.taken_on&&a.circumferences&&Object.keys(a.circumferences).length)?.circumferences||{};
      saida.innerHTML=`<p class="meta" style="margin:12px 0 0">Arraste cada linha até o ponto onde a fita passa: <b>cintura</b> logo abaixo da última costela, <b>abdômen</b> na altura do umbigo, <b>quadril</b> na maior projeção do glúteo (foto de lado). Depois confirme.</p>
        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,420px));gap:8px;margin-top:10px"><canvas id="fmF" style="width:100%"></canvas><canvas id="fmL" style="width:100%"></canvas></div>
        <div class="row" style="margin-top:10px"><button class="btn gold" id="fmOk">Confirmar marcações</button></div>
        <div id="fmT"></div>`;
      const cvF=saida.querySelector('#fmF'), cvL=saida.querySelector('#fmL'), tab=saida.querySelector('#fmT');
      const dF=fmDesenhar(cvF,fr), dL=fmDesenhar(cvL,la);
      const desenhar=()=>{dF(FotoMedidas.SITIOS.map(k=>[r[k].yFrente,FM_NOMES[k]])); dL(FotoMedidas.SITIOS.map(k=>[r[k].yLado,FM_NOMES[k]]))};
      const mover=(k,f)=>{try{r=calc({...niveis,[k]:f}); niveis[k]=f}catch{return} desenhar(); tab.innerHTML=''};
      fmArrastar(cvF,fr,k=>r[k].yFrente,niveis,mover); fmArrastar(cvL,la,k=>r[k].yLado,niveis,mover); desenhar();
      // a comparação com a fita só aparece depois de confirmar, para a marcação não ser guiada pelo número
      saida.querySelector('#fmOk').onclick=()=>{
      tab.innerHTML=`<table style="margin-top:12px"><thead><tr><th>Medida</th><th>Pela foto</th><th>Fita (${ftDate(s.taken_on)})</th><th>Diferença</th></tr></thead><tbody>
        ${FotoMedidas.SITIOS.map(k=>`<tr><td>${FM_NOMES[k]}</td><td>${fmN(r[k].cm)} cm</td><td>${fita[k]!=null?fmN(fita[k])+' cm':'—'}</td><td>${fita[k]!=null?fmN(r[k].cm-fita[k])+' cm':'—'}</td></tr>`).join('')}</tbody></table>
        ${Object.keys(fita).length?'':'<p class="meta">Sem fita registrada na mesma data das fotos.</p>'}
        <div class="row" style="gap:10px;flex-wrap:wrap;margin-top:12px;align-items:flex-end">
          <label class="meta">Grupo<br><select id="fmG">${Object.entries(FM_GRUPOS).map(([k,l])=>`<option value="${k}" ${t?.grupo===k?'selected':''}>${l}</option>`).join('')}</select></label>
          <label class="meta">Consentimento assinado em<br><input type="date" id="fmD" value="${esc(t?.consentimento_em||consent)}"></label>
          <button class="btn gold" id="fmSv">${t?'Atualizar no teste':'Incluir no teste'}</button>${t?'<button class="btn" id="fmRm">Retirar do teste</button>':''}</div>`;
      saida.querySelector('#fmSv').onclick=async()=>{const data=saida.querySelector('#fmD').value;
        if(!data){toast('Preencha a data do consentimento assinado.');return}
        await q(sb.from('photo_estimates').upsert({session_id:s.id,grupo:saida.querySelector('#fmG').value,consentimento_em:data,
          medidas:{...Object.fromEntries(FotoMedidas.SITIOS.map(k=>[k,r[k].cm])),niveis}}));
        toast('Incluído no teste.'); fotoMedSection(p)};
      const rm=saida.querySelector('#fmRm'); if(rm) rm.onclick=async()=>{await q(sb.from('photo_estimates').delete().eq('session_id',s.id)); toast('Retirado do teste.'); fotoMedSection(p)};
      };
    }catch(err){saida.innerHTML=`<p class="meta" style="margin-top:10px">${esc(err.message||String(err))}</p>`}
    b.disabled=false; sel.disabled=false; b.textContent='Calcular'};
  }
  box.querySelector('#fmEnviar').onclick=e=>fmEnviar(p,box,e.currentTarget);
  box.querySelector('#fmRel').onclick=()=>fmRelatorio(box.querySelector('#fmRelBox'));
}

async function fmRelatorio(host){
  const [testes,ant]=await Promise.all([
    q(sb.from('photo_estimates').select('grupo,medidas,photo_sessions(patient_id,taken_on)')),
    q(sb.from('anthropometry').select('patient_id,measured_on,sex,circumferences').order('created_at',{ascending:false}))]);
  const linhas=testes.map(t=>{const {patient_id,taken_on}=t.photo_sessions, doP=ant.filter(a=>a.patient_id===patient_id);
    const dia=doP.find(a=>a.measured_on===taken_on&&a.circumferences&&Object.keys(a.circumferences).length);
    return {grupo:t.grupo,patient_id,taken_on,sexo:doP.find(a=>a.sex)?.sex,est:t.medidas,fita:dia?.circumferences||{}}});
  const r=FotoMedidas.relatorio(linhas);
  const cel=(x,campo,meta)=>x?`${fmN(x[campo])} cm (n=${x.n}) ${x[campo]<=meta?'✓':'✗'}`:'sem dados';
  host.innerHTML=`<table style="margin-top:12px"><thead><tr><th>Medida</th><th>Repetição: maior diferença (meta ${fmN(FM_METAS.dif)})</th><th>Validação: erro médio (meta ${fmN(FM_METAS.erro)})</th><th>Correção F / M</th></tr></thead><tbody>
    ${FotoMedidas.SITIOS.map(k=>`<tr><td>${FM_NOMES[k]}</td><td>${cel(r.repeticao[k],'dif',FM_METAS.dif)}</td><td>${cel(r.validacao[k],'erro',FM_METAS.erro)}</td><td>${fmN(r.offsets.F?.[k])} / ${fmN(r.offsets.M?.[k])}</td></tr>`).join('')}</tbody></table>
    <p class="meta">A correção é calculada só com o grupo de calibração. O grupo de validação não entra nela.</p>`;
}
