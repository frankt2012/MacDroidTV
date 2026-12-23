/* MacDroid TV — small progressive enhancements for the static site. */
(function () {
  'use strict';

  // ---------- Reveal on scroll ----------
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!('IntersectionObserver' in window) || reduceMotion) {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  } else {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    revealEls.forEach(function (el) { observer.observe(el); });
  }

  // ---------- Copy buttons ----------
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand('copy');
        resolve();
      } catch (err) {
        reject(err);
      } finally {
        document.body.removeChild(area);
      }
    });
  }

  document.querySelectorAll('.copy-btn').forEach(function (button) {
    var label = button.querySelector('span');
    var original = label ? label.textContent : '';
    var timer = null;

    button.addEventListener('click', function () {
      var target = document.querySelector(button.getAttribute('data-copy'));
      if (!target) return;
      var text = target.textContent.replace(/\s+$/g, '').replace(/^\s+/g, '');
      copyText(text).then(function () {
        if (label) label.textContent = 'Copied!';
        button.classList.add('copied');
        if (timer) clearTimeout(timer);
        timer = setTimeout(function () {
          if (label) label.textContent = original;
          button.classList.remove('copied');
        }, 1800);
      }).catch(function () {});
    });
  });

  // ---------- Screenshot lightbox ----------
  var dialog = document.getElementById('lightbox');
  var dialogImg = document.getElementById('lightbox-img');
  var dialogCaption = document.getElementById('lightbox-caption');
  var captions = {
    panel: 'Menu bar remote — D-pad, volume, media keys, keyboard button, and quick apps.',
    widget: 'Interactive desktop widget — a working remote on your desktop.',
    settings: 'Settings — menu bar options, launch at login, quick apps, and Local Network help.'
  };

  if (dialog && typeof dialog.showModal === 'function') {
    document.querySelectorAll('[data-lightbox]').forEach(function (button) {
      button.addEventListener('click', function () {
        var img = button.querySelector('img');
        if (!img) return;
        dialogImg.src = img.getAttribute('src');
        dialogImg.alt = img.getAttribute('alt') || '';
        dialogCaption.textContent = captions[button.getAttribute('data-lightbox')] || '';
        dialog.showModal();
      });
    });

    var closeBtn = dialog.querySelector('[data-lightbox-close]');
    if (closeBtn) {
      closeBtn.addEventListener('click', function () { dialog.close(); });
    }
    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', function () {
      dialogImg.removeAttribute('src');
    });
  }

  // ---------- Latest release from GitHub ----------
  function normaliseVersion(tag) {
    return String(tag || '').replace(/^v/i, '').trim();
  }

  function setText(selector, text) {
    document.querySelectorAll(selector).forEach(function (el) {
      el.textContent = text;
    });
  }

  function applyRelease(release) {
    if (!release) return;
    var version = normaliseVersion(release.tag_name);
    if (!version) return;

    setText('[data-version]', 'v' + version);

    var assets = Array.isArray(release.assets) ? release.assets : [];
    var dmg = assets.filter(function (asset) {
      return /\.dmg$/i.test(asset.name || '');
    })[0];
    var downloadURL = dmg && dmg.browser_download_url
      ? dmg.browser_download_url
      : (release.html_url || 'https://github.com/frankt2012/MacDroidTV/releases/latest');

    document.querySelectorAll('[data-download]').forEach(function (link) {
      link.setAttribute('href', downloadURL);
    });

    var dmgName = dmg && dmg.name ? dmg.name : 'MacDroidTV-' + version + '.dmg';
    document.querySelectorAll('[data-dmg-name]').forEach(function (el) {
      el.textContent = dmgName;
    });

    var sizeEl = document.querySelector('[data-dmg-size]');
    if (sizeEl && dmg && dmg.size) {
      sizeEl.textContent = (dmg.size / (1024 * 1024)).toFixed(1) + ' MB';
    }
  }

  fetch('https://api.github.com/repos/frankt2012/MacDroidTV/releases/latest', {
    headers: { Accept: 'application/vnd.github+json' }
  }).then(function (response) {
    if (!response.ok) throw new Error('GitHub API ' + response.status);
    return response.json();
  }).then(applyRelease).catch(function () {
    // Static fallback links in the HTML remain in place.
  });
})();
