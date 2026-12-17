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
// desenha a foto, o contorno detectado e as linhas medidas, para conferir no olho
function fmDesenhar(cv,{img,mascara:m},linhas){
  cv.width=m.width; cv.height=m.height; const c=cv.getContext('2d'); c.drawImage(img,0,0,m.width,m.height);
  const d=c.getImageData(0,0,m.width,m.height);
  for(let i=0;i<m.data.length;i++) if(m.data[i]>0.5){d.data[i*4+1]=Math.min(255,d.data[i*4+1]+60)}
  c.putImageData(d,0,0); c.strokeStyle='#ff2d55'; c.lineWidth=Math.max(2,m.width/250); c.fillStyle='#fff'; c.font=`bold ${Math.round(m.width/28)}px sans-serif`;
  for(const [y,nome] of linhas){const r=Math.round(y), linha=m.data.subarray(r*m.width,(r+1)*m.width);
    const xs=[]; for(let x=0;x<linha.length;x++) if(linha[x]>0.5) xs.push(x); if(!xs.length) continue;
    c.beginPath(); c.moveTo(xs[0],r); c.lineTo(xs[xs.length-1],r); c.stroke(); c.fillText(nome,xs[xs.length-1]+4,r+4)}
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
   ${!prontas.length?'<p class="meta">Envie fotos de frente e de lado direito em "Avaliação por fotos".</p>':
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
      const r=FotoMedidas.estimar({mascaraFrente:fr.mascara,mascaraLado:la.mascara,pontosFrente:fr.pontos,pontosLado:la.pontos,alturaCm:+altura});
      const fita=ant.find(a=>a.measured_on===s.taken_on&&a.circumferences&&Object.keys(a.circumferences).length)?.circumferences||{};
      const t=porSessao[s.id];
      saida.innerHTML=`<table style="margin-top:12px"><thead><tr><th>Medida</th><th>Pela foto</th><th>Fita (${ftDate(s.taken_on)})</th><th>Diferença</th></tr></thead><tbody>
        ${FotoMedidas.SITIOS.map(k=>`<tr><td>${FM_NOMES[k]}</td><td>${fmN(r[k].cm)} cm</td><td>${fita[k]!=null?fmN(fita[k])+' cm':'—'}</td><td>${fita[k]!=null?fmN(r[k].cm-fita[k])+' cm':'—'}</td></tr>`).join('')}</tbody></table>
        ${Object.keys(fita).length?'':'<p class="meta">Sem fita registrada na mesma data das fotos.</p>'}
        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,260px));gap:8px;margin-top:10px"><canvas id="fmF" style="width:100%"></canvas><canvas id="fmL" style="width:100%"></canvas></div>
        <div class="row" style="gap:10px;flex-wrap:wrap;margin-top:12px;align-items:flex-end">
          <label class="meta">Grupo<br><select id="fmG">${Object.entries(FM_GRUPOS).map(([k,l])=>`<option value="${k}" ${t?.grupo===k?'selected':''}>${l}</option>`).join('')}</select></label>
          <label class="meta">Consentimento assinado em<br><input type="date" id="fmD" value="${esc(t?.consentimento_em||consent)}"></label>
          <button class="btn gold" id="fmSv">${t?'Atualizar no teste':'Incluir no teste'}</button>${t?'<button class="btn" id="fmRm">Retirar do teste</button>':''}</div>`;
      fmDesenhar(saida.querySelector('#fmF'),fr,FotoMedidas.SITIOS.map(k=>[r[k].yFrente,FM_NOMES[k]]));
      fmDesenhar(saida.querySelector('#fmL'),la,FotoMedidas.SITIOS.map(k=>[r[k].yLado,FM_NOMES[k]]));
      saida.querySelector('#fmSv').onclick=async()=>{const data=saida.querySelector('#fmD').value;
        if(!data){toast('Preencha a data do consentimento assinado.');return}
        await q(sb.from('photo_estimates').upsert({session_id:s.id,grupo:saida.querySelector('#fmG').value,consentimento_em:data,
          medidas:Object.fromEntries(FotoMedidas.SITIOS.map(k=>[k,r[k].cm]))}));
        toast('Incluído no teste.'); fotoMedSection(p)};
      const rm=saida.querySelector('#fmRm'); if(rm) rm.onclick=async()=>{await q(sb.from('photo_estimates').delete().eq('session_id',s.id)); toast('Retirado do teste.'); fotoMedSection(p)};
    }catch(err){saida.innerHTML=`<p class="meta" style="margin-top:10px">${esc(err.message||String(err))}</p>`}
    b.disabled=false; sel.disabled=false; b.textContent='Calcular'};
  }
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
