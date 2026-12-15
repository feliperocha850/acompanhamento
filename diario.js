// Diário alimentar e hidratação — área do paciente (usa sb, token, esc, D do paciente.html)
const fnDiario=body=>sb.functions.invoke('diario',{body:{token,...body}}).then(r=>{if(r.error) throw r.error; return r.data});
const L=ml=>`${(ml/1000).toLocaleString('pt-BR',{maximumFractionDigits:2})} L`;
const spDay=d=>new Date(d).toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'});
function dayLabel(k){const t=spDay(Date.now()), y=spDay(Date.now()-864e5);
  return k===t?'Hoje':k===y?'Ontem':new Date(k+'T12:00').toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'2-digit'})}
async function shrink(file,max=1280){
  try{return await shrink0(file,max)}catch(e){
    if(window.createImageBitmap){const bm=await createImageBitmap(file); const s=Math.min(1,max/Math.max(bm.width,bm.height)),c=document.createElement('canvas');c.width=Math.round(bm.width*s);c.height=Math.round(bm.height*s);
      c.getContext('2d').drawImage(bm,0,0,c.width,c.height); return await new Promise((ok,bad)=>c.toBlob(b=>b?ok(b):bad(new Error('imagem')),'image/jpeg',0.82))}
    throw e}}
function shrink0(file,max=1280){return new Promise((ok,bad)=>{const img=new Image(),u=URL.createObjectURL(file);
  img.onload=()=>{const s=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?ok(b):bad(new Error('imagem')),'image/jpeg',0.82)};
  img.onerror=()=>{URL.revokeObjectURL(u);bad(new Error('Não consegui ler esta imagem.'))};img.src=u})}

