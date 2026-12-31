/* Меню и список языков закрываются касанием мимо и клавишей Esc; открыто всегда что-то одно. */
(() => {
  const all = [...document.querySelectorAll('.bar details')], shut = (but) => all.forEach((d) => { if (d !== but) d.open = false; });
  document.addEventListener('click', (e) => shut(e.target.closest?.('.bar details')));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(); });
})();

/* Пришли с короткого адреса (/threads/ и другие): метка площадки едет по сайту в самой ссылке, ?from=…,
   чтобы кнопка App Store на любой странице несла ту же кампанию. Ничего не храним и никуда не отправляем. */
(() => {
  const from = /^[a-z0-9-]{2,30}$/.exec(new URLSearchParams(location.search).get('from') || '')?.[0];
  if (!from) return;
  for (const a of document.links) {
    if (a.host === 'apps.apple.com') a.href = a.href.replace(/([?&]ct=)web-[\w-]+/, `$1${from}`);
    else if (a.origin === location.origin && !a.getAttribute('href').startsWith('#')) { const u = new URL(a.href); u.searchParams.set('from', from); a.href = u.href; }
  }
})();
