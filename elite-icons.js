// Ícones e logo do Método ELITE, compartilhados entre o painel e o app do paciente.
// O visual (cores, brilho, fundo do selo) vem do tema ativo em elite-temas.css.
(function(){
  const defs=`<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
<linearGradient id="egG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset=".45" stop-color="#ffcf3a"/><stop offset="1" stop-color="#b9800a"/></linearGradient>
<linearGradient id="egE" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b6ffd9"/><stop offset=".45" stop-color="#25e693"/><stop offset="1" stop-color="#079a5f"/></linearGradient>
<linearGradient id="egP" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#cfd5d3"/><stop offset="1" stop-color="#7d8683"/></linearGradient>
</defs></svg>`;
  const add=()=>{if(!document.getElementById('eg-defs')){const d=document.createElement('div');d.id='eg-defs';d.innerHTML=defs;document.body.prepend(d.firstElementChild);d.firstElementChild;}};
  const wrap=b=>`<svg class="mk" viewBox="0 0 24 24" aria-hidden="true">${b}</svg>`;
  const ICON={
    halter:`<rect class="f" x="1.6" y="8.4" width="2.6" height="7.2" rx="1.1"/><rect class="f" x="4.7" y="5.6" width="3.2" height="12.8" rx="1.3"/><rect class="f" x="7.9" y="10.9" width="8.2" height="2.2"/><rect class="f" x="16.1" y="5.6" width="3.2" height="12.8" rx="1.3"/><rect class="f" x="19.8" y="8.4" width="2.6" height="7.2" rx="1.1"/>`,
    escudo:`<path class="f" d="M12 2.6 4.4 5.7v5.7c0 4.7 3.2 8.2 7.6 9.9 4.4-1.7 7.6-5.2 7.6-9.9V5.7z"/><path class="d" d="m8.6 12.1 2.3 2.4 4.5-4.8"/>`,
    maca:`<path class="f" d="M12 7.7c-1.5-1.9-4.8-1.7-6.1.9-1.5 2.9-.4 7.3 1.7 9.6 1.2 1.3 2.7 1.7 4.4.8 1.7.9 3.2.5 4.4-.8 2.1-2.3 3.2-6.7 1.7-9.6-1.3-2.6-4.6-2.8-6.1-.9z"/><path class="f" d="M12.5 6.6c-.3-1.8.6-3.2 2.4-3.8.4 1.8-.6 3.2-2.4 3.8z"/>`,
    corredor:`<circle class="r" cx="15.6" cy="4.8" r="1.7" style="fill:var(--irf)"/><path class="r" d="M13.2 8.7 10.6 13.5M13.2 8.7l3.6 2.2 2.4-1.2M13.2 8.7 9.3 10.3 7.7 13.1M10.6 13.5l3.8 2.4-.8 5M10.6 13.5l-3 1.6-1.9 4"/><path class="r" d="M2.4 9.2h3M1.6 12.4h2.6" style="stroke-width:1.3;opacity:.75"/>`
  };
  const NAV={
    acomp:'<path d="M12 3 5 6v5.3c0 4.3 2.9 7.4 7 9.2 4.1-1.8 7-4.9 7-9.2V6z"/><path d="m9 12 2.2 2.2L15.2 10"/>',
    conteudo:'<path d="M3 5.5c3-1.2 6-1 9 .8 3-1.8 6-2 9-.8V18c-3-1.2-6-1-9 .8-3-1.8-6-2-9-.8z"/><path d="M12 6.3V18.8"/>',
    config:'<circle cx="12" cy="12" r="3"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6"/><circle cx="12" cy="12" r="6.2"/>',
    bkp:'<path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10.5a.5.5 0 0 1-.5-.5V4a.5.5 0 0 1 .5-.5z"/><path d="M14 3.5V8h4M9 17v-3M12 17v-5M15 17v-2"/>'
  };
  const mono=cls=>`<svg class="${cls||'emono'}" viewBox="0 0 32 32" aria-label="E" role="img"><path class="f" d="M10 3.5h20.5l-2 5.4H8z"/><path class="f" d="M7.2 12.4h18.2l-1.9 5.2H5.3z"/><path class="f" d="M4.4 21.1h22.2l-2 5.4H2.4z"/></svg>`;
  window.EI={defs:add,nav:NAV,
    icon:k=>wrap(ICON[k]),
    row:st=>`<span class="mk-row" style="${st||''}">${['halter','escudo','maca','corredor'].map(k=>wrap(ICON[k])).join('')}</span>`,
    logo:mono};
  if(document.body)add();else document.addEventListener('DOMContentLoaded',add);
})();
