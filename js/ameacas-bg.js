// Banners de fundo por elemento (ameaças)
const ELEM_BANNER = {
  "Energia": 'img/embed/ameacas-bg-energia.webp',
  "Morte": 'img/embed/ameacas-bg-morte.webp',
  "Sangue": 'img/embed/ameacas-bg-sangue.webp',
  "Conhecimento": 'img/embed/ameacas-bg-conhecimento.webp',
  "Medo": 'img/embed/ameacas-bg-medo.webp',
  "Realidade": 'img/embed/ameacas-bg-realidade.webp'
};
function bannerElem(el){ return (typeof ELEM_BANNER!=='undefined' && ELEM_BANNER[el]) || ''; }
