// Живой фон: три мягких пятна, цвета зависят от дня недели
(() => {
  const PALETTES = [ // с понедельника по воскресенье
    ['#7b62b3', '#a3425a', '#4b5fa8'], // аниме
    ['#7b62b3', '#a3425a', '#4b5fa8'], // аниме
    ['#3f6fa8', '#2f8a86', '#6b5b8a'], // полнометражка
    ['#c07a3e', '#b04f7a', '#6b5b8a'], // шоу
    ['#8f1f2b', '#2f5a43', '#3b2a52'], // ужасы
    ['#2f9a9a', '#c99a3a', '#7a6bc0'], // мультик
    ['#7b62b3', '#a3425a', '#4b5fa8']  // аниме
  ];
  document.head.append(Object.assign(document.createElement('style'), {textContent: `
  #ambient{position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none;transition:filter .8s}
  #ambient i{position:absolute;width:110vmax;height:110vmax;border-radius:50%;opacity:.75;
    background:radial-gradient(circle,var(--c) 0%,transparent 62%);transition:opacity .8s}
  #ambient i:nth-child(1){left:-55vmax;top:-55vmax;animation:drift1 19s ease-in-out infinite alternate}
  #ambient i:nth-child(2){right:-60vmax;top:-10vmax;animation:drift2 23s ease-in-out infinite alternate}
  #ambient i:nth-child(3){left:-30vmax;bottom:-65vmax;animation:drift3 29s ease-in-out infinite alternate}
  #ambient.pulse{filter:brightness(1.35) saturate(1.4)}
  @keyframes drift1{to{transform:translate(30vmax,25vmax) scale(1.25)}}
  @keyframes drift2{to{transform:translate(-35vmax,20vmax) scale(.8)}}
  @keyframes drift3{to{transform:translate(25vmax,-30vmax) scale(1.2)}}`}));

  const box = document.createElement('div');
  box.id = 'ambient';
  box.setAttribute('aria-hidden', 'true');
  const colors = PALETTES[(new Date().getDay() + 6) % 7];
  for (const c of colors) {
    const blob = document.createElement('i');
    blob.style.setProperty('--c', c);
    box.append(blob);
  }
  document.body.prepend(box);

  // Короткая вспышка, когда что-то происходит
  let timer;
  window.ambientPulse = () => {
    box.classList.add('pulse');
    clearTimeout(timer);
    timer = setTimeout(() => box.classList.remove('pulse'), 1200);
  };
})();
