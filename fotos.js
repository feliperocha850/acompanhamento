// Avaliação por fotos — área do paciente (usa sb, token, esc do paciente.html e ftCompare de fotos-comparar.js)
const fnFotos=body=>sb.functions.invoke('fotos',{body:{token,...body}}).then(r=>{if(r.error) throw r.error; return r.data});
const FT_SIL={
  frente:'<ellipse cx="150" cy="58" rx="27" ry="33"/><path d="M136 90v14q-34 4-46 16-10 14-12 50l-6 80q-2 12 4 12l8-4 8-78 6 20q4 30 8 50l-4 50 6 88h26l14-118h8l14 118h26l6-88-4-50q4-20 8-50l6-20 8 78 8 4q6 0 4-12l-6-80q-2-36-12-50-12-12-46-16V90"/>',
  lado:'<ellipse cx="152" cy="58" rx="25" ry="33"/><path d="M142 90l-2 16q-18 6-20 29l-2 65q-2 40 6 62l4 38 2 88h28l4-88 8-38q12-32 8-72l-2-55q-4-23-18-29l-2-16"/><path d="M146 125q-6 40-2 80l6 40"/>',
  costas:'<ellipse cx="150" cy="58" rx="27" ry="33"/><path d="M136 90v14q-34 4-46 16-10 14-12 50l-6 80q-2 12 4 12l8-4 8-78 6 20q4 30 8 50l-4 50 6 88h26l14-118h8l14 118h26l6-88-4-50q4-20 8-50l6-20 8 78 8 4q6 0 4-12l-6-80q-2-36-12-50-12-12-46-16V90"/><path d="M150 112v120"/>'};
FT_SIL.lado_esq='<g transform="translate(300 0) scale(-1 1)">'+FT_SIL.lado+'</g>';
const FT_TIPS={frente:'De frente, braços levemente afastados do corpo, pés na largura do quadril.',
  lado:'De lado (lado direito para a câmera), braços relaxados ao longo do corpo.',
  lado_esq:'De lado (lado esquerdo para a câmera), braços relaxados ao longo do corpo.',
  costas:'De costas, mesma postura da foto de frente.'};

let FT=null, ftNew={}, ftCam=null, ftKgVal='';
const ftCSS=`.ftslots{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:12px}
.ftslot{all:unset;box-sizing:border-box;cursor:pointer;aspect-ratio:3/4;border:1.5px dashed var(--line);border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;font-size:13px;font-weight:700;color:#cfc8b8;overflow:hidden;position:relative;background:#0e0d0a}
.ftslot svg{width:46%;fill:none;stroke:var(--gold);stroke-width:5;opacity:.7}
.ftslot img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.ftslot .tag{position:absolute;left:6px;bottom:6px;background:rgba(0,0,0,.65);padding:2px 8px;border-radius:99px;font-size:12px}
.ftslot:focus-visible{outline:2px solid var(--gold2);outline-offset:2px}
.ftcam{position:fixed;inset:0;background:#000;z-index:50;display:flex;flex-direction:column}
.ftcam .view{position:relative;flex:1;display:flex;align-items:center;justify-content:center;overflow:hidden}
.ftcam .frame{position:relative;height:100%;max-height:100%;aspect-ratio:3/4;max-width:100%}
.ftcam video{width:100%;height:100%;object-fit:cover;display:block}
.ftcam .mir{transform:scaleX(-1)}
.ftcam svg{position:absolute;inset:6% 8%;width:84%;height:88%;fill:none;stroke:rgba(232,211,163,.85);stroke-width:2.5;stroke-dasharray:7 6;pointer-events:none}
.ftcam .hint{position:absolute;top:calc(10px + env(safe-area-inset-top));left:12px;right:12px;text-align:center;font-size:14px;font-weight:700;background:rgba(0,0,0,.55);padding:8px 12px;border-radius:12px}
.ftcam .count{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:600 120px/1 "Cormorant Garamond",serif;color:#fff;text-shadow:0 2px 20px #000;pointer-events:none}
.ftcam .ctl{display:flex;align-items:center;justify-content:space-around;padding:14px 10px calc(14px + env(safe-area-inset-bottom));gap:8px}
.ftcam .shot{all:unset;cursor:pointer;width:68px;height:68px;border-radius:50%;background:#fff;box-shadow:0 0 0 4px #000,0 0 0 7px #fff}
.ftcam .shot:focus-visible{box-shadow:0 0 0 4px #000,0 0 0 7px var(--gold)}
.ftcam .ot{color:#fff;border-color:#555}`;
(()=>{const s=document.createElement('style');s.textContent=ftCSS;document.head.appendChild(s)})();

