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

/* Счёт посещений — только общие числа: сколько людей за день, неделю, месяц и сколько нажало App Store (stats/ в репозитории).
   Номера у посетителя нет: браузер помнит лишь дату прошлого захода и откуда пришли, по дате сервер и понимает, новый ли это человек сегодня.
   #me — ссылка со страницы статистики: не считать этот браузер. */
(() => {
  if (location.host !== 'playsanagi.com' || navigator.webdriver) return;
  const box = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); return v; } catch { return null; } };
  if (location.hash === '#me') { box('me', '1'); history.replaceState(null, '', location.pathname); alert('Готово: заходы с этого браузера больше не считаются.'); }
  if (box('me')) return;
  const go = () => {
    const now = Math.floor(Date.now() / 1000), here = location.pathname.split('/').filter(Boolean).pop() || '';
    let m = {}, ref = ''; try { m = JSON.parse(box('visit')) || {}; } catch {} try { ref = new URL(document.referrer).host; } catch {}
    if (!m.l && ref === location.host) m.l = now - 60; // память закрыта, но человек уже ходит по сайту
    if (!(now - m.l < 1800)) { m.s = new URLSearchParams(location.search).get('from') || here; m.r = ref === location.host ? '' : ref; }
    const send = (e) => navigator.sendBeacon?.('https://stats.playsanagi.com/v', JSON.stringify({ e, p: location.pathname, s: m.s, r: m.r, l: m.l, c: m.c, m: navigator.maxTouchPoints > 1 }));
    send('v'); m.l = now; box('visit', JSON.stringify(m));
    document.addEventListener('click', (e) => { if (e.target.closest?.('a')?.host !== 'apps.apple.com') return; send('t'); m.c = m.l = Math.floor(Date.now() / 1000); box('visit', JSON.stringify(m)); });
  };
  document.prerendering ? document.addEventListener('prerenderingchange', go, { once: true }) : go();
})();
