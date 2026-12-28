/* Hardened Busuanzi client (PJAX-safe, full-URL referrerPolicy, timeout & cache fallback) */
(function () {
  var CACHE_KEY = 'yumi_bsz_cache_v1';
  var TIMEOUT_MS = 6000;
  var KEYS = ['site_pv', 'page_pv', 'site_uv'];

  function readCache() {
    try {
      var raw = localStorage.getItem(CACHE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function writeCache(data) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        site_pv: data.site_pv,
        site_uv: data.site_uv,
        ts: Date.now()
      }));
    } catch (_) {}
  }

  function renderValues(data, fallbackOnly) {
    for (var i = 0; i < KEYS.length; i++) {
      var k = KEYS[i];
      var valEl = document.getElementById('busuanzi_value_' + k);
      var boxEl = document.getElementById('busuanzi_container_' + k);
      if (valEl) {
        if (data && data[k] !== undefined && data[k] !== null && data[k] !== '') {
          valEl.textContent = String(data[k]);
        } else if (fallbackOnly) {
          valEl.textContent = '-';
        }
      }
      if (boxEl) {
        boxEl.style.display = 'inline';
      }
    }
  }

  function run() {
    var hasAny = false;
    for (var i = 0; i < KEYS.length; i++) {
      if (document.getElementById('busuanzi_value_' + KEYS[i])) {
        hasAny = true;
        break;
      }
    }
    if (!hasAny) return;

    var cbName = 'BusuanziCallback_' + Math.floor(Math.random() * 1e12);
    var done = false;
    var scriptEl = document.createElement('script');

    function cleanup() {
      try { delete window[cbName]; } catch (_) { window[cbName] = undefined; }
      if (scriptEl && scriptEl.parentNode) {
        scriptEl.parentNode.removeChild(scriptEl);
      }
    }

    function onFailure() {
      if (done) return;
      done = true;
      cleanup();
      var cached = readCache();
      renderValues(cached || {}, true);
    }

    var timer = setTimeout(onFailure, TIMEOUT_MS);

    window[cbName] = function (data) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      cleanup();
      if (data && typeof data === 'object') {
        writeCache(data);
        renderValues(data, false);
      } else {
        renderValues(readCache() || {}, true);
      }
    };

    scriptEl.type = 'text/javascript';
    scriptEl.async = true;
    scriptEl.referrerPolicy = 'no-referrer-when-downgrade';
    scriptEl.onerror = function () {
      clearTimeout(timer);
      onFailure();
    };
    scriptEl.src = 'https://busuanzi.ibruce.info/busuanzi?jsonpCallback=' + cbName;
    (document.head || document.documentElement).appendChild(scriptEl);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run, { once: true });
  } else {
    run();
  }
})();
