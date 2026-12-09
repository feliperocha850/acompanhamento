// ---------- Check-ins: quem respondeu, quem ainda não respondeu e o que falta analisar ----------
async function checkins(){
  const since=new Date(Date.now()-16*864e5).toISOString();
  const [ds,asg,rq]=await Promise.all([
    q(sb.from('questionnaire_dispatches').select('id,patient_id,sent_at,due_at,status,answered_at,score,whatsapp_status,questionnaires(kind,name),patients(full_name,whatsapp,access_token,status),reviews(id,reviewed_at)').or(`sent_at.gte.${since},status.in.(open,partial)`).order('sent_at',{ascending:false}).limit(1000)),
    q(sb.from('patient_questionnaires').select('patient_id,frequency_days,active,questionnaires(kind)')),
    q(sb.from('v_review_queue').select('*'))]);
  const freq={}; for(const a of asg) if(a.questionnaires?.kind==='checkin') freq[a.patient_id]=a.frequency_days||7;
  const latest={}; for(const d of ds){ if(d.questionnaires?.kind!=='checkin'||d.patients?.status!=='active') continue; if(!latest[d.patient_id]) latest[d.patient_id]=d }
  const rev=d=>Array.isArray(d.reviews)?d.reviews[0]:d.reviews;
  const now=Date.now(), todo=[], waiting=[], done=[];
  for(const d of Object.values(latest)){
    const inCycle=(now-new Date(d.sent_at).getTime())<=(freq[d.patient_id]||7)*864e5+864e5;
    if(d.status==='answered'){ if(!inCycle) continue; (rev(d)?done:todo).push(d) }
    else if(d.status==='open'||d.status==='partial') waiting.push(d);
  }
  const byName=(a,b)=>(a.patients.full_name).localeCompare(b.patients.full_name,'pt');
  todo.sort((a,b)=>new Date(b.answered_at)-new Date(a.answered_at)); waiting.sort((a,b)=>new Date(a.due_at)-new Date(b.due_at)); done.sort(byName);
  const pre=rq.filter(r=>r.kind==='pre_consulta');
  const tile=(n,l,c)=>`<div class="box" style="padding:16px"><div class="score" style="text-align:left;${c||''}">${n}</div><div class="meta">${l}</div></div>`;
  view().innerHTML=`<h1>Pendências</h1><p class="sub">Check-ins: quem respondeu, quem ainda não respondeu e o que falta você analisar. Vale o ciclo de cada paciente (semanal ou quinzenal).</p>
   <div class="grid" style="margin-bottom:8px">${tile(todo.length,'responderam e esperam sua análise','color:var(--gold2)')}${tile(waiting.length,'ainda não responderam')}${tile(done.length,'já analisados neste ciclo')}</div>
   <h2>Para analisar <span class="meta">(${todo.length})</span></h2>
   <div class="list">${todo.length?todo.map(d=>`<div class="item"><div><div class="name" data-p="${d.patient_id}" data-d="${d.id}">${esc(d.patients.full_name)}</div><div class="meta">Respondeu ${dth(d.answered_at)}</div></div><div class="row"><span class="score">${d.score??''}</span><button class="btn gold" data-an="${d.patient_id}|${d.id}">Analisar</button></div></div>`).join(''):'<div class="empty">Nenhum check-in esperando análise.</div>'}</div>
   <h2>Ainda não responderam <span class="meta">(${waiting.length})</span></h2>
   <div class="list">${waiting.length?waiting.map(d=>{const late=new Date(d.due_at)<new Date(),sent=d.whatsapp_status!=='queued';return `<div class="item"><div><div class="name" data-p="${d.patient_id}">${esc(d.patients.full_name)}</div>
      <div class="meta">${sent?`Enviado ${dt(d.sent_at)}`:'Ainda não enviado'} · ${late?'<span class="risk">prazo vencido</span> ':''}prazo ${dth(d.due_at)}${d.status==='partial'?' · respondeu parte':''}</div></div>
      <div class="row"><button class="btn ghost" data-cp="${d.id}">Copiar link</button><a class="btn" target="_blank" rel="noopener" href="${waLink(d.patients,sent?`Oi, ${d.patients.full_name.split(' ')[0]}! Passando pra lembrar do seu check-in. Leva poucos minutos: ${checkinUrl(d.patients.access_token,d.id)}`:checkinMsg(d.patients,d))}">${sent?'Lembrar no WhatsApp':'Enviar no WhatsApp'}</a></div></div>`}).join(''):'<div class="empty">Todo mundo respondeu.</div>'}</div>
   ${pre.length?`<h2>Pré-consultas para analisar <span class="meta">(${pre.length})</span></h2><div class="list">${pre.map(r=>`<div class="item"><div><div class="name" data-p="${r.patient_id}" data-d="${r.dispatch_id}">${esc(r.full_name)}</div><div class="meta">Respondeu ${dth(r.answered_at)}</div></div></div>`).join('')}</div>`:''}
   ${done.length?`<details class="fold" style="margin-top:22px"><summary><h2 style="display:inline">Já analisados <span class="meta">(${done.length})</span></h2></summary><div class="list">${done.map(d=>`<div class="item"><div><div class="name" data-p="${d.patient_id}" data-d="${d.id}">${esc(d.patients.full_name)}</div><div class="meta">Respondeu ${dth(d.answered_at)} · analisado ${dth(rev(d).reviewed_at)}</div></div><span class="score">${d.score??''}</span></div>`).join('')}</div></details>`:''}`;
  bindNames();
  view().querySelectorAll('[data-an]').forEach(b=>b.onclick=()=>{const [p,d]=b.dataset.an.split('|');patientView(p,d)});
  view().querySelectorAll('[data-cp]').forEach(b=>b.onclick=()=>{const d=waiting.find(x=>x.id===b.dataset.cp);navigator.clipboard.writeText(checkinUrl(d.patients.access_token,d.id));toast('Link copiado')});
}
