// Matriz de Flexibilidade Alimentar — só no painel. Três dimensões de 0 a 50, total de 0 a 150.
const FLEX_DIMS=[['bio','Biológica','alimentação, exames, sono, energia, treino e recuperação','#f5c518'],['env','Ambiental','casa, trabalho, acesso aos alimentos, lazer, vida social','#f08a1c'],['psy','Psicológica','comportamento, estresse, emoções, crenças, autoeficácia','#7c6fe0']];
const flexTotal=r=>r.bio+r.env+r.psy;
const flexBars=r=>FLEX_DIMS.map(([k,n,,c])=>`<div style="margin-top:14px"><div class="row" style="justify-content:space-between"><b>${n}</b><b>${r[k]}/50</b></div>
  <div style="height:12px;border-radius:9px;background:var(--line);margin-top:6px;overflow:hidden"><i style="display:block;height:100%;width:${r[k]*2}%;background:${c};border-radius:9px"></i></div></div>`).join('');

async function matrizSection(p){
  const box=document.getElementById('matSec'); if(!box) return;
  const rs=await q(sb.from('flex_matrix').select('*').eq('patient_id',p.id).order('assessed_on',{ascending:false}).order('created_at',{ascending:false}));
  const cur=rs[0], prev=rs[1], dl=(a,b)=>{const d=a-b;return d===0?'':` <span class="meta">(${d>0?'+':''}${d})</span>`};
  box.innerHTML=`<div class="row" style="margin-top:34px"><h2 style="margin:0">Matriz de flexibilidade alimentar</h2><span class="spacer"></span><button class="btn" id="mxn">Registrar avaliação</button></div>
   ${cur?`<div class="box" style="margin-top:12px;max-width:560px"><div class="meta">Avaliação de ${new Date(cur.assessed_on+'T12:00').toLocaleDateString('pt-BR')}</div>
     <div style="font:800 64px/1 'Barlow Condensed',sans-serif;margin-top:6px">${flexTotal(cur)}<small style="font:500 22px Manrope,sans-serif;color:var(--mute)"> /150</small>${prev?`<span style="font:600 18px Manrope,sans-serif">${dl(flexTotal(cur),flexTotal(prev))}</span>`:''}</div>
     ${flexBars(cur)}${cur.notes?`<p class="meta" style="white-space:pre-line;margin-top:14px">${esc(cur.notes)}</p>`:''}
     <div class="row" style="gap:8px;margin-top:14px"><button class="btn ghost" data-mxe="${cur.id}">Editar</button></div></div>
     ${rs.length>1?`<details style="margin-top:14px"><summary style="cursor:pointer" class="meta">Histórico (${rs.length} avaliações)</summary><div class="list" style="margin-top:10px">${rs.map(r=>`<div class="item"><div><div class="name">${new Date(r.assessed_on+'T12:00').toLocaleDateString('pt-BR')} · <b>${flexTotal(r)}/150</b></div>
        <div class="meta">Biológica ${r.bio} · Ambiental ${r.env} · Psicológica ${r.psy}</div></div><button class="btn ghost" data-mxe="${r.id}">Editar</button></div>`).join('')}</div></details>`:''}`
    :'<div class="list" style="margin-top:12px"><div class="empty">Nenhuma avaliação ainda. Registre as três notas (0 a 50) depois da consulta.</div></div>'}`;
  mxn.onclick=()=>matrizForm(p,null,cur);
  box.querySelectorAll('[data-mxe]').forEach(b=>b.onclick=()=>matrizForm(p,rs.find(x=>x.id===b.dataset.mxe),cur));
}

function matrizForm(p,r,last){
  const base=r||last||{};
  dlg.innerHTML=`<form method="dialog" id="mxf" style="display:flex;flex-direction:column;gap:12px"><h2 style="margin:0">${r?'Editar avaliação':'Registrar avaliação'}</h2>
   <p class="meta" style="margin:0">Matriz de flexibilidade alimentar · notas de 0 a 50 em cada dimensão.</p>
   <label class="f">Data<input type="date" name="dt" required value="${r?.assessed_on||new Date().toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'})}"></label>
   ${FLEX_DIMS.map(([k,n,d])=>`<label class="f">${n} <span class="meta">· ${d}</span><input type="number" name="${k}" min="0" max="50" step="1" required value="${r?r[k]:''}" placeholder="0 a 50"></label>`).join('')}
   <div class="meta" id="mxt"></div>
   <label class="f">Observações (opcional)<textarea name="nt" rows="3" placeholder="O que pesou em cada dimensão">${esc(r?.notes||'')}</textarea></label>
   <div class="row" style="justify-content:flex-end">${r?'<button type="button" class="btn ghost danger" id="mxd">Excluir</button><span class="spacer"></span>':''}<button class="btn ghost" value="cancel" formnovalidate>Cancelar</button><button class="btn gold" value="save">Salvar</button></div></form>`;
  dlg.showModal();
  const tot=()=>{const v=FLEX_DIMS.map(([k])=>mxf[k].value);mxt.innerHTML=v.every(x=>x!=='')?`Total: <b>${v.reduce((a,x)=>a+ +x,0)}/150</b>`:''};
  mxf.addEventListener('input',tot); tot();
  if(r) mxd.onclick=async()=>{if(!confirm('Excluir esta avaliação?'))return; await q(sb.from('flex_matrix').delete().eq('id',r.id)); dlg.close(); toast('Avaliação excluída'); matrizSection(p)};
  mxf.onsubmit=async e=>{if(e.submitter?.value==='cancel')return; e.preventDefault();
    const row={patient_id:p.id,assessed_on:mxf.dt.value,notes:mxf.nt.value.trim()||null};
    for(const [k,n] of FLEX_DIMS){const v=+mxf[k].value; if(!Number.isInteger(v)||v<0||v>50){toast(`${n}: use um número de 0 a 50`);return} row[k]=v}
    await q(r?sb.from('flex_matrix').update(row).eq('id',r.id):sb.from('flex_matrix').insert(row)); dlg.close(); toast('Avaliação salva'); matrizSection(p)};
}
