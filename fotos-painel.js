// Avaliação por fotos — painel (ficha do paciente). Usa sb, q, toast e ftCompare.
function fpShrink(file,max=1600){return new Promise((ok,bad)=>{const img=new Image(),u=URL.createObjectURL(file);
  img.onload=()=>{const r=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*r);c.height=Math.round(img.height*r);
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?ok(b):bad(new Error('Não consegui ler a imagem.')),'image/jpeg',0.85)};
  img.onerror=()=>{URL.revokeObjectURL(u);bad(new Error('Arquivo de imagem inválido.'))};img.src=u})}

async function photoSection(p){
  const box=document.getElementById('photoSec'); if(!box) return;
  const ses=await q(sb.from('photo_sessions').select('id,taken_on,source,weight_kg,notes,seen_at,photos(pose,path)').eq('patient_id',p.id).order('taken_on',{ascending:false}).order('created_at',{ascending:false}).limit(30));
  const paths=ses.flatMap(s=>s.photos.map(f=>f.path)); const urls={};
  if(paths.length){const {data}=await sb.storage.from('fotos').createSignedUrls(paths,3600); for(const x of data||[]) if(x.signedUrl) urls[x.path]=x.signedUrl}
  const S=ses.map(s=>({...s,photos:Object.fromEntries(s.photos.map(f=>[f.pose,urls[f.path]]).filter(x=>x[1]))}));
  const unseen=S.filter(s=>!s.seen_at&&s.source==='patient');
  const today=new Date().toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'});
  box.innerHTML=`<h2>Avaliação por fotos${unseen.length?` <span class="pill open">${unseen.length} ${unseen.length===1?'nova':'novas'}</span>`:''}</h2>
   <div class="box"><div class="meta">Nova avaliação (frente, lado direito, lado esquerdo e costas)</div>
     <div class="row" style="flex-wrap:wrap;gap:10px;margin-top:8px;align-items:flex-end">
       ${FT_POSES.map(([k,l])=>`<label class="meta" style="display:flex;flex-direction:column;gap:4px">${l}<input type="file" accept="image/*" data-fp="${k}"></label>`).join('')}
       <label class="meta" style="display:flex;flex-direction:column;gap:4px">Data<input type="date" id="fpd" value="${today}"></label>
       <label class="meta" style="display:flex;flex-direction:column;gap:4px">Peso (kg)<input id="fpkg" inputmode="decimal" style="width:90px" placeholder="opcional"></label>
       <button class="btn" id="fps">Salvar fotos</button></div>
     <div class="meta" style="margin-top:6px">O paciente também pode enviar pela aba Fotos do link dele.</div></div>
   ${S.length>1?`<div class="box" id="fpcmp"></div>`:''}
   ${S.length?S.map(s=>`<div class="box"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px">
       <div><b>${ftDate(s.taken_on)}</b> <span class="meta">${s.weight_kg?ftKg(s.weight_kg)+' · ':''}${s.source==='patient'?'enviada pelo paciente':'enviada por você'}</span>
         ${!s.seen_at&&s.source==='patient'?' <span class="pill open">nova</span>':''}</div>
       <div class="row" style="gap:6px">${!s.seen_at&&s.source==='patient'?`<button class="btn" data-fpseen="${s.id}">Marcar como vista</button>`:''}<button class="btn" data-fpdel="${s.id}">Apagar</button></div></div>
     <div style="display:grid;grid-template-columns:repeat(4,minmax(0,150px));gap:8px;margin-top:8px">${FT_POSES.map(([k,l])=>s.photos[k]
       ?`<a href="${ftEsc(s.photos[k])}" target="_blank" rel="noopener" class="ftc-fig" style="display:block"><img src="${ftEsc(s.photos[k])}" alt="${l} em ${ftDate(s.taken_on)}" loading="lazy"><span class="meta" style="position:absolute;left:6px;bottom:6px;color:#fff;background:rgba(0,0,0,.6);padding:1px 7px;border-radius:99px">${l}</span></a>`
       :`<div class="ftc-fig"><div class="ftc-none">${l}<br>sem foto</div></div>`).join('')}</div></div>`).join('')
     :'<p class="meta">Nenhuma avaliação por fotos ainda.</p>'}`;
  const cmp=document.getElementById('fpcmp'); if(cmp) ftCompare(cmp,S,{btnClass:'btn',lblClass:'meta'});
  box.querySelector('#fps').onclick=async e=>{
    const b=e.currentTarget, files=[...box.querySelectorAll('[data-fp]')].filter(i=>i.files[0]);
    if(!files.length){toast('Escolha ao menos uma foto.');return}
    b.disabled=true; b.textContent='Enviando…'; const done=[];
    try{const uid=(await sb.auth.getUser()).data.user.id;
      for(const i of files){const blob=await fpShrink(i.files[0]); const path=`${uid}/${p.id}/${crypto.randomUUID()}.jpg`;
        const {error}=await sb.storage.from('fotos').upload(path,blob,{contentType:'image/jpeg'}); if(error) throw error; done.push({pose:i.dataset.fp,path})}
      const kg=(box.querySelector('#fpkg').value||'').replace(',','.').trim();
      const s=await q(sb.from('photo_sessions').insert({patient_id:p.id,taken_on:box.querySelector('#fpd').value||today,source:'coach',weight_kg:kg?+kg:null,seen_at:new Date().toISOString()}).select('id').single());
      try{await q(sb.from('photos').insert(done.map(d=>({session_id:s.id,...d}))))}catch(e){await sb.from('photo_sessions').delete().eq('id',s.id); throw e}
      toast('Fotos salvas.'); photoSection(p);
    }catch(err){ if(done.length) sb.storage.from('fotos').remove(done.map(d=>d.path));
      toast('Não foi possível salvar as fotos: '+(err.message||err)); b.disabled=false; b.textContent='Salvar fotos'}};
  box.querySelectorAll('[data-fpseen]').forEach(b=>b.onclick=async()=>{await q(sb.from('photo_sessions').update({seen_at:new Date().toISOString()}).eq('id',b.dataset.fpseen)); photoSection(p)});
  box.querySelectorAll('[data-fpdel]').forEach(b=>b.onclick=async()=>{if(!confirm('Apagar esta avaliação e as fotos dela?')) return;
    const s=S.find(x=>x.id===b.dataset.fpdel), ps=ses.find(x=>x.id===s.id).photos.map(f=>f.path);
    await q(sb.from('photo_sessions').delete().eq('id',s.id)); if(ps.length) await sb.storage.from('fotos').remove(ps);
    toast('Avaliação apagada.'); photoSection(p)});
}