async function fotosMount(){
  const box=document.getElementById('fotosBox'); if(!box) return;
  try{FT=await fnFotos({action:'list'})}catch(e){box.innerHTML='<p class="empty">Não consegui carregar suas fotos. Verifique sua internet e tente de novo.</p>';return}
  fotosDraw();
}
function fotosDraw(){
  const box=document.getElementById('fotosBox'); if(!box||!FT) return;
  const ss=FT.sessions, n=Object.keys(ftNew).length;
  box.innerHTML=`<section class="card dcard"><b>Nova avaliação por fotos</b>
    <p class="obs">Tire as 4 fotos (frente, lado direito, lado esquerdo e costas) no mesmo lugar, com boa luz e roupa justa (ou de banho). Apoie o celular na altura da cintura, a uns 2 metros, e use o timer de 10 segundos.</p>
    <div class="ftslots">${FT_POSES.map(([k,l])=>`<button class="ftslot" data-shot="${k}" aria-label="${ftNew[k]?'Refazer':'Tirar'} foto de ${l.toLowerCase()}">
      ${ftNew[k]?`<img src="${ftNew[k].url}" alt=""><span class="tag">${l} ✓</span>`:`<svg viewBox="0 0 300 400" aria-hidden="true">${FT_SIL[k]}</svg>${l}`}</button>`).join('')}</div>
    <div class="otabs"><label class="ot" style="cursor:pointer">Escolher foto da galeria<input type="file" id="ftgal" accept="image/*" hidden></label>
      ${n?'<button class="ot" id="ftclr">Limpar</button>':''}</div>
    <div class="drow"><label class="dl">Peso hoje (opcional)<input id="ftkg" inputmode="decimal" placeholder="Ex.: 72,5"></label></div>
    <p class="err" id="fterr" role="alert"></p>
    <button class="dbtn" id="ftsend" ${n?'':'disabled'}>${n?`Enviar ${n} ${n===1?'foto':'fotos'} para o Felipe`:'Tire as fotos para enviar'}</button></section>
  ${ss.length>1?`<section class="meal" style="padding:18px 0"><h2 style="font-size:22px">Comparar evolução</h2><div id="ftcmp"></div></section>`:''}
  ${ss.length?`<section class="meal" style="padding:18px 0;border:0"><h2 style="font-size:22px">Suas avaliações</h2>${ss.map(s=>`<div class="dentry">
      <div class="food"><b>${ftDate(s.taken_on)}</b><span class="obs">${s.weight_kg?ftKg(s.weight_kg)+' · ':''}${s.source==='coach'?'enviada pelo Felipe':'enviada por você'}</span></div>
      <div class="ftslots" style="margin-top:8px">${FT_POSES.map(([k,l])=>s.photos[k]?`<a class="ftslot" href="${esc(s.photos[k])}" target="_blank" rel="noopener"><img src="${esc(s.photos[k])}" alt="${l} em ${ftDate(s.taken_on)}" loading="lazy"><span class="tag">${l}</span></a>`:`<span class="ftslot" style="cursor:default">${l}<br>sem foto</span>`).join('')}</div>
      ${s.can_delete?`<button class="dlink" data-ftdel="${s.id}">Apagar esta avaliação</button>`:''}</div>`).join('')}</section>`
    :'<p class="empty">Suas fotos ficam guardadas aqui, só para você e o Felipe. Com duas avaliações, dá para comparar a evolução lado a lado.</p>'}`;
  const kg=document.getElementById('ftkg'); kg.value=ftKgVal; kg.oninput=()=>{ftKgVal=kg.value};
  box.querySelectorAll('[data-shot]').forEach(b=>b.onclick=()=>ftOpenCam(b.dataset.shot));
  ftgal.onchange=async()=>{const f=ftgal.files[0]; if(!f) return; const k=FT_POSES.map(p=>p[0]).find(p=>!ftNew[p])||'frente';
    try{const blob=await shrink(f,1600); ftSet(k,blob)}catch(e){fterr.textContent=e.message}};
  const c=document.getElementById('ftclr'); if(c) c.onclick=()=>{for(const k of Object.keys(ftNew)) if(ftNew[k]?.url) URL.revokeObjectURL(ftNew[k].url); ftNew={}; fotosDraw()};
  ftsend.onclick=fotosSend;
  const cmp=document.getElementById('ftcmp'); if(cmp) ftCompare(cmp,ss);
  box.querySelectorAll('[data-ftdel]').forEach(b=>b.onclick=async()=>{if(!confirm('Apagar esta avaliação e as fotos dela?')) return;
    try{await fnFotos({action:'remove',id:b.dataset.ftdel}); fotosMount()}catch{alert('Não foi possível apagar agora.')}});
}
function ftSet(k,blob){if(ftNew[k]?.url) URL.revokeObjectURL(ftNew[k].url); ftNew[k]={blob,url:URL.createObjectURL(blob)}; fotosDraw()}

