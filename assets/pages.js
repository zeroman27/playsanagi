/* Внутренние страницы: енот подпрыгивает от касания, игры ищутся по названию, автору и длине. */
(() => {
  const rc = document.querySelector('.hi-rc'), q = document.getElementById('q');
  if (rc) {
    rc.addEventListener('click', () => rc.classList.add('hop'));
    rc.addEventListener('animationend', (e) => { if (e.animationName === 'rc-hop') rc.classList.remove('hop'); });
  }
  if (!q) return;
  const form = q.form, items = [...document.querySelectorAll('.shelf li')], chips = [...form.querySelectorAll('button')], none = document.querySelector('.none'), more = document.querySelector('.more');
  let len = '', limit = 60;
  const run = () => {
    const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    let n = 0;
    for (const li of items) {
      const ok = (!len || li.dataset.m === len) && words.every((w) => li.dataset.s.includes(w));
      n += ok; li.hidden = !ok || n > limit;
    }
    none.hidden = n > 0; more.hidden = n <= limit;
  };
  form.hidden = false;
  form.addEventListener('submit', (e) => { e.preventDefault(); q.blur(); });
  q.addEventListener('input', () => { limit = 60; run(); });
  more.firstChild.addEventListener('click', () => { const first = items.filter((x) => !x.hidden).length; limit += 60; run(); items.filter((x) => !x.hidden)[first]?.querySelector('a').focus({ preventScroll: true }); });
  chips.forEach((b) => b.addEventListener('click', () => { len = b.dataset.m; limit = 60; chips.forEach((x) => x.setAttribute('aria-pressed', x === b)); run(); }));
  run();
})();
