/* ============================================================
   PassCode download counter — visible badge (hero placement)
   Shows the app's current count under the hero title and above
   the search box, centered. Reads the number through counter.js.

   Load counter.js first, then this file, then call mount(slug):

     <script src="counter.js"></script>
     <script>PasscodeCounter.init('besor3a');</script>
     <script src="passcode_badge.js"></script>
     <script>PasscodeBadge.mount('besor3a');</script>

   No dependencies. If the count cannot be read, nothing is shown.
   ============================================================ */
(function () {
  'use strict';

  var STYLE_ID = 'pc-dl-badge-style';

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent =
      '#pc-dl-badge-wrap{margin:4px auto 16px;text-align:center;' +
      'opacity:0;transition:opacity .35s ease}' +
      '#pc-dl-badge-wrap.pc-dl-badge--on{opacity:1}' +
      '#pc-dl-badge{display:inline-flex;align-items:center;justify-content:center;gap:8px;' +
      'background:#111;color:#fff;' +
      'font:700 15px/1.15 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;' +
      'padding:10px 18px;border-radius:999px;' +
      'box-shadow:0 4px 14px rgba(0,0,0,.14);' +
      'direction:rtl;unicode-bidi:plaintext;max-width:92vw}' +
      '';
    document.head.appendChild(s);
  }

  function mount(slug) {
    if (!slug) return;
    if (!window.PasscodeCounter || !window.PasscodeCounter.getCounts) return;
    if (document.getElementById('pc-dl-badge-wrap')) return;

    window.PasscodeCounter.getCounts().then(function (counts) {
      var n = counts && counts[slug];
      if (n === undefined || n === null) return;

      var anchor = document.querySelector('.hero .searchbar') ||
                   document.querySelector('.searchbar');
      var hero = document.querySelector('.hero');
      if (!(anchor && anchor.parentElement) && !hero) return;

      ensureStyle();

      var wrap = document.createElement('div');
      wrap.id = 'pc-dl-badge-wrap';

      var el = document.createElement('div');
      el.id = 'pc-dl-badge';
      el.setAttribute('aria-label', 'عدد مرات التحميل');
      el.textContent = '⬇️ اتحمّل ' + Number(n).toLocaleString('en-US') + ' مرة';
      wrap.appendChild(el);

      if (anchor && anchor.parentElement) {
        anchor.parentElement.insertBefore(wrap, anchor);
      } else {
        hero.appendChild(wrap);
      }

      requestAnimationFrame(function () {
        wrap.classList.add('pc-dl-badge--on');
      });
    }).catch(function () { /* stay silent */ });
  }

  window.PasscodeBadge = { mount: mount };
})();
