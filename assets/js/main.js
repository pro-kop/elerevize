/* ═══════════════════════════════════════════════════════════
   ELEREVIZE — main.js
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ─────────── rok v patičce ─────────── */
  var y = $('#year'); if (y) y.textContent = new Date().getFullYear();

  /* ═══════════ 1. STICKY HEADER + PROGRESS ═══════════ */
  var hdr = $('#hdr'), bar = $('#progress');
  var ticking = false;

  function onScroll() {
    var sy = window.scrollY || document.documentElement.scrollTop;
    hdr.classList.toggle('is-stuck', sy > 12);

    var h = document.documentElement.scrollHeight - window.innerHeight;
    var p = h > 0 ? Math.min(1, Math.max(0, sy / h)) : 0;
    bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  /* ═══════════ 2. MOBILNÍ NAVIGACE ═══════════ */
  var burger = $('#burger'), mob = $('#mobnav');
  function closeMob() {
    burger.setAttribute('aria-expanded', 'false');
    mob.classList.remove('is-open');
    document.body.style.overflow = '';
    setTimeout(function () { if (!mob.classList.contains('is-open')) mob.hidden = true; }, 350);
  }
  function openMob() {
    mob.hidden = false;
    burger.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(function () { mob.classList.add('is-open'); });
    document.body.style.overflow = 'hidden';
  }
  burger.addEventListener('click', function () {
    burger.getAttribute('aria-expanded') === 'true' ? closeMob() : openMob();
  });
  $$('#mobnav a').forEach(function (a) { a.addEventListener('click', closeMob); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') closeMob();
  });

  /* ═══════════ 3. REVEAL ON SCROLL ═══════════ */
  var reveals = $$('.reveal');
  if (RM || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); ro.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { ro.observe(el); });
  }

  /* ═══════════ 4. AKTIVNÍ POLOŽKA V NAVIGACI ═══════════ */
  var sections = $$('main section[id]');
  var navlinks = {};
  $$('.navlink').forEach(function (a) { navlinks[a.getAttribute('href').slice(1)] = a; });

  if ('IntersectionObserver' in window) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var link = navlinks[en.target.id];
        if (!link) return;
        if (en.isIntersecting) {
          $$('.navlink').forEach(function (a) { a.classList.remove('is-active'); });
          link.classList.add('is-active');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { so.observe(s); });
  }

  /* ═══════════ 5. POČÍTADLA ═══════════ */
  function countUp(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
    if (RM) { el.textContent = target.toFixed(dec).replace('.', ','); return; }
    var dur = 1500, t0 = null;
    function tick(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * e).toFixed(dec).replace('.', ',');
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  var counters = $$('[data-count]');
  if ('IntersectionObserver' in window) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { countUp(en.target); co.unobserve(en.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { co.observe(el); });
  } else counters.forEach(countUp);

  /* ═══════════ 6. SCRAMBLE TEXT ═══════════ */
  (function () {
    var scr = $('[data-scramble]');
    if (!scr) return;
    var final = scr.getAttribute('data-scramble');
    scr.textContent = final;                 // text je v DOM od začátku (SEO + žádný prázdný stav)
    if (RM) return;

    var POOL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/\\|<>#*+=%';
    var chars = Array.prototype.slice.call(final);
    var plan = chars.map(function (ch, i) {
      var s0 = 60 + i * 55 + Math.random() * 90;   // ms, kdy se znak "rozsype"
      return { ch: ch, s: s0, e: s0 + 260 + Math.random() * 320 };
    });
    var t0 = null;

    function frame(t) {
      if (t0 === null) t0 = t;
      var el = t - t0, out = '', done = 0;
      for (var i = 0; i < plan.length; i++) {
        var q = plan[i];
        if (el >= q.e) { done++; out += q.ch; }
        else if (el >= q.s) { out += '<i class="scr">' + POOL.charAt((Math.random() * POOL.length) | 0) + '</i>'; }
        else { out += q.ch; }
      }
      if (done === plan.length) { scr.textContent = final; return; }
      scr.innerHTML = out;
      requestAnimationFrame(frame);
    }
    setTimeout(function () { requestAnimationFrame(frame); }, 420);
  })();

  /* ═══════════ 7. MAGNETICKÁ TLAČÍTKA ═══════════ */
  if (!RM && window.matchMedia('(hover:hover)').matches) {
    $$('[data-magnetic]').forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * 0.22;
        var yy = (e.clientY - r.top - r.height / 2) * 0.32;
        el.style.transform = 'translate(' + x.toFixed(2) + 'px,' + (yy - 2).toFixed(2) + 'px)';
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });
  }

  /* ═══════════ 8. SPOTLIGHT (karty + formulář) ═══════════ */
  if (!RM && window.matchMedia('(hover:hover)').matches) {
    $$('.pcard, .form__box').forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* ═══════════ 9. MARQUEE — zdvojení sady ═══════════ */
  var track = $('[data-marquee]');
  if (track) {
    var set = track.firstElementChild;
    var clone = set.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    track.appendChild(clone);
  }

  /* ═══════════ 10. HERO CANVAS — technická mřížka + impulzy ═══════════ */
  (function () {
    var cv = $('#grid');
    if (!cv || RM) { if (cv) cv.style.display = 'none'; return; }
    var ctx = cv.getContext('2d');
    var W = 0, H = 0, DPR = 1, cols = 0, rows = 0;
    var STEP = 46;
    var mouse = { x: -9999, y: -9999 };
    var pulses = [];
    var raf = null, visible = true;

    function resize() {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      var r = cv.getBoundingClientRect();
      W = r.width; H = r.height;
      cv.width = Math.floor(W * DPR);
      cv.height = Math.floor(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      cols = Math.ceil(W / STEP) + 1;
      rows = Math.ceil(H / STEP) + 1;
    }

    function spawn() {
      var horiz = Math.random() < 0.5;
      pulses.push({
        h: horiz,
        i: Math.floor(Math.random() * (horiz ? rows : cols)),
        p: horiz ? -0.1 : -0.1,
        sp: 0.0022 + Math.random() * 0.0034,
        len: 0.10 + Math.random() * 0.16,
        dir: Math.random() < 0.5 ? 1 : -1
      });
      if (pulses.length > 9) pulses.shift();
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);

      /* mřížka */
      ctx.lineWidth = 1;
      for (var c = 0; c < cols; c++) {
        var x = c * STEP + 0.5;
        ctx.strokeStyle = 'rgba(255,255,255,0.028)';
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      }
      for (var r2 = 0; r2 < rows; r2++) {
        var yy = r2 * STEP + 0.5;
        ctx.strokeStyle = 'rgba(255,255,255,0.028)';
        ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke();
      }

      /* uzly + reakce na kurzor */
      for (var c2 = 0; c2 < cols; c2++) {
        for (var r3 = 0; r3 < rows; r3++) {
          var nx = c2 * STEP, ny = r3 * STEP;
          var dx = nx - mouse.x, dy = ny - mouse.y;
          var d2 = dx * dx + dy * dy;
          var near = d2 < 26000 ? 1 - d2 / 26000 : 0;
          if (near > 0.02) {
            ctx.fillStyle = 'rgba(125,184,238,' + (near * 0.62).toFixed(3) + ')';
            ctx.beginPath(); ctx.arc(nx, ny, 1 + near * 2.1, 0, 6.2832); ctx.fill();
          } else if ((c2 + r3) % 6 === 0) {
            ctx.fillStyle = 'rgba(255,255,255,0.05)';
            ctx.fillRect(nx - 0.8, ny - 0.8, 1.6, 1.6);
          }
        }
      }

      /* proudové impulzy po linkách */
      for (var i = pulses.length - 1; i >= 0; i--) {
        var pu = pulses[i];
        pu.p += pu.sp;
        if (pu.p - pu.len > 1.15) { pulses.splice(i, 1); continue; }

        var a = Math.max(0, pu.p - pu.len), b = Math.min(1, pu.p);
        if (b <= 0) continue;

        var g;
        if (pu.h) {
          var yl = pu.i * STEP + 0.5;
          var x1 = (pu.dir > 0 ? a : 1 - a) * W, x2 = (pu.dir > 0 ? b : 1 - b) * W;
          g = ctx.createLinearGradient(x1, 0, x2, 0);
          g.addColorStop(0, 'rgba(88,150,207,0)');
          g.addColorStop(0.72, 'rgba(88,150,207,0.42)');
          g.addColorStop(1, 'rgba(150,205,255,0.85)');
          ctx.strokeStyle = g; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(x1, yl); ctx.lineTo(x2, yl); ctx.stroke();
          ctx.fillStyle = 'rgba(170,215,255,0.9)';
          ctx.beginPath(); ctx.arc(x2, yl, 1.9, 0, 6.2832); ctx.fill();
        } else {
          var xl = pu.i * STEP + 0.5;
          var y1 = (pu.dir > 0 ? a : 1 - a) * H, y2 = (pu.dir > 0 ? b : 1 - b) * H;
          g = ctx.createLinearGradient(0, y1, 0, y2);
          g.addColorStop(0, 'rgba(88,150,207,0)');
          g.addColorStop(0.72, 'rgba(88,150,207,0.42)');
          g.addColorStop(1, 'rgba(150,205,255,0.85)');
          ctx.strokeStyle = g; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(xl, y1); ctx.lineTo(xl, y2); ctx.stroke();
          ctx.fillStyle = 'rgba(170,215,255,0.9)';
          ctx.beginPath(); ctx.arc(xl, y2, 1.9, 0, 6.2832); ctx.fill();
        }
      }

      raf = requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener('resize', function () { resize(); }, { passive: true });
    window.addEventListener('mousemove', function (e) {
      var r = cv.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    }, { passive: true });
    window.addEventListener('mouseout', function () { mouse.x = mouse.y = -9999; }, { passive: true });

    var spawner = setInterval(function () { if (visible) spawn(); }, 620);
    for (var k = 0; k < 3; k++) spawn();
    raf = requestAnimationFrame(draw);

    /* pauza mimo viewport / záložku */
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        visible = en[0].isIntersecting;
        if (visible && !raf) raf = requestAnimationFrame(draw);
        if (!visible && raf) { cancelAnimationFrame(raf); raf = null; }
      }, { threshold: 0 }).observe(cv);
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { if (raf) { cancelAnimationFrame(raf); raf = null; } }
      else if (!raf && visible) raf = requestAnimationFrame(draw);
    });
    window.addEventListener('pagehide', function () { clearInterval(spawner); });
  })();


  /* ═══════════ 12. LIGHTBOX GALERIE ═══════════ */
  (function () {
    var lb = $('#lightbox');
    var btns = $$('.shot__btn');
    if (!lb || !btns.length) return;

    var img = $('#lbImg'), t = $('#lbTitle'), d = $('#lbDesc'), c = $('#lbCount');
    var bClose = $('#lbClose'), bPrev = $('#lbPrev'), bNext = $('#lbNext');
    var idx = 0, opener = null;

    /* data se čtou z DOM galerie (data-full / data-full-webp na tlačítku) */
    var items = btns.map(function (b) {
      var jpg = b.getAttribute('data-full') || b.querySelector('img').getAttribute('src');
      return {
        jpg: jpg,
        webp: b.getAttribute('data-full-webp') || jpg,
        title: b.querySelector('.shot__t').textContent.trim(),
        desc: b.querySelector('.shot__d').textContent.trim()
      };
    });

    var supportsWebp = (function () {
      try {
        var cv = document.createElement('canvas');
        return cv.toDataURL('image/webp').indexOf('data:image/webp') === 0;
      } catch (e) { return false; }
    })();

    function show(i) {
      idx = (i + items.length) % items.length;
      var it = items[idx];
      img.src = supportsWebp ? it.webp : it.jpg;
      img.alt = it.title + ' — ' + it.desc;
      t.textContent = it.title;
      d.textContent = it.desc;
      c.textContent = (idx + 1) + ' / ' + items.length;
      /* přednačtení sousedů */
      [items[(idx + 1) % items.length], items[(idx - 1 + items.length) % items.length]]
        .forEach(function (n) { var p = new Image(); p.src = supportsWebp ? n.webp : n.jpg; });
    }

    function open(i, from) {
      opener = from || null;
      lb.hidden = false;
      lb.setAttribute('aria-hidden', 'false');
      show(i);
      requestAnimationFrame(function () { lb.classList.add('is-open'); });
      document.body.style.overflow = 'hidden';
      bClose.focus();
    }

    function close() {
      lb.classList.remove('is-open');
      lb.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      setTimeout(function () {
        if (!lb.classList.contains('is-open')) { lb.hidden = true; img.src = ''; }
      }, 320);
      if (opener) opener.focus();
    }

    btns.forEach(function (b, i) {
      b.addEventListener('click', function () { open(i, b); });
    });
    bClose.addEventListener('click', close);
    bPrev.addEventListener('click', function () { show(idx - 1); });
    bNext.addEventListener('click', function () { show(idx + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });

    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); show(idx + 1); }
      else if (e.key === 'Tab') {
        /* jednoduchá past na fokus uvnitř lightboxu */
        var f = [bClose, bPrev, bNext];
        var i = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });

    /* swipe na dotyku */
    var x0 = null, y0 = null;
    lb.addEventListener('touchstart', function (e) {
      x0 = e.changedTouches[0].clientX; y0 = e.changedTouches[0].clientY;
    }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      var dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)) show(idx + (dx < 0 ? 1 : -1));
      x0 = y0 = null;
    }, { passive: true });
  })();

  /* ═══════════ 11. FORMULÁŘ ═══════════ */
  (function () {
    var form = $('#poptavkaForm');
    if (!form) return;
    var btn = $('#submitBtn');
    var status = $('#formStatus');

    var ALLOWED = ['cz', 'sk', 'com', 'eu'];
    var RE_MAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

    function setErr(name, msg) {
      var span = form.querySelector('[data-err="' + name + '"]');
      if (!span) return;
      var field = span.closest('.field');
      span.textContent = msg || '';
      if (field) field.classList.toggle('is-err', !!msg);
      if (field && !msg) {
        var input = field.querySelector('input,textarea');
        if (input && input.value.trim()) field.classList.add('is-ok');
      } else if (field) field.classList.remove('is-ok');
    }

    function validate(name, value) {
      var v = (value || '').trim();
      switch (name) {
        case 'name':
          if (!v) return 'Vyplňte prosím jméno a příjmení.';
          if (v.length < 3) return 'Zadejte celé jméno.';
          return '';
        case 'phone':
          if (!v) return 'Vyplňte prosím telefon.';
          if (v.replace(/[^\d]/g, '').length < 9) return 'Telefonní číslo vypadá neúplně.';
          return '';
        case 'email':
          if (!v) return 'Vyplňte prosím e-mail.';
          if (!RE_MAIL.test(v)) return 'E-mail nemá platný formát.';
          var tld = v.split('.').pop().toLowerCase();
          if (ALLOWED.indexOf(tld) === -1) {
            return 'Doména .' + tld + ' není podporovaná. Použijte adresu končící na .cz, .sk, .com nebo .eu.';
          }
          return '';
        default:
          return '';
      }
    }

    ['name', 'phone', 'email'].forEach(function (n) {
      var el = form.elements[n];
      if (!el) return;
      el.addEventListener('blur', function () { setErr(n, validate(n, el.value)); });
      el.addEventListener('input', function () {
        var field = el.closest('.field');
        if (field && field.classList.contains('is-err')) setErr(n, validate(n, el.value));
      });
    });

    function say(kind, msg) {
      status.className = 'form__status is-on ' + kind;
      status.textContent = msg;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      status.className = 'form__status';

      var data = {
        name: form.elements.name.value.trim(),
        phone: form.elements.phone.value.trim(),
        email: form.elements.email.value.trim(),
        message: form.elements.message.value.trim(),
        website: form.elements.website ? form.elements.website.value : ''
      };

      var bad = false;
      ['name', 'phone', 'email'].forEach(function (n) {
        var m = validate(n, data[n]);
        setErr(n, m);
        if (m) bad = true;
      });

      var capField = form.querySelector('.field--cap');
      var token = '';
      var tokenInput = form.querySelector('[name="cf-turnstile-response"]');
      if (tokenInput) token = tokenInput.value;

      if (!token) {
        capField.classList.add('is-err');
        form.querySelector('[data-err="captcha"]').textContent = 'Potvrďte prosím, že nejste robot.';
        bad = true;
      } else {
        capField.classList.remove('is-err');
        form.querySelector('[data-err="captcha"]').textContent = '';
      }

      if (bad) {
        var firstErr = form.querySelector('.is-err');
        if (firstErr) firstErr.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' });
        return;
      }

      data.token = token;

      btn.disabled = true;
      btn.classList.add('is-loading');

      fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, body: j }; }); })
        .then(function (res) {
          if (res.ok && res.body.ok) {
            form.reset();
            $$('.field', form).forEach(function (f) { f.classList.remove('is-ok', 'is-err'); });
            say('ok', 'Děkuji, poptávka odešla. Ozvu se nejpozději do 24 hodin — obvykle dřív.');
            if (window.turnstile) window.turnstile.reset();
          } else {
            say('bad', (res.body && res.body.error) || 'Zprávu se nepodařilo odeslat. Zkuste to prosím znovu, nebo zavolejte.');
            if (window.turnstile) window.turnstile.reset();
          }
        })
        .catch(function () {
          say('bad', 'Spojení se serverem selhalo. Zkuste to prosím znovu, nebo mi rovnou zavolejte.');
          if (window.turnstile) window.turnstile.reset();
        })
        .then(function () {
          btn.disabled = false;
          btn.classList.remove('is-loading');
        });
    });
  })();

})();
