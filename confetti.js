/* ============================================
   AnnaKathryn & Christopher wedding confetti (site-wide)

   Only runs on the wedding day itself: Oct 9, 2027 (visitor's local time).

   Content pages: opening cannons, constant confetti rain, surprise
   fireworks, a burst on every click, and a floating blast/pause control.
   Game pages: just the opening cannons, so nothing covers play.

   To retire it after the wedding, delete the
   <script src="confetti.js"> line from each page.
   ============================================ */
(function () {
  'use strict';

  var today = new Date();
  if (today.getFullYear() !== 2027 || today.getMonth() !== 9 || today.getDate() !== 9) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  /* Colors come from the --party-* tokens in style.css. The fallbacks cover
     the few pages that don't load style.css. */
  var FALLBACK_COLORS = {
    '--accent': '#00c8c8', '--party-pink': '#ff2d95', '--party-gold': '#ffd60a',
    '--party-violet': '#a855ff', '--party-lime': '#7dff3c', '--party-white': '#ffffff'
  };
  var rootStyle = getComputedStyle(document.documentElement);
  var COLORS = Object.keys(FALLBACK_COLORS).map(function (name) {
    return rootStyle.getPropertyValue(name).trim() || FALLBACK_COLORS[name];
  });
  var PINK = COLORS[1], GOLD = COLORS[2];

  var CONTENT_PAGES = ['', 'index', 'portfolio', 'blog', 'psg', 'games', 'casino', 'transit', 'scoreboard'];
  var page = location.pathname.split('/').pop().replace(/\.html$/, '');
  var isContentPage = CONTENT_PAGES.indexOf(page) !== -1;

  var PAUSE_KEY = 'weddingConfettiPaused';
  var SHAPES = ['rect', 'rect', 'rect', 'circle', 'ribbon', 'ribbon', 'heart', 'star', 'spark'];
  var MAX_PARTICLES = window.innerWidth < 700 ? 350 : 800;
  var DRAG = 1.4;

  var canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483000;';
  document.body.appendChild(canvas);
  var ctx = canvas.getContext('2d');

  var W = 0, H = 0;
  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function rand(min, max) { return min + Math.random() * (max - min); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

  var particles = [];
  var bolts = [];

  function addParticle(x, y, vx, vy) {
    if (particles.length >= MAX_PARTICLES) return;
    particles.push({
      x: x, y: y, vx: vx, vy: vy,
      shape: pick(SHAPES),
      color: pick(COLORS),
      size: rand(5, 11),
      gravity: rand(260, 520),
      spin: rand(0, 6.28), spinRate: rand(-7, 7),
      flip: rand(0, 6.28), flipRate: rand(4, 11),
      sway: rand(0, 6.28), swayRate: rand(1, 3), swayAmount: rand(20, 70),
      age: 0
    });
  }

  /* A short jagged lightning spark radiating out from a burst. */
  function addBolt(x, y, angle, length) {
    var points = [[x, y]];
    var segments = 6;
    for (var i = 1; i <= segments; i++) {
      var along = length * i / segments;
      var jitter = rand(-1, 1) * length * 0.1;
      points.push([
        x + Math.cos(angle) * along - Math.sin(angle) * jitter,
        y + Math.sin(angle) * along + Math.cos(angle) * jitter
      ]);
    }
    bolts.push({ points: points, color: pick([COLORS[0], PINK, GOLD]), age: 0, life: rand(0.14, 0.3) });
  }

  function burst(x, y, count, speed) {
    for (var i = 0; i < count; i++) {
      var angle = rand(0, 6.28);
      var v = speed * Math.sqrt(Math.random());
      addParticle(x, y, Math.cos(angle) * v, Math.sin(angle) * v - speed * 0.25);
    }
    var boltCount = Math.min(9, Math.round(count / 12));
    for (var b = 0; b < boltCount; b++) addBolt(x, y, rand(0, 6.28), rand(40, 110));
    wake();
  }

  /* Fires from both bottom corners, aimed up and inward. */
  function cannons(count) {
    var perSide = Math.round(count / 2);
    for (var i = 0; i < perSide; i++) {
      var left = rand(-1.4, -0.45);    // radians, up and to the right
      var right = rand(-2.69, -1.74);  // radians, up and to the left
      var v = (H + W * 0.5) * rand(0.5, 1.5);
      addParticle(0, H, Math.cos(left) * v, Math.sin(left) * v);
      addParticle(W, H, Math.cos(right) * v, Math.sin(right) * v);
    }
    wake();
  }

  function blast() {
    cannons(window.innerWidth < 700 ? 180 : 320);
    burst(W / 2, H * 0.35, 90, 900);
  }

  /* ── Ambient rain and surprise fireworks (content pages only) ── */
  var ambientOn = false;
  var rainDebt = 0;
  var nextFirework = 3;

  function stepAmbient(dt) {
    rainDebt += dt * Math.max(10, W / 1440 * 26);
    while (rainDebt >= 1) {
      rainDebt -= 1;
      addParticle(rand(0, W), -20, rand(-30, 30), rand(120, 300));
    }
    nextFirework -= dt;
    if (nextFirework <= 0) {
      nextFirework = rand(4, 8);
      burst(rand(W * 0.1, W * 0.9), rand(H * 0.1, H * 0.55), 60, 620);
    }
  }

  /* ── Drawing ── */
  function heartPath(s) {
    ctx.beginPath();
    ctx.moveTo(0, s * 0.35);
    ctx.bezierCurveTo(-s * 1.1, -s * 0.35, -s * 0.5, -s, 0, -s * 0.4);
    ctx.bezierCurveTo(s * 0.5, -s, s * 1.1, -s * 0.35, 0, s * 0.35);
    ctx.closePath();
  }

  function starPath(s) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var r = i % 2 ? s * 0.42 : s;
      var a = i * Math.PI / 5 - Math.PI / 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
  }

  function drawParticle(p) {
    var s = p.size;
    ctx.save();
    ctx.translate(p.x + Math.sin(p.sway) * p.swayAmount * 0.2, p.y);
    ctx.rotate(p.spin);
    ctx.fillStyle = p.color;

    if (p.shape === 'spark') {
      /* Twinkling glow: a soft halo with a bright core. */
      var twinkle = 0.45 + 0.55 * Math.abs(Math.sin(p.flip));
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = twinkle * 0.3;
      starPath(s * 1.7);
      ctx.fill();
      ctx.globalAlpha = twinkle;
      starPath(s * 0.8);
      ctx.fill();
    } else {
      /* Squashing one axis fakes a piece tumbling in 3D. */
      var tumble = Math.cos(p.flip);
      ctx.scale(1, Math.abs(tumble) * 0.9 + 0.1);
      ctx.globalAlpha = tumble > 0 ? 1 : 0.72;
      if (p.shape === 'rect') {
        ctx.fillRect(-s / 2, -s * 0.35, s, s * 0.7);
      } else if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.45, 0, 6.28);
        ctx.fill();
      } else if (p.shape === 'ribbon') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-s * 1.2, 0);
        ctx.bezierCurveTo(-s * 0.5, -s, s * 0.5, s, s * 1.2, 0);
        ctx.stroke();
      } else if (p.shape === 'heart') {
        heartPath(s * 0.9);
        ctx.fill();
      } else {
        starPath(s * 0.8);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawBolt(b) {
    var fade = 1 - b.age / b.life;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = b.color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    b.points.forEach(function (pt, i) {
      if (i === 0) ctx.moveTo(pt[0], pt[1]);
      else ctx.lineTo(pt[0], pt[1]);
    });
    ctx.globalAlpha = fade * 0.3;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.globalAlpha = fade;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  /* ── Main loop: stops itself whenever there is nothing left to draw ── */
  var running = false;
  var lastTime = 0;

  function wake() {
    if (running) return;
    running = true;
    lastTime = 0;
    requestAnimationFrame(frame);
  }

  function frame(now) {
    /* Clamped so returning from a background tab doesn't lurch. */
    var dt = lastTime ? Math.min((now - lastTime) / 1000, 1 / 20) : 1 / 60;
    lastTime = now;

    if (ambientOn) stepAmbient(dt);

    ctx.clearRect(0, 0, W, H);

    var alive = [];
    particles.forEach(function (p) {
      p.vx -= p.vx * DRAG * dt;
      p.vy += (p.gravity - p.vy * DRAG) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.spin += p.spinRate * dt;
      p.flip += p.flipRate * dt;
      p.sway += p.swayRate * dt;
      p.age += dt;
      /* Cannon pieces start at the bottom edge, so give them time to rise. */
      if (p.y < H + 30 || (p.vy < 0 && p.age < 2)) {
        drawParticle(p);
        alive.push(p);
      }
    });
    particles = alive;

    bolts = bolts.filter(function (b) {
      b.age += dt;
      if (b.age >= b.life) return false;
      drawBolt(b);
      return true;
    });

    if (ambientOn || particles.length || bolts.length) {
      requestAnimationFrame(frame);
    } else {
      running = false;
      ctx.clearRect(0, 0, W, H);
    }
  }

  /* ── Storage can throw in private windows, so a failure just means "not paused" ── */
  function readPaused() {
    try { return localStorage.getItem(PAUSE_KEY) === '1'; } catch (e) { return false; }
  }
  function writePaused(paused) {
    try { localStorage.setItem(PAUSE_KEY, paused ? '1' : '0'); } catch (e) { /* not remembered */ }
  }

  /* ── Floating control: blast button plus a pause toggle ── */
  function addControls() {
    var bar = document.createElement('div');
    bar.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483001;display:flex;gap:6px;font-family:Inter,system-ui,sans-serif;';

    var pillStyle = 'border:none;border-radius:999px;cursor:pointer;font-family:inherit;font-weight:800;line-height:1;';

    var fire = document.createElement('button');
    fire.type = 'button';
    fire.textContent = '🎉 AnnaKathryn & Christopher';
    fire.title = 'Fire the confetti cannons!';
    fire.style.cssText = pillStyle + 'padding:10px 16px;font-size:13px;color:#000;background:linear-gradient(90deg,' + PINK + ',' + GOLD + ');box-shadow:0 0 16px ' + PINK + ';';
    fire.addEventListener('click', blast);

    var pause = document.createElement('button');
    pause.type = 'button';
    pause.style.cssText = pillStyle + 'width:34px;height:34px;font-size:12px;color:#000;background:' + COLORS[5] + ';';
    function showPauseState() {
      pause.textContent = ambientOn ? '❚❚' : '▶';
      pause.title = ambientOn ? 'Pause the confetti' : 'Resume the confetti';
      pause.setAttribute('aria-label', pause.title);
    }
    pause.addEventListener('click', function () {
      ambientOn = !ambientOn;
      writePaused(!ambientOn);
      showPauseState();
      if (ambientOn) wake();
    });
    showPauseState();

    bar.appendChild(fire);
    bar.appendChild(pause);
    document.body.appendChild(bar);
    return bar;
  }

  /* ── Homepage: the wedding card and the countdown set off extra bursts ── */
  function addHomepageTriggers() {
    var card = document.querySelector('.wedding-card');
    if (card) {
      var lastHover = 0;
      card.addEventListener('pointerenter', function () {
        var now = Date.now();
        if (now - lastHover < 1500) return;
        lastHover = now;
        var box = card.getBoundingClientRect();
        burst(box.left + box.width / 2, box.top + box.height / 2, 70, 650);
      });
    }

    var countdown = document.querySelector('.countdown-wedding');
    if (countdown && 'IntersectionObserver' in window) {
      var seen = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        seen.disconnect();
        cannons(240);
      }, { threshold: 0.6 });
      seen.observe(countdown);
    }
  }

  /* ── Start ── */
  if (isContentPage) {
    ambientOn = !readPaused();
    var controls = addControls();
    addHomepageTriggers();

    document.addEventListener('pointerdown', function (e) {
      /* Leave form fields and the confetti controls themselves alone. */
      if (e.target.closest('input, select, textarea') || controls.contains(e.target)) return;
      burst(e.clientX, e.clientY, 45, 560);
    });

    cannons(window.innerWidth < 700 ? 180 : 320);
  } else {
    cannons(window.innerWidth < 700 ? 90 : 160);
  }
})();