async function fotosSend(){
  const ks=Object.keys(ftNew); if(!ks.length) return; fterr.textContent='';
  const kg=(document.getElementById('ftkg').value||'').replace(',','.').trim();
  ftsend.disabled=true; ftsend.textContent='Enviando…'; const done=[];
  try{
    for(const k of ks){const up=await fnFotos({action:'upload'});
      const {error}=await sb.storage.from('fotos').uploadToSignedUrl(up.path,up.token,ftNew[k].blob,{contentType:'image/jpeg'}); if(error) throw error;
      done.push({pose:k,path:up.path})}
    await fnFotos({action:'save',photos:done,weight_kg:kg||null});
    for(const k of ks) URL.revokeObjectURL(ftNew[k].url); ftNew={};     await fotosMount();
  }catch(e){ if(done.length) fnFotos({action:'discard',paths:done.map(d=>d.path)}).catch(()=>{});
    fterr.textContent='Não foi possível enviar. Verifique sua internet e tente de novo.'; ftsend.disabled=false; ftsend.textContent='Tentar de novo'}
}

async function ftOpenCam(pose){
  if(!navigator.mediaDevices?.getUserMedia){ftFallback(pose);return}
  const ov=document.createElement('div'); ov.className='ftcam'; ov.setAttribute('role','dialog'); ov.setAttribute('aria-label','Câmera');
  ov.innerHTML=`<div class="view"><div class="frame"><video playsinline muted autoplay></video><svg viewBox="0 0 300 400" aria-hidden="true">${FT_SIL[pose]}</svg><div class="count" aria-live="assertive"></div></div>
    <div class="hint">${FT_POSES.find(p=>p[0]===pose)[1]}: ${FT_TIPS[pose]} Encaixe o corpo no contorno.</div></div>
    <div class="ctl"><button class="ot" data-c="x">Fechar</button><button class="ot" data-c="t" aria-pressed="true">Timer 10 s</button>
      <button class="shot" data-c="s" aria-label="Tirar foto"></button><button class="ot" data-c="f">Virar câmera</button></div>`;
  document.body.appendChild(ov); document.body.style.overflow='hidden';
  const v=ov.querySelector('video'), cnt=ov.querySelector('.count'); let facing='environment', timer=true, busy=false;
  const stop=()=>{ftCam?.getTracks().forEach(t=>t.stop()); ftCam=null};
  const close=()=>{stop(); ov.remove(); document.body.style.overflow=''};
  const start=async()=>{stop(); try{ftCam=await navigator.mediaDevices.getUserMedia({video:{facingMode:facing,width:{ideal:1920},height:{ideal:1440}},audio:false});
      v.srcObject=ftCam; v.classList.toggle('mir',facing==='user')}
    catch(e){close(); ftFallback(pose, 'Não consegui abrir a câmera. Escolha uma foto ou permita o acesso à câmera.')}};
  ov.querySelector('[data-c=x]').onclick=close;
  ov.querySelector('[data-c=f]').onclick=()=>{facing=facing==='environment'?'user':'environment'; start()};
  const tb=ov.querySelector('[data-c=t]'); tb.onclick=()=>{timer=!timer; tb.setAttribute('aria-pressed',timer); tb.textContent=timer?'Timer 10 s':'Sem timer'};
  ov.querySelector('[data-c=s]').onclick=async()=>{if(busy||!v.videoWidth) return; busy=true;
    if(timer) for(let i=10;i>0;i--){cnt.textContent=i; await new Promise(r=>setTimeout(r,1000)); if(!ov.isConnected) return}
    cnt.textContent='';
    const vw=v.videoWidth, vh=v.videoHeight, tr=3/4; let sw=vw, sh=vh; if(vw/vh>tr) sw=Math.round(vh*tr); else sh=Math.round(vw/tr);
    const c=document.createElement('canvas'); c.width=1200; c.height=1600; const x=c.getContext('2d');
    if(facing==='user'){x.translate(c.width,0); x.scale(-1,1)}
    x.drawImage(v,(vw-sw)/2,(vh-sh)/2,sw,sh,0,0,c.width,c.height);
    c.toBlob(b=>{close(); if(b) ftSet(pose,b)},'image/jpeg',0.85)};
  ov.addEventListener('keydown',e=>{if(e.key==='Escape') close()});
  ov.querySelector('[data-c=s]').focus(); start();
}
function ftFallback(pose,msg){
  const i=document.createElement('input'); i.type='file'; i.accept='image/*'; i.capture='environment';
  i.onchange=async()=>{const f=i.files[0]; if(!f) return; try{ftSet(pose,await shrink(f,1600))}catch(e){const er=document.getElementById('fterr'); if(er) er.textContent=e.message}};
  if(msg){const er=document.getElementById('fterr'); if(er) er.textContent=msg}
  i.click();
}
