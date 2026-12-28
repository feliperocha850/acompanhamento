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
// anel de progresso metálico
const msRing=(n,sz=84)=>{const r=34,c=2*Math.PI*r;return `<svg class="ms-ring" width="${sz}" height="${sz}" viewBox="0 0 80 80" role="img" aria-label="${msPct(n)}% concluído"><defs><linearGradient id="msg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset=".5" stop-color="#e2b84f"/><stop offset="1" stop-color="#9a7320"/></linearGradient></defs><circle cx="40" cy="40" r="${r}" class="bg"/>${n?`<circle cx="40" cy="40" r="${r}" class="fg" stroke-dasharray="${c*n/7} ${c}" transform="rotate(-90 40 40)"/>`:''}<text x="40" y="46" text-anchor="middle">${msPct(n)}%</text></svg>`};
(()=>{const s=document.createElement('style');s.textContent=`
:root{--mg:#e2b84f;--mg2:#ffe08a;
 --mmetal:linear-gradient(180deg,#fff1bd 0%,#f4cf6a 42%,#d7a535 58%,#f0c85c 100%);
 --mtile:radial-gradient(120% 90% at 18% 0%,rgba(255,255,255,.32),transparent 52%),linear-gradient(180deg,rgba(255,255,255,.18) 0,rgba(255,255,255,.04) 46%,transparent 47%),linear-gradient(118deg,transparent 20%,rgba(255,255,255,.12) 33%,transparent 46%,transparent 58%,rgba(255,201,51,.4) 71%,transparent 86%),radial-gradient(90% 70% at 85% 105%,rgba(255,201,51,.34),transparent 60%),linear-gradient(150deg,#2b2413,#0c0a05);
 --mcard:radial-gradient(120% 80% at 100% 0%,rgba(226,184,79,.17),transparent 55%),linear-gradient(165deg,var(--panel2,var(--panel)),var(--panel) 55%);
 --medge:linear-gradient(145deg,rgba(255,224,138,.85),rgba(226,184,79,.16) 32%,rgba(226,184,79,.1) 68%,rgba(226,184,79,.6));
 --mshadow:0 22px 44px -26px rgba(0,0,0,.95),0 0 38px -24px rgba(255,201,51,.75)}
[data-theme=cinza],[data-theme=branco]{--mg:#8a6512;--mg2:#76560d;
 --mtile:radial-gradient(120% 90% at 18% 0%,#fff,transparent 55%),linear-gradient(150deg,#fff8e2,#ecd595);
 --mshadow:0 16px 30px -22px rgba(90,65,10,.55)}
.ms-medal{display:grid;place-items:center;flex:none;border-radius:30%;border:1px solid var(--mg);color:var(--mg2);background:var(--mtile);box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 10px 18px -10px rgba(0,0,0,.85),0 0 16px -8px rgba(255,201,51,.8)}
.ms-medal svg{width:54%;height:54%;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 4px rgba(255,208,80,.55))}
.ms-lux{position:relative;overflow:hidden;border:1px solid transparent!important;border-radius:22px;background:var(--mcard) padding-box,var(--medge) border-box!important;box-shadow:var(--mshadow)}
.ms-lux::before{content:"";position:absolute;left:24px;top:0;width:46px;height:3px;border-radius:0 0 3px 3px;background:var(--mmetal)}
.ms-mark{position:absolute;right:-22px;bottom:-26px;width:150px;height:150px;opacity:.07;color:var(--mg);pointer-events:none}
.ms-mark svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:1}
.ms-title{font:italic 700 34px/1 "Barlow Condensed",sans-serif;letter-spacing:.02em}
.ms-k{font-size:11px;font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:var(--mg2)}
.ms-seg{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin:12px 0 6px}
.ms-seg i{height:7px;border-radius:99px;background:color-mix(in srgb,var(--line) 55%,transparent);box-shadow:inset 0 1px 2px rgba(0,0,0,.45)}
.ms-seg i.on{background:var(--mmetal);box-shadow:0 0 10px -1px rgba(255,201,51,.65)}
.ms-seg i.no{background:repeating-linear-gradient(90deg,var(--mg) 0 3px,transparent 3px 6px)}
.ms-ring{flex:none}.ms-ring circle{fill:none;stroke-width:7}.ms-ring .bg{stroke:var(--line);opacity:.35}
.ms-ring .fg{stroke:url(#msg);stroke-linecap:round;filter:drop-shadow(0 0 4px rgba(255,201,51,.6))}
.ms-ring text{font:700 21px "Barlow Condensed",sans-serif;fill:var(--mg2)}
.ms-metal{background:var(--mmetal)!important;border:1px solid #ffe9a6!important;color:#1d1400!important;font-weight:800;box-shadow:inset 0 1px 0 rgba(255,255,255,.7),0 10px 20px -10px rgba(226,184,79,.85)}
.ms-metal:hover:not(:disabled){filter:brightness(1.07)}
`;document.head.appendChild(s)})();
