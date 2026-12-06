/* ============================================================
   PassCode download counter — shared snippet for all 5 apps
   (besor3a, dhkrwny, msryfy, fwtyr-lshqq, souq-samannoud)

   What it counts: a PWA INSTALL, one per device per app.
   There is no "download file" button in any of the apps, so an
   install is the download. The count is recorded when the
   browser fires `appinstalled`, or — for iOS / manual installs,
   where no event fires — on the first launch in standalone
   mode. A localStorage flag makes sure one device counts once.

   No dependencies: plain fetch() against the Supabase REST API
   (same project the بسرعة app already uses). No supabase-js
   needed, so this file works unchanged in all 5 apps.

   Usage (add before </body>, after the app's own <script>):
       <script src="counter.js"></script>
       <script>PasscodeCounter.init('besor3a');</script>
   Use the app's own slug: besor3a | dhkrwny | msryfy |
   fwtyr-lshqq | souq-samannoud.

   IMPORTANT: do NOT call recordInstall() from an install
   button's `userChoice === 'accepted'` branch — that would
   double-count with the `appinstalled` event. `appinstalled`
   is the single source of truth; init() already wires it.
   ============================================================ */
(function () {
  'use strict';

  /* Same Supabase project + anon key the بسرعة app already
     embeds in its own source. The anon key is publishable by
     design; the table is protected by RLS + the SECURITY
     DEFINER increment function (see migration.sql). */
  var SUPABASE_URL = 'https://zhnknxlsfqdcopwhuutg.supabase.co';
  var SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpobmtueGxzZnFkY29wd2h1dXRnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5NDcwMTMsImV4cCI6MjExMTUyMzAxM30.LJonQIyoP_iTw6MNsfUaN_gO7CZZEHKuj8PX3iM_8Yk';

  var RPC_PATH = '/rest/v1/rpc/increment_app_downloads';
  var TABLE_PATH = '/rest/v1/app_downloads?select=app_slug,downloads&order=app_slug.asc';

  function flagKey(slug) { return 'passcode_dl_counted_' + slug; }

  function alreadyCounted(slug) {
    try { return window.localStorage.getItem(flagKey(slug)) === '1'; }
    catch (e) { return false; }
  }

  function markCounted(slug) {
    try { window.localStorage.setItem(flagKey(slug), '1'); }
    catch (e) { /* private mode / storage blocked: count anyway, dedupe just won't stick */ }
  }

  function isStandalone() {
    try {
      if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
    } catch (e) { /* ignore */ }
    return !!(window.navigator && window.navigator.standalone === true);
  }

  function warn(msg, err) {
    if (window.console && window.console.warn) window.console.warn('[counter] ' + msg, err || '');
  }

  /* Record one install for `slug`. Safe to call repeatedly:
     per-device localStorage flag + an in-flight guard mean the
     RPC fires at most once per device. The flag is set ONLY
     after the server confirms, so a failed (offline) attempt
     retries on the next visit instead of being lost. */
  function recordInstall(slug) {
    if (!slug) return Promise.resolve(null);
    if (alreadyCounted(slug)) return Promise.resolve(null);
    if (recordInstall._inFlight) return recordInstall._inFlight;

    var p = fetch(SUPABASE_URL + RPC_PATH, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': 'Bearer ' + SUPABASE_ANON_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ p_app_slug: slug })
    })
      .then(function (res) {
        if (!res.ok) throw new Error('counter HTTP ' + res.status);
        return res.json();
      })
      .then(function (count) {
        markCounted(slug);
        recordInstall._inFlight = null;
        return count; /* the new total for this app */
      })
      .catch(function (err) {
        recordInstall._inFlight = null;
        warn('install not recorded (will retry next visit):', err);
        return null;
      });

    recordInstall._inFlight = p;
    return p;
  }

  /* Read all counts (for the PassCode page / dashboard).
     Returns a promise of { slug: count, ... }; {} on error. */
  function getCounts() {
    return fetch(SUPABASE_URL + TABLE_PATH, {
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': 'Bearer ' + SUPABASE_ANON_KEY
      }
    })
      .then(function (res) {
        if (!res.ok) throw new Error('counter HTTP ' + res.status);
        return res.json();
      })
      .then(function (rows) {
        var out = {};
        (rows || []).forEach(function (r) { out[r.app_slug] = r.downloads; });
        return out;
      })
      .catch(function (err) {
        warn('could not load counts:', err);
        return {};
      });
  }

  /* Wire the app up. Call once, on page load, with the app slug. */
  function init(slug) {
    if (!slug) return;
    /* Android/Chrome: fires when the install actually completes,
       however it was triggered (in-app button or browser menu). */
    window.addEventListener('appinstalled', function () { recordInstall(slug); });
    /* iOS / manual installs: no appinstalled event exists, so the
       first launch in standalone mode is the install signal. */
    if (isStandalone()) recordInstall(slug);
  }

  window.PasscodeCounter = {
    init: init,
    recordInstall: recordInstall,
    getCounts: getCounts,
    isStandalone: isStandalone
  };
})();
