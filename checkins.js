// ---------- Análises: quem respondeu, quem ainda não respondeu e o que falta analisar ----------
async function checkins(){
  const since=new Date(Date.now()-16*864e5).toISOString();
  const [ds,asg,rq,pts,eng]=await Promise.all([
    q(sb.from('questionnaire_dispatches').select('id,patient_id,sent_at,due_at,status,answered_at,score,whatsapp_status,questionnaires(kind,name),patients(full_name,whatsapp,access_token,status),reviews(id,reviewed_at)').or(`sent_at.gte.${since},status.in.(open,partial)`).order('sent_at',{ascending:false}).limit(1000)),
    q(sb.from('patient_questionnaires').select('id,patient_id,questionnaire_id,window_hours,frequency_days,active,questionnaires(kind)')),
    q(sb.from('v_review_queue').select('*')),
    q(sb.from('patients').select('id,full_name,whatsapp,access_token').eq('status','active').order('full_name')),
    q(sb.from('v_engagement').select('patient_id,last_answered_at,answered_pct'))]);
  const freq={},asgOf={}; for(const a of asg) if(a.questionnaires?.kind==='checkin'){freq[a.patient_id]=a.frequency_days||7;asgOf[a.patient_id]=a}
  const engOf={}; for(const e of eng) engOf[e.patient_id]=e;
  const latest={}; for(const d of ds){ if(d.questionnaires?.kind!=='checkin'||d.patients?.status!=='active') continue; if(!latest[d.patient_id]) latest[d.patient_id]=d }
  const rev=d=>Array.isArray(d.reviews)?d.reviews[0]:d.reviews;
  const now=Date.now(), todo=[], waiting=[], done=[];
  for(const d of Object.values(latest)){
    const inCycle=(now-new Date(d.sent_at).getTime())<=(freq[d.patient_id]||7)*864e5+864e5;
    if(d.status==='answered'){ if(!inCycle) continue; (rev(d)?done:todo).push(d) }
    else if(d.status==='open'||d.status==='partial') waiting.push(d);
  }
  const have=new Set([...todo,...done,...waiting].map(d=>d.patient_id));
  const none=pts.filter(p=>!have.has(p.id)&&(asgOf[p.id]||engOf[p.id])).map(p=>({p,last:engOf[p.id]?.last_answered_at||null}));
  none.sort((a,b)=>(a.last?new Date(a.last).getTime():0)-(b.last?new Date(b.last).getTime():0));
  const noResp=waiting.length+none.length;
  const byName=(a,b)=>(a.patients.full_name).localeCompare(b.patients.full_name,'pt');
  todo.sort((a,b)=>new Date(b.answered_at)-new Date(a.answered_at)); waiting.sort((a,b)=>new Date(a.due_at)-new Date(b.due_at)); done.sort(byName);
  const pre=rq.filter(r=>r.kind==='pre_consulta');
  const AL=c=>`<svg viewBox="0 0 24 24" aria-label="Sem resposta" style="width:18px;height:18px;vertical-align:-3px;margin-right:6px;fill:none;stroke:${c};stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><path d="M12 3.5 2.8 19.5h18.4z"/><path d="M12 10v4.2M12 17.2v.1"/></svg>`;
  const tile=(n,l,c)=>`<div class="box" style="padding:16px"><div class="score" style="text-align:left;${c||''}">${n}</div><div class="meta">${l}</div></div>`;
  view().innerHTML=`<h1>Pendências</h1><p class="sub">Análises: quem respondeu, quem ainda não respondeu e o que falta você analisar. Vale o ciclo de cada paciente (semanal ou quinzenal).</p>
   <div class="grid" style="margin-bottom:8px">${tile(todo.length,'responderam e esperam sua análise','color:var(--gold2)')}<div id="tnr" role="button" tabindex="0" style="cursor:pointer">${tile(noResp,'ainda não responderam. Clique para ver os nomes','color:var(--red)')}</div>${tile(done.length,'já analisados neste ciclo')}</div>
   <h2>Para analisar <span class="meta">(${todo.length})</span></h2>
   <div class="list">${todo.length?todo.map(d=>`<div class="item"><div><div class="name" data-p="${d.patient_id}" data-d="${d.id}">${esc(d.patients.full_name)}</div><div class="meta">Respondeu ${dth(d.answered_at)}</div></div><div class="row"><span class="score">${d.score??''}</span><button class="btn gold" data-an="${d.patient_id}|${d.id}">Analisar</button></div></div>`).join(''):'<div class="empty">Nenhuma análise esperando revisão.</div>'}</div>
   <details class="fold" id="naoresp" style="margin-top:22px"><summary><h2>Ainda não responderam <span class="meta">(${noResp})</span></h2></summary>
   <div class="list">${waiting.map(d=>{const late=new Date(d.due_at)<new Date(),sent=d.whatsapp_status!=='queued';return `<div class="item"><div><div class="name" data-p="${d.patient_id}">${AL(late?'#c4443c':'#d9a21b')}${esc(d.patients.full_name)}</div>
      <div class="meta">${sent?`Enviado ${dt(d.sent_at)}`:'Ainda não enviado'} · ${late?'<span class="risk">prazo vencido</span> ':''}prazo ${dth(d.due_at)}${d.status==='partial'?' · respondeu parte':''}</div></div>
      <div class="row"><button class="btn ghost" data-cp="${d.id}">Copiar link</button><a class="btn" target="_blank" rel="noopener" href="${waLink(d.patients,sent?`Oi, ${d.patients.full_name.split(' ')[0]}! Passando pra lembrar da sua Análise de Evolução ELITE. Leva poucos minutos: ${checkinUrl(d.patients.access_token,d.id)}`:checkinMsg(d.patients,d))}">${sent?'Lembrar no WhatsApp':'Enviar no WhatsApp'}</a></div></div>`}).join('')+none.map(x=>`<div class="item"><div><div class="name" data-p="${x.p.id}">${AL(x.last?'#d9a21b':'#c4443c')}${esc(x.p.full_name)}</div><div class="meta">Sem análise neste ciclo · ${x.last?`último respondido em ${dt(x.last)}`:'nunca respondeu'}</div></div><div class="row"><button class="btn" data-ns="${x.p.id}">Enviar análise</button></div></div>`).join('')||'<div class="empty">Todo mundo respondeu.</div>'}</div></details>
   ${pre.length?`<h2>Pré-consultas para analisar <span class="meta">(${pre.length})</span></h2><div class="list">${pre.map(r=>`<div class="item"><div><div class="name" data-p="${r.patient_id}" data-d="${r.dispatch_id}">${esc(r.full_name)}</div><div class="meta">Respondeu ${dth(r.answered_at)}</div></div></div>`).join('')}</div>`:''}
   ${done.length?`<details class="fold" style="margin-top:22px"><summary><h2 style="display:inline">Já analisados <span class="meta">(${done.length})</span></h2></summary><div class="list">${done.map(d=>`<div class="item"><div><div class="name" data-p="${d.patient_id}" data-d="${d.id}">${esc(d.patients.full_name)}</div><div class="meta">Respondeu ${dth(d.answered_at)} · analisado ${dth(rev(d).reviewed_at)}</div></div><span class="score">${d.score??''}</span></div>`).join('')}</div></details>`:''}`;
  bindNames();
  view().querySelectorAll('[data-an]').forEach(b=>b.onclick=()=>{const [p,d]=b.dataset.an.split('|');patientView(p,d)});
  view().querySelectorAll('[data-ns]').forEach(b=>b.onclick=async()=>{const x=none.find(n=>n.p.id===b.dataset.ns),a=asgOf[x.p.id];
    const qid=a?.questionnaire_id||(await q(sb.from('questionnaires').select('id').eq('kind','checkin').eq('active',true).limit(1)))[0]?.id;
    if(!qid){toast('Crie um questionário primeiro');return}
    const d=await q(sb.from('questionnaire_dispatches').insert({patient_id:x.p.id,questionnaire_id:qid,assignment_id:a?.id||null,due_at:new Date(Date.now()+(a?.window_hours||48)*36e5).toISOString(),whatsapp_status:'sent'}).select().single());
    window.open(waLink(x.p,checkinMsg(x.p,d)),'_blank','noopener'); checkins()});
  const tn=document.getElementById('tnr'); if(tn){const go=()=>{const h=document.getElementById('naoresp');h.open=true;window.scrollTo({top:h.getBoundingClientRect().top+window.scrollY-20,behavior:'smooth'})};tn.onclick=go;tn.onkeydown=e=>{if(e.key==='Enter')go()}}
  view().querySelectorAll('[data-cp]').forEach(b=>b.onclick=()=>{const d=waiting.find(x=>x.id===b.dataset.cp);navigator.clipboard.writeText(checkinUrl(d.patients.access_token,d.id));toast('Link copiado')});
}
