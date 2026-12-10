// Carinhas de humor por pontuação (0-100): Ótimo/Bom verde, Neutro âmbar, Ruim/Péssimo vermelho.
// carinha(score) -> HTML (SVG 28px) com título e aria-label.
(()=>{const s=document.createElement('style');s.textContent='.face{display:inline-flex;flex:none;vertical-align:middle}.face svg{width:28px;height:28px;display:block}';document.head.appendChild(s)})();
function carinha(score,size){
  if(score==null||isNaN(score)) return '';
  const n=+score, L=n>=88?['Ótimo','#2fae6f','M8.6 14.4c.9 1.7 2.1 2.6 3.4 2.6s2.5-.9 3.4-2.6']:n>=63?['Bom','#7cc47a','M9 15c.8 1.1 1.8 1.7 3 1.7s2.2-.6 3-1.7']
   :n>=38?['Neutro','#e0a93b','M9 15.6h6']:n>=13?['Ruim','#e07a3b','M9 16.6c.8-1.1 1.8-1.7 3-1.7s2.2.6 3 1.7']:['Péssimo','#d4483f','M8.6 17.4c.9-1.7 2.1-2.6 3.4-2.6s2.5.9 3.4 2.6'];
  const sz=size?` style="width:${size}px;height:${size}px"`:'';
  return `<span class="face" role="img" aria-label="${L[0]}" title="${L[0]}"><svg viewBox="0 0 24 24"${sz}><circle cx="12" cy="12" r="10" fill="${L[1]}"/><circle cx="9" cy="9.6" r="1.25" fill="#10231a"/><circle cx="15" cy="9.6" r="1.25" fill="#10231a"/><path d="${L[2]}" fill="none" stroke="#10231a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`}
