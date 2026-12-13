(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

  const LANG_KEY = 'm1lwh_lang';
  const SOUND_KEY = 'm1lwh_sound';
  const VOL_KEY = 'm1lwh_music_vol';
  const NICK_KEY = 'm1lwh_nick';
  const TERM_POS_KEY = 'm1lwh_term_pos';
  const TERM_SIZE_KEY = 'm1lwh_term_size';
  const TERM_MODE_KEY = 'm1lwh_term_mode';
  const TERM_DOCK_KEY = 'm1lwh_term_dock';
  const TERM_FS_KEY = 'm1lwh_term_fullscreen';
  const DEFAULT_SONG_KEY = 'm1lwh_default_song';
  const TERM_MIN_W = 320;
  const TERM_MIN_H = 240;
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = window.matchMedia('(pointer: fine)').matches;
  const T = ms => (REDUCED ? Math.round(ms * 0.3) : ms);

  const DISCORD_USER = 'm1lwhs';
  const GITHUB_URL = 'https://github.com/m1lwh';
  const TELEGRAM_URL = 'https://t.me/m1lwh';
  const MUSIC_TRACKS = [
    { src: 'assets/music/Blonde Redhead - For the Damaged Coda.mp3', title: 'For the Damaged Coda', artist: 'Blonde Redhead' },
    { src: 'assets/music/shadowmixed_-_it_s_like_i_m_not_even_here_(mp3.pm).mp3', title: "it's like i'm not even here", artist: 'shadowmixed' },
  ];
  let lang = 'ru';
  let soundOn = localStorage.getItem(SOUND_KEY) === '1';
  let musicOn = false;
  let musicVol = Math.min(100, Math.max(0, parseInt(localStorage.getItem(VOL_KEY) || '8', 10) || 8));
  let nick = (localStorage.getItem(NICK_KEY) || 'm1lwh').slice(0, 16);

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const t = key => (I18N[key] ? I18N[key][lang] ?? I18N[key].ru : key);
  const arrayT = key => t(key) || [];

  


  function detectLang() {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'ru' || saved === 'en') return saved;
    return (navigator.language || 'ru').toLowerCase().startsWith('ru') ? 'ru' : 'en';
  }

  function applyI18n() {
    document.documentElement.lang = lang;

    $$('[data-i18n]').forEach(el => {
      const k = el.getAttribute('data-i18n');
      if (I18N[k]) el.innerHTML = I18N[k][lang] ?? I18N[k].ru;
    });
    $$('[data-i18n-attr]').forEach(el => {
      const [attr, k] = el.getAttribute('data-i18n-attr').split('|');
      if (I18N[k]) el.setAttribute(attr, I18N[k][lang] ?? I18N[k].ru);
    });

    document.title = t('doc_title');
    $('meta[name="description"]')?.setAttribute('content', t('doc_desc'));
    $('meta[name="keywords"]')?.setAttribute('content', t('doc_keywords'));
    $('meta[property="og:description"]')?.setAttribute('content', t('doc_desc'));
    $('meta[name="twitter:description"]')?.setAttribute('content', t('doc_desc'));

    const sw = $('.lang-switch');
    if (sw) sw.dataset.lang = lang;
    $$('.lang-switch button, #preloader .lang-btn').forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
    });

    if (window.__term && window.__term.body) window.__term.rebuild();
    if (window.__palette) window.__palette.rebuild();
    spinHeroBadge(false);
  }

  function spinHeroBadge(animate) {
    const el = $('[data-hero-badge]');
    if (!el) return;
    const a = I18N.hero_badge_a?.[lang] || I18N.hero_badge_a?.ru;
    const b = I18N.hero_badge_b?.[lang] || I18N.hero_badge_b?.ru;
    if (!a || !b) return;
    let text = el.textContent;
    for (let i = 0; i < 12; i++) {
      const next = pick(a) + ' ' + pick(b);
      if (next !== el.textContent) {
        text = next;
        break;
      }
    }
    el.textContent = text;
    const badge = el.closest('.hero-badge');
    if (!badge) return;
    badge.classList.remove('swap');
    if (animate && !REDUCED) {
      void badge.offsetWidth;
      badge.classList.add('swap');
    }
  }

  function setLang(next) {
    if (next === lang) return;
    lang = next;
    localStorage.setItem(LANG_KEY, lang);
    const main = $('main');
    main?.style.setProperty('transition', 'opacity 0.18s ease');
    main?.style.setProperty('opacity', '0');
    setTimeout(() => {
      applyI18n();
      toast(t('toast_lang'), 'check');
      requestAnimationFrame(() => {
        main?.style.setProperty('opacity', '1');
        setTimeout(() => main?.style.removeProperty('transition'), 220);
      });
    }, 160);
  }

  


  function toast(message, icon = 'check') {
    const wrap = $('#toasts');
    if (!wrap) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<svg class="icon" aria-hidden="true"><use href="#i-${icon}"></use></svg><span></span>`;
    el.querySelector('span').textContent = message;
    wrap.appendChild(el);
    const existing = $$('.toast', wrap);
    if (existing.length > 3) existing[0].remove();
    setTimeout(() => {
      el.classList.add('leaving');
      setTimeout(() => el.remove(), 320);
    }, 2600);
  }

  


  function copyText(text, okMsg, failMsg) {
    const done = () => toast(okMsg || t('copied'), 'check');
    const fail = () => toast(failMsg || t('copy_fail'), 'x');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => legacyCopy(text) && done() || fail());
    } else {
      legacyCopy(text) ? done() : fail();
    }
  }

  function legacyCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  }

  function copyWithFeedback(el, text) {
    copyText(text);
    el.classList.add('copied');
    setTimeout(() => el.classList.remove('copied'), 1600);
  }

  


  let actx = null;
  function audio() {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      actx = new AC();
    }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }

  function blip(freq = 660, dur = 0.07, type = 'sine', gain = 0.06, when = 0) {
    const ctx = audio();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const start = ctx.currentTime + when;
    g.gain.setValueAtTime(gain, start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  function clickSound() {
    if (!soundOn) return;
    blip(760, 0.05, 'triangle', 0.03);
  }
  function hoverSound() {
    if (!soundOn) return;
    blip(920, 0.03, 'sine', 0.015);
  }
  function successSound() {
    if (!soundOn) return;
    blip(660, 0.08, 'sine', 0.045);
    setTimeout(() => blip(990, 0.09, 'sine', 0.04), 90);
  }
  function failSound() {
    if (!soundOn) return;
    blip(220, 0.14, 'sawtooth', 0.03);
  }
  function toggleSound() {
    soundOn = !soundOn;
    localStorage.setItem(SOUND_KEY, soundOn ? '1' : '0');
    $$('.sound-toggle').forEach(b => {
      b.setAttribute('aria-pressed', String(soundOn));
      b.classList.toggle('off', !soundOn);
    });
    if (soundOn) successSound();
    toast(t(soundOn ? 'toast_sound_on' : 'toast_sound_off'), soundOn ? 'volume-2' : 'volume-x');
    if (window.__palette) window.__palette.rebuild();
  }

  


  let musicEl = null;
  let musicIdx = 0;
  let musicShuffle = false;
  let musicRepeat = false;
  let musicDefault = null;
  let musicSeeking = false;
  let detachAutoplay = null;

  const fmtTime = s => {
    if (!isFinite(s) || s < 0) s = 0;
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return m + ':' + String(sec).padStart(2, '0');
  };

  function initMusicEl() {
    if (musicEl) return musicEl;
    const el = new Audio();
    el.volume = musicVol / 100;
    el.preload = 'metadata';
    el.addEventListener('timeupdate', updateMusicUI);
    el.addEventListener('loadedmetadata', updateMusicUI);
    el.addEventListener('ended', onTrackEnded);
    el.addEventListener('play', syncMusicUI);
    el.addEventListener('pause', syncMusicUI);
    musicEl = el;
    return el;
  }

  function randomTrackIdx(exclude) {
    if (MUSIC_TRACKS.length < 2) return 0;
    let idx = Math.floor(Math.random() * MUSIC_TRACKS.length);
    if (idx === exclude) idx = (idx + 1) % MUSIC_TRACKS.length;
    return idx;
  }

  function setTrack(idx, autoplay = true) {
    if (!MUSIC_TRACKS[idx]) return;
    musicIdx = idx;
    const el = initMusicEl();
    if (el.src) el.pause();
    el.src = MUSIC_TRACKS[idx].src;
    el.currentTime = 0;
    renderMusicUI();
    if (autoplay) el.play().catch(() => {});
  }

  function nextTrack() {
    let idx;
    if (musicShuffle) idx = randomTrackIdx(musicIdx);
    else idx = (musicIdx + 1) % MUSIC_TRACKS.length;
    setTrack(idx, true);
  }

  function prevTrack() {
    const el = initMusicEl();
    if (el.currentTime > 3) {
      el.currentTime = 0;
      return;
    }
    setTrack((musicIdx - 1 + MUSIC_TRACKS.length) % MUSIC_TRACKS.length, true);
  }

  function onTrackEnded() {
    const el = initMusicEl();
    if (musicRepeat) {
      el.currentTime = 0;
      el.play().catch(() => {});
      return;
    }
    nextTrack();
  }

  function setMusicVol(v) {
    musicVol = clamp(Math.round(Number(v) || 0), 0, 100);
    localStorage.setItem(VOL_KEY, String(musicVol));
    if (musicEl) musicEl.volume = musicVol / 100;
    const slider = $('#music-vol');
    if (slider) {
      slider.value = musicVol;
      slider.style.setProperty('--fill', musicVol + '%');
    }
    const label = $('#music-vol-val');
    if (label) label.textContent = musicVol + '%';
  }

  function updateMusicUI() {
    const el = musicEl;
    const seek = $('#music-seek');
    if (!el || !seek) return;
    const dur = el.duration || 0;
    const cur = el.currentTime || 0;
    seek.max = 1000;
    if (!musicSeeking) seek.value = dur ? Math.round((cur / dur) * 1000) : 0;
    seek.style.setProperty('--fill', (dur ? (cur / dur) * 100 : 0) + '%');
    const ct = $('#music-cur');
    const dt = $('#music-dur');
    if (ct) ct.textContent = fmtTime(cur);
    if (dt) dt.textContent = dur ? fmtTime(dur) : '0:00';
  }

  function renderMusicUI() {
    const track = MUSIC_TRACKS[musicIdx];
    const tt = $('#music-title');
    const ta = $('#music-artist');
    if (track) {
      if (tt) tt.textContent = track.title;
      if (ta) ta.textContent = track.artist;
    }
    $$('.music-item').forEach(item => {
      const idx = +item.dataset.idx;
      item.classList.toggle('active', idx === musicIdx);
      const star = item.querySelector('.music-item-star');
      if (star) {
        const isDef = musicDefault !== null && musicDefault === idx;
        star.classList.toggle('on', isDef);
        star.setAttribute('aria-pressed', String(isDef));
        star.setAttribute('aria-label', t(isDef ? 'a_music_star_on' : 'a_music_star'));
      }
    });
    const starBtn = $('#music-star');
    if (starBtn) {
      const isDef = musicDefault !== null && musicDefault === musicIdx;
      starBtn.classList.toggle('on', isDef);
      starBtn.setAttribute('aria-pressed', String(isDef));
      starBtn.setAttribute('aria-label', t(isDef ? 'a_music_star_on' : 'a_music_star'));
    }
    syncMusicUI();
  }

  function syncMusicUI() {
    const el = musicEl;
    const playing = !!el && !el.paused && !el.ended;
    $$('.music-toggle').forEach(b => b.setAttribute('aria-pressed', String(musicOn)));
    const pp = $('#music-pp');
    if (pp) {
      pp.classList.toggle('playing', playing);
      pp.setAttribute('aria-pressed', String(playing));
    }
    const sh = $('#music-shuffle');
    if (sh) sh.setAttribute('aria-pressed', String(musicShuffle));
    const rep = $('#music-repeat');
    if (rep) rep.setAttribute('aria-pressed', String(musicRepeat));
    setMusicVol(musicVol);
  }

  function autoplayMusic() {
    if (!musicOn) return;
    const el = initMusicEl();
    if (!el.src) return;
    if (detachAutoplay) { detachAutoplay(); detachAutoplay = null; }
    const kick = () => {
      if (!musicOn) return;
      el.play().then(() => {
        if (detachAutoplay) { detachAutoplay(); detachAutoplay = null; }
      }).catch(() => {});
    };
    const detach = () => {
      document.removeEventListener('click', kick);
      document.removeEventListener('keydown', kick);
      document.removeEventListener('scroll', kick);
      document.removeEventListener('touchstart', kick);
    };
    detachAutoplay = detach;
    el.play().then(() => {
      if (detachAutoplay) { detachAutoplay(); detachAutoplay = null; }
    }).catch(() => {
      document.addEventListener('click', kick);
      document.addEventListener('keydown', kick);
      document.addEventListener('scroll', kick, { passive: true });
      document.addEventListener('touchstart', kick, { passive: true });
    });
  }

  function initMusic() {
    const saved = localStorage.getItem(DEFAULT_SONG_KEY);
    musicDefault = (saved === '0' || saved === '1') ? +saved : null;
    const first = musicDefault !== null ? musicDefault : randomTrackIdx();
    setTrack(first, false);
  }

  function toggleMusic() {
    musicOn = !musicOn;
    const el = initMusicEl();
    if (musicOn) {
      if (!el.src) setTrack(musicDefault !== null ? musicDefault : 0, false);
      autoplayMusic();
      successSound();
    } else {
      if (detachAutoplay) { detachAutoplay(); detachAutoplay = null; }
      el.pause();
    }
    syncMusicUI();
    toast(t(musicOn ? 'toast_music_on' : 'toast_music_off'), 'music');
    if (window.__palette) window.__palette.rebuild();
  }

  function openMusicPop(force) {
    const pop = $('#music-pop');
    if (!pop) return;
    const willOpen = force !== undefined ? force : !pop.classList.contains('open');
    pop.classList.toggle('open', willOpen);
    const btn = $('#music-btn');
    if (btn) btn.setAttribute('aria-expanded', String(willOpen));
  }

  function errBeep() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      [[330, 0], [1180, 0.15]].forEach(([freq, t0]) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'square';
        o.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, ctx.currentTime + t0);
        g.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t0 + 0.18);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(ctx.currentTime + t0);
        o.stop(ctx.currentTime + t0 + 0.22);
      });
    } catch (e) {}
  }

  function initPreloader() {
    const pre = $('#preloader');
    if (!pre) return;
    const fill = $('.preloader-bar-fill', pre);
    const status = $('.preloader-status', pre);
    document.documentElement.classList.add('preloading');
    applyI18n();
    const dur = REDUCED ? 120 : 900;
    const startT = performance.now();
    const step = now => {
      const p = Math.min(1, (now - startT) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      if (fill) fill.style.width = (eased * 100).toFixed(1) + '%';
      if (status) status.textContent = `${t('preload_load')}…`;
      if (p < 1) requestAnimationFrame(step);
      else hide();
    };
    requestAnimationFrame(step);
    function hide() {
      pre.classList.add('done');
      document.documentElement.classList.remove('preloading');
      setTimeout(() => pre.remove(), 620);
    }
  }

  


  function initParallax() {
    if (REDUCED) return;
    const bg = $('.bg-aurora');
    const heroBg = $('.hero-bg img');
    let tx = 0, ty = 0, cx = 0, cy = 0;
    window.addEventListener('mousemove', e => {
      tx = (e.clientX / innerWidth - 0.5) * 26;
      ty = (e.clientY / innerHeight - 0.5) * 18;
    }, { passive: true });
    const loop = () => {
      cx += (tx - cx) * 0.045;
      cy += (ty - cy) * 0.045;
      if (bg) bg.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      requestAnimationFrame(loop);
    };
    loop();
    if (heroBg) {
      window.addEventListener('scroll', () => {
        const rect = $('.hero').getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < innerHeight) {
          heroBg.style.transform = `translateY(${-rect.top * 0.14}px) scale(1.1)`;
        }
      }, { passive: true });
    }
  }

  


  function initMagnetic() {
    if (REDUCED || !FINE) return;
    $$('.btn, .icon-btn, .contact').forEach(el => {
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - r.left - r.width / 2) * 0.22;
        const dy = (e.clientY - r.top - r.height / 2) * 0.28;
        el.style.transform = `translate(${dx}px, ${dy}px)`;
      });
      el.addEventListener('mouseleave', () => {
        el.style.transition = 'transform 0.4s cubic-bezier(0.22,1,0.36,1)';
        el.style.transform = '';
        setTimeout(() => { el.style.transition = ''; }, 420);
      });
    });
  }

  


  function initTilt() {
    if (REDUCED || !FINE) return;
    const rest = 'transform 0.5s cubic-bezier(0.22,1,0.36,1), box-shadow 0.4s var(--ease), border-color 0.4s var(--ease)';
    const moving = 'transform 0.12s ease-out, box-shadow 0.4s var(--ease), border-color 0.4s var(--ease)';
    $$('.project-card, .game-card, .phil-card').forEach(card => {
      card.addEventListener('mouseenter', () => { card.style.transition = moving; });
      card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        const rx = (0.5 - py) * 7;
        const ry = (px - 0.5) * 9;
        card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        card.style.transform = `translateY(-4px) perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transition = rest;
        card.style.transform = '';
      });
    });
  }

  


  function initReveal() {
    const els = $$('[data-reveal]');
    if (REDUCED) {
      els.forEach(el => el.classList.add('revealed'));
      return;
    }
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          en.target.classList.add('revealed');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    els.forEach((el, i) => {
      el.style.setProperty('--reveal-delay', `${(i % 6) * 0.07}s`);
      io.observe(el);
    });
  }

  


  function buildMarquee() {
    const track = $('#marquee-track');
    if (!track) return;
    const items = [
      { n: 'Java', s: 'assets/brand/java.svg' },
      { n: 'Python', s: 'assets/brand/python.svg' },
      { n: 'Git', s: 'assets/brand/git.svg' },
      { n: 'GitHub', s: '#i-github' },
      { n: 'Linux', s: 'assets/brand/linux.svg' },
      { n: 'Debian', s: 'assets/brand/debian.svg' },
      { n: 'Bash', s: '#i-terminal' },
      { n: 'JSON', s: '#b-json' },
      { n: 'YAML', s: '#b-yaml' },
      { n: 'Minecraft', s: '#b-minecraft' },
      { n: 'Fabric', s: '#i-package' },
      { n: 'Gradle', s: '#i-git-branch' },
    ];
    const render = () => items.map(it => {
      const solid = it.s === '#b-minecraft' ? ' icon-solid' : '';
      const icon = it.s.startsWith('#')
        ? `<svg class="icon${solid}" aria-hidden="true"><use href="${it.s}"></use></svg>`
        : `<img src="${it.s}" alt="" aria-hidden="true">`;
      return `<span>${icon}${it.n}</span>`;
    }).join('');
    track.innerHTML = render() + render();
  }

  


  function initJourney() {
    const journey = $('.journey');
    const fill = $('#journey-fill');
    const sticky = $('#j-sticky');
    if (!journey || !fill) return;
    const items = $$('.j-item', journey);
    const years = items.map(it => it.querySelector('.j-year')?.textContent.trim() || '');

    const update = () => {
      const jRect = journey.getBoundingClientRect();
      const total = journey.offsetHeight;
      if (total <= 0) return;
      const passed = clamp(-jRect.top, 0, total);
      fill.style.height = ((passed / total) * 100).toFixed(1) + '%';

      let cur = items[0];
      items.forEach(it => {
        const r = it.getBoundingClientRect();
        if (r.top <= innerHeight * 0.55) cur = it;
        it.classList.toggle('visible', r.top < innerHeight * 0.92 && r.bottom > 0);
      });
      if (sticky) {
        const idx = items.indexOf(cur);
        sticky.textContent = years[idx] || '';
        const r = cur.getBoundingClientRect();
        sticky.style.top = clamp(r.top - jRect.top, 0, total - 30) + 'px';
      }
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  


  const terminal = {
    typing: false,
    gen: 0,
    typeGen: 0,
    booted: false,
    body: null,
    input: null,
    el: null,
    mode: 'docked',
    dockSlot: 'under-hero',
    pos: null,
    size: null,
    fs: false,
    winHidden: false,
    zones: [],
    DOCK_META: {
      'under-hero': { sel: '#about', pos: 'before' },
      'above-projects': { sel: '#projects', pos: 'before' },
      'below-projects': { sel: '#projects', pos: 'after' },
      'above-journey': { sel: '#journey', pos: 'before' },
      'below-journey': { sel: '#journey', pos: 'after' },
      'above-contact': { sel: '#contact', pos: 'before' },
      'bottom': { sel: 'main', pos: 'append' },
      'left': { float: 'left' },
      'right': { float: 'right' },
    },
    dockSlotOrder: ['under-hero', 'above-projects', 'below-projects', 'above-journey', 'below-journey', 'above-contact', 'bottom', 'left', 'right'],
    hist: [],
    histIdx: -1,
    clockTimer: null,
    clockLine: null,
    animTimer: null,
    watchTimer: null,
    cwd: 'portfolio',
    bootAt: null,

    init() {
      this.el = $('.terminal');
      this.body = $('.term-body');
      this.input = $('.term-input');
      if (!this.body || !this.input) return;
      this.input.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const raw = this.input.value.trim();
          this.exec(raw);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          this.histNav(-1);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          this.histNav(1);
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l') {
          e.preventDefault();
          this.clear();
        }
      });
      $('#term-full')?.addEventListener('click', () => this.toggleFullscreen());
      $('#term-min')?.addEventListener('click', () => this.minimize());
      $('#term-restore')?.addEventListener('click', () => this.restoreTerm());
      $('#term-reset')?.addEventListener('click', () => this.resetToDefault());
      this.el.addEventListener('click', e => {
        if (e.target === this.input) return;
        if (e.target.closest('a, button')) return;
        if (window.getSelection()?.toString()) return;
        this.input.focus();
      });
      const io = new IntersectionObserver((entries, obs) => {
        if (entries[0].isIntersecting) {
          obs.disconnect();
          this.boot();
        }
      }, { threshold: 0.2 });
      io.observe(this.body);
    },

    toggleFullscreen() {
      if (this.mode !== 'floating') return;
      this.fs = !this.fs;
      this.el.classList.toggle('term-fs', this.fs);
      this.saveDock();
      this.syncBarUI();
      clickSound();
      setTimeout(() => this.input && this.input.focus(), 60);
    },

    minimize() {
      if (this.mode !== 'floating') return;
      this.fs = false;
      this.el.classList.remove('term-fs');
      this.winHidden = true;
      this.el.classList.add('term-hidden');
      $('#term-restore').hidden = false;
      this.saveDock();
      clickSound();
    },

    restoreTerm() {
      this.winHidden = false;
      this.el.classList.remove('term-hidden');
      $('#term-restore').hidden = true;
      this.saveDock();
      toast(t('toast_term_restored'), 'check');
      clickSound();
      setTimeout(() => this.input && this.input.focus(), 60);
    },

    initDrag() {
      const bar = $('.term-bar');
      if (!bar || !this.el) return;
      bar.addEventListener('pointerdown', e => {
        if (e.target.closest('button')) return;
        if (window.matchMedia('(max-width: 720px)').matches) return;
        e.preventDefault();
        const r = this.el.getBoundingClientRect();
        const ox = e.clientX - r.left;
        const oy = e.clientY - r.top;
        if (this.mode !== 'floating') {
          this.pos = { x: e.clientX - ox, y: e.clientY - oy };
          this.size = { w: r.width, h: r.height };
          this.enterFloat(false);
        }
        this.el.classList.add('dragging');
        this.buildZones();
        document.documentElement.classList.add('term-interacting');
        const move = ev => {
          this.pos.x = Math.max(8, Math.min(ev.clientX - ox, innerWidth - 80));
          this.pos.y = Math.max(8, Math.min(ev.clientY - oy, innerHeight - 70));
          this.applyPos();
          this.updateZones(ev.clientX, ev.clientY);
        };
        const up = () => {
          this.el.classList.remove('dragging');
          document.documentElement.classList.remove('term-interacting');
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
          const hit = this.activeZone();
          this.clearZones();
          if (hit) {
            this.dockTo(hit, true);
          } else {
            this.saveState();
            this.saveDock();
          }
          clickSound();
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
      });
      bar.addEventListener('dblclick', e => {
        if (e.target.closest('button')) return;
        if (this.mode !== 'floating') return;
        this.resetWindow();
      });
    },

    initResize() {
      if (!this.el) return;
      $$('.term-handle', this.el).forEach(h => {
        h.addEventListener('pointerdown', e => {
          if (this.mode !== 'floating') return;
          if (window.matchMedia('(max-width: 720px)').matches) return;
          e.preventDefault();
          e.stopPropagation();
          const dir = h.dataset.dir;
          const r0 = { w: this.size.w, h: this.size.h, x: this.pos.x, y: this.pos.y };
          const sx = e.clientX;
          const sy = e.clientY;
          this.el.classList.add('resizing');
          document.documentElement.classList.add('term-interacting');
          const move = ev => {
            const dx = ev.clientX - sx;
            const dy = ev.clientY - sy;
            const maxW = Math.min(Math.round(innerWidth * 0.92), 1200);
            const maxH = Math.round(innerHeight * 0.85);
            let w = r0.w;
            let h = r0.h;
            let x = r0.x;
            let y = r0.y;
            if (dir.includes('e')) w = clamp(Math.round(r0.w + dx), TERM_MIN_W, maxW);
            if (dir.includes('s')) h = clamp(Math.round(r0.h + dy), TERM_MIN_H, maxH);
            if (dir.includes('w')) { const nw = clamp(Math.round(r0.w - dx), TERM_MIN_W, maxW); x = r0.x + (r0.w - nw); w = nw; }
            if (dir.includes('n')) { const nh = clamp(Math.round(r0.h - dy), TERM_MIN_H, maxH); y = r0.y + (r0.h - nh); h = nh; }
            this.pos = { x, y };
            this.size = { w, h };
            this.applyRect();
          };
          const up = () => {
            this.el.classList.remove('resizing');
            document.documentElement.classList.remove('term-interacting');
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', up);
            this.saveState();
          };
          window.addEventListener('pointermove', move);
          window.addEventListener('pointerup', up);
        });
      });
    },

    enterFloat(silent) {
      const oldRect = this.el.getBoundingClientRect();
      if (!this.pos) this.pos = { x: 24, y: 96 };
      if (!this.size) this.size = { w: 620, h: 460 };
      const maxW = Math.min(Math.round(innerWidth * 0.92), 1200);
      const maxH = Math.round(innerHeight * 0.85);
      this.size.w = clamp(Math.round(this.size.w), TERM_MIN_W, maxW);
      this.size.h = clamp(Math.round(this.size.h), TERM_MIN_H, maxH);
      this.pos.x = clamp(this.pos.x, 8, Math.max(8, innerWidth - this.size.w - 8));
      this.pos.y = clamp(this.pos.y, 8, Math.max(8, innerHeight - 90));
      this.el.classList.add('floating');
      if (this.fs) this.el.classList.add('term-fs');
      this.section.classList.add('term-away');
      if (this.el.parentElement !== document.body) document.body.appendChild(this.el);
      this.applyRect();
      this.mode = 'floating';
      if (!silent) requestAnimationFrame(() => this.flip(oldRect));
    },

    applyRect() {
      const el = this.el;
      if (!el) return;
      el.classList.add('floating');
      el.style.left = Math.round(this.pos.x) + 'px';
      el.style.top = Math.round(this.pos.y) + 'px';
      el.style.width = Math.round(this.size.w) + 'px';
      el.style.height = Math.round(this.size.h) + 'px';
    },

    applyPos() {
      const el = this.el;
      if (!el) return;
      el.style.left = Math.round(this.pos.x) + 'px';
      el.style.top = Math.round(this.pos.y) + 'px';
    },

    saveState() {
      if (this.pos) localStorage.setItem(TERM_POS_KEY, JSON.stringify(this.pos));
      if (this.size) localStorage.setItem(TERM_SIZE_KEY, JSON.stringify(this.size));
    },

    saveDock() {
      localStorage.setItem(TERM_MODE_KEY, this.mode);
      localStorage.setItem(TERM_DOCK_KEY, this.dockSlot);
      localStorage.setItem(TERM_FS_KEY, this.fs ? '1' : '0');
    },

    initDock() {
      this.section = $('#terminal');
      this.slotBox = this.el.parentElement;
      this.mode = localStorage.getItem(TERM_MODE_KEY) === 'floating' ? 'floating' : 'docked';
      this.dockSlot = this.validSlot(localStorage.getItem(TERM_DOCK_KEY));
      if (!this.dockSlot) this.dockSlot = 'under-hero';
      const dockCfg = this.DOCK_META[this.dockSlot];
      if (dockCfg && dockCfg.float) this.mode = 'floating';
      let pos = null;
      let size = null;
      try { pos = JSON.parse(localStorage.getItem(TERM_POS_KEY) || 'null'); } catch (e) {}
      try { size = JSON.parse(localStorage.getItem(TERM_SIZE_KEY) || 'null'); } catch (e) {}
      if (pos) this.pos = pos;
      if (size) this.size = size;
      this.fs = localStorage.getItem(TERM_FS_KEY) === '1';
      if (this.mode === 'floating') {
        if (dockCfg && dockCfg.float && !this.pos) {
          this.pos = { x: dockCfg.float === 'left' ? 24 : innerWidth - 644, y: 96 };
        }
        this.enterFloat(true);
      } else {
        this.placeSection(this.dockSlot);
      }
      this.syncBarUI();
    },

    validSlot(id) {
      return Object.prototype.hasOwnProperty.call(this.DOCK_META, id) ? id : null;
    },

    placeSection(slot) {
      const cfg = this.DOCK_META[slot];
      if (!cfg || !cfg.sel) return;
      const anchor = $(cfg.sel);
      if (!anchor) return;
      if (cfg.pos === 'append') {
        anchor.appendChild(this.section);
      } else if (cfg.pos === 'after') {
        if (anchor !== this.section.previousElementSibling) anchor.insertAdjacentElement('afterend', this.section);
      } else {
        if (anchor !== this.section.nextElementSibling) anchor.insertAdjacentElement('beforebegin', this.section);
      }
    },

    dockTo(slot, animate) {
      this.dockSlot = this.validSlot(slot) || 'under-hero';
      const oldRect = this.el.getBoundingClientRect();
      const cfg = this.DOCK_META[this.dockSlot];
      if (cfg && cfg.float) {
        this.el.classList.remove('term-fs', 'dragging', 'resizing');
        this.fs = false;
        this.mode = 'floating';
        this.pos = { x: cfg.float === 'left' ? 24 : innerWidth - 644, y: 96 };
        this.enterFloat(true);
        this.saveDock();
        if (animate) requestAnimationFrame(() => this.flip(oldRect));
        toast(t('toast_term_docked'), 'check');
        clickSound();
        return;
      }
      this.el.classList.remove('floating', 'term-fs', 'dragging', 'resizing');
      this.fs = false;
      this.el.style.left = this.el.style.top = this.el.style.width = this.el.style.height = '';
      this.section.classList.remove('term-away');
      this.slotBox.appendChild(this.el);
      this.placeSection(this.dockSlot);
      this.mode = 'docked';
      this.saveDock();
      if (animate) requestAnimationFrame(() => this.flip(oldRect));
      toast(t('toast_term_docked'), 'check');
      clickSound();
    },

    resetToDefault() {
      this.dockSlot = 'under-hero';
      const oldRect = this.el.getBoundingClientRect();
      this.el.classList.remove('floating', 'term-fs', 'dragging', 'resizing');
      this.fs = false;
      this.winHidden = false;
      this.el.classList.remove('term-hidden');
      $('#term-restore').hidden = true;
      this.el.style.left = this.el.style.top = this.el.style.width = this.el.style.height = '';
      this.section.classList.remove('term-away');
      this.slotBox.appendChild(this.el);
      this.placeSection('under-hero');
      this.mode = 'docked';
      this.dockSlot = 'under-hero';
      this.saveDock();
      localStorage.removeItem(TERM_POS_KEY);
      localStorage.removeItem(TERM_SIZE_KEY);
      requestAnimationFrame(() => this.flip(oldRect));
      toast(t('toast_term_default'), 'check');
      clickSound();
    },

    flip(from) {
      if (REDUCED) return;
      const el = this.el;
      const to = el.getBoundingClientRect();
      const dx = from.left - to.left;
      const dy = from.top - to.top;
      const sw = from.width / to.width;
      const sh = from.height / to.height;
      if (!dx && !dy && Math.abs(sw - 1) < 0.01 && Math.abs(sh - 1) < 0.01) return;
      el.animate([
        { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(' + sw + ', ' + sh + ')', transformOrigin: 'top left' },
        { transform: 'translate(0, 0) scale(1, 1)' }
      ], { duration: 460, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)' });
    },

    buildZones() {
      if (this.zones.length) return;
      this.dockSlotOrder.forEach(slot => {
        const z = document.createElement('div');
        z.className = 'term-dockzone';
        z.dataset.slot = slot;
        const pill = document.createElement('span');
        pill.className = 'term-zone-pill';
        pill.textContent = t('dock_slot_' + slot);
        z.appendChild(pill);
        document.body.appendChild(z);
        this.zones.push(z);
      });
      this._repos = this._repos || this.reposZones.bind(this);
      window.addEventListener('scroll', this._repos, { passive: true });
      window.addEventListener('resize', this._repos);
    },

    clearZones() {
      this.zones.forEach(z => z.remove());
      this.zones = [];
      if (this._repos) {
        window.removeEventListener('scroll', this._repos);
        window.removeEventListener('resize', this._repos);
      }
    },

    reposZones() {
      this.zones.forEach(z => {
        const cfg = this.DOCK_META[z.dataset.slot];
        if (!cfg) return;
        if (cfg.float) {
          z.classList.add('term-dockzone--float');
          z.style.top = 'auto';
          if (cfg.float === 'left') {
            z.style.left = '24px';
            z.style.right = 'auto';
          } else {
            z.style.left = 'auto';
            z.style.right = '24px';
          }
          z.style.width = '240px';
          z.style.height = '110px';
          z.style.top = Math.round(innerHeight / 2 - 55) + 'px';
          return;
        }
        z.classList.remove('term-dockzone--float');
        const anchor = $(cfg.sel);
        if (!anchor) return;
        const r = anchor.getBoundingClientRect();
        if (r.top > innerHeight + 200 || r.bottom < -200) return;
        let top;
        if (cfg.pos === 'after') top = r.bottom + 16;
        else top = r.top - 96 - 16;
        top = Math.max(4, Math.min(top, innerHeight - 100));
        z.style.top = top + 'px';
      });
    },

    updateZones(x, y) {
      this.reposZones();
      this.zones.forEach(z => {
        const r = z.getBoundingClientRect();
        const pad = 14;
        const inside = x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
        z.classList.toggle('active', inside);
      });
    },

    activeZone() {
      const hit = this.zones.find(z => z.classList.contains('active'));
      return hit ? hit.dataset.slot : null;
    },

    syncBarUI() {
      const fullBtn = $('#term-full');
      if (fullBtn) fullBtn.setAttribute('aria-label', t(this.fs ? 'a_term_fs_exit' : 'a_term_fs'));
    },

    resetWindow() {
      if (this.mode !== 'floating') return;
      this.pos = { x: 24, y: 96 };
      this.size = { w: 620, h: 460 };
      const maxW = Math.min(Math.round(innerWidth * 0.92), 1200);
      const maxH = Math.round(innerHeight * 0.85);
      this.size.w = Math.min(this.size.w, maxW);
      this.size.h = Math.min(this.size.h, maxH);
      this.applyRect();
      localStorage.removeItem(TERM_POS_KEY);
      localStorage.removeItem(TERM_SIZE_KEY);
      toast(t('toast_term_reset'), 'check');
      clickSound();
    },

    printLinesDelayed(lines, cls = '', delay = 45, done) {
      const list = Array.isArray(lines) ? lines : [lines];
      const base = Date.now();
      let i = 0;
      let lastTick = Date.now();
      let watchdog = 0;
      const print = () => {
        const ahead = Math.floor((Date.now() - base) / Math.max(1, delay)) - i;
        const batch = Math.min(Math.max(1, ahead), 40);
        for (let k = 0; k < batch && i < list.length; k++) {
          this.printHtml(list[i], cls);
          i++;
        }
        return i;
      };
      const finish = () => {
        cancelAnimationFrame(watchdog);
        if (done) done();
      };
      const tick = () => {
        lastTick = Date.now();
        if (print() >= list.length) { finish(); return; }
        setTimeout(tick, delay);
      };
      const patrol = () => {
        if (Date.now() - lastTick > Math.max(1600, delay * 40)) {
          lastTick = Date.now();
          if (print() >= list.length) { finish(); return; }
        }
        if (i < list.length) watchdog = requestAnimationFrame(patrol);
      };
      tick();
      watchdog = requestAnimationFrame(patrol);
    },

    rebuild() {
      if (!this.body) return;
      this.gen++;
      this.typeGen++;
      this.typing = false;
      this.body.innerHTML = '';
      this.hist = [];
      this.histIdx = -1;
      this.booted = false;
      if ($('.terminal').getBoundingClientRect().top < innerHeight) this.boot();
    },

    boot() {
      if (this.booted) return;
      this.booted = true;
      this.bootAt = new Date();
      const gen = this.gen;
      const alive = () => gen === this.gen;
      const next = (delay, fn) => setTimeout(() => { if (alive()) fn(); }, delay);
      next(REDUCED ? 60 : 320, () => {
        if (!alive()) return;
        this.printLinesDelayed(arrayT('term_ascii'), '', REDUCED ? 5 : 45, () => {
          if (!alive()) return;
          arrayT('term_intro').forEach((l, i) => {
            next(REDUCED ? 5 : 140 * i, () => {
              if (!alive()) return;
              this.printHtml(l, 'c-dim');
            });
          });
          next(REDUCED ? 30 : 480, () => {
            if (!alive()) return;
            this.printLine('', '');
            this.printHtml(t('term_first'), 'c-green');
            this.printHtml(t('term_ready_hint'), 'c-dim');
            this.printLine('', '');
            this.scroll();
            if (this.input) this.input.focus();
          });
        });
      });
    },

    fmtKernel(d) {
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const pad = n => String(n).padStart(2, '0');
      return `${days[d.getDay()]} ${months[d.getMonth()]} ${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())} ${String(d.getFullYear()).slice(2)}`;
    },

    fmtClock() {
      const d = new Date();
      return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(d.getSeconds()).padStart(2, '0');
    },

    uptimeStr() {
      if (!this.bootAt) return t('term_uptime').replace('{d}', '0').replace('{h}', '0').replace('{m}', '0');
      const sec = Math.floor((Date.now() - this.bootAt.getTime()) / 1000);
      const d = Math.floor(sec / 86400);
      const h = Math.floor((sec % 86400) / 3600);
      const m = Math.floor((sec % 3600) / 60);
      return t('term_uptime').replace('{d}', d).replace('{h}', h).replace('{m}', m);
    },

    prompt() {
      const path = this.cwd === 'portfolio' ? '~' : '~/' + this.cwd;
      return `<span class="p-user">${esc(nick)}</span><span class="p-at">@</span><span class="p-host">m1lwhPC</span><span class="p-path">:${esc(path)}</span><span class="p-doll">$</span>`;
    },

    syncPrompt() {
      const el = $('.term-input-row .prompt');
      if (el) el.innerHTML = this.prompt();
    },

    histNav(dir) {
      if (!this.hist.length) return;
      this.histIdx = clamp(this.histIdx + dir, -1, this.hist.length - 1);
      this.input.value = this.histIdx >= 0 ? this.hist[this.histIdx] : '';
    },

    typeLine(text, cls, done) {
      this.typing = true;
      const gen = this.gen;
      const token = this.typeGen;
      const el = document.createElement('div');
      el.className = 'term-line ' + cls;
      this.body.appendChild(el);
      let i = 0;
      const step = () => {
        if (gen !== this.gen || token !== this.typeGen) return;
        el.textContent = text.slice(0, i);
        if (i >= text.length) {
          this.typing = false;
          this.scroll();
          done && done();
          return;
        }
        i++;
        this.scroll();
        setTimeout(step, REDUCED ? 0 : 18);
      };
      step();
    },

    print(text, cls = '') {
      const el = document.createElement('div');
      el.className = 'term-line ' + cls;
      el.innerHTML = text;
      this.body.appendChild(el);
      this.scroll();
      return el;
    },

    printLine(text, cls = '') {
      const el = document.createElement('div');
      el.className = 'term-line ' + cls;
      el.textContent = text;
      this.body.appendChild(el);
      this.scroll();
      return el;
    },

    printHtml(text, cls = '') {
      const el = document.createElement('div');
      el.className = 'term-line ' + cls;
      el.innerHTML = text;
      this.body.appendChild(el);
      this.scroll();
      return el;
    },

    scroll() {
      if (this.body) this.body.scrollTop = this.body.scrollHeight;
    },

    focusTerm() {
      if (!this.input) return;
      if (this.winHidden) this.restoreTerm();
      if (this.body && this.body.closest('.term-fs')) {
        setTimeout(() => this.input.focus(), 60);
        return;
      }
      this.el?.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'center' });
      setTimeout(() => this.input.focus(), 80);
    },

    clear() {
      this.body.innerHTML = '';
      this.scroll();
    },

    exec(raw, silent) {
      if (this.clockTimer) { clearInterval(this.clockTimer); this.clockTimer = null; this.clockLine = null; }
      this.typeGen++;
      this.typing = false;
      if (!silent) {
        this.hist.push(raw);
        this.histIdx = this.hist.length;
        this.echoInput(raw);
        if (this.input) this.input.value = '';
      }
      const parts = raw.split(/\s+/).filter(Boolean);
      const cmd = (parts[0] || '').toLowerCase();
      const arg = parts.slice(1).join(' ');

      const respond = (lines, cls = '') => {
        (Array.isArray(lines) ? lines : [lines]).forEach(l => this.printLine(l, cls));
      };
      const respondHtml = (lines, cls = '') => {
        (Array.isArray(lines) ? lines : [lines]).forEach(l => this.printHtml(l, cls));
      };
      const nl = () => this.printLine('', '');

      switch (cmd) {
        case 'help': {
          const rows = [
            `<span class="c-cyan">${esc(t('term_help_hdr'))}</span>`,
            `<span class="c-dim">${esc(t('term_help_sub'))}</span>`,
            t('term_help_rule'),
          ];
          arrayT('term_help_list').forEach(l => rows.push(l));
          rows.push(t('term_help_rule'));
          rows.push(`<span class="c-dim">${esc(t('term_help_tip'))}</span>`);
          this.printLinesDelayed(rows, '', REDUCED ? 2 : 14);
          break;
        }
        case 'man': {
          if (!arg) { respond(t('term_man_usage'), 'c-dim'); break; }
          const key = arg.split(/\s+/)[0];
          const man = t('term_man');
          if (!man[key]) { respond(t('term_man_missing').replace('{cmd}', key), 'c-dim'); break; }
          respondHtml([
            `<span class="c-cyan">NAME</span>`,
            `<span class="c-green">${esc(key)}</span>  -  ${esc(man[key])}`,
            '',
            `<span class="c-dim">${esc(t('term_man_hint'))}</span>`,
          ], '');
          break;
        }
        case 'about':
          respond(arrayT('term_about'), 'c-cyan');
          break;
        case 'tech':
        case 'skills':
          respond(arrayT('term_skills'), 'c-green');
          break;
        case 'projects':
          respond(arrayT('term_projects'), 'c-violet');
          break;
        case 'games':
          respond(arrayT('term_games'), 'c-pink');
          break;
        case 'contact':
          respond(t('term_contact'), 'c-pink');
          break;
        case 'whoami':
          respond(nick, 'c-cyan');
          break;
        case 'hostname':
          respond('m1lwhPC', 'c-green');
          break;
        case 'uname':
          respond('Linux m1lwhPC 6.12.9-amd64 x86_64 GNU/Linux', 'c-green');
          break;
        case 'uptime':
          respond(this.uptimeStr(), 'c-amber');
          break;
        case 'date':
        case 'time':
          respond(new Date().toLocaleString(lang === 'ru' ? 'ru-RU' : 'en-GB'), 'c-amber');
          break;
        case 'pwd':
          respond('~/' + this.cwd, 'c-cyan');
          break;
        case 'ls':
          if (this.cwd === 'projects') {
            respondHtml([
              '<span class="c-cyan">wubba-lubba-craft/</span>  <span class="c-dim">winterclient/  funsmine/  milwhario-visual/</span>',
            ]);
          } else if (this.cwd === 'notes') {
            respondHtml(['<span class="c-violet">ideas.txt</span>  <span class="c-violet">todo.txt</span>']);
          } else {
            respondHtml([
              '<span class="c-cyan">projects/</span>  <span class="c-cyan">notes/</span>  <span class="c-violet">README.md</span>  <span class="c-violet">welcome.txt</span>  <span class="c-violet">mods.txt</span>  <span class="c-violet">notes.txt</span>',
            ]);
          }
          break;
        case 'cd': {
          const target = (arg || '').replace(/^~\/?/, '').replace(/\/+$/, '');
          if (!target || target === 'portfolio' || target === '.') {
            this.cwd = 'portfolio';
            this.syncPrompt();
            break;
          }
          if (target === '..' || target === '~') {
            this.cwd = 'portfolio';
            this.syncPrompt();
            break;
          }
          if (target === 'portfolio/projects' || target === 'projects') {
            this.cwd = 'projects';
            this.syncPrompt();
            break;
          }
          if (target === 'portfolio/notes' || target === 'notes') {
            this.cwd = 'notes';
            this.syncPrompt();
            break;
          }
          respond(t('term_cd_err').replace('{path}', arg), 'c-red');
          break;
        }
        case 'cat': {
          if (!arg) { respond(t('term_cat_usage'), 'c-dim'); break; }
          const files = {
            'readme.md': 'term_cat_readme',
            'welcome.txt': 'term_cat_welcome',
            'mods.txt': 'term_cat_mods',
            'notes.txt': 'term_cat_notes',
          };
          const file = arg.toLowerCase().replace(/^\.\//, '');
          if (files[file]) respond(arrayT(files[file]), 'c-dim');
          else respond(t('term_cat_missing').replace('{file}', arg), 'c-red');
          break;
        }
        case 'echo':
          respond(arg || '', 'c-dim');
          break;
        case 'history':
          respond(this.hist.map((h, i) => String(i + 1).padStart(3, ' ') + '  ' + h), 'c-dim');
          break;
        case 'neofetch':
        case 'fastfetch':
          respondHtml(arrayT('term_neofetch').map(l => l.replace('{u}', esc(this.uptimeStr()))), '');
          break;
        case 'music':
          respond(t('term_music_stat').replace('{s}', musicOn ? t('term_on') : t('term_off')), 'c-green');
          break;
        case 'github':
          respond(t('term_github'), 'c-violet');
          window.open(GITHUB_URL, '_blank', 'noopener');
          break;
        case 'sudo': {
          if (/(^|\s)rm\s+-rf\s+\//.test(arg)) respondHtml(arrayT('term_sudo_rm'));
          else respondHtml(arrayT('term_sudo'));
          break;
        }
        case 'rm': {
          if (/-rf/.test(arg) && /(^|\s)\/(\s|$)/.test(arg)) respondHtml(arrayT('term_rm_root'));
          else respondHtml(arrayT('term_rm').map(l => l.replace('{arg}', esc(arg || 'file'))));
          break;
        }
        case 'btop':
        case 'htop':
        case 'top':
          respondHtml(arrayT('term_btop'));
          break;
        case 'hollywood':
          this.printLinesDelayed(arrayT('term_hollywood'), '', REDUCED ? 2 : 25);
          break;
        case 'cmatrix':
        case 'matrix':
          this.printLinesDelayed(arrayT('term_cmatrix'), '', REDUCED ? 2 : 35);
          break;
        case 'sl':
          respondHtml(arrayT('term_sl'));
          break;
        case 'cowsay': {
          const say = arg || t('term_cowsay_default');
          respondHtml([`<span class="c-green">${esc(say)}</span>`, ...arrayT('term_cowsay')]);
          break;
        }
        case 'fortune': {
          const list = arrayT('term_fortune');
          respond(list[Math.floor(Math.random() * list.length)], 'c-amber');
          break;
        }
        case 'apt':
        case 'apt-get':
          respondHtml(arrayT('term_apt'));
          break;
        case 'systemctl':
          respondHtml(arrayT('term_systemctl'));
          break;
        case 'ping':
          respondHtml(arrayT('term_ping'));
          break;
        case 'ssh':
          respondHtml(arrayT('term_ssh').map(l => l.replace('{host}', esc(arg || 'localhost'))));
          break;
        case 'vim':
        case 'vi':
          respondHtml(arrayT('term_vim'));
          break;
        case 'nano':
          respondHtml(arrayT('term_nano'));
          break;
        case 'git':
          respondHtml(arrayT('term_git'));
          break;
        case 'pacman':
          respondHtml(arrayT('term_pacman'));
          break;
        case 'yes':
          respondHtml(Array.from({ length: 12 }, () => '<span class="c-dim">y</span>'));
          respond(t('term_yes_hint'), 'c-dim');
          break;
        case 'shutdown':
        case 'reboot':
        case 'poweroff':
          respondHtml(arrayT('term_shutdown'));
          break;
        case 'clear':
        case 'cls':
          this.clear();
          break;
        case 'exit':
          respond(t('term_exit'), 'c-dim');
          break;
        case '':
          break;
        default:
          respond(t('term_unknown').replace('{cmd}', cmd), 'c-dim');
      }
    },

    echoInput(raw) {
      this.print(this.prompt(), 'cmd');
      const tLine = document.createElement('span');
      tLine.textContent = ' ' + raw;
      this.body.lastChild.appendChild(tLine);
    },

  };

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  const palette = {
    isOpen: false,
    sel: 0,
    actions: [],

    init() {
      this.panel = $('#palette');
      this.input = $('#palette-input');
      this.list = $('.palette-list');
      if (!this.panel) return;
      this.input.addEventListener('input', () => { this.sel = 0; this.render(); });
      this.input.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown') { e.preventDefault(); this.sel = Math.min(this.sel + 1, this.actions.length - 1); this.render(); }
        if (e.key === 'ArrowUp') { e.preventDefault(); this.sel = Math.max(this.sel - 1, 0); this.render(); }
        if (e.key === 'Enter' && this.actions[this.sel]) { this.run(this.actions[this.sel].id); }
        if (e.key === 'Escape') this.close();
      });
      this.panel.addEventListener('click', e => {
        if (e.target === this.panel) this.close();
        const item = e.target.closest('.palette-item');
        if (item) this.run(item.dataset.id);
      });
    },

    build() {
      this.actions = [
        { id: 'home', icon: 'house', label: t('pal_home') },
        { id: 'about', icon: 'user', label: t('pal_about') },
        { id: 'projects', icon: 'folder', label: t('pal_projects') },
        { id: 'games', icon: 'gamepad-2', label: t('pal_games') },
        { id: 'skills', icon: 'zap', label: t('pal_skills') },
        { id: 'journey', icon: 'history', label: t('pal_journey') },
        { id: 'contact', icon: 'mail', label: t('pal_contact') },
        { id: 'copy-discord', icon: 'message-circle', label: t('pal_copy_discord') },
        { id: 'github', icon: 'github', label: t('pal_github') },
        { id: 'telegram', icon: 'send', label: t('pal_telegram') },
        { id: 'sound', icon: soundOn ? 'volume-2' : 'volume-x', label: soundOn ? t('pal_sound_off') : t('pal_sound') },
        { id: 'music', icon: 'music', label: musicOn ? t('pal_music_off') : t('pal_music') },
        { id: 'lang', icon: 'languages', label: t('pal_lang') },
        { id: 'top', icon: 'arrow-up', label: t('pal_top') },
      ];
    },

    render() {
      if (!this.list) return;
      const q = (this.input.value || '').toLowerCase().trim();
      const filtered = this.actions.filter(a => a.label.toLowerCase().includes(q));
      this.list.innerHTML = '';
      if (!filtered.length) {
        const empty = document.createElement('div');
        empty.className = 'palette-empty';
        empty.textContent = t('pal_empty');
        this.list.appendChild(empty);
        return;
      }
      this.sel = Math.min(this.sel, filtered.length - 1);
      filtered.forEach((a, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'palette-item' + (i === this.sel ? ' sel' : '');
        btn.dataset.id = a.id;
        btn.innerHTML = `<svg class="icon" aria-hidden="true"><use href="#i-${a.icon}"></use></svg><span>${a.label}</span>`;
        this.list.appendChild(btn);
      });
    },

    open() {
      this.build();
      this.render();
      this.panel.classList.add('open');
      this.isOpen = true;
      clickSound();
      setTimeout(() => this.input.focus(), 60);
    },

    close() {
      this.panel.classList.remove('open');
      this.isOpen = false;
      this.input.value = '';
    },

    run(id) {
      clickSound();
      this.close();
      const nav = (sel) => {
        const el = $(sel);
        if (el) el.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
      };
      switch (id) {
        case 'home': nav('#hero'); break;
        case 'about': nav('#about'); break;
        case 'projects': nav('#projects'); break;
        case 'games': nav('#games'); break;
        case 'skills': nav('#skills'); break;
        case 'journey': nav('#journey'); break;
        case 'contact': nav('#contact'); break;
        case 'copy-discord': copyText(DISCORD_USER); break;
        case 'github': window.open(GITHUB_URL, '_blank', 'noopener'); break;
        case 'telegram': window.open(TELEGRAM_URL, '_blank', 'noopener'); break;
        case 'sound': toggleSound(); break;
        case 'music': toggleMusic(); break;
        case 'lang': setLang(lang === 'ru' ? 'en' : 'ru'); break;
        case 'top': window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' }); break;
      }
    },

    rebuild() {
      if (this.isOpen) { this.build(); this.render(); }
    },
  };

  


  function initFaq() {
    $$('.faq-item').forEach(item => {
      const q = $('.faq-q', item);
      q.addEventListener('click', () => {
        const isOpen = item.classList.contains('open');
        $$('.faq-item.open').forEach(o => o.classList.remove('open'));
        if (!isOpen) {
          item.classList.add('open');
          clickSound();
        }
      });
    });
  }

  

  function initNav() {
    const navbar = $('.navbar');
    const progress = $('#progress');
    const toTop = $('#to-top');
    let lastY = 0;

    const onScroll = () => {
      const y = window.scrollY;
      navbar.classList.toggle('scrolled', y > 40);
      navbar.classList.toggle('nav-hidden', y > 500 && y > lastY + 6 && !$('.nav-mobile').classList.contains('open'));
      lastY = y;
      if (progress) {
        const h = document.documentElement.scrollHeight - innerHeight;
        progress.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
      }
      if (toTop) toTop.classList.toggle('show', y > 700);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    toTop?.addEventListener('click', () => {
      clickSound();
      window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
    });

    const burger = $('.burger');
    const mobile = $('.nav-mobile');
    burger?.addEventListener('click', () => {
      const open = mobile.classList.toggle('open');
      burger.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', String(open));
      clickSound();
    });

    $$('.nav-link').forEach(link => {
      link.addEventListener('click', e => {
        e.preventDefault();
        mobile.classList.remove('open');
        burger.classList.remove('open');
        const target = $(link.getAttribute('href'));
        if (target) target.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth' });
        clickSound();
      });
    });

    const sections = $$('main section[id]');
    const links = $$('.nav-link[href^="#"]');
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + en.target.id));
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(s => io.observe(s));
  }

  


  function bindUI() {
    $$('[data-copy]').forEach(el => {
      el.addEventListener('click', () => {
        copyWithFeedback(el, el.dataset.copy);
        successSound();
      });
    });
    $$('[data-action]').forEach(el => {
      el.addEventListener('click', () => {
        if (el.dataset.action === 'musicPop') {
          openMusicPop();
          if (!musicOn) toggleMusic();
          return;
        }
        const fn = window[el.dataset.action];
        if (typeof fn === 'function') {
          fn();
        } else {
          clickSound();
        }
      });
    });
    $('#music-pp')?.addEventListener('click', () => {
      if (!musicOn) {
        musicOn = true;
      }
      const el = initMusicEl();
      if (el.paused) el.play().catch(() => {}); else el.pause();
    });
    $('#music-prev')?.addEventListener('click', prevTrack);
    $('#music-next')?.addEventListener('click', nextTrack);
    $('#music-shuffle')?.addEventListener('click', () => {
      musicShuffle = !musicShuffle;
      syncMusicUI();
      clickSound();
    });
    $('#music-repeat')?.addEventListener('click', () => {
      musicRepeat = !musicRepeat;
      syncMusicUI();
      clickSound();
    });
    $('#music-seek')?.addEventListener('input', e => {
      const el = musicEl;
      if (!el || !el.duration) return;
      musicSeeking = true;
      const ct = $('#music-cur');
      if (ct) ct.textContent = fmtTime((e.target.value / 1000) * el.duration);
    });
    $('#music-seek')?.addEventListener('change', e => {
      const el = musicEl;
      if (!el || !el.duration) return;
      el.currentTime = (e.target.value / 1000) * el.duration;
      musicSeeking = false;
      updateMusicUI();
    });
    $$('.music-item-main').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = +btn.dataset.play;
        if (!musicOn) {
          musicOn = true;
        }
        if (idx === musicIdx) {
          const el = initMusicEl();
          if (el.paused) el.play().catch(() => {}); else el.pause();
        } else {
          setTrack(idx, true);
        }
      });
    });
    $$('.music-item-star').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = +btn.dataset.star;
        const isDef = musicDefault === idx;
        musicDefault = isDef ? null : idx;
        if (musicDefault !== null) {
          localStorage.setItem(DEFAULT_SONG_KEY, String(musicDefault));
          toast(t('music_default_set').replace('{song}', MUSIC_TRACKS[idx].title), 'star');
        } else {
          localStorage.removeItem(DEFAULT_SONG_KEY);
          toast(t('music_default_cleared'), 'star');
        }
        renderMusicUI();
      });
    });
    $('#music-star')?.addEventListener('click', () => {
      if (!MUSIC_TRACKS[musicIdx]) return;
      const isDef = musicDefault === musicIdx;
      musicDefault = isDef ? null : musicIdx;
      if (musicDefault !== null) {
        localStorage.setItem(DEFAULT_SONG_KEY, String(musicDefault));
        toast(t('music_default_set').replace('{song}', MUSIC_TRACKS[musicIdx].title), 'star');
      } else {
        localStorage.removeItem(DEFAULT_SONG_KEY);
        toast(t('music_default_cleared'), 'star');
      }
      renderMusicUI();
    });
    $('#music-vol')?.addEventListener('input', e => setMusicVol(e.target.value));
    document.addEventListener('click', e => {
      const pop = $('#music-pop');
      if (pop && pop.classList.contains('open') && !e.target.closest('#music-pop') && !e.target.closest('.music-toggle')) {
        pop.classList.remove('open');
        const btn = $('#music-btn');
        if (btn) btn.setAttribute('aria-expanded', 'false');
      }
    });
    if (FINE && !REDUCED) {
      $$('.btn, .icon-btn, .nav-link, .lang-switch button, .faq-q').forEach(el => {
        el.addEventListener('mouseenter', hoverSound);
      });
    }
    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        palette.isOpen ? palette.close() : palette.open();
      }
      if (e.key === 'Escape') {
        palette.close();
        openMusicPop(false);
        terminal.focusTerm();
      }
    });
    $$('.lang-switch button, #preloader .lang-btn').forEach(b => {
      b.addEventListener('click', () => {
        setLang(b.dataset.lang);
        clickSound();
      });
    });
  }

  


  function boot() {
    lang = detectLang();
    window.__term = terminal;
    window.__palette = palette;
    applyI18n();
    window.setInterval(() => {
      if (!document.hidden) spinHeroBadge(true);
    }, 9000);
    buildMarquee();
    initPreloader();
    initParallax();
    initMagnetic();
    initTilt();
    initReveal();
    initJourney();
    initNav();
    initFaq();
    terminal.init();
    palette.init();
    bindUI();

    syncMusicUI();
    initMusic();

    $('#currentYear').textContent = new Date().getFullYear();

    window.setLang = setLang;
    window.toggleSound = toggleSound;
    window.toggleMusic = toggleMusic;
    window.paletteOpen = () => palette.open();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
