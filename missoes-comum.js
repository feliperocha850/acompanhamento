// Missões Elite — peças usadas no painel e no app do paciente
const MS_ICON={
 M11:'<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="m9 15 2 2 4-4"/>',
 M12:'<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
 M01:'<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4h6v2.5H9zM9 11h6M9 15h4"/>',
 M06:'<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.6a2.5 2.5 0 1 1 3.5 2.3c-.8.4-1.1.9-1.1 1.8M12 16.8v.1"/>',
 M21:'<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
 M18:'<path d="M12 3c3.6 0 6.5 6 6.5 10.5a6.5 6.5 0 0 1-13 0C5.500 9 8.400 3 12 3z"/>',
 M15:'<path d="M12 4v16M5 7h14M5 7l-2.500 6a2.800 2.800 0 0 0 5 0zM19 7l-2.500 6a2.800 2.800 0 0 0 5 0zM8 20h8"/>',
 M05:'<path d="M12 3l7 3v5c0 5-3 8.500-7 10-4-1.500-7-5-7-10V6z"/><path d="m9 12 2 2 4-4"/>',
 M27:'<path d="M4 12h16a8 8 0 0 1-16 0zM8 12c-2-1-2-5 1-5 0-3 5-4 6-1 3-1 5 3 2 6"/>',
 M08:'<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3"/><path d="M12 1.500v4M12 18.500v4M1.500 12h4M18.500 12h4"/>'};
const msIcon=code=>`<svg viewBox="0 0 24 24" aria-hidden="true">${MS_ICON[code]||'<path d="m12 3 2.700 5.600 6.100.8-4.500 4.200 1.200 6.100L12 16.700 6.500 19.700l1.200-6.100L3.200 9.400l6.100-.8z"/>'}</svg>`;
const msMedal=(code,sz=52)=>`<span class="ms-medal" style="width:${sz}px;height:${sz}px">${msIcon(code)}</span>`;
const msToday=()=>new Date().toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'});
const msAddDays=(iso,n)=>{const d=new Date(iso+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const msDiff=(a,b)=>Math.round((new Date(a+'T12:00:00Z')-new Date(b+'T12:00:00Z'))/864e5);
const msDate=iso=>new Date(iso+'T12:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});
const MS_STATUS={active:'Em andamento',paused:'Pausada',completed:'Concluída',closed:'Encerrada',cancelled:'Cancelada'};
const MS_OUT={facil:'Consegui',dificil:'Com dificuldade',nao_consegui:'Não consegui'};
const msPct=n=>Math.round(n/7*100);
const msBar=acts=>`<div class="ms-seg" role="img" aria-label="${acts.filter(a=>a.done).length} de 7 atividades concluídas">${acts.map(a=>`<i class="${a.done?'on':a.outcome==='nao_consegui'?'no':''}"></i>`).join('')}</div>`;
(()=>{const s=document.createElement('style');s.textContent=`
:root{--mg:#e2b84f;--mg2:#f6d67e}
[data-theme=cinza],[data-theme=branco]{--mg:#8a6512;--mg2:#76560d}
.ms-medal{display:grid;place-items:center;flex:none;border-radius:50%;border:1.5px solid var(--mg);color:var(--mg2);background:radial-gradient(circle at 30% 20%,color-mix(in srgb,var(--mg) 30%,transparent),transparent 70%)}
.ms-medal svg{width:52%;height:52%;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.ms-seg{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin:10px 0 4px}
.ms-seg i{height:8px;border-radius:99px;background:var(--line);opacity:.6}
.ms-seg i.on{background:linear-gradient(90deg,var(--mg),var(--mg2));opacity:1}
.ms-seg i.no{background:repeating-linear-gradient(90deg,var(--mg) 0 3px,transparent 3px 6px);opacity:.8}
.ms-k{font-size:11.5px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--mg2)}
`;document.head.appendChild(s)})();
