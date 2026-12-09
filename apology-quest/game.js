/* =========================================================
   THE APOLOGY QUEST
   A little adventure, a sincere apology.
   Vanilla JS + Canvas. No dependencies.
   ========================================================= */
(() => {
  'use strict';

  /* ---------------------------------------------------------
     CONFIG — personalise everything here
     --------------------------------------------------------- */
  const CONFIG = {
    // Her name (optional). Leave '' to keep the generic "Hey!" greeting.
    friendName: 'Anushka',
    // The name that floats above her character's head.
    characterName: 'Anushka',
    // How the letter is signed.
    signature: '— Me (the one who made this game)',
    // Path to her photo.
    photo: 'assets/friend.jpg',
    // Crop of the photo used for her round portrait (in source-image pixels).
    photoCrop: { x: 430, y: 120, size: 320 },
    // A memory photo used across the game.
    memoryPhoto: 'assets/memory.jpg',
    // Which scroll (0-4) carries the memory photo.
    memoryScroll: 2,

    // Messages revealed by the 5 scrolls in Level 1 (shown in this order).
    scrollMessages: [
      "Sorry Anushka Really maine jaan buch k ignore nhi kia tha",
      "sorry bolne k lie college au?.",
      "i cant see ki tum heart ho",
      "i can see everything but not ignorance by you.",
      "yarr english pe hasna mt merii insecurity h meri."
    ],

    // The final letter. Each string is one paragraph.
    letter: [
      "Anushka Really sorry",
      "if u think ki m tumhe ignore krta hu aisa kuch n h",
      "just thoda shyy huu",
      "manta hu efforts ka koi fyda ni h lekin i want see u happy else nothing.",
      "Thank you for being."
    ]
  };

  const LEVELS = [
    null,
    { num: 'Level 1', title: 'The Beginning', sub: 'Collect 5 message scrolls.', theme: 'meadow' },
    { num: 'Level 2', title: 'The Missing Words', sub: 'A sentence got scattered by the wind.', theme: 'twilight' },
    { num: 'Level 3', title: 'The Apology Challenge', sub: 'Reach the letter. Beware of wild excuses.', theme: 'golden' },
    { num: 'Final Level', title: 'The Message', sub: 'Somewhere quiet.', theme: 'lake' }
  ];

  /* ---------------------------------------------------------
     Helpers
     --------------------------------------------------------- */
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const approach = (v, t, d) => (v < t ? Math.min(v + d, t) : Math.max(v - d, t));
  const easeOutBack = (t) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const TAU = Math.PI * 2;

  function roundRect(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  /* ---------------------------------------------------------
     DOM
     --------------------------------------------------------- */
  const app = $('#app');
  const canvas = $('#game');
  const ctx = canvas.getContext('2d');
  const fxCanvas = $('#fx');
  const fctx = fxCanvas.getContext('2d');
  const ui = {
    hud: $('#hud'),
    hudNum: $('#hud-level-num'),
    hudTitle: $('#hud-level-title'),
    counter: $('#hud-counter'),
    counterText: $('#hud-counter-text'),
    mute: $('#btn-mute'),
    restart: $('#btn-restart'),
    touch: $('#touch-controls'),
    toast: $('#toast'),
    title: $('#screen-title'),
    start: $('#btn-start'),
    scrollModal: $('#modal-scroll'),
    scrollTitle: $('#scroll-title'),
    scrollMsg: $('#scroll-msg'),
    scrollOk: $('#btn-scroll-ok'),
    puzzle: $('#screen-puzzle'),
    slots: $('#puzzle-slots'),
    pool: $('#puzzle-pool'),
    feedback: $('#puzzle-feedback'),
    hint: $('#btn-puzzle-hint'),
    reset: $('#btn-puzzle-reset'),
    puzzleNext: $('#btn-puzzle-next'),
    letterScreen: $('#screen-letter'),
    envelope: $('#envelope'),
    letter: $('#letter'),
    letterBody: $('#letter-body'),
    letterSign: $('#letter-sign'),
    letterTo: $('#letter-to'),
    letterDate: $('#letter-date'),
    letterNext: $('#btn-letter-next'),
    letterSkip: $('#letter-skip'),
    end: $('#screen-end'),
    endStats: $('#end-stats'),
    again: $('#btn-again'),
    reread: $('#btn-reread'),
    fade: $('#fade'),
    levelCard: $('#level-card'),
    lcNum: $('#lc-num'),
    lcTitle: $('#lc-title'),
    lcSub: $('#lc-sub'),
    rotateTip: $('#rotate-tip'),
    controlsHint: $('#controls-hint'),
    titleHey: $('#title-hey'),
    polaroidCaption: $('#polaroid-caption'),
    scrollMemory: $('#scroll-memory'),
    sorry: $('#screen-sorry'),
    sorryLights: $('#fairy-lights'),
    sorryLanterns: $('#sky-lanterns'),
    meter: $('#meter'),
    meterFill: $('#meter-fill'),
    meterLabel: $('#meter-label'),
    meterNum: $('#meter-num'),
    sorryNote: $('#sorry-note'),
    sorryFinal: $('#sorry-final'),
    sorryNext: $('#btn-sorry-next')
  };

  let isTouch = window.matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && !window.matchMedia('(hover: hover)').matches);
  window.addEventListener('touchstart', () => {
    if (isTouch) return;
    isTouch = true;
    if (G.state === 'play') ui.touch.classList.remove('hidden');
    resize();
  }, { passive: true });

  /* ---------------------------------------------------------
     Photo asset (with a cartoon fallback so nothing ever breaks)
     --------------------------------------------------------- */
  const photo = new Image();
  let photoOK = false;
  photo.onload = () => { photoOK = true; };
  photo.onerror = () => { photoOK = false; useFallbackPortrait(); };
  photo.src = CONFIG.photo;

  const memPhoto = new Image();
  let memOK = false;
  memPhoto.onload = () => { memOK = true; };
  memPhoto.onerror = () => { memOK = false; app.classList.add('no-memory'); };
  memPhoto.src = CONFIG.memoryPhoto;

  function useFallbackPortrait() {
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 240;
      const g = c.getContext('2d');
      const grd = g.createLinearGradient(0, 0, 0, 240);
      grd.addColorStop(0, '#ffe7c7');
      grd.addColorStop(1, '#ffc3a8');
      g.fillStyle = grd;
      g.fillRect(0, 0, 240, 240);
      drawHero(g, 120, 120 + 66 * 3.2 + 24, { facing: 1, t: 0, walk: 0, spd: 0, air: false, vy: 0, blink: false, sq: 0, scale: 3.2, arm: 0, hair: 0, wave: 0 });
      app.style.setProperty('--fallback-portrait', `url(${c.toDataURL('image/png')})`);
    } catch (e) { /* ignore */ }
    app.classList.add('no-photo');
  }

  /* ---------------------------------------------------------
     Audio — everything is synthesised (no audio files needed)
     --------------------------------------------------------- */
  const Sound = (() => {
    let ac = null, master = null, musicBus = null, sfxBus = null;
    let muted = false, timer = null, nextTime = 0, step = 0, theme = 'meadow';
    try { muted = localStorage.getItem('apology-quest-muted') === '1'; } catch (e) { /* storage unavailable */ }

    const THEMES = {
      meadow:    { bpm: 98,  prog: [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]], pat: [0, 1, 2, 1, 3, 2, 1, 2], vol: 0.05, bass: 0.07 },
      twilight:  { bpm: 80,  prog: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], pat: [0, 2, 1, 2, 3, 2, 1, 2], vol: 0.045, bass: 0.06, pad: 0.018 },
      golden:    { bpm: 118, prog: [[53, 57, 60], [55, 59, 62], [52, 55, 59], [57, 60, 64]], pat: [0, 1, 2, 3, 2, 1, 2, 1], vol: 0.05, bass: 0.08 },
      lake:      { bpm: 64,  prog: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]], pat: [0, -1, 2, -1, 3, -1, 1, -1], vol: 0.04, bass: 0.05, pad: 0.022 },
      end:       { bpm: 70,  prog: [[48, 52, 55, 59], [53, 57, 60, 64], [57, 60, 64, 67], [55, 59, 62, 65]], pat: [0, 2, 1, 3, 2, -1, 1, -1], vol: 0.04, bass: 0.05, pad: 0.02 }
    };

    const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

    function init() {
      if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        ac = new AC();
        master = ac.createGain();
        master.gain.value = muted ? 0 : 0.9;
        const comp = ac.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.ratio.value = 4;
        master.connect(comp);
        comp.connect(ac.destination);
        musicBus = ac.createGain();
        musicBus.gain.value = 1;
        musicBus.connect(master);
        sfxBus = ac.createGain();
        sfxBus.gain.value = 1;
        sfxBus.connect(master);
        nextTime = ac.currentTime + 0.1;
        timer = setInterval(schedule, 40);
      } catch (e) { ac = null; }
    }

    function tone(o) {
      if (!ac) return;
      const t = o.t != null ? o.t : ac.currentTime;
      const a = o.a != null ? o.a : 0.006;
      const d = o.d != null ? o.d : 0.2;
      const v = o.v != null ? o.v : 0.15;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(o.f, t);
      if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + a + d * 0.8);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
      osc.connect(g);
      g.connect(o.bus || sfxBus);
      osc.start(t);
      osc.stop(t + a + d + 0.05);
    }

    let noiseBuf = null;
    function noise(o) {
      if (!ac) return;
      if (!noiseBuf) {
        noiseBuf = ac.createBuffer(1, ac.sampleRate * 1, ac.sampleRate);
        const ch = noiseBuf.getChannelData(0);
        for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
      }
      const t = o.t != null ? o.t : ac.currentTime;
      const d = o.d || 0.2;
      const src = ac.createBufferSource();
      src.buffer = noiseBuf;
      const f = ac.createBiquadFilter();
      f.type = o.type || 'bandpass';
      f.frequency.setValueAtTime(o.f || 1200, t);
      if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + d);
      f.Q.value = o.q || 0.8;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(o.v || 0.15, t + (o.a || 0.01));
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      src.connect(f); f.connect(g); g.connect(sfxBus);
      src.start(t);
      src.stop(t + d + 0.05);
    }

    function notes(list, gap, opts) {
      if (!ac) return;
      const t0 = ac.currentTime;
      list.forEach((m, i) => tone(Object.assign({ f: mtof(m), t: t0 + i * gap }, opts)));
    }

    function sfx(name) {
      if (!ac || muted) return;
      switch (name) {
        case 'jump': tone({ f: 360, f2: 760, type: 'triangle', d: 0.16, v: 0.12 }); break;
        case 'land': noise({ f: 500, type: 'lowpass', d: 0.09, v: 0.08 }); break;
        case 'collect': notes([76, 79, 84, 88], 0.065, { type: 'sine', d: 0.3, v: 0.13 }); notes([64, 67, 72], 0.065, { type: 'triangle', d: 0.25, v: 0.05 }); break;
        case 'star': notes([84, 88, 91, 96, 100], 0.05, { type: 'sine', d: 0.35, v: 0.1 }); break;
        case 'pop': tone({ f: 900, f2: 260, type: 'sine', d: 0.14, v: 0.16 }); noise({ f: 2400, d: 0.08, v: 0.07 }); break;
        case 'bump': tone({ f: 240, f2: 110, type: 'triangle', d: 0.2, v: 0.16 }); break;
        case 'fall': tone({ f: 700, f2: 150, type: 'sine', d: 0.5, v: 0.1 }); break;
        case 'checkpoint': notes([67, 72, 76, 79], 0.08, { type: 'triangle', d: 0.25, v: 0.1 }); break;
        case 'click': tone({ f: 720, type: 'triangle', d: 0.05, v: 0.07 }); break;
        case 'place': tone({ f: 560, f2: 700, type: 'sine', d: 0.09, v: 0.1 }); break;
        case 'unplace': tone({ f: 560, f2: 420, type: 'sine', d: 0.09, v: 0.08 }); break;
        case 'wrong': notes([62, 58], 0.12, { type: 'triangle', d: 0.18, v: 0.09 }); break;
        case 'success': notes([60, 64, 67, 72, 76, 79, 84], 0.07, { type: 'triangle', d: 0.4, v: 0.1 }); notes([72, 76, 79, 84], 0.14, { type: 'sine', d: 0.6, v: 0.06 }); break;
        case 'portal': notes([72, 79, 84, 91], 0.09, { type: 'sine', d: 0.6, v: 0.09 }); noise({ f: 600, f2: 4000, d: 0.7, v: 0.05 }); break;
        case 'open': noise({ f: 900, f2: 3000, d: 0.4, v: 0.08, q: 1.5 }); notes([79, 84, 88], 0.12, { type: 'sine', d: 0.8, v: 0.07 }); break;
        case 'whoosh': noise({ f: 300, f2: 2400, d: 0.45, v: 0.07, q: 1.2 }); break;
        case 'boing': tone({ f: 300, f2: 900, type: 'sine', d: 0.18, v: 0.12 }); tone({ f: 600, f2: 1300, type: 'triangle', t: ac.currentTime + 0.08, d: 0.12, v: 0.05 }); break;
        case 'type': tone({ f: rand(900, 1200), type: 'sine', d: 0.03, v: 0.02 }); break;
        case 'crumble': noise({ f: 300, type: 'lowpass', d: 0.3, v: 0.08 }); break;
        case 'fanfare': notes([60, 64, 67, 72], 0.12, { type: 'triangle', d: 0.5, v: 0.1 }); notes([76, 79, 84], 0.24, { type: 'sine', d: 0.9, v: 0.07 }); break;
        default: break;
      }
    }

    function schedule() {
      if (!ac || ac.state !== 'running') return;
      const th = THEMES[theme] || THEMES.meadow;
      const stepDur = 60 / th.bpm / 2;
      if (nextTime < ac.currentTime - 0.2) nextTime = ac.currentTime + 0.05;
      while (nextTime < ac.currentTime + 0.18) {
        const bar = Math.floor(step / 8) % th.prog.length;
        const chord = th.prog[bar];
        const i = step % 8;
        const pi = th.pat[i];
        if (pi >= 0) {
          const n = pi >= chord.length ? chord[0] + 12 : chord[pi];
          tone({ f: mtof(n + 12), t: nextTime, type: 'triangle', a: 0.01, d: stepDur * 2.4, v: th.vol, bus: musicBus });
          if (Math.random() < 0.06) tone({ f: mtof(n + 24), t: nextTime + stepDur * 0.5, type: 'sine', a: 0.01, d: 0.6, v: th.vol * 0.5, bus: musicBus });
        }
        if (i === 0 || i === 4) tone({ f: mtof(chord[0] - 12), t: nextTime, type: 'sine', a: 0.02, d: stepDur * 3.5, v: th.bass, bus: musicBus });
        if (th.pad && i === 0) {
          chord.forEach((m) => tone({ f: mtof(m), t: nextTime, type: 'sine', a: 0.5, d: stepDur * 8, v: th.pad, bus: musicBus }));
        }
        nextTime += stepDur;
        step++;
      }
    }

    function setTheme(name) { if (THEMES[name] && name !== theme) { theme = name; step = 0; } }
    function setMuted(m) {
      muted = m;
      try { localStorage.setItem('apology-quest-muted', m ? '1' : '0'); } catch (e) { /* ignore */ }
      if (ac && master) master.gain.setTargetAtTime(m ? 0 : 0.9, ac.currentTime, 0.04);
    }
    function suspend() { if (ac && ac.state === 'running') ac.suspend(); }
    function resume() { if (ac && ac.state === 'suspended') ac.resume(); }

    return { init, sfx, setTheme, setMuted, isMuted: () => muted, suspend, resume };
  })();

  /* ---------------------------------------------------------
     Canvas sizing & camera
     --------------------------------------------------------- */
  let dpr = 1, cssW = 0, cssH = 0, scale = 1, viewW = 960, viewH = 540, camTop = 0, camBottom = 540;
  const GROUND_Y = 440;

  function resize() {
    const r = app.getBoundingClientRect();
    cssW = Math.max(1, r.width);
    cssH = Math.max(1, r.height);
    dpr = Math.min(window.devicePixelRatio || 1, isTouch ? 1.5 : 2);
    for (const cv of [canvas, fxCanvas]) {
      cv.width = Math.round(cssW * dpr);
      cv.height = Math.round(cssH * dpr);
    }
    const portrait = cssH > cssW;
    const extra = isTouch ? (portrait ? 160 : 40) : 0;
    camBottom = 540 + extra;
    scale = cssH / camBottom;
    viewW = cssW / scale;
    const minW = isTouch && portrait ? 460 : 600;
    if (viewW < minW) { scale = cssW / minW; viewW = minW; }
    viewH = cssH / scale;
    camTop = camBottom - viewH;
    ui.rotateTip.classList.toggle('hidden', !(isTouch && portrait && G.state === 'title'));
  }

  /* ---------------------------------------------------------
     Input
     --------------------------------------------------------- */
  const keys = { left: false, right: false, jump: false };
  const input = { jumpQueued: false, anyAt: 0, jumpSource: 'key' };
  const KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump' };

  window.addEventListener('keydown', (e) => {
    // Modal dismissal first, so Space/Enter never leaks into gameplay
    if (!ui.scrollModal.classList.contains('hidden')) {
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE' || e.code === 'Escape') {
        e.preventDefault();
        if (!e.repeat) closeScrollModal();
      }
      return;
    }
    if (e.code === 'KeyM' && !e.repeat) { toggleMute(); return; }
    if (G.state === 'title' && (e.code === 'Enter' || e.code === 'Space') && !e.repeat) { e.preventDefault(); startGame(); return; }
    if ((e.code === 'Enter' || e.code === 'KeyE') && !e.repeat) { interact(); }
    const k = KEYMAP[e.code];
    if (k) {
      e.preventDefault();
      if (k === 'jump' && !keys.jump) { input.jumpQueued = true; input.jumpSource = 'key'; }
      keys[k] = true;
      input.anyAt = G.time;
    }
  });
  window.addEventListener('keyup', (e) => {
    const k = KEYMAP[e.code];
    if (k) { keys[k] = false; e.preventDefault(); }
  });
  window.addEventListener('blur', () => { keys.left = keys.right = keys.jump = false; });

  // Touch buttons (multi-touch friendly). A press on JUMP always gives a full jump,
  // because phone taps are much shorter than a held keyboard key.
  $$('.tc-btn').forEach((btn) => {
    const k = btn.dataset.key;
    let active = 0;
    const press = () => {
      Sound.init();
      if (k === 'jump') { input.jumpQueued = true; input.jumpSource = 'touch'; }
      keys[k] = true;
      input.anyAt = G.time;
      btn.classList.add('pressed');
    };
    const release = () => {
      keys[k] = false;
      btn.classList.remove('pressed');
    };
    if (window.PointerEvent) {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        active++;
        press();
        try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      });
      const up = (e) => {
        e.preventDefault();
        active = Math.max(0, active - 1);
        if (!active) release();
      };
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
    } else {
      // Older mobile browsers without Pointer Events
      btn.addEventListener('touchstart', (e) => { e.preventDefault(); press(); }, { passive: false });
      btn.addEventListener('touchend', (e) => { e.preventDefault(); if (!e.targetTouches.length) release(); }, { passive: false });
      btn.addEventListener('touchcancel', () => release());
    }
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  // Canvas pointer: tap the envelope, boop the character
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    const wx = (e.clientX - r.left) / scale + G.cam.x;
    const wy = (e.clientY - r.top) / scale + camTop;
    onWorldTap(wx, wy);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!G.world || !G.world.envelope) { canvas.style.cursor = ''; return; }
    const r = canvas.getBoundingClientRect();
    const wx = (e.clientX - r.left) / scale + G.cam.x;
    const wy = (e.clientY - r.top) / scale + camTop;
    canvas.style.cursor = envelopeHit(wx, wy) ? 'pointer' : '';
  });

  /* ---------------------------------------------------------
     Game state
     --------------------------------------------------------- */
  const G = {
    state: 'title',      // title | play | puzzle | cutscene | letter | end
    level: 1,
    time: 0,
    paused: false,
    transitioning: false,
    world: null,
    player: null,
    cam: { x: 0 },
    particles: [],
    fx: [],
    stats: null,
    scrollsShown: 0
  };

  function resetStats() {
    G.stats = { scrolls: 0, excuses: 0, trips: 0, jumps: 0, stars: 0, boops: 0, start: performance.now() };
  }
  resetStats();

  /* ---------------------------------------------------------
     Physics constants
     --------------------------------------------------------- */
  const GRAV = 2100;
  const JUMP = 790;
  const SPEED = 280;
  const PW = 28, PH = 80;

  function makePlayer(x, y) {
    return {
      x, y: y - PH, w: PW, h: PH, vx: 0, vy: 0,
      onGround: false, ground: null, facing: 1,
      coyote: 0, jumpBuf: 0, jumpCut: false,
      walk: 0, sq: 0, knock: 0, invuln: 0, idle: 0,
      blinkT: 2, blink: false, hair: 0, wave: 0, spin: 0,
      prevBottom: y, shadowY: y, frozen: false
    };
  }

  /* ---------------------------------------------------------
     Themes (colour palettes for each world)
     --------------------------------------------------------- */
  const THEMES = {
    meadow: {
      sky: [[0, '#79c7f2'], [0.55, '#bfe6f7'], [1, '#ffe9cf']],
      far: '#b7b3e6', farHi: '#d4d0f5', mid: '#8bd08c', midDark: '#5fae6b', tree: '#4f9e63', treeHi: '#73c27d',
      grass: '#7fd35c', grassHi: '#a9e77d', dirt1: '#b67f52', dirt2: '#7d5339', stone: '#94633f',
      cloud: 'rgba(255,255,255,0.95)', sun: true, particle: 'pollen'
    },
    twilight: {
      sky: [[0, '#2a2860'], [0.5, '#7b5aa6'], [0.8, '#e08bb0'], [1, '#ffbf94']],
      far: '#5a4b8c', farHi: '#7564a8', mid: '#3f3a72', midDark: '#2f2b5c', tree: '#2a2652', treeHi: '#3c3670',
      grass: '#5a9a7a', grassHi: '#7dbf98', dirt1: '#5c4060', dirt2: '#3a2744', stone: '#4a3050',
      cloud: 'rgba(255,214,230,0.55)', stars: true, moon: true, particle: 'glow'
    },
    golden: {
      sky: [[0, '#5fb7ee'], [0.5, '#ffd8a8'], [1, '#ff9f80']],
      far: '#e0a07a', farHi: '#f2c09a', mid: '#c97a5e', midDark: '#a85f4a', tree: '#7a9a4a', treeHi: '#9cc060',
      grass: '#9bd36a', grassHi: '#c2ea8e', dirt1: '#cf8f5f', dirt2: '#8f5a3c', stone: '#a86e48',
      cloud: 'rgba(255,246,235,0.92)', sun: true, sunLow: true, mesas: true, islands: true, particle: 'dust'
    },
    lake: {
      sky: [[0, '#16153f'], [0.45, '#3d2f73'], [0.8, '#a2638f'], [1, '#f2a07b']],
      far: '#3a2f6b', farHi: '#4d3f85', mid: '#2c2557', midDark: '#221c46', tree: '#1f1a40', treeHi: '#2d2656',
      grass: '#3f8a6a', grassHi: '#5fb08a', dirt1: '#4a3556', dirt2: '#2b1f38', stone: '#3c2a48',
      cloud: 'rgba(255,200,220,0.35)', stars: true, moon: true, lake: true, particle: 'firefly'
    }
  };

  /* ---------------------------------------------------------
     Level builders
     --------------------------------------------------------- */
  function ground(x, w) { return { x, y: GROUND_Y, w, h: 600, kind: 'ground' }; }
  function block(x, y, w, h) { return { x, y, w, h, kind: 'block' }; }
  function plat(x, y, w, style, extra) { return Object.assign({ x, y, w, h: 18, kind: 'plat', oneway: true, style: style || 'island' }, extra || {}); }

  function baseWorld(theme, width) {
    return {
      theme, width, t: 0,
      solids: [], scrolls: [], signs: [], blobs: [], checkpoints: [], decor: [], butterflies: [], stars: [],
      goal: null, pedestal: null, envelope: null,
      checkpoint: { x: 80, y: GROUND_Y },
      clouds: makeClouds(), ambientT: 0, flags: {}
    };
  }

  function makeClouds() {
    const arr = [];
    for (let i = 0; i < 9; i++) arr.push({ x: i * 260 + rand(-60, 60), y: rand(30, 220), s: rand(0.6, 1.3), v: rand(4, 12) });
    return arr;
  }

  function decorRow(W, from, to, types, every) {
    for (let x = from; x < to; x += every) {
      const h = hash(x * 0.37 + W.width);
      if (h < 0.55) W.decor.push({ type: types[(h * 97 | 0) % types.length], x: x + h * every * 0.6, seed: h });
    }
  }

  function buildLevel1() {
    const W = baseWorld('meadow', 3800);
    W.solids.push(ground(0, 3800));
    W.solids.push(block(1360, 380, 250, 60));
    W.solids.push(block(2620, 396, 170, 44));
    W.solids.push(plat(880, 340, 160));
    W.solids.push(plat(1900, 350, 140));
    W.solids.push(plat(2110, 268, 140));
    W.solids.push(plat(3060, 330, 140));

    W.scrolls = [
      { x: 540, y: 395 }, { x: 960, y: 296 }, { x: 1485, y: 336 },
      { x: 2180, y: 222 }, { x: 2900, y: 395 }
    ].map((s, i) => Object.assign(s, { got: false, id: i, bob: i * 1.3 }));

    W.stars.push({ x: 3130, y: 222, got: false });

    W.signs.push({ x: 230, text: isTouch ? 'Use the arrow buttons to walk and JUMP to... well, jump. Collect all 5 scrolls!' : 'Arrow keys / WASD to walk, SPACE to jump. Collect all 5 scrolls!' });
    W.signs.push({ x: 1240, text: 'maff krdo na yarr plzzz' });
    W.signs.push({ x: 2480, text: 'itna bhi kya ignore krna' });
    W.signs.push({ x: 3290, text: 'mujhse baat ni krni?' });

    W.goal = { x: 3500, y: GROUND_Y - 150, w: 120, h: 150, active: false, glow: 0 };

    decorRow(W, 60, 3700, ['flower', 'flower', 'tuft', 'bush', 'mushroom', 'flower2'], 70);
    W.decor.push({ type: 'fence', x: 620, seed: 0.3 }, { type: 'fence', x: 1700, seed: 0.6 }, { type: 'fence', x: 2400, seed: 0.1 });
    for (let i = 0; i < 4; i++) W.butterflies.push({ x: 300 + i * 800, y: 330, ox: 300 + i * 800, oy: 330, t: rand(0, 10), hue: ['#ff9ec4', '#ffd36b', '#9fd8ff', '#c8a7ff'][i] });
    return W;
  }

  function buildPuzzleScene() {
    const W = baseWorld('twilight', 1);
    W.width = Math.max(viewW, 600);
    W.solids.push(ground(-400, 4000));
    decorRow(W, 0, 2400, ['flower', 'tuft', 'bush', 'flower2'], 80);
    W.floatingWords = [];
    const words = ['I', 'KNOW', 'MADE', 'A', 'MISTAKE', 'sorry', 'friend', 'thank you', 'words', 'oops'];
    for (let i = 0; i < 14; i++) W.floatingWords.push({ text: pick(words), x: rand(0, 1), y: rand(40, 360), v: rand(10, 26), s: rand(0.7, 1.2), ph: rand(0, TAU) });
    return W;
  }

  function buildLevel3() {
    const W = baseWorld('golden', 4500);
    W.solids.push(ground(0, 720));
    W.solids.push(plat(770, 400, 90, 'island'));
    W.solids.push(ground(900, 420));
    W.solids.push(plat(1340, 410, 120, 'cloud', { move: { x1: 1335, y1: 410, x2: 1595, y2: 410, period: 4.6, phase: 0 } }));
    W.solids.push(ground(1720, 720));
    // the bridge of drafts
    W.solids.push(plat(2480, 400, 92, 'paper', { rot: -0.04, label: 'sorry...' }));
    W.solids.push(plat(2620, 362, 92, 'paper', { rot: 0.05, label: 'draft #12', crumble: { state: 'idle', t: 0 } }));
    W.solids.push(plat(2760, 330, 84, 'paper', { rot: -0.03, label: 'I\'m sorry' }));
    W.solids.push(plat(2888, 380, 80, 'paper', { rot: 0.04, label: 'draft #47', crumble: { state: 'idle', t: 0 } }));
    W.solids.push(ground(2980, 580));
    W.solids.push(block(3250, 352, 74, 88));
    W.solids.push(plat(3590, 420, 90, 'cloud', { move: { x1: 3585, y1: 425, x2: 3585, y2: 330, period: 3.4, phase: 1 } }));
    W.solids.push(ground(3700, 800));

    W.blobs.push(makeBlob(430, 680));
    W.blobs.push(makeBlob(1880, 2120));
    W.blobs.push(makeBlob(2180, 2420));
    W.blobs.push(makeBlob(3070, 3245));
    W.blobs.push(makeBlob(3880, 4090));

    [960, 1780, 2330, 2995, 3740].forEach((x) => W.checkpoints.push({ x, on: false, t: 0 }));

    W.signs.push({ x: 180, text: 'level 3 tak agyi wao' });
    W.signs.push({ x: 360, text: 'itne level cross kr liye ab to plz soryyyy' });
    W.signs.push({ x: 1240, text: 'no matter what is it plzz.' });
    W.signs.push({ x: 2400, text: 'sch m hurt ho n??.' });
    W.signs.push({ x: 3140, text: 'really sorryyyy' });
    W.signs.push({ x: 3880, text: 'mujhe tumhe sorry bolna psnd h.' });

    W.pedestal = { x: 4220, y: GROUND_Y, w: 80, h: 140 };
    W.stars.push({ x: 2802, y: 196, got: false });

    decorRow(W, 40, 700, ['tuft', 'flower', 'rock', 'cactus'], 80);
    decorRow(W, 920, 1300, ['tuft', 'flower', 'rock'], 80);
    decorRow(W, 1740, 2420, ['tuft', 'flower', 'rock', 'cactus'], 80);
    decorRow(W, 3000, 3540, ['tuft', 'rock', 'flower'], 80);
    decorRow(W, 3720, 4480, ['tuft', 'flower', 'flower2', 'rock'], 70);
    return W;
  }

  function makeBlob(a, b) {
    return { x: (a + b) / 2, y: GROUND_Y - 34, w: 44, h: 34, a, b, dir: Math.random() < 0.5 ? -1 : 1, v: 62, t: rand(0, 10), dead: false, deadT: 0, say: (Math.random() * 6) | 0, sayT: rand(0, 2) };
  }

  function buildFinal() {
    const W = baseWorld('lake', 1700);
    W.solids.push(ground(-600, 3000));
    W.envelope = { x: 1060, y: -120, ty: 300, state: 'hidden', t: 0, open: 0 };
    W.signs.push({ x: 170, text: 'A quiet place. Perfect for important words.' });
    W.decor.push({ type: 'memory', x: 400, seed: 0.4 });
    W.signs.push({ x: 400, noPost: true, by: GROUND_Y - 200, text: 'You looked so happy here. I am extremely sorry for taking even a little of that away.' });
    W.decor.push({ type: 'tree', x: 1380, seed: 0.5 });
    W.decor.push({ type: 'bench', x: 760, seed: 0.2 });
    W.decor.push({ type: 'lamp', x: 270, seed: 0.1 }, { type: 'lamp', x: 560, seed: 0.3 }, { type: 'lamp', x: 1240, seed: 0.7 });
    decorRow(W, 40, 1650, ['reed', 'tuft', 'flower2', 'reed'], 60);
    return W;
  }

  /* ---------------------------------------------------------
     Level loading & flow
     --------------------------------------------------------- */
  function loadLevel(n) {
    G.level = n;
    G.particles.length = 0;
    G.paused = false;
    keys.left = keys.right = keys.jump = false;
    input.jumpQueued = false;
    hideToast();
    ui.scrollModal.classList.add('hidden');
    ui.puzzle.classList.add('hidden');
    ui.letterScreen.classList.add('hidden');
    ui.end.classList.add('hidden');
    ui.sorry.classList.add('hidden');
    stopSorry();
    ui.title.classList.add('hidden');

    if (n === 1) G.world = buildLevel1();
    else if (n === 2) G.world = buildPuzzleScene();
    else if (n === 3) G.world = buildLevel3();
    else G.world = buildFinal();

    G.player = makePlayer(80, GROUND_Y);
    G.cam.x = 0;
    G.scrollsShown = 0;
    if (n === 1) G.stats.scrolls = 0;

    const meta = LEVELS[n];
    ui.hudNum.textContent = meta.num;
    ui.hudTitle.textContent = meta.title;
    ui.hud.classList.remove('hidden');
    ui.counter.classList.toggle('hidden', n !== 1 && n !== 3);
    updateCounter();
    ui.restart.classList.toggle('hidden', n === 4);
    Sound.setTheme(meta.theme);

    if (n === 2) {
      G.state = 'puzzle';
      G.player.x = Math.max(viewW * 0.18, 90);
      G.player.y = GROUND_Y - PH;
      G.player.onGround = true;
      ui.touch.classList.add('hidden');
    } else {
      G.state = 'play';
      ui.touch.classList.toggle('hidden', !isTouch);
    }
    resize();
  }

  async function goToLevel(n, withCard = true) {
    if (G.transitioning) return;
    G.transitioning = true;
    Sound.sfx('whoosh');
    ui.fade.classList.add('on');
    await sleep(600);
    loadLevel(n);
    if (withCard) await showLevelCard(n);
    ui.fade.classList.remove('on');
    await sleep(450);
    G.transitioning = false;
    if (n === 2) startPuzzle();
    if (n === 1 && withCard) toast(isTouch ? 'Use the buttons below to move and jump.' : 'Arrow keys or WASD to move, Space to jump.', 3800);
    if (n === 3 && withCard) toast('Tip: you can jump on the little grey Excuses.', 3800);
  }

  async function showLevelCard(n) {
    const m = LEVELS[n];
    ui.lcNum.textContent = m.num.toUpperCase();
    ui.lcTitle.textContent = m.title;
    ui.lcSub.textContent = m.sub;
    ui.levelCard.classList.remove('hidden', 'out');
    // restart CSS animations
    $$('#level-card > div').forEach((d) => { d.style.animation = 'none'; void d.offsetWidth; d.style.animation = ''; });
    await sleep(2100);
    ui.levelCard.classList.add('out');
    await sleep(450);
    ui.levelCard.classList.add('hidden');
    ui.levelCard.classList.remove('out');
  }

  function completeLevel() {
    if (G.transitioning || G.state !== 'play') return;
    G.state = 'cutscene';
    Sound.sfx('portal');
    const p = G.player;
    p.frozen = true;
    burst(p.x + p.w / 2, p.y + p.h / 2, 40, ['#ffe7a3', '#fff', '#ffc3a8', '#b9a6f0'], 'spark');
    setTimeout(() => goToLevel(G.level + 1), 900);
  }

  function startGame() {
    if (G.state !== 'title' || G.transitioning) return;
    Sound.init();
    Sound.sfx('click');
    resetStats();
    ui.rotateTip.classList.add('hidden');
    goToLevel(1);
  }

  function restartLevel() {
    if (G.transitioning) return;
    if (G.state !== 'play' && G.state !== 'puzzle') return;
    Sound.sfx('click');
    goToLevel(G.level, false);
  }

  function toggleMute() {
    Sound.init();
    Sound.setMuted(!Sound.isMuted());
    app.classList.toggle('muted', Sound.isMuted());
    if (!Sound.isMuted()) Sound.sfx('click');
  }

  function updateCounter() {
    if (G.level === 1) ui.counterText.textContent = `${G.stats.scrolls} / 5`;
    if (G.level === 3) ui.counterText.textContent = `${G.stats.excuses} excuse${G.stats.excuses === 1 ? '' : 's'} defeated`;
    const ico = ui.counter.querySelector('.ico');
    if (ico) ico.style.display = G.level === 1 ? '' : 'none';
  }
  function bumpCounter() {
    ui.counter.classList.remove('bump');
    void ui.counter.offsetWidth;
    ui.counter.classList.add('bump');
  }

  /* ---------------------------------------------------------
     Toasts
     --------------------------------------------------------- */
  let toastTimer = 0;
  function toast(msg, ms = 2800) {
    if (!msg || !String(msg).trim()) return;
    ui.toast.textContent = msg;
    ui.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, ms);
  }
  function hideToast() { ui.toast.classList.remove('show'); }

  /* ---------------------------------------------------------
     Scroll modal
     --------------------------------------------------------- */
  function openScrollModal(index) {
    G.paused = true;
    keys.left = keys.right = keys.jump = false;
    $$('.tc-btn').forEach((b) => b.classList.remove('pressed'));
    ui.scrollTitle.textContent = `Scroll ${index + 1} of 5`;
    ui.scrollMsg.textContent = CONFIG.scrollMessages[index] || '';
    ui.scrollMemory.classList.toggle('hidden', index !== CONFIG.memoryScroll);
    if (index === CONFIG.memoryScroll) {
      const mp = ui.scrollMemory.querySelector('.mini-polaroid');
      mp.style.animation = 'none'; void mp.offsetWidth; mp.style.animation = '';
    }
    ui.scrollModal.classList.remove('hidden');
    const card = ui.scrollModal.querySelector('.scroll-card');
    card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
    setTimeout(() => ui.scrollOk.focus({ preventScroll: true }), 50);
  }
  function closeScrollModal() {
    if (ui.scrollModal.classList.contains('hidden')) return;
    Sound.sfx('click');
    ui.scrollModal.classList.add('hidden');
    G.paused = false;
    input.jumpQueued = false;
    if (G.stats.scrolls >= 5 && G.level === 1) {
      toast('All 5 scrolls found! The gate to the east is open now.', 3500);
      Sound.sfx('portal');
    }
    try { canvas.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  }
  ui.scrollOk.addEventListener('click', closeScrollModal);
  ui.scrollModal.addEventListener('pointerdown', (e) => { if (e.target === ui.scrollModal) closeScrollModal(); });

  /* ---------------------------------------------------------
     Particles
     --------------------------------------------------------- */
  function burst(x, y, n, colors, type = 'spark', spread = 1) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), sp = rand(80, 320) * spread;
      G.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, life: rand(0.5, 1.1), max: 1, size: rand(2, 5), color: pick(colors), type, rot: rand(0, TAU), vr: rand(-8, 8), g: type === 'spark' ? 300 : 600 });
    }
  }
  function dust(x, y, n = 6) {
    for (let i = 0; i < n; i++) {
      G.particles.push({ x: x + rand(-10, 10), y, vx: rand(-90, 90), vy: rand(-80, -20), life: rand(0.3, 0.55), max: 0.55, size: rand(3, 6), color: 'rgba(255,255,255,0.75)', type: 'puff', rot: 0, vr: 0, g: 100 });
    }
  }
  function updateParticles(dt) {
    const ps = G.particles;
    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i];
      p.life -= dt;
      if (p.life <= 0) { ps.splice(i, 1); continue; }
      p.vy += p.g * dt;
      p.vx *= 0.985;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
    if (ps.length > 500) ps.splice(0, ps.length - 500);
  }
  function drawParticles(c) {
    for (const p of G.particles) {
      const a = clamp(p.life / (p.max || 1), 0, 1);
      c.globalAlpha = a;
      c.fillStyle = p.color;
      if (p.type === 'spark') {
        c.save(); c.translate(p.x, p.y); c.rotate(p.rot);
        drawStarShape(c, 0, 0, p.size * 1.6, p.size * 0.6, 4); c.fill();
        c.restore();
      } else if (p.type === 'puff') {
        c.beginPath(); c.arc(p.x, p.y, p.size * (1.6 - a * 0.6), 0, TAU); c.fill();
      } else if (p.type === 'confetti') {
        c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size); c.restore();
      } else {
        c.beginPath(); c.arc(p.x, p.y, p.size, 0, TAU); c.fill();
      }
    }
    c.globalAlpha = 1;
  }
  function drawStarShape(c, x, y, R, r, n) {
    c.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const rad = i % 2 ? r : R;
      const a = (i / (n * 2)) * TAU - Math.PI / 2;
      c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    c.closePath();
  }

  // Screen-space confetti (on top of the DOM UI)
  function confetti(x, y, n = 90) {
    const colors = ['#ff7a59', '#f4b942', '#7dd3b0', '#b9a6f0', '#8fd3ff', '#ffffff'];
    for (let i = 0; i < n; i++) {
      const a = rand(-Math.PI, 0), sp = rand(250, 750);
      G.fx.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(1.6, 2.8), max: 2.8, size: rand(4, 8), color: pick(colors), rot: rand(0, TAU), vr: rand(-10, 10), kind: Math.random() < 0.3 ? 'star' : 'rect' });
    }
  }
  function updateFx(dt) {
    for (let i = G.fx.length - 1; i >= 0; i--) {
      const p = G.fx[i];
      p.life -= dt;
      if (p.life <= 0) { G.fx.splice(i, 1); continue; }
      p.vy += 900 * dt;
      p.vx *= 0.98; p.vy *= 0.985;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    }
  }
  function drawFx() {
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fctx.clearRect(0, 0, cssW, cssH);
    for (const p of G.fx) {
      fctx.globalAlpha = clamp(p.life / 0.6, 0, 1);
      fctx.fillStyle = p.color;
      fctx.save();
      fctx.translate(p.x, p.y);
      fctx.rotate(p.rot);
      if (p.kind === 'star') { drawStarShape(fctx, 0, 0, p.size, p.size * 0.45, 5); fctx.fill(); }
      else fctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2 * (0.5 + Math.abs(Math.sin(p.rot * 2))));
      fctx.restore();
    }
    fctx.globalAlpha = 1;
  }

  /* ---------------------------------------------------------
     Gameplay update
     --------------------------------------------------------- */
  function updateMovers(W, dt) {
    W.t += dt;
    for (const s of W.solids) {
      s.dx = 0; s.dy = 0;
      if (s.move) {
        const m = s.move;
        const k = (1 - Math.cos((W.t / m.period) * TAU + m.phase)) / 2;
        const nx = lerp(m.x1, m.x2, k), ny = lerp(m.y1, m.y2, k);
        s.dx = nx - s.x; s.dy = ny - s.y;
        s.x = nx; s.y = ny;
      }
      if (s.crumble) {
        const cr = s.crumble;
        if (cr.state === 'shaking') {
          cr.t -= dt;
          if (cr.t <= 0) { cr.state = 'falling'; cr.t = 2.6; cr.fall = 0; cr.fv = 0; s.disabled = true; Sound.sfx('crumble'); }
        } else if (cr.state === 'falling') {
          cr.t -= dt;
          cr.fv += 900 * dt; cr.fall += cr.fv * dt;
          if (cr.t <= 0) {
            const p = G.player;
            const box = { x: s.x, y: s.y - 4, w: s.w, h: s.h + 8 };
            if (!overlap(p, box)) { cr.state = 'idle'; cr.fall = 0; s.disabled = false; cr.pop = 0.4; }
          }
        }
        if (cr.pop > 0) cr.pop -= dt;
      }
    }
  }

  function updatePlayer(dt) {
    const p = G.player, W = G.world;
    if (p.frozen) { p.vx = approach(p.vx, 0, 2000 * dt); }
    const dir = p.frozen ? 0 : (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    const target = dir * SPEED;
    const acc = p.onGround ? 2600 : 1800;
    if (p.knock > 0) p.knock -= dt;
    else p.vx = approach(p.vx, target, acc * dt);
    if (dir) p.facing = dir;

    if (input.jumpQueued) { p.jumpBuf = 0.14; p.jumpFromTouch = input.jumpSource === 'touch'; input.jumpQueued = false; }
    p.jumpBuf -= dt;
    p.coyote = p.onGround ? 0.1 : p.coyote - dt;
    if (!p.frozen && p.jumpBuf > 0 && p.coyote > 0) {
      p.vy = -JUMP;
      p.jumpBuf = 0; p.coyote = 0; p.onGround = false; p.ground = null; p.jumpCut = !!p.jumpFromTouch;
      Sound.sfx('jump');
      dust(p.x + p.w / 2, p.y + p.h, 5);
      G.stats.jumps++;
    }
    if (!keys.jump && p.vy < -200 && !p.jumpCut) { p.vy *= 0.5; p.jumpCut = true; }
    p.vy = Math.min(p.vy + GRAV * dt, 1150);

    // Carried by moving platform
    if (p.ground && (p.ground.dx || p.ground.dy)) { p.x += p.ground.dx; p.y += p.ground.dy; }

    // Horizontal
    p.x += p.vx * dt;
    for (const s of W.solids) {
      if (s.oneway || s.disabled) continue;
      if (overlap(p, s)) {
        if (p.x + p.w / 2 < s.x + s.w / 2) p.x = s.x - p.w; else p.x = s.x + s.w;
        p.vx = 0;
      }
    }
    p.x = clamp(p.x, 0, W.width - p.w);

    // Vertical
    const prevBottom = p.y + p.h;
    p.prevBottom = prevBottom;
    const vyBefore = p.vy;
    p.y += p.vy * dt;
    const wasGround = p.onGround;
    p.onGround = false; p.ground = null;
    for (const s of W.solids) {
      if (s.disabled) continue;
      if (!overlap(p, s)) continue;
      if (s.oneway) {
        if (p.vy >= 0 && prevBottom <= Math.max(s.y, s.y - s.dy) + 6) {
          p.y = s.y - p.h; p.vy = 0; p.onGround = true; p.ground = s;
        }
      } else if (p.vy >= 0 && prevBottom <= s.y + 14) {
        p.y = s.y - p.h; p.vy = 0; p.onGround = true; p.ground = s;
      } else if (p.vy < 0) {
        p.y = s.y + s.h; p.vy = 0;
      }
    }

    if (p.onGround && !wasGround) {
      if (vyBefore > 380) { p.sq = Math.min(1, vyBefore / 1000); dust(p.x + p.w / 2, p.y + p.h, 6); Sound.sfx('land'); }
    }
    if (p.onGround && p.ground && p.ground.crumble && p.ground.crumble.state === 'idle') {
      p.ground.crumble.state = 'shaking'; p.ground.crumble.t = 0.6;
    }

    // Animation state
    const spd = Math.abs(p.vx) / SPEED;
    if (p.onGround) p.walk += dt * 11 * spd;
    p.sq = Math.max(0, p.sq - dt * 4);
    p.hair = lerp(p.hair, clamp(-p.vx / 300, -1, 1) + clamp(p.vy / 900, -1, 1) * 0.3, dt * 6);
    p.blinkT -= dt;
    if (p.blinkT <= 0) { p.blink = !p.blink; p.blinkT = p.blink ? 0.12 : rand(2, 4.5); }
    if (p.invuln > 0) p.invuln -= dt;
    if (p.wave > 0) p.wave -= dt;
    if (p.spin > 0) p.spin -= dt;

    // Idle easter egg
    if (dir === 0 && p.onGround && !p.frozen) p.idle += dt; else p.idle = 0;
    if (p.idle > 9 && !W.flags.idleShown) {
      W.flags.idleShown = true;
      p.wave = 2.2;
      toast(pick(['Hi! Take your time. No rush at all.', 'Just standing here, enjoying the view? Fair enough.', 'Psst... the adventure continues to the right.']), 3200);
    }

    // Shadow
    p.shadowY = GROUND_Y + 200;
    const cx = p.x + p.w / 2;
    for (const s of W.solids) {
      if (s.disabled) continue;
      if (cx > s.x && cx < s.x + s.w && s.y >= p.y + p.h - 2 && s.y < p.shadowY) p.shadowY = s.y;
    }

    // Fell in a pit
    if (p.y > 820) respawn();
  }

  function respawn() {
    const p = G.player, W = G.world;
    G.stats.trips++;
    Sound.sfx('fall');
    toast(pick(['Whoops! Back to the checkpoint. (Gravity is not sorry.)', 'That pit was full of overthinking. Let\'s try again.', 'A small tumble. Happens to the best adventurers.']), 2800);
    Object.assign(p, makePlayer(W.checkpoint.x, W.checkpoint.y));
    p.invuln = 1;
    burst(p.x + p.w / 2, p.y + p.h / 2, 18, ['#fff', '#ffe7a3'], 'spark', 0.6);
  }

  const BUMP_MSGS = ['sorry yarrr sch m '];
  const STOMP_MSGS = ['ek baat bolu?', 'extremely sorry', ''];
  const BLOB_SAYS = ['heyyyy sorry yarrr'];

  function updateEntities(dt) {
    const W = G.world, p = G.player;
    const pc = { x: p.x + p.w / 2, y: p.y + p.h / 2 };

    // Scrolls
    for (const s of W.scrolls) {
      if (s.got) continue;
      s.bob += dt;
      if (Math.abs(pc.x - s.x) < 34 && Math.abs(pc.y - s.y) < 52) {
        s.got = true;
        G.stats.scrolls++;
        updateCounter(); bumpCounter();
        Sound.sfx('collect');
        burst(s.x, s.y, 26, ['#ffe7a3', '#fff', '#ffb38a', '#f4b942'], 'spark');
        const idx = G.scrollsShown++;
        setTimeout(() => openScrollModal(idx), 380);
      }
    }
    // Secret stars
    for (const st of W.stars) {
      if (st.got) continue;
      if (Math.abs(pc.x - st.x) < 30 && Math.abs(pc.y - st.y) < 50) {
        st.got = true;
        G.stats.stars++;
        Sound.sfx('star');
        burst(st.x, st.y, 30, ['#fff3a6', '#f4b942', '#fff'], 'spark');
        toast(G.level === 1 ? 'Secret star found! You\'re officially a completionist.' : 'Another secret star! Nothing gets past you.', 3000);
      }
    }
    // Goal gate (Level 1)
    if (W.goal) {
      const gl = W.goal;
      gl.active = G.stats.scrolls >= 5;
      gl.glow = approach(gl.glow, gl.active ? 1 : 0, dt * 1.5);
      if (overlap(p, { x: gl.x + 30, y: gl.y + 20, w: gl.w - 60, h: gl.h - 20 })) {
        if (gl.active) completeLevel();
        else if (!W.flags.gateMsgT || G.time - W.flags.gateMsgT > 4) {
          W.flags.gateMsgT = G.time;
          const left = 5 - G.stats.scrolls;
          toast(`The gate is still asleep. ${left} scroll${left === 1 ? '' : 's'} left to find, look behind you and up high!`, 3500);
          Sound.sfx('bump');
        }
      }
    }
    // Pedestal (Level 3)
    if (W.pedestal && G.state === 'play') {
      const pd = W.pedestal;
      if (overlap(p, { x: pd.x - 10, y: pd.y - 200, w: pd.w + 20, h: 200 })) {
        toast('You found the letter! But this isn\'t the right place to read it...', 2600);
        completeLevel();
      }
    }
    // Checkpoints
    for (const cp of W.checkpoints) {
      if (cp.on) { cp.t += dt; continue; }
      if (pc.x > cp.x - 10 && pc.x < cp.x + 40) {
        cp.on = true; cp.t = 0;
        W.checkpoint = { x: cp.x, y: GROUND_Y };
        Sound.sfx('checkpoint');
        burst(cp.x + 4, GROUND_Y - 90, 20, ['#ff7a59', '#f4b942', '#fff'], 'spark');
        toast(pick(['Checkpoint reached. Progress saved. Dignity: pending.', 'Checkpoint! It saves your progress, unlike my message drafts.', 'Checkpoint! A good spot to breathe.']), 2600);
      }
    }
    // Excuse blobs
    for (const b of W.blobs) {
      b.t += dt;
      if (b.dead) { b.deadT += dt; continue; }
      b.x += b.dir * b.v * dt;
      if (b.x < b.a) { b.x = b.a; b.dir = 1; }
      if (b.x + b.w > b.b) { b.x = b.b - b.w; b.dir = -1; }
      b.sayT -= dt;
      if (b.sayT <= 0) { b.say = (b.say + 1) % BLOB_SAYS.length; b.sayT = rand(1.8, 2.8); }
      if (p.invuln <= 0 && overlap(p, { x: b.x + 4, y: b.y + 4, w: b.w - 8, h: b.h - 4 })) {
        if (p.vy > 0 && p.prevBottom <= b.y + 16) {
          b.dead = true; b.deadT = 0;
          p.vy = -560; p.jumpCut = true; p.onGround = false;
          G.stats.excuses++;
          updateCounter(); bumpCounter();
          Sound.sfx('pop');
          burst(b.x + b.w / 2, b.y + b.h / 2, 24, ['#c9bfe0', '#fff', '#9b8fb5', '#ffe7a3'], 'spark');
          toast(pick(STOMP_MSGS), 2000);
        } else {
          const away = Math.sign(pc.x - (b.x + b.w / 2)) || -1;
          p.vx = away * 380; p.vy = -380; p.knock = 0.35; p.invuln = 1.1; p.onGround = false;
          G.stats.trips++;
          Sound.sfx('bump');
          toast(pick(BUMP_MSGS), 2600);
        }
      }
    }
    // Butterflies
    for (const bf of W.butterflies) {
      bf.t += dt;
      const near = Math.abs(pc.x - bf.ox) < 400;
      const tx = near ? pc.x + Math.sin(bf.t * 0.7) * 90 : bf.ox + Math.sin(bf.t * 0.5) * 120;
      const ty = near ? p.y - 30 + Math.sin(bf.t * 1.3) * 30 : bf.oy + Math.sin(bf.t * 0.9) * 40;
      bf.x = lerp(bf.x, tx, dt * 0.9);
      bf.y = lerp(bf.y, ty, dt * 0.9);
    }
    // Envelope (Final)
    if (W.envelope) updateEnvelope(W.envelope, dt);
  }

  function updateEnvelope(e, dt) {
    const p = G.player;
    e.t += dt;
    if (e.state === 'hidden' && p.x > 560) {
      e.state = 'descend'; e.t = 0;
      Sound.sfx('portal');
      toast(isTouch ? 'Something is floating down... tap the envelope.' : 'Something is floating down... click the envelope.', 4200);
    }
    if (e.state === 'descend') {
      const k = clamp(e.t / 2.4, 0, 1);
      e.y = lerp(-140, e.ty, easeOutBack(k));
      if (Math.random() < 0.5) G.particles.push({ x: e.x + rand(-30, 30), y: e.y + rand(-10, 20), vx: rand(-20, 20), vy: rand(-10, 30), life: 1.2, max: 1.2, size: rand(1.5, 3.5), color: pick(['#fff3c4', '#ffd6e8', '#fff']), type: 'spark', rot: 0, vr: 2, g: 0 });
      if (k >= 1) { e.state = 'idle'; e.t = 0; }
    }
    if (e.state === 'idle') {
      e.y = e.ty + Math.sin(e.t * 1.6) * 8;
      if (Math.random() < 0.15) G.particles.push({ x: e.x + rand(-40, 40), y: e.y + rand(-30, 30), vx: 0, vy: rand(-30, -10), life: 1.4, max: 1.4, size: rand(1.5, 3), color: '#fff3c4', type: 'spark', rot: 0, vr: 1, g: 0 });
    }
    if (e.state === 'opening') {
      e.open = clamp(e.t / 1.0, 0, 1);
    }
  }

  function envelopeHit(wx, wy) {
    const e = G.world && G.world.envelope;
    if (!e || e.state !== 'idle') return false;
    return Math.abs(wx - e.x) < 70 && Math.abs(wy - e.y) < 55;
  }

  function onWorldTap(wx, wy) {
    if (G.paused || G.transitioning) return;
    if (G.state === 'play' && envelopeHit(wx, wy)) { openEnvelope(); return; }
    const p = G.player;
    if (!p || (G.state !== 'play' && G.state !== 'puzzle')) return;
    if (wx > p.x - 14 && wx < p.x + p.w + 14 && wy > p.y - 24 && wy < p.y + p.h + 6) {
      Sound.init();
      Sound.sfx('boing');
      G.stats.boops++;
      p.spin = 0.6;
      if (p.onGround && G.state === 'play') { p.vy = -420; p.onGround = false; }
      burst(p.x + p.w / 2, p.y + 10, 14, ['#ffe7a3', '#fff', '#ffc3a8'], 'spark', 0.7);
      if (G.stats.boops === 1) toast('You found the secret boop button!', 2400);
      else if (G.stats.boops === 5) toast('Five boops. She is getting dizzy now.', 2400);
    }
  }

  function interact() {
    if (G.state !== 'play' || G.paused || G.transitioning) return;
    const e = G.world.envelope;
    if (e && e.state === 'idle') {
      const p = G.player;
      if (Math.abs(p.x + p.w / 2 - e.x) < 260) openEnvelope();
      else toast('Walk a little closer to the envelope.', 2000);
    }
  }

  function openEnvelope() {
    const e = G.world.envelope;
    if (!e || e.state !== 'idle') return;
    e.state = 'opening'; e.t = 0;
    G.state = 'cutscene';
    G.player.frozen = true;
    G.player.facing = e.x > G.player.x ? 1 : -1;
    hideToast();
    Sound.sfx('open');
    burst(e.x, e.y, 40, ['#fff3c4', '#ffd6e8', '#fff', '#b9a6f0'], 'spark');
    ui.touch.classList.add('hidden');
    setTimeout(showLetter, 1100);
  }

  /* ---------------------------------------------------------
     Camera
     --------------------------------------------------------- */
  function updateCamera(dt, instant) {
    const W = G.world, p = G.player;
    if (!W) return;
    if (W.width <= viewW) { G.cam.x = (W.width - viewW) / 2; return; }
    let target;
    if (G.state === 'title') target = (Math.sin(G.time * 0.08) * 0.5 + 0.5) * Math.min(W.width - viewW, 1600);
    else target = p.x + p.w / 2 - viewW * 0.42 + p.facing * 50;
    target = clamp(target, 0, W.width - viewW);
    G.cam.x = instant ? target : lerp(G.cam.x, target, 1 - Math.pow(0.002, dt));
  }

  /* ---------------------------------------------------------
     Main update
     --------------------------------------------------------- */
  function update(dt) {
    G.time += dt;
    const W = G.world;
    if (W) {
      W.ambientT += dt;
      for (const c of W.clouds) c.x += c.v * dt;
      spawnAmbient(dt);
      if (G.state === 'puzzle') {
        W.width = Math.max(viewW, 600);
        const p = G.player;
        p.blinkT -= dt;
        if (p.blinkT <= 0) { p.blink = !p.blink; p.blinkT = p.blink ? 0.12 : rand(2, 4.5); }
        if (p.spin > 0) p.spin -= dt;
        if (p.wave > 0) p.wave -= dt;
        p.x = Math.max(viewW * 0.16, 70);
      } else if (G.state === 'title') {
        const p = G.player;
        p.blinkT -= dt;
        if (p.blinkT <= 0) { p.blink = !p.blink; p.blinkT = p.blink ? 0.12 : rand(2, 4.5); }
        p.x = G.cam.x + viewW * 0.84;
        p.y = GROUND_Y - PH;
        p.facing = -1;
        if (p.wave > 0) p.wave -= dt;
        p.titleWaveT = (p.titleWaveT || 3) - dt;
        if (p.titleWaveT <= 0) { p.wave = 2; p.titleWaveT = 7; }
      } else if (!G.paused && !G.transitioning && (G.state === 'play' || G.state === 'cutscene')) {
        updateMovers(W, dt);
        updatePlayer(dt);
        if (G.state === 'play') updateEntities(dt);
        else if (W.envelope) updateEnvelope(W.envelope, dt);
      } else if (G.state === 'letter' || G.state === 'end' || G.state === 'sorry') {
        if (W.envelope) W.envelope.t += dt;
      }
      updateCamera(dt);
    }
    updateParticles(dt);
    updateFx(dt);
  }

  function spawnAmbient(dt) {
    const W = G.world;
    const th = THEMES[W.theme];
    const rate = th.particle === 'firefly' ? 6 : th.particle === 'glow' ? 4 : 5;
    if (G.particles.length > 260) return;
    if (Math.random() < rate * dt) {
      const x = G.cam.x + rand(0, viewW), y = rand(Math.max(camTop, 0) + 40, GROUND_Y - 10);
      if (th.particle === 'pollen') G.particles.push({ x, y, vx: rand(-10, 20), vy: rand(-20, -6), life: rand(4, 7), max: 7, size: rand(1.2, 2.4), color: 'rgba(255,250,200,0.9)', type: 'dot', rot: 0, vr: 0, g: 0 });
      else if (th.particle === 'dust') G.particles.push({ x, y, vx: rand(10, 40), vy: rand(-12, 8), life: rand(4, 7), max: 7, size: rand(1, 2.2), color: 'rgba(255,240,210,0.85)', type: 'dot', rot: 0, vr: 0, g: 0 });
      else if (th.particle === 'glow') G.particles.push({ x, y, vx: rand(-6, 6), vy: rand(-18, -6), life: rand(4, 7), max: 7, size: rand(1.4, 2.8), color: pick(['rgba(255,214,230,0.9)', 'rgba(255,243,196,0.9)', 'rgba(200,190,255,0.9)']), type: 'dot', rot: 0, vr: 0, g: 0 });
      else G.particles.push({ x, y: rand(200, GROUND_Y - 20), vx: rand(-14, 14), vy: rand(-14, 6), life: rand(3, 6), max: 3, size: rand(1.6, 2.8), color: 'rgba(255,240,150,1)', type: 'firefly', rot: rand(0, TAU), vr: 0, g: 0 });
    }
  }

  /* ---------------------------------------------------------
     RENDERING — background
     --------------------------------------------------------- */
  const STARS = Array.from({ length: 140 }, (_, i) => ({ x: hash(i) * 2400, y: hash(i + 500) * 520 - 300, r: 0.5 + hash(i + 900) * 1.4, p: hash(i + 77) * TAU }));

  function ridgeY(x, seed, base, amp) {
    const n = Math.sin(x * 0.0021 + seed) * 0.55 + Math.sin(x * 0.0057 + seed * 1.7) * 0.3 + Math.sin(x * 0.0131 + seed * 2.3) * 0.15;
    return base - n * amp;
  }
  function mesaY(x, seed, base, amp) {
    const n = Math.sin(x * 0.0024 + seed) * 0.6 + Math.sin(x * 0.0071 + seed * 1.3) * 0.4;
    return base - clamp(n * 2.2, -0.2, 0.75) * amp;
  }

  function fillRidge(c, fn, factor, color, bottom) {
    const off = G.cam.x * factor;
    c.beginPath();
    c.moveTo(-10, bottom);
    for (let x = -10; x <= viewW + 20; x += 10) c.lineTo(x, fn(x + off));
    c.lineTo(viewW + 20, bottom);
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }

  function drawBackground(W) {
    const th = THEMES[W.theme];
    const c = ctx;
    c.save();
    c.translate(0, -camTop);

    // Sky
    const g = c.createLinearGradient(0, -120, 0, GROUND_Y);
    for (const [o, col] of th.sky) g.addColorStop(o, col);
    c.fillStyle = g;
    c.fillRect(0, camTop - 2, viewW, camBottom - camTop + 4);

    // Stars
    if (th.stars) {
      const off = G.cam.x * 0.03;
      for (const s of STARS) {
        const x = ((s.x - off) % 2400 + 2400) % 2400;
        if (x > viewW) continue;
        c.globalAlpha = 0.45 + Math.sin(G.time * 2 + s.p) * 0.35;
        c.fillStyle = '#fff';
        c.beginPath(); c.arc(x, s.y, s.r, 0, TAU); c.fill();
      }
      c.globalAlpha = 1;
    }

    // Sun / Moon
    if (th.sun) {
      const sx = viewW * 0.78 - G.cam.x * 0.02, sy = th.sunLow ? 230 : 110;
      const rg = c.createRadialGradient(sx, sy, 10, sx, sy, 160);
      rg.addColorStop(0, 'rgba(255,248,214,0.95)');
      rg.addColorStop(0.3, 'rgba(255,236,170,0.45)');
      rg.addColorStop(1, 'rgba(255,236,170,0)');
      c.fillStyle = rg; c.beginPath(); c.arc(sx, sy, 160, 0, TAU); c.fill();
      c.fillStyle = th.sunLow ? '#fff0c2' : '#fff6cf';
      c.beginPath(); c.arc(sx, sy, 44, 0, TAU); c.fill();
    }
    if (th.moon) {
      const mx = viewW * 0.74 - G.cam.x * 0.02, my = W.theme === 'lake' ? 120 : 90;
      const rg = c.createRadialGradient(mx, my, 10, mx, my, 120);
      rg.addColorStop(0, 'rgba(255,240,220,0.5)');
      rg.addColorStop(1, 'rgba(255,240,220,0)');
      c.fillStyle = rg; c.beginPath(); c.arc(mx, my, 120, 0, TAU); c.fill();
      c.fillStyle = '#fff3e0';
      c.beginPath(); c.arc(mx, my, 34, 0, TAU); c.fill();
      c.fillStyle = 'rgba(220,200,200,0.35)';
      c.beginPath(); c.arc(mx - 10, my - 6, 7, 0, TAU); c.arc(mx + 9, my + 10, 5, 0, TAU); c.arc(mx + 6, my - 13, 3.5, 0, TAU); c.fill();
    }

    // Clouds
    for (const cl of W.clouds) {
      const span = viewW + 600;
      const x = (((cl.x - G.cam.x * 0.08) % span) + span) % span - 300;
      drawCloud(c, x, cl.y, cl.s, th.cloud);
    }

    // Floating islands (golden)
    if (th.islands) {
      const off = G.cam.x * 0.22;
      for (let i = 0; i < 8; i++) {
        const ix = ((i * 520 + 200 - off) % 4160 + 4160) % 4160 - 200;
        if (ix < -200 || ix > viewW + 200) continue;
        const iy = 140 + hash(i) * 90 + Math.sin(G.time * 0.6 + i) * 6;
        drawIsland(c, ix, iy, 60 + hash(i + 3) * 50, th);
      }
    }

    // Far ridge
    const bottom = camBottom + 10;
    if (th.mesas) fillRidge(c, (x) => mesaY(x, 1.3, 330, 120), 0.15, th.far, bottom);
    else fillRidge(c, (x) => ridgeY(x, 1.3, 320, 90), 0.15, th.far, bottom);

    // Lake
    if (th.lake) drawLake(c, W);

    // Mid ridge + trees
    if (!th.lake) {
      const midFn = th.mesas ? (x) => mesaY(x, 4.1, 395, 70) : (x) => ridgeY(x, 4.1, 385, 55);
      fillRidge(c, midFn, 0.35, th.mid, bottom);
      const off = G.cam.x * 0.35;
      const startI = Math.floor((off - 100) / 150), endI = Math.ceil((off + viewW + 100) / 150);
      for (let i = startI; i <= endI; i++) {
        const h = hash(i * 3.1 + (th.mesas ? 9 : 0));
        if (h < 0.45) continue;
        const wx = i * 150 + h * 60;
        const sx = wx - off;
        const y = midFn(wx);
        if (th.mesas) drawCactusSil(c, sx, y + 4, 0.8 + h * 0.5, th.midDark);
        else drawTree(c, sx, y + 6, 0.7 + h * 0.5, th.tree, th.treeHi);
      }
    } else {
      // near shore hills
      fillRidge(c, (x) => ridgeY(x, 7.7, 432, 10), 0.6, th.mid, bottom);
    }
    c.restore();
  }

  function drawCloud(c, x, y, s, col) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, 26 * s, 0, TAU);
    c.arc(x + 30 * s, y - 12 * s, 32 * s, 0, TAU);
    c.arc(x + 64 * s, y - 2 * s, 26 * s, 0, TAU);
    c.arc(x + 36 * s, y + 10 * s, 24 * s, 0, TAU);
    c.fill();
  }

  function drawIsland(c, x, y, w, th) {
    c.fillStyle = th.midDark;
    c.beginPath();
    c.moveTo(x - w / 2, y);
    c.quadraticCurveTo(x - w * 0.2, y + w * 0.7, x, y + w * 0.9);
    c.quadraticCurveTo(x + w * 0.2, y + w * 0.6, x + w / 2, y);
    c.closePath(); c.fill();
    c.fillStyle = th.tree;
    roundRect(c, x - w / 2 - 4, y - 8, w + 8, 14, 7); c.fill();
    c.fillStyle = th.treeHi;
    c.beginPath(); c.arc(x - w * 0.15, y - 16, 12, 0, TAU); c.arc(x - w * 0.15 + 10, y - 22, 10, 0, TAU); c.fill();
  }

  function drawTree(c, x, y, s, col, hi) {
    c.fillStyle = 'rgba(80,50,40,0.6)';
    c.fillRect(x - 3 * s, y - 26 * s, 6 * s, 26 * s);
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y - 40 * s, 22 * s, 0, TAU);
    c.arc(x - 14 * s, y - 30 * s, 15 * s, 0, TAU);
    c.arc(x + 14 * s, y - 30 * s, 15 * s, 0, TAU);
    c.fill();
    c.fillStyle = hi;
    c.beginPath(); c.arc(x - 6 * s, y - 48 * s, 9 * s, 0, TAU); c.fill();
  }

  function drawCactusSil(c, x, y, s, col) {
    c.fillStyle = col;
    roundRect(c, x - 5 * s, y - 40 * s, 10 * s, 40 * s, 5 * s); c.fill();
    roundRect(c, x - 16 * s, y - 28 * s, 7 * s, 16 * s, 3.5 * s); c.fill();
    roundRect(c, x - 16 * s, y - 15 * s, 14 * s, 6 * s, 3 * s); c.fill();
    roundRect(c, x + 9 * s, y - 34 * s, 7 * s, 16 * s, 3.5 * s); c.fill();
    roundRect(c, x + 2 * s, y - 21 * s, 14 * s, 6 * s, 3 * s); c.fill();
  }

  function drawLake(c, W) {
    const top = 352, bot = GROUND_Y + 4;
    const g = c.createLinearGradient(0, top, 0, bot);
    g.addColorStop(0, '#c77d9a');
    g.addColorStop(0.25, '#6d4f93');
    g.addColorStop(1, '#2b2560');
    c.fillStyle = g;
    c.fillRect(-10, top, viewW + 20, bot - top + 200);
    // moon reflection
    const mx = viewW * 0.74 - G.cam.x * 0.02;
    for (let i = 0; i < 9; i++) {
      const yy = top + 8 + i * 9;
      const w = (40 - i * 3) + Math.sin(G.time * 2 + i) * 6;
      c.fillStyle = `rgba(255,240,220,${0.35 - i * 0.03})`;
      c.fillRect(mx - w / 2 + Math.sin(G.time * 1.5 + i * 2) * 4, yy, w, 2);
    }
    // shimmer lines
    c.fillStyle = 'rgba(255,255,255,0.12)';
    for (let i = 0; i < 26; i++) {
      const x = ((hash(i) * 2000 - G.cam.x * 0.3 + G.time * (6 + hash(i + 4) * 10)) % (viewW + 100) + viewW + 100) % (viewW + 100) - 50;
      const y = top + 6 + hash(i + 9) * (bot - top - 10);
      c.fillRect(x, y, 14 + hash(i + 2) * 30, 1.5);
    }
  }

  /* ---------------------------------------------------------
     RENDERING — world
     --------------------------------------------------------- */
  function drawSolid(c, s, th) {
    if (s.kind === 'plat') return drawPlatform(c, s, th);
    const x0 = Math.max(s.x, G.cam.x - 30), x1 = Math.min(s.x + s.w, G.cam.x + viewW + 30);
    if (x1 <= x0) return;
    const bottom = Math.min(s.y + s.h, camBottom + 20);
    const dg = c.createLinearGradient(0, s.y, 0, s.y + 180);
    dg.addColorStop(0, th.dirt1);
    dg.addColorStop(1, th.dirt2);
    c.fillStyle = dg;
    roundRect(c, s.x, s.y, s.w, Math.max(20, bottom - s.y + (s.kind === 'ground' ? 40 : 0)), s.kind === 'block' ? 10 : 14);
    c.fill();
    // stones
    c.fillStyle = th.stone;
    const start = Math.floor(x0 / 46), end = Math.ceil(x1 / 46);
    for (let i = start; i < end; i++) {
      const hx = hash(i + s.y * 0.1);
      const px = i * 46 + hx * 30;
      if (px < s.x + 8 || px > s.x + s.w - 8) continue;
      const py = s.y + 30 + hash(i * 7.3) * Math.min(120, s.h - 30);
      if (py > s.y + s.h - 8) continue;
      c.globalAlpha = 0.5;
      c.beginPath(); c.ellipse(px, py, 5 + hx * 5, 3 + hx * 2, 0, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
    // grass top with scalloped edge
    c.fillStyle = th.grass;
    roundRect(c, s.x - 3, s.y - 4, s.w + 6, 16, 8); c.fill();
    for (let x = Math.max(s.x + 6, Math.floor(x0 / 16) * 16 + 6); x < Math.min(s.x + s.w - 4, x1); x += 16) {
      c.beginPath(); c.arc(x, s.y + 11, 6 + hash(x) * 2.5, 0, Math.PI); c.fill();
    }
    c.fillStyle = th.grassHi;
    roundRect(c, s.x, s.y - 4, s.w, 5, 3); c.fill();
  }

  function drawPlatform(c, s, th) {
    if (s.disabled && (!s.crumble || s.crumble.state !== 'falling')) return;
    let ox = 0, oy = 0, alpha = 1;
    if (s.crumble) {
      const cr = s.crumble;
      if (cr.state === 'shaking') ox = Math.sin(G.time * 70) * 2.2;
      if (cr.state === 'falling') { oy = cr.fall; alpha = clamp(1 - cr.fall / 300, 0, 1); }
      if (cr.pop > 0) alpha = 1 - cr.pop / 0.4;
    }
    c.save();
    c.globalAlpha = alpha;
    c.translate(s.x + ox, s.y + oy);
    if (s.style === 'cloud') {
      c.fillStyle = 'rgba(80,60,120,0.12)';
      c.beginPath(); c.ellipse(s.w / 2, 30, s.w * 0.45, 7, 0, 0, TAU); c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(14, 10, 13, 0, TAU); c.arc(s.w * 0.38, 4, 17, 0, TAU); c.arc(s.w * 0.68, 6, 15, 0, TAU); c.arc(s.w - 14, 11, 12, 0, TAU);
      c.rect(12, 6, s.w - 24, 16);
      c.fill();
      c.fillStyle = '#e9e4f7';
      c.beginPath(); c.ellipse(s.w / 2, 19, s.w / 2 - 8, 6, 0, 0, Math.PI); c.fill();
      // little face
      c.fillStyle = '#6a5877';
      c.beginPath(); c.arc(s.w / 2 - 8, 10, 1.8, 0, TAU); c.arc(s.w / 2 + 8, 10, 1.8, 0, TAU); c.fill();
      c.strokeStyle = '#6a5877'; c.lineWidth = 1.4;
      c.beginPath(); c.arc(s.w / 2, 12, 3.5, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
      c.fillStyle = 'rgba(255,150,170,0.4)';
      c.beginPath(); c.arc(s.w / 2 - 14, 14, 3, 0, TAU); c.arc(s.w / 2 + 14, 14, 3, 0, TAU); c.fill();
    } else if (s.style === 'paper') {
      c.rotate(s.rot || 0);
      c.fillStyle = 'rgba(60,30,30,0.15)';
      c.fillRect(3, 5, s.w, s.h);
      c.fillStyle = '#fffdf6';
      c.beginPath();
      c.moveTo(0, 0); c.lineTo(s.w - 10, 0); c.lineTo(s.w, 8); c.lineTo(s.w, s.h); c.lineTo(0, s.h); c.closePath(); c.fill();
      c.fillStyle = '#efe3c8';
      c.beginPath(); c.moveTo(s.w - 10, 0); c.lineTo(s.w - 10, 8); c.lineTo(s.w, 8); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(120,150,220,0.45)'; c.lineWidth = 1;
      for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(4, i * 6); c.lineTo(s.w - 6, i * 6); c.stroke(); }
      c.strokeStyle = 'rgba(230,90,90,0.55)';
      c.beginPath(); c.moveTo(10, 0); c.lineTo(10, s.h); c.stroke();
      c.fillStyle = 'rgba(60,40,70,0.55)';
      c.font = '600 7px Fredoka, sans-serif';
      c.fillText(s.label || 'draft', 14, 11);
    } else {
      // floating grassy island
      c.fillStyle = th.dirt2;
      c.beginPath();
      c.moveTo(2, 8);
      c.quadraticCurveTo(s.w * 0.25, 34, s.w * 0.5, 40);
      c.quadraticCurveTo(s.w * 0.75, 34, s.w - 2, 8);
      c.closePath(); c.fill();
      c.fillStyle = th.dirt1;
      c.beginPath();
      c.moveTo(6, 8);
      c.quadraticCurveTo(s.w * 0.3, 26, s.w * 0.5, 30);
      c.quadraticCurveTo(s.w * 0.7, 26, s.w - 6, 8);
      c.closePath(); c.fill();
      c.fillStyle = th.grass;
      roundRect(c, -2, -4, s.w + 4, 16, 8); c.fill();
      c.fillStyle = th.grassHi;
      roundRect(c, 2, -4, s.w - 4, 5, 3); c.fill();
      // vine
      c.strokeStyle = th.grass; c.lineWidth = 2;
      c.beginPath(); c.moveTo(s.w * 0.25, 10); c.quadraticCurveTo(s.w * 0.25 + 4, 22, s.w * 0.25 - 2, 30 + Math.sin(G.time * 2) * 2); c.stroke();
    }
    c.restore();
  }

  function drawDecor(c, d, th) {
    const x = d.x, y = GROUND_Y, s = d.seed;
    if (x < G.cam.x - 120 || x > G.cam.x + viewW + 120) return;
    const sway = Math.sin(G.time * 2 + x * 0.05) * 2;
    switch (d.type) {
      case 'flower':
      case 'flower2': {
        const col = d.type === 'flower' ? ['#ff8fb1', '#ffd36b', '#ffffff', '#b9a6f0'][(s * 4) | 0] : ['#ff7a59', '#8fd3ff', '#ffe7a3'][(s * 3) | 0];
        c.strokeStyle = '#4f9e63'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + sway, y - 10, x + sway, y - 18); c.stroke();
        c.fillStyle = col;
        for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + G.time * 0.2; c.beginPath(); c.arc(x + sway + Math.cos(a) * 4, y - 18 + Math.sin(a) * 4, 3.2, 0, TAU); c.fill(); }
        c.fillStyle = '#ffcf4a'; c.beginPath(); c.arc(x + sway, y - 18, 2.4, 0, TAU); c.fill();
        break;
      }
      case 'tuft':
        c.strokeStyle = th.grassHi; c.lineWidth = 2;
        for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + i * 3, y + 2); c.quadraticCurveTo(x + i * 4 + sway, y - 6, x + i * 5 + sway * 1.5, y - 10 - Math.abs(i) * -1); c.stroke(); }
        break;
      case 'bush':
        c.fillStyle = th.grass;
        c.beginPath(); c.arc(x, y - 6, 14, Math.PI, 0); c.arc(x + 14, y - 4, 10, Math.PI, 0); c.arc(x - 13, y - 3, 9, Math.PI, 0); c.fill();
        c.fillStyle = th.grassHi; c.beginPath(); c.arc(x - 3, y - 12, 4, 0, TAU); c.fill();
        c.fillStyle = '#ff6f8f'; c.beginPath(); c.arc(x + 8, y - 10, 2.2, 0, TAU); c.arc(x - 8, y - 6, 2.2, 0, TAU); c.fill();
        break;
      case 'mushroom':
        c.fillStyle = '#fff4e2'; roundRect(c, x - 3, y - 12, 6, 12, 3); c.fill();
        c.fillStyle = '#ff7a59'; c.beginPath(); c.arc(x, y - 12, 9, Math.PI, 0); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(x - 3, y - 16, 1.8, 0, TAU); c.arc(x + 4, y - 15, 1.4, 0, TAU); c.fill();
        break;
      case 'rock':
        c.fillStyle = th.stone; c.beginPath(); c.ellipse(x, y - 4, 12, 8, 0, Math.PI, 0); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.2)'; c.beginPath(); c.ellipse(x - 3, y - 8, 4, 2, 0, 0, TAU); c.fill();
        break;
      case 'cactus':
        c.fillStyle = '#6fae5a'; drawCactusSil(c, x, y, 0.75, '#6fae5a');
        c.fillStyle = '#ff9ec4'; c.beginPath(); c.arc(x, y - 31, 3, 0, TAU); c.fill();
        break;
      case 'fence':
        c.fillStyle = '#d7a46b';
        for (let i = 0; i < 4; i++) { roundRect(c, x + i * 22, y - 30, 7, 30, 3); c.fill(); }
        c.fillRect(x - 2, y - 24, 72, 5); c.fillRect(x - 2, y - 13, 72, 5);
        break;
      case 'reed':
        c.strokeStyle = '#2f6b55'; c.lineWidth = 2;
        for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x + i * 4, y); c.quadraticCurveTo(x + i * 4 + sway, y - 16, x + i * 5 + sway * 2, y - 28 - i * 4); c.stroke(); }
        c.fillStyle = '#6b4a3a'; roundRect(c, x + 3 + sway * 2, y - 36, 4, 10, 2); c.fill();
        break;
      case 'lamp': {
        c.fillStyle = '#2a2140'; c.fillRect(x - 2, y - 70, 4, 70);
        c.fillRect(x - 10, y - 4, 20, 4);
        const fl = 0.85 + Math.sin(G.time * 8 + x) * 0.05 + Math.sin(G.time * 13) * 0.04;
        const rg = c.createRadialGradient(x, y - 76, 2, x, y - 76, 70);
        rg.addColorStop(0, `rgba(255,214,140,${0.55 * fl})`); rg.addColorStop(1, 'rgba(255,214,140,0)');
        c.fillStyle = rg; c.beginPath(); c.arc(x, y - 76, 70, 0, TAU); c.fill();
        c.fillStyle = '#ffe2a6'; roundRect(c, x - 7, y - 86, 14, 18, 4); c.fill();
        c.fillStyle = '#2a2140'; c.fillRect(x - 9, y - 88, 18, 3);
        break;
      }
      case 'bench':
        c.fillStyle = '#6b4a5a';
        c.fillRect(x - 40, y - 24, 80, 6); c.fillRect(x - 40, y - 42, 80, 5); c.fillRect(x - 40, y - 34, 80, 5);
        c.fillStyle = '#4a3346'; c.fillRect(x - 34, y - 20, 5, 20); c.fillRect(x + 29, y - 20, 5, 20); c.fillRect(x - 36, y - 44, 5, 26); c.fillRect(x + 31, y - 44, 5, 26);
        break;
      case 'tree': drawBigTree(c, x, y); break;
      case 'memory': drawMemoryFrame(c, x, y); break;
      default: break;
    }
  }

  function drawMemoryFrame(c, x, y) {
    const W = G.world, p = G.player;
    const near = p && Math.abs(p.x + p.w / 2 - x) < 220;
    if (near && W.flags.memLitAt == null) { W.flags.memLitAt = G.time; Sound.sfx('star'); }
    const lit = W.flags.memLitAt == null ? 0 : clamp((G.time - W.flags.memLitAt) / 1.6, 0, 1);
    const fw = 100, fh = 132, top = y - 200;
    // glow
    if (lit > 0) {
      const rg = c.createRadialGradient(x, top + fh / 2, 10, x, top + fh / 2, 150);
      rg.addColorStop(0, `rgba(255,210,140,${0.45 * lit})`); rg.addColorStop(1, 'rgba(255,210,140,0)');
      c.fillStyle = rg; c.beginPath(); c.arc(x, top + fh / 2, 150, 0, TAU); c.fill();
    }
    // easel
    c.strokeStyle = '#6b4a3a'; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x - 38, y); c.lineTo(x - 12, top + 20); c.moveTo(x + 38, y); c.lineTo(x + 12, top + 20); c.stroke();
    c.strokeStyle = '#523628'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(x, top + 30); c.lineTo(x + 6, y); c.stroke();
    c.strokeStyle = '#7d5642'; c.lineWidth = 6;
    c.beginPath(); c.moveTo(x - 46, top + fh + 4); c.lineTo(x + 46, top + fh + 4); c.stroke();
    c.lineCap = 'butt';
    // frame
    const fx = x - fw / 2;
    c.fillStyle = 'rgba(0,0,0,0.3)'; roundRect(c, fx + 4, top + 6, fw, fh, 6); c.fill();
    const fg = c.createLinearGradient(fx, top, fx + fw, top + fh);
    fg.addColorStop(0, '#f2cf7a'); fg.addColorStop(0.5, '#c9973a'); fg.addColorStop(1, '#f0c66a');
    c.fillStyle = fg; roundRect(c, fx, top, fw, fh, 6); c.fill();
    const px = fx + 8, py = top + 8, pw = fw - 16, ph = fh - 16;
    if (memOK) {
      c.drawImage(memPhoto, px, py, pw, ph);
    } else {
      const pg = c.createLinearGradient(px, py, px, py + ph);
      pg.addColorStop(0, '#ff9e7a'); pg.addColorStop(1, '#8a1d3a');
      c.fillStyle = pg; c.fillRect(px, py, pw, ph);
      c.fillStyle = '#ffd36b'; drawStarShape(c, x, py + ph / 2, 16, 7, 5); c.fill();
    }
    // warm tint when lit
    c.fillStyle = `rgba(255,200,120,${0.12 * lit})`; c.fillRect(px, py, pw, ph);
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1; c.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
    // fairy lights around the frame (switch on one by one)
    const bulbs = 16;
    const colors = ['#ffd36b', '#ff9e7a', '#fff3c4', '#ffb3c7'];
    c.strokeStyle = 'rgba(40,30,30,0.7)'; c.lineWidth = 1;
    c.beginPath();
    for (let i = 0; i <= bulbs; i++) {
      const t = i / bulbs;
      const bx = fx - 16 + t * (fw + 32), by = top + fh + 18 + Math.sin(t * Math.PI * 2) * 6;
      if (i === 0) c.moveTo(bx, by); else c.lineTo(bx, by);
    }
    c.stroke();
    for (let i = 0; i <= bulbs; i++) {
      const t = i / bulbs;
      const bx = fx - 16 + t * (fw + 32), by = top + fh + 18 + Math.sin(t * Math.PI * 2) * 6 + 3;
      const on = lit * (bulbs + 1) > i;
      const tw = on ? 0.7 + Math.sin(G.time * 4 + i * 1.7) * 0.3 : 0.15;
      const col = colors[i % colors.length];
      if (on) {
        const rg = c.createRadialGradient(bx, by, 0, bx, by, 10);
        rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(255,220,160,0)');
        c.globalAlpha = tw * 0.8; c.fillStyle = rg; c.beginPath(); c.arc(bx, by, 10, 0, TAU); c.fill();
      }
      c.globalAlpha = on ? 1 : 0.5; c.fillStyle = on ? col : '#5a4a5a';
      c.beginPath(); c.ellipse(bx, by, 2.6, 3.4, 0, 0, TAU); c.fill();
      c.globalAlpha = 1;
    }
  }

  function drawBigTree(c, x, y) {
    c.fillStyle = '#3a2840';
    c.beginPath();
    c.moveTo(x - 18, y); c.quadraticCurveTo(x - 8, y - 90, x - 14, y - 170); c.lineTo(x + 10, y - 170); c.quadraticCurveTo(x + 6, y - 90, x + 22, y); c.closePath(); c.fill();
    c.strokeStyle = '#3a2840'; c.lineWidth = 8;
    c.beginPath(); c.moveTo(x - 6, y - 130); c.quadraticCurveTo(x - 60, y - 160, x - 110, y - 150); c.stroke();
    c.beginPath(); c.moveTo(x + 2, y - 140); c.quadraticCurveTo(x + 50, y - 170, x + 95, y - 165); c.stroke();
    c.fillStyle = '#2e2a5e';
    const blobs = [[-90, -190, 50], [-30, -230, 62], [40, -215, 58], [95, -185, 44], [-5, -175, 50], [-120, -160, 34], [120, -160, 32]];
    for (const [bx, by, r] of blobs) { c.beginPath(); c.arc(x + bx, y + by, r, 0, TAU); c.fill(); }
    c.fillStyle = '#3d3878';
    for (const [bx, by, r] of blobs) { c.beginPath(); c.arc(x + bx - r * 0.2, y + by - r * 0.25, r * 0.6, 0, TAU); c.fill(); }
    // hanging paper lanterns
    const L = [[-110, -150], [-60, -165], [10, -170], [60, -170], [100, -158], [-20, -150]];
    L.forEach(([lx, ly], i) => {
      const sw = Math.sin(G.time * 1.4 + i) * 3;
      const len = 18 + (i % 3) * 8;
      c.strokeStyle = 'rgba(30,20,40,0.8)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(x + lx, y + ly); c.lineTo(x + lx + sw, y + ly + len); c.stroke();
      const cx2 = x + lx + sw, cy2 = y + ly + len + 9;
      const fl = 0.8 + Math.sin(G.time * 6 + i * 2) * 0.1;
      const rg = c.createRadialGradient(cx2, cy2, 2, cx2, cy2, 40);
      rg.addColorStop(0, `rgba(255,190,120,${0.5 * fl})`); rg.addColorStop(1, 'rgba(255,190,120,0)');
      c.fillStyle = rg; c.beginPath(); c.arc(cx2, cy2, 40, 0, TAU); c.fill();
      c.fillStyle = ['#ffb37a', '#ffd38a', '#ff9e8a'][i % 3];
      c.beginPath(); c.ellipse(cx2, cy2, 7, 9, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(120,50,40,0.5)'; c.fillRect(cx2 - 4, cy2 - 10, 8, 2); c.fillRect(cx2 - 4, cy2 + 8, 8, 2);
    });
  }

  function drawScroll(c, s) {
    if (s.got) return;
    const y = s.y + Math.sin(s.bob * 2.2) * 5;
    const rg = c.createRadialGradient(s.x, y, 4, s.x, y, 42);
    rg.addColorStop(0, 'rgba(255,240,180,0.75)'); rg.addColorStop(1, 'rgba(255,240,180,0)');
    c.fillStyle = rg; c.beginPath(); c.arc(s.x, y, 42, 0, TAU); c.fill();
    c.save();
    c.translate(s.x, y);
    c.rotate(Math.sin(s.bob * 1.6) * 0.12);
    c.fillStyle = '#f7e2b5'; roundRect(c, -13, -16, 26, 32, 3); c.fill();
    c.strokeStyle = 'rgba(150,100,60,0.5)'; c.lineWidth = 1.4;
    for (let i = -7; i <= 7; i += 5) { c.beginPath(); c.moveTo(-8, i); c.lineTo(8, i); c.stroke(); }
    c.fillStyle = '#c98a5a';
    roundRect(c, -16, -19, 32, 7, 3.5); c.fill();
    roundRect(c, -16, 13, 32, 7, 3.5); c.fill();
    c.fillStyle = '#e25d4a'; c.fillRect(-2, -12, 4, 24);
    c.beginPath(); c.arc(0, 2, 4.5, 0, TAU); c.fill();
    c.restore();
    // twinkle
    const tw = (Math.sin(G.time * 4 + s.id) + 1) / 2;
    c.fillStyle = `rgba(255,255,255,${tw})`;
    drawStarShape(c, s.x + 16, y - 18, 5 * tw + 1, 1.5, 4); c.fill();
  }

  function drawSecretStar(c, st) {
    if (st.got) return;
    const y = st.y + Math.sin(G.time * 3) * 4;
    c.save(); c.translate(st.x, y); c.rotate(G.time * 1.5);
    const rg = c.createRadialGradient(0, 0, 2, 0, 0, 26);
    rg.addColorStop(0, 'rgba(255,240,150,0.8)'); rg.addColorStop(1, 'rgba(255,240,150,0)');
    c.fillStyle = rg; c.beginPath(); c.arc(0, 0, 26, 0, TAU); c.fill();
    c.fillStyle = '#ffd34a'; drawStarShape(c, 0, 0, 12, 5.5, 5); c.fill();
    c.fillStyle = '#fff3b0'; drawStarShape(c, -2, -2, 5, 2.4, 5); c.fill();
    c.restore();
  }

  function drawGoal(c, g) {
    const x = g.x, y = g.y, w = g.w, h = g.h;
    // portal glow
    const cx = x + w / 2, cy = y + h * 0.55;
    if (g.glow > 0.01) {
      const rg = c.createRadialGradient(cx, cy, 6, cx, cy, 120);
      rg.addColorStop(0, `rgba(255,240,200,${0.8 * g.glow})`);
      rg.addColorStop(0.5, `rgba(200,170,255,${0.35 * g.glow})`);
      rg.addColorStop(1, 'rgba(200,170,255,0)');
      c.fillStyle = rg; c.beginPath(); c.arc(cx, cy, 120, 0, TAU); c.fill();
    }
    // inner swirl
    c.save();
    c.beginPath(); c.moveTo(x + 22, y + h); c.lineTo(x + 22, y + 50); c.arc(cx, y + 50, w / 2 - 22, Math.PI, 0); c.lineTo(x + w - 22, y + h); c.closePath();
    c.clip();
    c.fillStyle = g.glow > 0.01 ? `rgba(120,90,200,${0.3 + 0.5 * g.glow})` : 'rgba(60,50,90,0.35)';
    c.fillRect(x, y, w, h);
    if (g.glow > 0.01) {
      for (let i = 0; i < 5; i++) {
        c.strokeStyle = `rgba(255,255,255,${0.25 * g.glow})`;
        c.lineWidth = 3;
        c.beginPath(); c.arc(cx, cy, 12 + i * 12, G.time * (1 + i * 0.3), G.time * (1 + i * 0.3) + 2.2); c.stroke();
      }
    }
    c.restore();
    // stone arch
    c.fillStyle = '#d8cfe6';
    roundRect(c, x, y + 40, 24, h - 40, 6); c.fill();
    roundRect(c, x + w - 24, y + 40, 24, h - 40, 6); c.fill();
    c.strokeStyle = '#d8cfe6'; c.lineWidth = 22;
    c.beginPath(); c.arc(cx, y + 52, w / 2 - 11, Math.PI, 0); c.stroke();
    c.strokeStyle = '#bfb2d6'; c.lineWidth = 2;
    for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x, y + 60 + i * 20); c.lineTo(x + 24, y + 60 + i * 20); c.moveTo(x + w - 24, y + 70 + i * 20); c.lineTo(x + w, y + 70 + i * 20); c.stroke(); }
    // keystone with scroll count gems
    for (let i = 0; i < 5; i++) {
      const a = Math.PI + (i + 0.5) / 5 * Math.PI;
      const gx = cx + Math.cos(a) * (w / 2 - 11), gy = y + 52 + Math.sin(a) * (w / 2 - 11);
      c.fillStyle = i < G.stats.scrolls ? '#f4b942' : '#9c90b4';
      c.beginPath(); c.arc(gx, gy, 5, 0, TAU); c.fill();
      if (i < G.stats.scrolls) { c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.arc(gx - 1.5, gy - 1.5, 1.6, 0, TAU); c.fill(); }
    }
    // vines
    c.strokeStyle = '#6fbf6a'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x + 4, y + h); c.quadraticCurveTo(x - 8, y + 90, x + 10, y + 40); c.stroke();
    c.fillStyle = '#ff8fb1'; c.beginPath(); c.arc(x + 2, y + 80, 3.5, 0, TAU); c.arc(x + 9, y + 44, 3, 0, TAU); c.fill();
  }

  function drawSign(c, s) {
    if (s.noPost) return;
    const x = s.x, y = GROUND_Y;
    c.fillStyle = '#8a5a3c'; c.fillRect(x - 3, y - 48, 6, 48);
    c.fillStyle = '#c98a5a'; roundRect(c, x - 22, y - 64, 44, 28, 6); c.fill();
    c.fillStyle = '#a86e48'; c.fillRect(x - 18, y - 56, 36, 2); c.fillRect(x - 18, y - 48, 28, 2);
    c.fillStyle = '#fff3d6';
    c.font = '700 16px Fredoka, sans-serif';
    c.textAlign = 'center';
    c.fillText('!', x, y - 44);
    c.textAlign = 'left';
  }

  function drawSignBubble(c, s) {
    const p = G.player;
    const d = Math.abs(p.x + p.w / 2 - s.x);
    s.a = approach(s.a || 0, d < 150 ? 1 : 0, 0.08);
    if (s.a <= 0.01) return;
    bubble(c, s.x, s.by || GROUND_Y - 72, s.text, s.a);
  }

  function bubble(c, x, y, text, alpha) {
    const fs = clamp(15 / scale, 11, 22);
    c.font = `500 ${fs}px Fredoka, 'Trebuchet MS', sans-serif`;
    const maxW = fs * 15;
    const words = text.split(' ');
    const lines = [];
    let line = '';
    for (const w of words) {
      const t = line ? line + ' ' + w : w;
      if (c.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
    }
    if (line) lines.push(line);
    const lh = fs * 1.3, pad = fs * 0.75;
    let bw = 0;
    for (const l of lines) bw = Math.max(bw, c.measureText(l).width);
    bw += pad * 2;
    const bh = lines.length * lh + pad * 1.6;
    let bx = x - bw / 2;
    bx = clamp(bx, G.cam.x + 8, G.cam.x + viewW - bw - 8);
    const by = y - bh - 10 - (1 - alpha) * 10;
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = 'rgba(40,20,60,0.18)';
    roundRect(c, bx + 2, by + 4, bw, bh, 12); c.fill();
    c.fillStyle = '#fff8ec';
    roundRect(c, bx, by, bw, bh, 12); c.fill();
    c.beginPath(); c.moveTo(x - 8, by + bh - 1); c.lineTo(x, by + bh + 10); c.lineTo(x + 8, by + bh - 1); c.closePath(); c.fill();
    c.fillStyle = '#3a2a4a';
    c.textBaseline = 'middle';
    lines.forEach((l, i) => c.fillText(l, bx + pad, by + pad * 0.8 + lh * (i + 0.5)));
    c.textBaseline = 'alphabetic';
    c.restore();
  }

  function drawBlob(c, b) {
    if (b.dead) {
      if (b.deadT > 0.5) return;
      const k = b.deadT / 0.5;
      c.save(); c.globalAlpha = 1 - k;
      c.translate(b.x + b.w / 2, b.y + b.h);
      c.scale(1 + k * 0.8, 1 - k * 0.8);
      c.fillStyle = '#9b8fb5';
      c.beginPath(); c.ellipse(0, -b.h / 2, b.w / 2, b.h / 2, 0, 0, TAU); c.fill();
      c.restore();
      return;
    }
    const wob = Math.sin(b.t * 9) * 2;
    const cx = b.x + b.w / 2, by = b.y + b.h;
    c.fillStyle = 'rgba(60,30,40,0.18)';
    c.beginPath(); c.ellipse(cx, by + 1, b.w * 0.5, 4, 0, 0, TAU); c.fill();
    const g = c.createLinearGradient(0, b.y, 0, by);
    g.addColorStop(0, '#b6abcf'); g.addColorStop(1, '#7f729e');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(cx - b.w / 2, by);
    c.quadraticCurveTo(cx - b.w / 2 - 2, b.y + 2 + wob, cx, b.y - wob * 0.5);
    c.quadraticCurveTo(cx + b.w / 2 + 2, b.y + 2 - wob, cx + b.w / 2, by);
    c.closePath(); c.fill();
    // eyes (looking at player)
    const p = G.player;
    const look = clamp((p.x + p.w / 2 - cx) / 200, -1, 1) * 2;
    c.fillStyle = '#fff';
    c.beginPath(); c.ellipse(cx - 8, b.y + 14, 5, 6, 0, 0, TAU); c.ellipse(cx + 8, b.y + 14, 5, 6, 0, 0, TAU); c.fill();
    c.fillStyle = '#2a1f3a';
    c.beginPath(); c.arc(cx - 8 + look, b.y + 15, 2.6, 0, TAU); c.arc(cx + 8 + look, b.y + 15, 2.6, 0, TAU); c.fill();
    // shifty brows
    c.strokeStyle = '#4a3d63'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(cx - 13, b.y + 6); c.lineTo(cx - 4, b.y + 8); c.moveTo(cx + 13, b.y + 6); c.lineTo(cx + 4, b.y + 8); c.stroke();
    // mouth
    c.beginPath(); c.moveTo(cx - 4, b.y + 25); c.quadraticCurveTo(cx, b.y + 23, cx + 4, b.y + 25); c.stroke();
    // speech bubble
    const txt = BLOB_SAYS[b.say];
    c.font = '600 11px Fredoka, sans-serif';
    const tw = c.measureText(txt).width + 12;
    c.fillStyle = 'rgba(255,255,255,0.9)';
    roundRect(c, cx - tw / 2, b.y - 26, tw, 18, 9); c.fill();
    c.beginPath(); c.moveTo(cx - 3, b.y - 9); c.lineTo(cx + 2, b.y - 3); c.lineTo(cx + 4, b.y - 9); c.fill();
    c.fillStyle = '#5a4a72';
    c.textAlign = 'center';
    c.fillText(txt, cx, b.y - 13);
    c.textAlign = 'left';
  }

  function drawCheckpoint(c, cp) {
    const x = cp.x, y = GROUND_Y;
    c.fillStyle = '#e8e0f0'; c.fillRect(x, y - 96, 5, 96);
    c.fillStyle = '#c9bfd8'; c.beginPath(); c.arc(x + 2.5, y - 98, 5, 0, TAU); c.fill();
    const raise = cp.on ? clamp(cp.t * 2, 0, 1) : 0;
    const fy = lerp(y - 30, y - 92, easeOutBack(raise));
    c.fillStyle = cp.on ? '#ff7a59' : '#9c90b4';
    c.beginPath();
    c.moveTo(x + 5, fy);
    for (let i = 0; i <= 10; i++) { const t = i / 10; c.lineTo(x + 5 + t * 36, fy + Math.sin(G.time * 6 - t * 4) * 3 * t + t * 2); }
    c.lineTo(x + 41, fy + 22);
    for (let i = 10; i >= 0; i--) { const t = i / 10; c.lineTo(x + 5 + t * 36, fy + 22 + Math.sin(G.time * 6 - t * 4) * 3 * t); }
    c.closePath(); c.fill();
    if (cp.on) { c.fillStyle = '#fff3d6'; drawStarShape(c, x + 22, fy + 11, 6, 2.6, 5); c.fill(); }
  }

  function drawPedestal(c, pd) {
    const x = pd.x, y = pd.y;
    c.fillStyle = '#e8ddd0'; roundRect(c, x, y - 70, pd.w, 70, 6); c.fill();
    c.fillStyle = '#d4c6b4'; roundRect(c, x - 8, y - 78, pd.w + 16, 12, 5); c.fill(); roundRect(c, x - 8, y - 10, pd.w + 16, 10, 4); c.fill();
    c.fillStyle = '#cbbba6'; c.fillRect(x + 14, y - 64, 6, 52); c.fillRect(x + pd.w - 20, y - 64, 6, 52);
    const ey = y - 118 + Math.sin(G.time * 2) * 6;
    const cx = x + pd.w / 2;
    const rg = c.createRadialGradient(cx, ey, 4, cx, ey, 90);
    rg.addColorStop(0, 'rgba(255,245,210,0.9)'); rg.addColorStop(1, 'rgba(255,245,210,0)');
    c.fillStyle = rg; c.beginPath(); c.arc(cx, ey, 90, 0, TAU); c.fill();
    drawEnvelopeShape(c, cx, ey, 1, 0, Math.sin(G.time) * 0.06);
  }

  function drawEnvelopeShape(c, x, y, s, open, rot) {
    c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(s, s);
    const w = 64, h = 42;
    c.fillStyle = 'rgba(40,20,50,0.25)'; roundRect(c, -w / 2 + 3, -h / 2 + 5, w, h, 5); c.fill();
    c.fillStyle = '#e8b97e'; roundRect(c, -w / 2, -h / 2, w, h, 5); c.fill();
    if (open > 0) {
      c.fillStyle = '#fffaf0';
      roundRect(c, -w / 2 + 6, -h / 2 - open * 34 + 4, w - 12, h - 6, 3); c.fill();
      c.strokeStyle = 'rgba(150,120,190,0.35)'; c.lineWidth = 1.2;
      for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-w / 2 + 12, -h / 2 - open * 34 + 12 + i * 7); c.lineTo(w / 2 - 12, -h / 2 - open * 34 + 12 + i * 7); c.stroke(); }
    }
    c.fillStyle = '#f4cc93';
    c.beginPath(); c.moveTo(-w / 2, h / 2); c.lineTo(0, 2); c.lineTo(w / 2, h / 2); c.closePath(); c.fill();
    c.fillStyle = '#f0c387';
    c.beginPath(); c.moveTo(-w / 2, -h / 2 + 4); c.lineTo(0, 6); c.lineTo(-w / 2, h / 2); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(w / 2, -h / 2 + 4); c.lineTo(0, 6); c.lineTo(w / 2, h / 2); c.closePath(); c.fill();
    // flap
    c.fillStyle = '#e6b373';
    c.beginPath();
    const fy = lerp(6, -h / 2 - 22, open);
    c.moveTo(-w / 2, -h / 2); c.lineTo(0, fy); c.lineTo(w / 2, -h / 2); c.closePath(); c.fill();
    if (open < 0.5) {
      c.fillStyle = '#e0634a'; c.beginPath(); c.arc(0, 6, 7, 0, TAU); c.fill();
      c.fillStyle = '#ffe7b8'; drawStarShape(c, 0, 6, 4, 1.8, 5); c.fill();
    }
    c.restore();
  }

  function drawFinalEnvelope(c, e) {
    if (e.state === 'hidden') return;
    if (G.state === 'letter' || G.state === 'end' || G.state === 'sorry') return;
    const rg = c.createRadialGradient(e.x, e.y, 6, e.x, e.y, 130);
    const pulse = 0.7 + Math.sin(G.time * 2.5) * 0.15;
    rg.addColorStop(0, `rgba(255,240,200,${0.7 * pulse})`);
    rg.addColorStop(0.5, `rgba(255,180,210,${0.25 * pulse})`);
    rg.addColorStop(1, 'rgba(255,180,210,0)');
    c.fillStyle = rg; c.beginPath(); c.arc(e.x, e.y, 130, 0, TAU); c.fill();
    // light beam
    c.fillStyle = `rgba(255,240,210,${0.08 * pulse})`;
    c.beginPath(); c.moveTo(e.x - 20, camTop); c.lineTo(e.x + 20, camTop); c.lineTo(e.x + 70, GROUND_Y); c.lineTo(e.x - 70, GROUND_Y); c.closePath(); c.fill();
    const s = e.state === 'opening' ? 1.6 + e.open * 0.6 : 1.6;
    drawEnvelopeShape(c, e.x, e.y, s, e.open, Math.sin(G.time * 1.3) * 0.05);
    if (e.state === 'idle') {
      // tap prompt
      const a = 0.6 + Math.sin(G.time * 3) * 0.4;
      c.save();
      c.globalAlpha = a;
      c.fillStyle = '#fff8ec';
      c.font = `600 ${clamp(14 / scale, 11, 20)}px Fredoka, sans-serif`;
      c.textAlign = 'center';
      c.fillText(isTouch ? 'tap to open' : 'click to open', e.x, e.y + 62);
      c.restore();
      // ring
      c.strokeStyle = `rgba(255,248,236,${0.5 * (1 - ((G.time * 0.8) % 1))})`;
      c.lineWidth = 2;
      c.beginPath(); c.arc(e.x, e.y, 40 + ((G.time * 0.8) % 1) * 40, 0, TAU); c.stroke();
    }
  }

  function drawButterfly(c, b) {
    const flap = Math.abs(Math.sin(b.t * 14));
    c.save(); c.translate(b.x, b.y);
    c.fillStyle = b.hue;
    c.beginPath(); c.ellipse(-4 * flap - 1, -2, 5 * flap + 1, 6, -0.4, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(4 * flap + 1, -2, 5 * flap + 1, 6, 0.4, 0, TAU); c.fill();
    c.fillStyle = '#3a2a4a'; c.fillRect(-0.8, -5, 1.6, 9);
    c.restore();
  }

  function drawFloatingWords(c, W) {
    c.save();
    c.textAlign = 'center';
    for (const f of W.floatingWords) {
      const x = ((f.x * (viewW + 200) + G.time * f.v) % (viewW + 200)) - 100 + G.cam.x;
      const y = f.y + Math.sin(G.time * 0.8 + f.ph) * 14;
      c.globalAlpha = 0.18 + Math.sin(G.time + f.ph) * 0.08;
      c.font = `600 ${18 * f.s}px Fredoka, sans-serif`;
      c.fillStyle = '#fff3e8';
      c.fillText(f.text, x, y);
    }
    c.restore();
  }

  function drawFireflies(c) {
    for (const p of G.particles) {
      if (p.type !== 'firefly') continue;
      const a = clamp(p.life / 1, 0, 1) * (0.5 + Math.sin(G.time * 5 + p.rot) * 0.5);
      const rg = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, 12);
      rg.addColorStop(0, `rgba(255,240,150,${0.9 * a})`); rg.addColorStop(1, 'rgba(255,240,150,0)');
      c.fillStyle = rg; c.beginPath(); c.arc(p.x, p.y, 12, 0, TAU); c.fill();
    }
  }

  /* ---------------------------------------------------------
     THE HERO — hand-drawn cartoon version of her
     (long wavy dark hair, round glasses, red bindi,
      cream & gold saree with red border, red blouse,
      silver jhumkas and a silver cuff)
     --------------------------------------------------------- */
  const HC = {
    skin: '#e9b48e', skinSh: '#d4976f', hair: '#22140f', hairHi: '#3e2720',
    blouse: '#c8102e', blouseSh: '#9a0c24', saree: '#f3e4b8', sareeSh: '#e2c98c', gold: '#c99538',
    border: '#cc3a22', border2: '#e8642e', silver: '#d3d7de', silverSh: '#9aa0ab', glass: '#e6b4ba', eye: '#2a1a14', lip: '#b0524a', slipper: '#7a2a25'
  };

  function drawHero(c, x, y, o) {
    const s = o.scale || 1;
    const sq = o.sq || 0;
    c.save();
    c.translate(x, y);
    if (o.spin > 0) c.rotate(Math.sin((1 - o.spin / 0.6) * Math.PI) * 0.25);
    c.scale(s * (1 + sq * 0.14) * o.facing, s * (1 - sq * 0.14));

    const t = o.t;
    const spd = o.spd || 0;
    const ph = o.walk || 0;
    const air = o.air;
    const bob = air ? 0 : Math.abs(Math.sin(ph)) * -2 * spd + Math.sin(t * 2.2) * 0.7 * (1 - spd);
    const hair = o.hair || 0;

    // ---- feet
    const f1 = air ? -4 : Math.sin(ph) * 6 * spd;
    const f2 = air ? 5 : -Math.sin(ph) * 6 * spd;
    const l1 = air ? 3 : Math.max(0, Math.cos(ph)) * 3 * spd;
    const l2 = air ? 1 : Math.max(0, -Math.cos(ph)) * 3 * spd;
    c.fillStyle = HC.slipper;
    c.beginPath(); c.ellipse(f1 + 2, -2.5 - l1, 6, 3, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(f2 + 2, -2.5 - l2, 6, 3, 0, 0, TAU); c.fill();

    c.translate(0, bob);

    // ---- back hair (long, wavy)
    const hs = hair * 6;
    c.fillStyle = HC.hair;
    c.beginPath();
    c.moveTo(-15, -80);
    c.bezierCurveTo(-26 + hs * 0.3, -70, -22 + hs * 0.6, -55, -24 + hs, -42);
    c.bezierCurveTo(-26 + hs * 1.2, -34, -18 + hs * 1.1, -30, -21 + hs * 1.3, -24);
    c.quadraticCurveTo(-10 + hs, -27, -4 + hs * 0.8, -30);
    c.lineTo(8 + hs * 0.6, -32);
    c.quadraticCurveTo(16 + hs * 0.8, -28, 20 + hs, -30);
    c.bezierCurveTo(18 + hs, -38, 25 + hs * 0.8, -44, 22 + hs * 0.5, -54);
    c.bezierCurveTo(24, -64, 20, -74, 15, -80);
    c.closePath();
    c.fill();
    c.strokeStyle = HC.hairHi; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(-18, -64); c.quadraticCurveTo(-22 + hs * 0.6, -50, -17 + hs, -36); c.stroke();
    c.beginPath(); c.moveTo(18, -62); c.quadraticCurveTo(21 + hs * 0.5, -48, 16 + hs, -36); c.stroke();

    // ---- pallu end hanging behind shoulder
    const flutter = Math.sin(t * 6 + ph) * 1.5 * (spd + (air ? 1 : 0.2));
    c.fillStyle = HC.border;
    c.beginPath();
    c.moveTo(6, -50); c.lineTo(13, -49);
    c.quadraticCurveTo(17 + hair * 4, -30, 16 + hair * 8 + flutter, -12);
    c.lineTo(9 + hair * 8 + flutter, -13);
    c.quadraticCurveTo(10 + hair * 3, -30, 6, -50);
    c.closePath(); c.fill();
    c.strokeStyle = HC.gold; c.lineWidth = 1;
    c.beginPath(); c.moveTo(9, -48); c.quadraticCurveTo(13 + hair * 3, -30, 12.5 + hair * 8 + flutter, -14); c.stroke();

    // ---- arms
    const armSwing = Math.sin(ph) * 0.32 * spd + Math.sin(t * 2.2) * 0.04;
    const waveA = o.wave > 0 ? -2.4 + Math.sin(t * 14) * 0.35 : null;
    // ---- saree skirt
    const hemSway = Math.sin(ph) * 2 * spd + (air ? -1.5 : 0);
    c.beginPath();
    c.moveTo(-10, -38);
    c.quadraticCurveTo(-13, -20, -16 + hemSway, -4);
    c.quadraticCurveTo(0, -1.5, 16 + hemSway, -4);
    c.quadraticCurveTo(13, -20, 10, -38);
    c.closePath();
    const sg = c.createLinearGradient(-16, 0, 16, 0);
    sg.addColorStop(0, HC.sareeSh); sg.addColorStop(0.5, HC.saree); sg.addColorStop(1, HC.sareeSh);
    c.fillStyle = sg; c.fill();
    c.save(); c.clip();
    // gold motif
    c.fillStyle = HC.gold;
    c.globalAlpha = 0.7;
    for (let yy = -36; yy < -6; yy += 6) for (let xx = -16 + ((yy / 6) % 2 ? 3 : 0); xx < 16; xx += 6) { c.beginPath(); c.arc(xx, yy, 1.1, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
    // pleats
    c.strokeStyle = 'rgba(180,140,70,0.45)'; c.lineWidth = 1;
    for (let i = -1; i <= 2; i++) { c.beginPath(); c.moveTo(i * 3, -30); c.lineTo(i * 4 + hemSway * 0.8, -4); c.stroke(); }
    // hem border
    c.fillStyle = HC.border; c.fillRect(-20, -10, 40, 10);
    c.fillStyle = HC.gold; c.fillRect(-20, -10.5, 40, 1.4);
    c.fillStyle = HC.border2;
    for (let xx = -18; xx < 18; xx += 4) { c.beginPath(); c.arc(xx + 2, -5.5, 1, 0, TAU); c.fill(); }
    c.restore();

    // ---- back arm (her right side)
    drawArm(c, -11.5, -47, (air ? 1.2 : -armSwing) + 0.28, false);

    // ---- blouse / torso
    c.fillStyle = HC.blouse;
    c.beginPath();
    c.moveTo(-11, -48);
    c.quadraticCurveTo(-12.5, -42, -10.5, -36);
    c.lineTo(10.5, -36);
    c.quadraticCurveTo(12.5, -42, 11, -48);
    c.quadraticCurveTo(0, -52, -11, -48);
    c.closePath(); c.fill();
    // midriff of saree over waist
    c.fillStyle = HC.saree;
    c.beginPath(); c.moveTo(-10.5, -37); c.lineTo(10.5, -37); c.lineTo(10, -33); c.lineTo(-10, -33); c.closePath(); c.fill();

    // ---- pallu across chest (diagonal border band)
    c.fillStyle = HC.border;
    c.beginPath();
    c.moveTo(4, -50.5); c.lineTo(12, -48.5);
    c.lineTo(-6, -22); c.lineTo(-13, -25);
    c.closePath(); c.fill();
    c.strokeStyle = HC.gold; c.lineWidth = 1;
    c.beginPath(); c.moveTo(5.5, -50); c.lineTo(-11.5, -24.5); c.stroke();
    c.beginPath(); c.moveTo(10.5, -48.5); c.lineTo(-7, -22.5); c.stroke();
    c.fillStyle = HC.border2;
    for (let i = 0; i < 5; i++) { const k = i / 4; c.beginPath(); c.arc(lerp(7.5, -9, k), lerp(-49, -23.5, k), 1.1, 0, TAU); c.fill(); }

    // ---- front arm
    drawArm(c, 11.5, -47, waveA != null ? waveA : (air ? -1.2 : armSwing - 0.28), true);

    // ---- neck
    c.fillStyle = HC.skinSh;
    c.fillRect(-3.5, -53, 7, 5);

    // ---- head
    const fx = 1.6; // face turned slightly toward travel direction
    c.fillStyle = HC.skin;
    c.beginPath(); c.ellipse(-15.6, -66, 2.6, 3.6, 0, 0, TAU); c.ellipse(15.6, -66, 2.6, 3.6, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(0, -68, 16, 17.5, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(200,120,90,0.12)';
    c.beginPath(); c.ellipse(-2, -57, 12, 5, 0, 0, TAU); c.fill();

    // ---- jhumka earrings (swing)
    const swingE = Math.sin(t * 5 + ph) * 0.25 * (spd + 0.3) - hair * 0.3;
    drawJhumka(c, -15.6, -63, swingE);
    drawJhumka(c, 15.6, -63, swingE);

    // ---- front hair (middle part, framing the face)
    c.fillStyle = HC.hair;
    c.beginPath();
    c.moveTo(-18.5, -50);
    c.quadraticCurveTo(-21.5, -66, -17, -78);
    c.quadraticCurveTo(-9, -88.5, fx * 0.6, -87.5);
    c.quadraticCurveTo(10, -88.5, 17, -78);
    c.quadraticCurveTo(21.5, -66, 18.5, -50);
    c.quadraticCurveTo(15.5, -57, 14.6, -66);
    c.quadraticCurveTo(12, -78, fx * 0.6 + 0.5, -80.5);
    c.quadraticCurveTo(-10, -78, -14.6, -66);
    c.quadraticCurveTo(-15.5, -57, -18.5, -50);
    c.closePath(); c.fill();
    c.strokeStyle = HC.hairHi; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(fx * 0.6 - 3, -85); c.quadraticCurveTo(-11, -82, -15, -72); c.stroke();
    c.beginPath(); c.moveTo(fx * 0.6 + 4, -85); c.quadraticCurveTo(12, -82, 15.5, -73); c.stroke();

    // ---- face features
    const ey = -66;
    const exL = -6.3 + fx, exR = 6.3 + fx;
    // brows
    c.strokeStyle = '#3a2219'; c.lineWidth = 1.3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(exL - 3.5, ey - 6.3); c.quadraticCurveTo(exL, ey - 7.8, exL + 3, ey - 6.6); c.stroke();
    c.beginPath(); c.moveTo(exR - 3, ey - 6.6); c.quadraticCurveTo(exR, ey - 7.8, exR + 3.5, ey - 6.3); c.stroke();
    // bindi
    c.fillStyle = '#d4121f';
    c.beginPath(); c.arc(fx * 0.8, ey - 9.5, 1.7, 0, TAU); c.fill();
    // eyes
    if (o.blink) {
      c.strokeStyle = HC.eye; c.lineWidth = 1.4;
      c.beginPath(); c.arc(exL, ey - 0.5, 2.2, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
      c.beginPath(); c.arc(exR, ey - 0.5, 2.2, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    } else {
      c.fillStyle = HC.eye;
      c.beginPath(); c.ellipse(exL + 0.4, ey, 2, 2.5, 0, 0, TAU); c.ellipse(exR + 0.4, ey, 2, 2.5, 0, 0, TAU); c.fill();
      c.fillStyle = '#fff';
      c.beginPath(); c.arc(exL + 1.1, ey - 1, 0.8, 0, TAU); c.arc(exR + 1.1, ey - 1, 0.8, 0, TAU); c.fill();
    }
    // glasses (big, round, rosy-clear frames)
    c.strokeStyle = HC.glass; c.lineWidth = 1.5;
    c.fillStyle = 'rgba(255,235,240,0.16)';
    c.beginPath(); c.ellipse(exL, ey + 0.3, 5.6, 5.1, 0, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(exR, ey + 0.3, 5.6, 5.1, 0, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(exL + 5.3, ey - 1); c.quadraticCurveTo(fx, ey - 2.6, exR - 5.3, ey - 1); c.stroke();
    c.beginPath(); c.moveTo(exL - 5.6, ey - 1); c.lineTo(-15, ey - 1.5); c.moveTo(exR + 5.6, ey - 1); c.lineTo(15, ey - 1.5); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1;
    c.beginPath(); c.arc(exL - 1.5, ey - 1.5, 3, 1.1 * Math.PI, 1.4 * Math.PI); c.stroke();
    c.beginPath(); c.arc(exR - 1.5, ey - 1.5, 3, 1.1 * Math.PI, 1.4 * Math.PI); c.stroke();
    // nose
    c.strokeStyle = HC.skinSh; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(fx + 0.6, ey + 3.5); c.quadraticCurveTo(fx + 1.8, ey + 6, fx + 0.2, ey + 6.4); c.stroke();
    // blush
    c.fillStyle = 'rgba(240,120,120,0.28)';
    c.beginPath(); c.ellipse(exL - 2.5, ey + 7, 3.2, 2, 0, 0, TAU); c.ellipse(exR + 2.5, ey + 7, 3.2, 2, 0, 0, TAU); c.fill();
    // soft smile
    c.strokeStyle = HC.lip; c.lineWidth = 1.5;
    c.beginPath(); c.arc(fx + 0.3, ey + 7.6, 3.6, 0.18 * Math.PI, 0.82 * Math.PI); c.stroke();

    c.restore();

    function drawArm(cc, sx, sy, ang, front) {
      cc.save();
      cc.translate(sx, sy);
      cc.rotate(ang);
      cc.strokeStyle = HC.skin; cc.lineWidth = 5.5; cc.lineCap = 'round';
      cc.beginPath(); cc.moveTo(0, 2); cc.quadraticCurveTo(front ? 1.5 : -1.5, 11, 0, 19); cc.stroke();
      cc.fillStyle = HC.skin;
      cc.beginPath(); cc.arc(0, 20, 3.2, 0, TAU); cc.fill();
      if (front) {
        // silver cuff bracelet
        const cg = cc.createLinearGradient(-4, 0, 4, 0);
        cg.addColorStop(0, HC.silverSh); cg.addColorStop(0.5, '#f4f6fa'); cg.addColorStop(1, HC.silverSh);
        cc.fillStyle = cg; roundRect(cc, -3.6, 13, 7.2, 4.8, 1.5); cc.fill();
        cc.strokeStyle = 'rgba(120,125,135,0.6)'; cc.lineWidth = 0.6;
        cc.beginPath(); cc.moveTo(-3.4, 14.6); cc.lineTo(3.4, 14.6); cc.moveTo(-3.4, 16.2); cc.lineTo(3.4, 16.2); cc.stroke();
      }
      // red puff sleeve
      cc.fillStyle = HC.blouse;
      cc.beginPath(); cc.ellipse(0, 3, 4.6, 5.6, 0, 0, TAU); cc.fill();
      cc.fillStyle = HC.blouseSh;
      cc.fillRect(-4.4, 6.5, 8.8, 1.4);
      cc.restore();
    }

    function drawJhumka(cc, jx, jy, sw) {
      cc.save();
      cc.translate(jx, jy);
      cc.rotate(sw);
      cc.strokeStyle = HC.silverSh; cc.lineWidth = 0.8;
      cc.beginPath(); cc.moveTo(0, 0); cc.lineTo(0, 2.5); cc.stroke();
      cc.fillStyle = HC.silver;
      cc.beginPath(); cc.arc(0, 2.6, 1.4, 0, TAU); cc.fill();
      cc.beginPath(); cc.moveTo(-3, 6.8); cc.quadraticCurveTo(0, 1.4, 3, 6.8); cc.closePath(); cc.fill();
      cc.fillStyle = HC.silverSh;
      for (let i = -2; i <= 2; i += 2) { cc.beginPath(); cc.arc(i * 1.1, 7.8, 0.8, 0, TAU); cc.fill(); }
      cc.restore();
    }
  }

  function drawPlayer(c) {
    const p = G.player;
    if (!p) return;
    const cx = p.x + p.w / 2, fy = p.y + p.h;
    // shadow
    const dist = clamp((p.shadowY - fy) / 200, 0, 1);
    c.fillStyle = `rgba(30,15,40,${0.22 * (1 - dist)})`;
    c.beginPath(); c.ellipse(cx, p.shadowY, 18 * (1 - dist * 0.5), 4.5 * (1 - dist * 0.5), 0, 0, TAU); c.fill();
    if (p.invuln > 0 && Math.floor(p.invuln * 14) % 2 === 0) c.globalAlpha = 0.45;
    const walking = G.state === 'title' ? 0 : clamp(Math.abs(p.vx) / SPEED, 0, 1);
    drawHero(c, cx, fy + 1, {
      facing: p.facing, t: G.time, walk: p.walk, spd: p.onGround || G.state === 'title' || G.state === 'puzzle' ? walking : 0,
      air: G.state !== 'title' && G.state !== 'puzzle' && !p.onGround, vy: p.vy, blink: p.blink, sq: p.sq, scale: 1,
      hair: p.hair, wave: p.wave, spin: p.spin
    });
    c.globalAlpha = 1;
    drawNameTag(c, cx, p.y - 8);
  }

  // Floating, waving name above her head
  function drawNameTag(c, cx, topY) {
    const name = CONFIG.characterName;
    if (!name) return;
    const fs = clamp(16 / scale, 12, 22);
    c.save();
    c.font = `700 ${fs}px Fredoka, 'Trebuchet MS', sans-serif`;
    c.textBaseline = 'middle';
    const chars = [...name];
    const gap = fs * 0.06;
    const widths = chars.map((ch) => c.measureText(ch).width);
    const textW = widths.reduce((a, b) => a + b, 0) + gap * (chars.length - 1);
    const padX = fs * 0.75, h = fs * 1.65, w = textW + padX * 2;
    const bob = Math.sin(G.time * 2.4) * fs * 0.22;
    const tilt = Math.sin(G.time * 1.3) * 0.04;
    const y0 = topY - h - fs * 0.9 + bob;
    c.translate(cx, y0 + h / 2);
    c.rotate(tilt);
    // glow + pill
    c.shadowColor = 'rgba(255,122,89,0.55)';
    c.shadowBlur = fs * 0.9;
    const pg = c.createLinearGradient(-w / 2, 0, w / 2, 0);
    pg.addColorStop(0, '#fff8ec'); pg.addColorStop(1, '#ffe9dc');
    c.fillStyle = pg;
    roundRect(c, -w / 2, -h / 2, w, h, h / 2); c.fill();
    c.shadowBlur = 0;
    c.strokeStyle = '#ff7a59'; c.lineWidth = Math.max(1.4, fs * 0.12);
    roundRect(c, -w / 2, -h / 2, w, h, h / 2); c.stroke();
    // little pointer
    c.fillStyle = '#ff7a59';
    c.beginPath(); c.moveTo(-fs * 0.32, h / 2 - 1); c.lineTo(0, h / 2 + fs * 0.42); c.lineTo(fs * 0.32, h / 2 - 1); c.closePath(); c.fill();
    // waving letters with a travelling colour shimmer
    let x = -textW / 2;
    chars.forEach((ch, i) => {
      const yo = Math.sin(G.time * 5 - i * 0.75) * fs * 0.16;
      const k = (Math.sin(G.time * 2.2 - i * 0.5) + 1) / 2;
      const r = Math.round(lerp(217, 123, k)), g2 = Math.round(lerp(87, 79, k)), b = Math.round(lerp(58, 176, k));
      c.fillStyle = `rgb(${r},${g2},${b})`;
      c.fillText(ch, x, yo + fs * 0.04);
      x += widths[i] + gap;
    });
    // orbiting sparkle
    const a = G.time * 2.2;
    const sx = Math.cos(a) * (w / 2 + fs * 0.25), sy = Math.sin(a) * (h / 2 + fs * 0.25);
    c.fillStyle = `rgba(244,185,66,${0.6 + Math.sin(G.time * 6) * 0.4})`;
    drawStarShape(c, sx, sy, fs * 0.38, fs * 0.15, 4); c.fill();
    c.restore();
  }

  /* ---------------------------------------------------------
     Render frame
     --------------------------------------------------------- */
  function render() {
    const W = G.world;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!W) { ctx.fillStyle = '#2b2350'; ctx.fillRect(0, 0, cssW, cssH); drawFx(); return; }
    const th = THEMES[W.theme];
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    drawBackground(W);

    ctx.save();
    ctx.translate(-G.cam.x, -camTop);

    if (W.floatingWords) drawFloatingWords(ctx, W);
    for (const d of W.decor) if (d.type === 'tree' || d.type === 'lamp' || d.type === 'bench' || d.type === 'memory') drawDecor(ctx, d, th);
    if (W.goal) drawGoal(ctx, W.goal);
    for (const s of W.signs) drawSign(ctx, s);
    for (const cp of W.checkpoints) drawCheckpoint(ctx, cp);
    for (const s of W.solids) {
      if (s.x > G.cam.x + viewW + 40 || s.x + s.w < G.cam.x - 40) continue;
      drawSolid(ctx, s, th);
    }
    for (const d of W.decor) if (d.type !== 'tree' && d.type !== 'lamp' && d.type !== 'bench' && d.type !== 'memory') drawDecor(ctx, d, th);
    if (W.pedestal) drawPedestal(ctx, W.pedestal);
    for (const s of W.scrolls) drawScroll(ctx, s);
    for (const st of W.stars) drawSecretStar(ctx, st);
    for (const b of W.blobs) drawBlob(ctx, b);
    if (W.envelope) drawFinalEnvelope(ctx, W.envelope);

    drawPlayer(ctx);

    for (const b of W.butterflies) drawButterfly(ctx, b);
    if (th.particle === 'firefly') drawFireflies(ctx);
    drawParticles(ctx);
    if (G.state === 'play' || G.state === 'cutscene') for (const s of W.signs) drawSignBubble(ctx, s);

    ctx.restore();

    // vignette
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const vg = ctx.createRadialGradient(cssW / 2, cssH / 2, Math.min(cssW, cssH) * 0.4, cssW / 2, cssH / 2, Math.max(cssW, cssH) * 0.75);
    vg.addColorStop(0, 'rgba(20,10,40,0)');
    vg.addColorStop(1, W.theme === 'lake' || W.theme === 'twilight' ? 'rgba(10,5,30,0.45)' : 'rgba(40,20,60,0.18)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, cssW, cssH);

    drawFx();
  }

  /* ---------------------------------------------------------
     PUZZLE (Level 2)
     --------------------------------------------------------- */
  const TARGET = ['I', 'KNOW', 'I', 'MADE', 'A', 'MISTAKE'];
  const DECOYS = ['PIZZA', 'PERFECT'];
  let puzzle = null;

  function startPuzzle() {
    ui.puzzle.classList.remove('hidden');
    ui.puzzle.classList.remove('puzzle-solved');
    const card = ui.puzzle.querySelector('.puzzle-card');
    card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
    ui.puzzleNext.classList.add('hidden');
    ui.hint.classList.remove('hidden');
    ui.reset.classList.remove('hidden');
    ui.feedback.className = 'puzzle-feedback';
    ui.feedback.innerHTML = '&nbsp;';
    ui.slots.innerHTML = '';
    ui.pool.innerHTML = '';
    puzzle = { slots: [], tiles: [], solved: false, attempts: 0, locked: false };
    TARGET.forEach(() => {
      const sl = document.createElement('div');
      sl.className = 'slot';
      ui.slots.appendChild(sl);
      puzzle.slots.push({ el: sl, tile: null });
    });
    const words = TARGET.concat(DECOYS);
    // shuffle (and make sure it's not accidentally solved)
    for (let i = words.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [words[i], words[j]] = [words[j], words[i]]; }
    words.forEach((w, i) => {
      const b = document.createElement('button');
      b.className = 'tile';
      b.type = 'button';
      b.textContent = w;
      b.style.transform = `rotate(${rand(-5, 5)}deg)`;
      const tile = { el: b, word: w, slot: -1, id: i };
      b.addEventListener('click', () => onTile(tile));
      ui.pool.appendChild(b);
      puzzle.tiles.push(tile);
    });
    markNextSlot();
  }

  function flip(mutate) {
    const els = puzzle.tiles.map((t) => t.el);
    const first = els.map((e) => e.getBoundingClientRect());
    mutate();
    els.forEach((e, i) => {
      const last = e.getBoundingClientRect();
      const dx = first[i].left - last.left, dy = first[i].top - last.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      e.style.transition = 'none';
      e.style.transform = `translate(${dx}px, ${dy}px)`;
      void e.offsetWidth;
      e.style.transition = 'transform .38s cubic-bezier(.3, 1.4, .5, 1)';
      e.style.transform = '';
    });
  }

  function onTile(tile) {
    if (!puzzle || puzzle.solved || puzzle.locked) return;
    Sound.init();
    if (tile.slot >= 0) {
      Sound.sfx('unplace');
      flip(() => {
        puzzle.slots[tile.slot].tile = null;
        puzzle.slots[tile.slot].el.classList.remove('filled');
        tile.slot = -1;
        tile.el.classList.remove('in-slot');
        ui.pool.appendChild(tile.el);
      });
    } else {
      const idx = puzzle.slots.findIndex((s) => !s.tile);
      if (idx < 0) return;
      Sound.sfx('place');
      flip(() => {
        puzzle.slots[idx].tile = tile;
        puzzle.slots[idx].el.classList.add('filled');
        tile.slot = idx;
        tile.el.classList.add('in-slot');
        puzzle.slots[idx].el.appendChild(tile.el);
      });
      if (puzzle.slots.every((s) => s.tile)) setTimeout(checkPuzzle, 380);
    }
    ui.feedback.className = 'puzzle-feedback';
    ui.feedback.innerHTML = '&nbsp;';
    markNextSlot();
  }

  function markNextSlot() {
    const idx = puzzle.slots.findIndex((s) => !s.tile);
    puzzle.slots.forEach((s, i) => s.el.classList.toggle('next', i === idx));
  }

  function checkPuzzle() {
    const words = puzzle.slots.map((s) => s.tile && s.tile.word);
    if (words.some((w) => !w)) return;
    puzzle.attempts++;
    const correct = words.every((w, i) => w === TARGET[i]);
    if (correct) return solvePuzzle();
    Sound.sfx('wrong');
    ui.slots.classList.remove('shake'); void ui.slots.offsetWidth; ui.slots.classList.add('shake');
    let msg = 'Almost! The words are a bit jumbled. Try a different order.';
    if (words.includes('PIZZA')) msg = 'Tempting, but this isn\'t about pizza. (This time.)';
    else if (words.includes('PERFECT')) msg = 'Ha. I wish "perfect" was the word. Try again.';
    ui.feedback.className = 'puzzle-feedback';
    ui.feedback.textContent = msg;
    puzzle.locked = true;
    setTimeout(() => {
      flip(() => {
        puzzle.slots.forEach((s, i) => {
          if (s.tile && s.tile.word !== TARGET[i]) {
            const t = s.tile;
            t.el.classList.add('wrong');
            s.tile = null; s.el.classList.remove('filled');
            t.slot = -1; t.el.classList.remove('in-slot');
            ui.pool.appendChild(t.el);
            setTimeout(() => t.el.classList.remove('wrong'), 500);
          }
        });
      });
      puzzle.locked = false;
      markNextSlot();
    }, 700);
  }

  function solvePuzzle() {
    puzzle.solved = true;
    puzzle.slots.forEach((s) => s.el.classList.remove('next'));
    ui.puzzle.classList.add('puzzle-solved');
    puzzle.slots.forEach((s, i) => setTimeout(() => { s.tile.el.classList.add('correct'); Sound.sfx('place'); }, i * 120));
    setTimeout(() => {
      Sound.sfx('success');
      const r = ui.slots.getBoundingClientRect();
      confetti(r.left + r.width / 2, r.top + r.height / 2, 120);
      ui.feedback.className = 'puzzle-feedback good';
      ui.feedback.textContent = 'Saying it out loud is the first step. Onward!';
      puzzle.tiles.filter((t) => t.slot < 0).forEach((t) => { t.el.style.transition = 'opacity .4s, transform .4s'; t.el.style.opacity = '0'; t.el.style.transform = 'scale(.6)'; t.el.disabled = true; });
      ui.hint.classList.add('hidden');
      ui.reset.classList.add('hidden');
      ui.puzzleNext.classList.remove('hidden');
      ui.puzzleNext.focus({ preventScroll: true });
      if (G.player) { G.player.spin = 0.6; G.player.wave = 2; }
    }, TARGET.length * 120 + 150);
  }

  ui.hint.addEventListener('click', () => {
    if (!puzzle || puzzle.solved) return;
    Sound.init(); Sound.sfx('click');
    // remove the first wrong tile if any; otherwise highlight next needed word
    const wrongIdx = puzzle.slots.findIndex((s, i) => s.tile && s.tile.word !== TARGET[i]);
    if (wrongIdx >= 0) {
      ui.feedback.className = 'puzzle-feedback';
      ui.feedback.textContent = `Word #${wrongIdx + 1} isn't quite right. Tap it to send it back.`;
      const el = puzzle.slots[wrongIdx].tile.el;
      el.classList.remove('hint'); void el.offsetWidth; el.classList.add('hint');
      return;
    }
    const idx = puzzle.slots.findIndex((s) => !s.tile);
    if (idx < 0) return;
    const need = TARGET[idx];
    const tile = puzzle.tiles.find((t) => t.slot < 0 && t.word === need);
    if (tile) {
      tile.el.classList.remove('hint'); void tile.el.offsetWidth; tile.el.classList.add('hint');
      ui.feedback.className = 'puzzle-feedback';
      ui.feedback.textContent = idx === 0 ? 'Psst... a confession usually starts with "I".' : 'This one comes next.';
    }
  });
  ui.reset.addEventListener('click', () => {
    if (!puzzle || puzzle.solved) return;
    Sound.init(); Sound.sfx('click');
    flip(() => {
      puzzle.slots.forEach((s) => { if (s.tile) { const t = s.tile; s.tile = null; s.el.classList.remove('filled'); t.slot = -1; t.el.classList.remove('in-slot'); ui.pool.appendChild(t.el); } });
    });
    ui.feedback.innerHTML = '&nbsp;';
    markNextSlot();
  });
  ui.puzzleNext.addEventListener('click', () => {
    Sound.sfx('click');
    ui.puzzle.classList.add('hidden');
    goToLevel(3);
  });

  /* ---------------------------------------------------------
     LETTER & ENDING
     --------------------------------------------------------- */
  let letterTimers = [];
  let letterFullyShown = false;

  function buildLetter() {
    ui.letterBody.innerHTML = '';
    CONFIG.letter.forEach((para) => {
      const p = document.createElement('p');
      p.textContent = para;
      ui.letterBody.appendChild(p);
    });
    ui.letterSign.textContent = CONFIG.signature;
    ui.letterTo.textContent = CONFIG.friendName ? `Dear ${CONFIG.friendName},` : 'For you,';
    try { ui.letterDate.textContent = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { ui.letterDate.textContent = ''; }
  }

  function clearLetterTimers() { letterTimers.forEach(clearTimeout); letterTimers = []; }

  function showLetter(instant = false) {
    clearLetterTimers();
    G.state = 'letter';
    letterFullyShown = false;
    buildLetter();
    ui.hud.classList.add('hidden');
    ui.touch.classList.add('hidden');
    ui.end.classList.add('hidden');
    ui.letterScreen.classList.remove('hidden');
    ui.letter.classList.remove('show');
    ui.letter.scrollTop = 0;
    ui.letterNext.classList.add('hidden');
    ui.letterSkip.classList.remove('hidden');
    ui.letterSign.classList.remove('in');
    Sound.setTheme('lake');
    const env = ui.envelope;
    env.className = 'envelope';
    env.style.display = '';
    void env.offsetWidth;
    if (instant) {
      env.style.display = 'none';
      ui.letter.classList.add('show');
      revealAll();
      return;
    }
    const T = (ms, fn) => letterTimers.push(setTimeout(fn, ms));
    T(900, () => { env.classList.add('open'); Sound.sfx('open'); });
    T(1700, () => { env.classList.add('slide'); Sound.sfx('whoosh'); });
    T(2700, () => { env.classList.add('gone'); ui.letter.classList.add('show'); });
    const paras = $$('#letter-body p');
    let t = 3500;
    paras.forEach((p, i) => {
      T(t, () => { p.classList.add('in'); Sound.sfx('type'); keepVisible(p); });
      t += 1500 + Math.min(1800, CONFIG.letter[i].length * 12);
    });
    T(t, () => { ui.letterSign.classList.add('in'); keepVisible(ui.letterSign); });
    T(t + 900, finishLetter);
  }

  function keepVisible(el) {
    const L = ui.letter;
    const bottom = el.offsetTop + el.offsetHeight + 80;
    if (bottom > L.scrollTop + L.clientHeight) L.scrollTo({ top: bottom - L.clientHeight, behavior: 'smooth' });
  }

  function revealAll() {
    clearLetterTimers();
    ui.envelope.classList.add('gone');
    ui.letter.classList.add('show');
    $$('#letter-body p').forEach((p) => p.classList.add('in'));
    ui.letterSign.classList.add('in');
    finishLetter();
  }

  function finishLetter() {
    if (letterFullyShown) return;
    letterFullyShown = true;
    ui.letterSkip.classList.add('hidden');
    ui.letterNext.classList.remove('hidden');
  }

  ui.letter.addEventListener('click', (e) => {
    if (e.target === ui.letterNext) return;
    if (!letterFullyShown && ui.letter.classList.contains('show')) revealAll();
  });
  ui.letterNext.addEventListener('click', (e) => {
    e.stopPropagation();
    Sound.sfx('click');
    showSorry();
  });

  /* ---------------------------------------------------------
     EXTREMELY SORRY — meter, memory photo, sky lanterns
     --------------------------------------------------------- */
  const SORRIES = [
    ['Sorry', 'English'], ['माफ़ करना', 'Hindi'], ['দুঃখিত', 'Bengali'], ['மன்னிக்கவும்', 'Tamil'],
    ['క్షమించండి', 'Telugu'], ['माफ करा', 'Marathi'], ['માફ કરજો', 'Gujarati'], ['ਮਾਫ਼ ਕਰਨਾ', 'Punjabi'],
    ['ಕ್ಷಮಿಸಿ', 'Kannada'], ['ക്ഷമിക്കണം', 'Malayalam'], ['معاف کیجیے', 'Urdu'], ['Lo siento', 'Spanish'],
    ['Pardon', 'French'], ['Es tut mir leid', 'German'], ['Mi dispiace', 'Italian'], ['ごめんね', 'Japanese'],
    ['미안해', 'Korean'], ['对不起', 'Chinese']
  ];
  const METER_STEPS = [[14, 'a little sorry'], [37, 'really sorry'], [58, 'very, very sorry'], [79, 'deeply sorry'], [100, 'extremely sorry']];
  let sorryTimers = [], lanternTimer = 0, lanternIdx = 0, sorryBuilt = false;

  function buildSorryDecor() {
    if (sorryBuilt) return;
    sorryBuilt = true;
    // fairy-light string with three swags
    const N = 40, swags = 3;
    const yAt = (t) => 6 + 30 * Math.sin(Math.PI * ((t * swags) % 1));
    let d = '';
    for (let i = 0; i <= 120; i++) { const t = i / 120; d += `${i ? 'L' : 'M'}${(t * 100).toFixed(2)} ${yAt(t).toFixed(2)} `; }
    ui.sorryLights.innerHTML = `<svg viewBox="0 0 100 60" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="rgba(30,20,30,.8)" stroke-width="0.35" vector-effect="non-scaling-stroke" style="stroke-width:1.5px"/></svg>`;
    const cols = ['#ffd36b', '#ff9e7a', '#fff3c4', '#ffb3c7', '#9fe0ff'];
    for (let i = 0; i < N; i++) {
      const t = (i + 0.5) / N;
      const b = document.createElement('span');
      b.className = 'bulb';
      b.style.left = (t * 100) + '%';
      b.style.top = (yAt(t) + 2) + 'px';
      b.style.setProperty('--c', cols[i % cols.length]);
      b.style.animationDelay = `${0.6 + i * 0.05}s, ${rand(0, 1.8).toFixed(2)}s`;
      ui.sorryLights.appendChild(b);
    }
  }

  function spawnLantern() {
    const [word, lang] = SORRIES[lanternIdx % SORRIES.length];
    lanternIdx++;
    const el = document.createElement('div');
    el.className = 'sky-lantern';
    el.style.left = (((lanternIdx * 41) % 84) + 3 + rand(-2, 2)).toFixed(1) + '%';
    el.style.setProperty('--d', rand(10, 15).toFixed(1) + 's');
    el.style.setProperty('--dx', rand(-70, 70).toFixed(0) + 'px');
    el.style.setProperty('--s', rand(0.75, 1.1).toFixed(2));
    el.innerHTML = `<div class="inner"><div class="body"></div><div class="word"></div><div class="lang"></div></div>`;
    el.querySelector('.word').textContent = word;
    el.querySelector('.lang').textContent = lang;
    el.addEventListener('animationend', (e) => { if (e.target === el) el.remove(); });
    ui.sorryLanterns.appendChild(el);
    if (ui.sorryLanterns.children.length > 40) ui.sorryLanterns.firstElementChild.remove();
  }

  function stopSorry() {
    sorryTimers.forEach(clearTimeout); sorryTimers = [];
    clearInterval(lanternTimer); lanternTimer = 0;
  }

  function countTo(from, to, ms) {
    const t0 = performance.now();
    const tick = (now) => {
      const k = clamp((now - t0) / ms, 0, 1);
      ui.meterNum.textContent = Math.round(lerp(from, to, k)) + '%';
      if (k < 1 && G.state === 'sorry') requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  async function showSorry() {
    if (G.transitioning) return;
    G.transitioning = true;
    stopSorry();
    ui.fade.classList.add('on');
    await sleep(600);
    ui.letterScreen.classList.add('hidden');
    G.state = 'sorry';
    buildSorryDecor();
    ui.sorryLanterns.innerHTML = '';
    lanternIdx = 0;
    ui.meter.classList.remove('broken');
    ui.meterFill.style.width = '0%';
    ui.meterLabel.textContent = 'measuring...';
    ui.meterNum.textContent = '0%';
    ui.sorryNote.textContent = '';
    ui.sorryFinal.classList.remove('in');
    ui.sorryFinal.innerHTML = '';
    ui.sorryNext.classList.add('hidden');
    ui.sorry.classList.remove('hidden');
    ui.sorry.scrollTop = 0;
    $$('#screen-sorry .sorry-wrap *, #screen-sorry .sorry-photo').forEach((el) => { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; });
    $$('#screen-sorry .bulb').forEach((el) => { el.style.animationName = 'none'; void el.offsetWidth; el.style.animationName = ''; });
    ui.fade.classList.remove('on');
    await sleep(450);
    G.transitioning = false;
    runSorrySequence();
  }

  function runSorrySequence() {
    const T = (ms, fn) => sorryTimers.push(setTimeout(fn, ms));
    let t = 1500, prev = 0;
    METER_STEPS.forEach(([pct, label]) => {
      const from = prev;
      T(t, () => {
        ui.meterFill.style.width = pct + '%';
        ui.meterLabel.textContent = label;
        countTo(from, pct, 500);
        Sound.sfx('place');
      });
      prev = pct; t += 750;
    });
    T(t + 300, () => {
      ui.meterLabel.textContent = 'meter overload!';
      ui.meter.classList.add('broken');
      countTo(100, 999, 900);
      Sound.sfx('bump');
      setTimeout(() => Sound.sfx('pop'), 500);
      const r = ui.meter.getBoundingClientRect();
      setTimeout(() => confetti(r.right - 20, r.top, 50), 600);
    });
    T(t + 1300, () => {
      ui.meterNum.textContent = '∞%';
      ui.sorryNote.textContent = 'Okay, the meter broke. It was not built for this much sorry.';
    });
    T(t + 2000, () => {
      Sound.sfx('portal');
      spawnLantern(); spawnLantern();
      lanternTimer = setInterval(() => { if (G.state === 'sorry') spawnLantern(); }, 750);
    });
    T(t + 3000, () => {
      const nm = CONFIG.friendName ? `, ${CONFIG.friendName}` : '';
      ui.sorryFinal.innerHTML = '';
      ui.sorryFinal.append(`In every language I could find: I'm extremely sorry${nm}.`);
      const sm = document.createElement('small');
      sm.textContent = 'I am not asking you to forgive me right away. I just needed you to know how much I mean it.';
      ui.sorryFinal.appendChild(sm);
      ui.sorryFinal.classList.add('in');
    });
    T(t + 4300, () => { ui.sorryNext.classList.remove('hidden'); });
  }

  ui.sorryNext.addEventListener('click', () => {
    Sound.sfx('click');
    showEnd();
  });

  async function showEnd() {
    if (G.transitioning) return;
    G.transitioning = true;
    ui.fade.classList.add('on');
    await sleep(600);
    ui.letterScreen.classList.add('hidden');
    ui.sorry.classList.add('hidden');
    stopSorry();
    ui.sorryLanterns.innerHTML = '';
    G.state = 'end';
    Sound.setTheme('end');
    const secs = Math.round((performance.now() - G.stats.start) / 1000);
    const mins = Math.floor(secs / 60), rs = secs % 60;
    const stats = [
      ['5 / 5', 'scrolls found'],
      [String(G.stats.excuses), G.stats.excuses === 1 ? 'excuse defeated' : 'excuses defeated'],
      [String(G.stats.trips), G.stats.trips === 1 ? 'little tumble' : 'little tumbles'],
      [`${mins}:${String(rs).padStart(2, '0')}`, 'time played']
    ];
    if (G.stats.stars) stats.push([`${G.stats.stars} / 2`, 'secret stars']);
    ui.endStats.innerHTML = stats.map(([b, s]) => `<div class="stat"><b>${b}</b>${s}</div>`).join('');
    ui.end.classList.remove('hidden');
    $$('#screen-end *').forEach((el) => { if (el.style) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; } });
    ui.fade.classList.remove('on');
    await sleep(500);
    G.transitioning = false;
    Sound.sfx('fanfare');
    setTimeout(() => confetti(cssW / 2, cssH * 0.3, 140), 300);
    setTimeout(() => confetti(cssW * 0.2, cssH * 0.5, 60), 900);
    setTimeout(() => confetti(cssW * 0.8, cssH * 0.5, 60), 1100);
  }

  ui.again.addEventListener('click', () => {
    Sound.sfx('click');
    ui.end.classList.add('hidden');
    resetStats();
    goToLevel(1);
  });
  ui.reread.addEventListener('click', () => {
    Sound.sfx('click');
    ui.end.classList.add('hidden');
    showLetter(true);
  });

  /* ---------------------------------------------------------
     Title screen
     --------------------------------------------------------- */
  function setupTitle() {
    const letters = ui.title.querySelector('#title-letters');
    const txt = letters.textContent;
    letters.textContent = '';
    [...txt].forEach((ch, i) => {
      const s = document.createElement('span');
      if (ch === ' ') { s.className = 'sp'; letters.appendChild(document.createElement('br')); return; }
      s.className = 'ch';
      s.textContent = ch;
      s.style.animationDelay = `${0.45 + i * 0.05}s, ${1.4 + i * 0.12}s`;
      letters.appendChild(s);
    });
    if (CONFIG.characterName) ui.polaroidCaption.textContent = `Starring: ${CONFIG.characterName}`;
    if (CONFIG.friendName) ui.titleHey.textContent = `Hey ${CONFIG.friendName}! Someone has created a little adventure for you.`;
    if (isTouch) ui.controlsHint.textContent = 'On-screen buttons to move and jump · Tap to interact';
    // live background behind the title
    G.world = buildLevel1();
    G.player = makePlayer(400, GROUND_Y);
    G.player.onGround = true;
    G.state = 'title';
  }

  ui.start.addEventListener('click', startGame);
  ui.mute.addEventListener('click', toggleMute);
  ui.restart.addEventListener('click', restartLevel);
  app.classList.toggle('muted', Sound.isMuted());

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) Sound.suspend(); else Sound.resume();
  });
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 200));
  // Prevent iOS double-tap zoom / pinch on the game surface
  document.addEventListener('gesturestart', (e) => e.preventDefault());

  /* ---------------------------------------------------------
     Main loop
     --------------------------------------------------------- */
  let last = performance.now();
  function frame(now) {
    let dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    try {
      // Run the simulation in small, equal steps (max 1/60 s) whatever the frame rate
      while (dt > 0.0001) {
        const step = Math.min(dt, 1 / 60);
        update(step);
        dt -= step;
      }
      render();
    } catch (err) {
      console.error(err);
    }
    requestAnimationFrame(frame);
  }

  setupTitle();
  resize();
  updateCamera(0, true);
  requestAnimationFrame(frame);

  // Small debug/test hook (harmless for players)
  window.__apologyQuest = { G, goToLevel, keys, input, CONFIG, completeLevel, openEnvelope, showSorry };
})();
