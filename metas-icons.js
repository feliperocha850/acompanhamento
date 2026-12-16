// Ícones das metas (painel e app do paciente). Sem escolha manual, o ícone vem das palavras do título.
(function(){
  const I={
    agua:['Água','<path d="M12 3s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10 12 3 12 3z"/><path d="M9 15a3 3 0 0 0 3 3"/>'],
    livre:['Refeição livre','<path d="M12 21 4 6.5c5-3.5 11-3.5 16 0z"/><path d="M5.500 9c4-2.500 9-2.500 13 0"/><circle cx="10" cy="12" r="1"/><circle cx="13.500" cy="14.500" r="1"/>'],
    vegetais:['Vegetais','<path d="M5 19C4 10 10 4 20 4c0 10-6 16-15 15z"/><path d="M5 19 14 10"/>'],
    fruta:['Frutas','<path d="M12 8c-2-2-7-2-7 4s4 9 7 7c3 2 7-1 7-7s-5-6-7-4z"/><path d="M12 8c0-3 1-4 3-5"/>'],
    refeicao:['Refeições','<path d="M7 3v18M4.5 3v5a2.5 2.5 0 0 0 5 0V3M17 21V3c-2.5 1.5-3.5 4-3.5 9H17"/>'],
    proteina:['Proteína','<path d="M12 3c-3.5 0-6.5 6-6.5 10.5a6.5 6.5 0 0 0 13 0C18.500 9 15.500 3 12 3z"/>'],
    treino:['Treino','<path d="M3 9v6M6.500 6.500v11M17.500 6.500v11M21 9v6M6.500 12h11"/>'],
    passos:['Caminhada','<circle cx="14" cy="4.500" r="1.700"/><path d="m13 8-3 5 4 3-1 5M13 8l3 3 3-.500M13 8 9 9.500 8 12M10 13l-3 7"/>'],
    sono:['Sono','<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z"/>'],
    alcool:['Sem álcool','<path d="M7 3h10l-.500 5a4.500 4.500 0 0 1-9 0zM12 12.500V21M8 21h8M3 3l18 18"/>'],
    doce:['Menos açúcar','<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M3 3l18 18"/>'],
    peso:['Peso e medidas','<rect x="3.500" y="3.500" width="17" height="17" rx="4"/><path d="M8 9a6 6 0 0 1 8 0l-4 4z"/>'],
    alvo:['Outra meta','<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4.500"/><circle cx="12" cy="12" r=".800"/>']
  };
  const RULES=[['alcool',/alcool|cerveja|vinho|bebida alco|drink/],['livre',/refeicao livre|refeicoes livres|dia livre|lanche livre/],['doce',/acucar|doce|refrigerante|sobremesa/],
    ['agua',/agua|hidrat|litro|\bml\b|\d ?l\b/],['vegetais',/vegeta|salada|legume|verdura|folha/],['fruta',/fruta/],['proteina',/proteina|whey|\bovos?\b|frango|carne/],
    ['passos',/passo|caminh|\bcorr(er|ida)\b|cardio|aerobic/],['treino',/trein|muscula|academia|exerc|atividade fisica/],['sono',/sono|dormir|descans|\btelas?\b/],
    ['peso',/peso|cintura|medida|gordura|\bkg\b/],['refeicao',/refeic|cafe da manha|almoc|janta|lanche|marmita|comer|mastig/]];
  const auto=t=>{const s=String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();return (RULES.find(r=>r[1].test(s))||['alvo'])[0]};
  const svg=(k,size)=>`<svg viewBox="0 0 24 24" width="${size||22}" height="${size||22}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(I[k]||I.alvo)[1]}</svg>`;
  window.MI={list:Object.keys(I),label:k=>(I[k]||I.alvo)[0],auto,svg,of:(g,size)=>svg(I[g.icon]?g.icon:auto(g.title),size)};
})();