let DI=null, diPhoto=null;
async function diaryMount(){
  const box=document.getElementById('diaryBox'); if(!box) return;
  try{
    const {data,error}=await sb.rpc('patient_diary_list',{p_token:token,p_days:7}); if(error) throw error;
    DI=data; const paths=DI.entries.map(e=>e.photo_path).filter(Boolean);
    DI.urls=paths.length?(await fnDiario({action:'sign',paths})).urls:{};
  }catch(e){box.innerHTML='<p class="empty">Não consegui carregar o diário. Verifique sua internet e tente de novo.</p>';return}
  diaryDraw();
}
function diaryDraw(){
  const box=document.getElementById('diaryBox'); if(!box) return;
  if(document.getElementById('dmeal')) keep();
  const goal=DI.water_goal_ml, today=DI.water_today, pct=goal?Math.min(100,today/goal*100):0;
  const meals=(D.plan?.meals||[]).map(m=>m.name);
  const now=new Date(), hh=`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
  const byDay={}; for(const e of DI.entries)(byDay[spDay(e.eaten_at)] ||= []).push(e);
  const days=[...new Set(Object.keys(byDay).concat(Object.keys(DI.water_days)))].sort().reverse();
  box.innerHTML=`
  <section class="card dcard dwater"><div class="dw-top"><div><span class="dw-k">Água hoje</span><div class="dw-v">${L(today)}<small>${goal?`de ${L(goal)}`:''}</small></div></div>${goal?`<div class="dw-p">${Math.round(pct)}%</div>`:''}</div>
    ${goal?`<div class="wbar" role="progressbar" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100" aria-label="Meta de água"><i style="width:${pct}%"></i></div>`:''}
    <div class="otabs">${[200,300,500].map(m=>`<button class="ot" data-ml="${m}">+ ${m} ml</button>`).join('')}<button class="ot" data-ml="0" ${today?'':'disabled'}>Desfazer</button></div>
    ${goal&&today>=goal?'<p class="obs">Meta de água do dia batida.</p>':''}</section>
  <section class="card dcard"><b>Registrar refeição</b>
    <div class="drow"><label class="dl">Refeição<select id="dmeal">${meals.map(m=>`<option>${esc(m)}</option>`).join('')}<option>Outra</option></select></label>
      <label class="dl" style="flex:0 0 110px">Horário<input type="time" id="dtime" value="${hh}"></label></div>
    <label class="dl">O que você comeu?<textarea id="ddesc" rows="3" placeholder="Ex.: arroz, feijão, frango grelhado e salada"></textarea></label>
    <div id="dprev"></div>
    <div class="otabs"><label class="ot" style="cursor:pointer">${diPhoto?'Trocar foto':'Adicionar foto'}<input type="file" id="dfile" accept="image/*" hidden></label>${diPhoto?'<button class="ot" id="dphx">Tirar foto</button>':''}</div>
    <p class="err" id="derr" role="alert"></p>
    <button class="dbtn" id="dsave">Salvar no diário</button></section>
  ${days.length?days.map(k=>{const es=byDay[k]||[], w=DI.water_days[k]||0;
    return `<section class="dday-p"><div class="dd-h"><h2>${esc(dayLabel(k))}</h2><span class="dd-w">${w?`água ${L(w)}`:''}</span></div>
      ${es.length?es.map(e=>`<div class="dent">${e.photo_path&&DI.urls[e.photo_path]?`<div class="de-ph"><img src="${esc(DI.urls[e.photo_path])}" alt="Foto da refeição" loading="lazy"></div>`:''}
        <div class="de-b"><div class="de-t"><b>${esc(e.meal||'Refeição')}</b><span>${new Date(e.eaten_at).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit',timeZone:'America/Sao_Paulo'})}</span></div>
        ${e.description?`<p class="de-d">${esc(e.description)}</p>`:''}
        ${e.coach_liked?'<div class="de-like"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 3.6 4.5 6.8 4.5c2 0 3.6 1.1 5.2 3 1.6-1.9 3.2-3 5.2-3 3.2 0 5.2 3.1 4 6.6-1.7 4.8-9.2 9.4-9.2 9.4z"/></svg>Felipe curtiu</div>':''}
        ${e.coach_note?`<div class="coach"><b>Felipe:</b> ${esc(e.coach_note)}</div>`:''}
        ${e.can_delete?`<button class="dlink" data-del="${e.id}">Apagar</button>`:''}</div></div>`).join(''):'<p class="obs" style="margin-top:12px">Nenhuma refeição registrada.</p>'}</section>`}).join('')
    :'<p class="empty">Registre suas refeições para o Felipe acompanhar como está o seu dia a dia.</p>'}`;
  if(diPhoto) dprev.innerHTML=`<img src="${diPhoto.url}" alt="Prévia da foto" class="dthumb">`;
  box.querySelectorAll('[data-ml]').forEach(b=>b.onclick=async()=>{b.disabled=true;
    const {data,error}=await sb.rpc('patient_water_add',{p_token:token,p_ml:+b.dataset.ml});
    if(!error){const k=spDay(Date.now()); DI.water_today=data; DI.water_days[k]=data;} diaryDraw()});
  dfile.onchange=async()=>{const f=dfile.files[0]; if(!f) return;
    try{const blob=await shrink(f); if(diPhoto) URL.revokeObjectURL(diPhoto.url); diPhoto={blob,url:URL.createObjectURL(blob)}; diaryDraw()}catch(e){derr.textContent=e.message}};
  const phx=document.getElementById('dphx'); if(phx) phx.onclick=()=>{URL.revokeObjectURL(diPhoto.url);diPhoto=null;diaryDraw()};
  dsave.onclick=diarySave; restore();
  box.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{if(!confirm('Apagar este registro do diário?'))return;
    const {data,error}=await sb.rpc('patient_diary_delete',{p_token:token,p_id:b.dataset.del}); if(error){alert(error.message.replace(/^.*?: /,''));return}
    if(data) fnDiario({action:'remove',path:data}).catch(()=>{}); diaryMount()});
}
let diForm={}; const keep=()=>{diForm={meal:dmeal.value,time:dtime.value,desc:ddesc.value}}, restore=()=>{if(diForm.meal!=null){dmeal.value=diForm.meal;dtime.value=diForm.time;ddesc.value=diForm.desc}};
async function diarySave(){
  const desc=ddesc.value.trim(); derr.textContent='';
  if(!desc&&!diPhoto){derr.textContent='Adicione uma foto ou descreva o que comeu.';return}
  dsave.disabled=true; dsave.textContent='Salvando…';
  let path=null;
  try{
    if(diPhoto){const up=await fnDiario({action:'upload'});
      const {error}=await sb.storage.from('diario').uploadToSignedUrl(up.path,up.token,diPhoto.blob,{contentType:'image/jpeg'}); if(error) throw error; path=up.path}
    const [h,m]=dtime.value.split(':').map(Number), d=new Date(); if(!isNaN(h)) d.setHours(h,m||0,0,0);
    const {error}=await sb.rpc('patient_diary_add',{p_token:token,p_meal:dmeal.value,p_description:desc,p_photo_path:path,p_eaten_at:d.toISOString()}); if(error) throw error;
    if(diPhoto) URL.revokeObjectURL(diPhoto.url); diPhoto=null; ddesc.value=''; diForm={}; await diaryMount(); const t=document.getElementById('dtime'); if(t){const n=new Date(); t.value=`${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}`}
  }catch(e){ if(path) fnDiario({action:'remove',path}).catch(()=>{});
    derr.textContent='Não foi possível salvar'+(diPhoto?' a foto':'')+': '+String((e&&(e.message||e.error))||e).slice(0,120)+'. Verifique sua internet e tente de novo.'; dsave.disabled=false; dsave.textContent='Salvar no diário'}
}
