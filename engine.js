/* Shared room engine for Joanne & Tristan's invite.
   Front-facing pixel scenes: the player walks a ground band, objects are
   HTML buttons layered over the canvas, each room is its own page.

   Art is loaded from assets/ — see assets/README.md for the contract.
   Anything missing falls back to a labelled placeholder so the room is
   still navigable before the real sprites land. */
(function (global) {
  'use strict';

  const SCENE_W = 512, SCENE_H = 288;   // design resolution, 16px grid
  const WALK_SPEED = 78;                // scene px per second
  const NEAR_DIST = 46;                 // how close counts as "at" an object

  const WEDDING = {
    couple: 'Joanne & Tristan',
    dateLong: 'Tuesday, March 9, 2027',
    time: '11:00 AM',
    venue: 'San Francisco City Hall',
    address: '1 Dr Carlton B Goodlett Pl, San Francisco, CA',
    twitch: 'https://twitch.tv/REPLACE_CHANNEL',
    videoId: '1ZRb1we80kM',
    calStart: '20270309T110000',
    calEnd: '20270309T130000'        // assumes a 2-hour ceremony
  };

  WEDDING.calendarUrl = 'https://calendar.google.com/calendar/render?action=TEMPLATE'
    + '&text=' + encodeURIComponent(WEDDING.couple + "'s Wedding")
    + '&dates=' + WEDDING.calStart + '/' + WEDDING.calEnd
    + '&location=' + encodeURIComponent(WEDDING.venue + ', ' + WEDDING.address)
    + '&details=' + encodeURIComponent("We'd love for you to join us. See you there!");

  WEDDING.mapUrl = 'https://maps.google.com/?q=' + encodeURIComponent(WEDDING.venue);

  /* ---------------- assets ---------------- */

  function loadImage(src) {
    const rec = { img: null, ok: false, src: src };
    if (!src) return rec;
    const img = new Image();
    img.onload = () => { rec.img = img; rec.ok = true; };
    img.onerror = () => { rec.ok = false; };
    img.src = src;
    return rec;
  }

  /* ---------------- placeholder art ---------------- */

  // A cheap dusk scene so the room reads before real art exists.
  function drawPlaceholderScene(ctx, room, t) {
    const sky = ctx.createLinearGradient(0, 0, 0, room.ground.y0);
    sky.addColorStop(0, '#241046');
    sky.addColorStop(0.45, '#5b2a63');
    sky.addColorStop(0.78, '#a84f63');
    sky.addColorStop(1, '#e08a5a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, SCENE_W, room.ground.y0);

    // moon
    ctx.fillStyle = '#ffeec4';
    ctx.fillRect(416, 26, 18, 18);
    ctx.fillStyle = 'rgba(255,238,196,0.16)';
    ctx.fillRect(410, 20, 30, 30);

    // stars
    ctx.fillStyle = 'rgba(255,245,220,0.75)';
    for (let i = 0; i < 26; i++) {
      const x = (i * 97) % SCENE_W, y = (i * 53) % 90;
      if ((i + Math.floor(t / 700)) % 5) ctx.fillRect(x, y, 2, 2);
    }

    // distant rooftops
    ctx.fillStyle = '#2a1840';
    for (let x = 0; x < SCENE_W; x += 34) {
      const h = 30 + ((x * 7) % 38);
      ctx.fillRect(x, room.ground.y0 - h, 32, h);
    }
    // lit windows
    for (let x = 0; x < SCENE_W; x += 34) {
      const h = 30 + ((x * 7) % 38);
      for (let wy = room.ground.y0 - h + 8; wy < room.ground.y0 - 10; wy += 14) {
        for (let wx = x + 6; wx < x + 28; wx += 11) {
          ctx.fillStyle = ((wx + wy) % 3) ? 'rgba(255,196,110,0.85)' : 'rgba(120,90,160,0.5)';
          ctx.fillRect(wx, wy, 5, 6);
        }
      }
    }

    // ground
    const g = ctx.createLinearGradient(0, room.ground.y0, 0, SCENE_H);
    g.addColorStop(0, '#4a3358');
    g.addColorStop(1, '#2e2040');
    ctx.fillStyle = g;
    ctx.fillRect(0, room.ground.y0, SCENE_W, SCENE_H - room.ground.y0);
    // cobbles
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    for (let y = room.ground.y0 + 4; y < SCENE_H; y += 8) {
      for (let x = ((y / 8) % 2) * 8; x < SCENE_W; x += 16) {
        ctx.fillRect(x, y, 14, 6);
      }
    }
    ctx.fillStyle = 'rgba(255,170,90,0.07)';
    ctx.fillRect(0, room.ground.y0, SCENE_W, 10);
  }

  function drawPlaceholderBox(ctx, o, t) {
    const h = o.hotspot;
    const pulse = 0.5 + Math.sin(t / 420) * 0.12;
    ctx.fillStyle = 'rgba(28, 18, 46, 0.86)';
    ctx.fillRect(h.x, h.y, h.w, h.h);
    ctx.strokeStyle = 'rgba(232,164,76,' + pulse.toFixed(2) + ')';
    ctx.lineWidth = 2;
    ctx.strokeRect(h.x + 1, h.y + 1, h.w - 2, h.h - 2);
    ctx.save();
    ctx.beginPath();
    ctx.rect(h.x, h.y, h.w, h.h);
    ctx.clip();
    ctx.fillStyle = '#e8a44c';
    ctx.font = '8px ui-monospace, monospace';
    ctx.textAlign = 'center';
    const cx = h.x + h.w / 2;
    ctx.fillText(o.label.toUpperCase(), cx, h.y + h.h / 2 - 2);
    ctx.fillStyle = '#7b6a9c';
    ctx.fillText(h.w + '×' + h.h, cx, h.y + h.h / 2 + 9);
    ctx.restore();
  }

  // Fallback player: a small chunky figure, drawn feet-at-origin.
  function drawPlaceholderPlayer(ctx, x, y, facing, moving, t) {
    const step = moving ? Math.floor(t / 130) % 4 : 0;
    const lift = (step === 1 || step === 3) ? 1 : 0;
    const px = Math.round(x), py = Math.round(y);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(px - 7, py - 2, 14, 3);
    // legs
    ctx.fillStyle = '#35305a';
    ctx.fillRect(px - 5, py - 8 + (step === 1 ? -1 : 0), 4, 8);
    ctx.fillRect(px + 1, py - 8 + (step === 3 ? -1 : 0), 4, 8);
    // body
    ctx.fillStyle = '#c4536b';
    ctx.fillRect(px - 6, py - 19 - lift, 12, 12);
    // arms
    ctx.fillStyle = '#a8445c';
    ctx.fillRect(px - 8, py - 18 - lift, 2, 8);
    ctx.fillRect(px + 6, py - 18 - lift, 2, 8);
    // head
    ctx.fillStyle = '#efc49a';
    ctx.fillRect(px - 5, py - 29 - lift, 10, 10);
    // hair
    ctx.fillStyle = '#3a2a1e';
    ctx.fillRect(px - 6, py - 31 - lift, 12, 5);
    ctx.fillRect(px - 6, py - 29 - lift, 2, 5);
    ctx.fillRect(px + 4, py - 29 - lift, 2, 5);
    // face
    if (facing !== 'up') {
      ctx.fillStyle = '#2b2420';
      const off = facing === 'left' ? -2 : facing === 'right' ? 2 : 0;
      ctx.fillRect(px - 3 + off, py - 24 - lift, 2, 2);
      ctx.fillRect(px + 1 + off, py - 24 - lift, 2, 2);
    }
  }

  /* ---------------- panels ---------------- */

  function buildPanel(def) {
    const wrap = document.createElement('div');
    wrap.className = 'panel' + (def.wide ? ' wide' : '');
    wrap.setAttribute('hidden', '');
    wrap.innerHTML =
      '<button class="close" data-close aria-label="Close">&times;</button>'
      + '<h2>' + def.title + '</h2>'
      + def.html;
    return wrap;
  }

  /* ---------------- room ---------------- */

  function Room(config) {
    const canvas = document.getElementById('scene');
    const ctx = canvas.getContext('2d');
    const stage = document.querySelector('.stage');
    const hotLayer = document.querySelector('.hotspots');
    const backdrop = document.getElementById('backdrop');
    const hintEl = document.getElementById('hint');
    const fade = document.querySelector('.fade');

    canvas.width = SCENE_W;
    canvas.height = SCENE_H;
    ctx.imageSmoothingEnabled = false;

    const room = {
      ground: config.ground || { x0: 26, y0: 196, x1: SCENE_W - 26, y1: SCENE_H - 14 }
    };

    const bg = loadImage(config.background);
    const fg = loadImage(config.foreground);
    const playerArt = loadImage(config.playerSprite || 'assets/sprites/player.png');

    const objects = (config.objects || []).map(o => Object.assign({ art: null }, o, {
      sprite: o.art ? loadImage(o.art) : null
    }));

    const player = {
      x: (config.spawn && config.spawn.x) || SCENE_W / 2,
      y: (config.spawn && config.spawn.y) || room.ground.y0 + 40,
      tx: null, ty: null,
      facing: 'down',
      moving: false,
      pending: null
    };

    /* ----- panels ----- */
    const panels = {};
    objects.forEach(o => {
      if (o.action && o.action.type === 'panel') {
        const el = buildPanel(o.action);
        backdrop.appendChild(el);
        panels[o.id] = el;
      }
    });

    const summary = buildPanel({
      title: 'Everything, in one place',
      html:
        '<div class="row"><div class="big">' + WEDDING.couple + '</div>'
        + '<div class="muted">are getting married</div></div>'
        + '<div class="row"><div class="big">' + WEDDING.dateLong + '</div>'
        + '<div class="muted">Ceremony begins at ' + WEDDING.time + '</div></div>'
        + '<div class="row"><div class="big">' + WEDDING.venue + '</div>'
        + '<div class="muted">' + WEDDING.address + '</div></div>'
        + '<p class="muted">Watching from Toronto? We\'re livestreaming on Twitch. '
        + 'And there\'s a video of us in the Time Machine.</p>'
        + '<div class="btns">'
        + '<a class="btn" href="' + WEDDING.calendarUrl + '" target="_blank" rel="noopener">Add to calendar</a>'
        + '<a class="btn" href="' + WEDDING.mapUrl + '" target="_blank" rel="noopener">View map</a>'
        + '<a class="btn twitch" href="' + WEDDING.twitch + '" target="_blank" rel="noopener">Twitch</a>'
        + '</div>'
    });
    backdrop.appendChild(summary);

    let openPanel = null;

    function show(el) {
      if (openPanel) openPanel.setAttribute('hidden', '');
      openPanel = el;
      el.removeAttribute('hidden');
      backdrop.removeAttribute('hidden');
      hideHint();
      const c = el.querySelector('[data-close]');
      if (c) c.focus();
    }

    function closePanel() {
      backdrop.setAttribute('hidden', '');
      if (openPanel) openPanel.setAttribute('hidden', '');
      openPanel = null;
      // stop any embedded player
      backdrop.querySelectorAll('iframe[data-lazy]').forEach(f => f.removeAttribute('src'));
      canvas.focus();
    }

    backdrop.addEventListener('click', e => {
      if (e.target === backdrop || e.target.hasAttribute('data-close')) closePanel();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !backdrop.hasAttribute('hidden')) closePanel();
    });

    const summaryBtn = document.getElementById('summary-btn');
    if (summaryBtn) summaryBtn.addEventListener('click', () => show(summary));

    /* ----- actions ----- */
    function trigger(o) {
      const a = o.action;
      if (!a) return;
      if (a.type === 'panel') {
        const el = panels[o.id];
        const lazy = el.querySelector('iframe[data-lazy]');
        if (lazy) lazy.src = lazy.dataset.lazy;
        show(el);
      } else if (a.type === 'link') {
        goTo(a.href);
      }
    }

    function goTo(href) {
      fade.classList.add('on');
      setTimeout(() => { location.href = href; }, 250);
    }

    /* ----- hotspot buttons ----- */
    objects.forEach(o => {
      const b = document.createElement('button');
      b.className = 'hotspot';
      b.type = 'button';
      b.innerHTML = '<span class="tag">' + o.label + '</span>';
      b.setAttribute('aria-label', o.label);
      b.addEventListener('click', () => {
        hideHint();
        if (dist(player, o.stand) < NEAR_DIST) { trigger(o); return; }
        player.tx = o.stand.x;
        player.ty = o.stand.y;
        player.pending = o;
      });
      hotLayer.appendChild(b);
      o.btn = b;
    });

    function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

    /* ----- layout ----- */
    let scale = 1, offX = 0, offY = 0;

    function layout() {
      const w = stage.clientWidth, h = stage.clientHeight;
      scale = Math.max(1, Math.min(w / SCENE_W, h / SCENE_H));
      // integer scale keeps pixels crisp; fall back to fractional on small screens
      if (scale >= 2) scale = Math.floor(scale);
      const dw = SCENE_W * scale, dh = SCENE_H * scale;
      offX = Math.round((w - dw) / 2);
      offY = Math.round((h - dh) / 2);
      canvas.style.width = dw + 'px';
      canvas.style.height = dh + 'px';
      canvas.style.left = offX + 'px';
      canvas.style.top = offY + 'px';
      objects.forEach(o => {
        const s = o.hotspot;
        o.btn.style.left = (offX + s.x * scale) + 'px';
        o.btn.style.top = (offY + s.y * scale) + 'px';
        o.btn.style.width = (s.w * scale) + 'px';
        o.btn.style.height = (s.h * scale) + 'px';
      });
    }
    window.addEventListener('resize', layout);

    /* ----- input ----- */
    const held = new Set();
    const KEYMAP = {
      ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
      w: 'up', s: 'down', a: 'left', d: 'right',
      W: 'up', S: 'down', A: 'left', D: 'right'
    };
    window.addEventListener('keydown', e => {
      if (KEYMAP[e.key]) {
        held.add(KEYMAP[e.key]);
        player.tx = player.ty = null;
        player.pending = null;
        hideHint();
        e.preventDefault();
      } else if ((e.key === 'e' || e.key === 'E' || e.key === 'Enter')
                 && backdrop.hasAttribute('hidden')) {
        const near = nearest();
        if (near) trigger(near);
      }
    });
    window.addEventListener('keyup', e => { if (KEYMAP[e.key]) held.delete(KEYMAP[e.key]); });
    window.addEventListener('blur', () => held.clear());

    canvas.addEventListener('pointerdown', ev => {
      const r = canvas.getBoundingClientRect();
      const x = (ev.clientX - r.left) / scale;
      const y = (ev.clientY - r.top) / scale;
      if (y < room.ground.y0 - 10) return;         // clicked the backdrop, not the floor
      player.tx = clamp(x, room.ground.x0, room.ground.x1);
      player.ty = clamp(y, room.ground.y0, room.ground.y1);
      player.pending = null;
      hideHint();
    });

    function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

    function nearest() {
      let best = null, bd = NEAR_DIST;
      objects.forEach(o => {
        const d = dist(player, o.stand);
        if (d < bd) { bd = d; best = o; }
      });
      return best;
    }

    /* ----- hint ----- */
    let hintTimer = setTimeout(hideHint, 9000);
    function hideHint() {
      clearTimeout(hintTimer);
      if (hintEl) hintEl.classList.add('gone');
    }

    /* ----- update ----- */
    function update(dt) {
      if (!backdrop.hasAttribute('hidden')) { player.moving = false; return; }

      let dx = 0, dy = 0;
      if (held.size) {
        if (held.has('left')) dx -= 1;
        if (held.has('right')) dx += 1;
        if (held.has('up')) dy -= 1;
        if (held.has('down')) dy += 1;
      } else if (player.tx !== null) {
        const ex = player.tx - player.x, ey = player.ty - player.y;
        const d = Math.hypot(ex, ey);
        if (d < 2) {
          player.x = player.tx; player.y = player.ty;
          player.tx = player.ty = null;
          if (player.pending) { const p = player.pending; player.pending = null; trigger(p); }
        } else { dx = ex / d; dy = ey / d; }
      }

      const len = Math.hypot(dx, dy);
      player.moving = len > 0;
      if (player.moving) {
        player.x = clamp(player.x + (dx / len) * WALK_SPEED * dt, room.ground.x0, room.ground.x1);
        player.y = clamp(player.y + (dy / len) * WALK_SPEED * dt, room.ground.y0, room.ground.y1);
        if (Math.abs(dx) > Math.abs(dy)) player.facing = dx < 0 ? 'left' : 'right';
        else player.facing = dy < 0 ? 'up' : 'down';
      }

      const near = nearest();
      objects.forEach(o => o.btn.classList.toggle('near', o === near));
    }

    /* ----- render ----- */
    const FACE_ROW = { down: 0, left: 1, right: 2, up: 3 };

    function drawPlayer(t) {
      if (playerArt.ok) {
        const fw = playerArt.img.width / 4, fh = playerArt.img.height / 4;
        const col = player.moving ? Math.floor(t / 130) % 4 : 0;
        const row = FACE_ROW[player.facing];
        ctx.drawImage(playerArt.img, col * fw, row * fh, fw, fh,
                      Math.round(player.x - fw / 2), Math.round(player.y - fh), fw, fh);
      } else {
        drawPlaceholderPlayer(ctx, player.x, player.y, player.facing, player.moving, t);
      }
    }

    let bgWas = null;

    function render(t) {
      ctx.clearRect(0, 0, SCENE_W, SCENE_H);

      if (bgWas !== bg.ok) {
        bgWas = bg.ok;
        document.body.classList.toggle('placeholder-on', !bg.ok);
      }

      if (bg.ok) ctx.drawImage(bg.img, 0, 0, SCENE_W, SCENE_H);
      else drawPlaceholderScene(ctx, room, t);

      // objects with their own art, plus the player, sorted by baseline
      const drawables = [];
      objects.forEach(o => {
        if (o.sprite && o.sprite.ok) {
          drawables.push({
            y: o.hotspot.y + o.hotspot.h,
            draw: () => ctx.drawImage(o.sprite.img, o.hotspot.x, o.hotspot.y, o.hotspot.w, o.hotspot.h)
          });
        } else if (!bg.ok) {
          drawables.push({ y: o.hotspot.y + o.hotspot.h, draw: () => drawPlaceholderBox(ctx, o, t) });
        }
      });
      drawables.push({ y: player.y, draw: () => drawPlayer(t) });
      drawables.sort((a, b) => a.y - b.y).forEach(d => d.draw());

      if (fg.ok) ctx.drawImage(fg.img, 0, 0, SCENE_W, SCENE_H);

      // warm vignette
      ctx.fillStyle = 'rgba(20, 8, 30, 0.22)';
      ctx.fillRect(0, 0, SCENE_W, 8);
      ctx.fillRect(0, SCENE_H - 8, SCENE_W, 8);
    }

    /* ----- loop ----- */
    let last = 0;
    function frame(t) {
      const dt = Math.min((t - last) / 1000, 0.05);
      last = t;
      update(dt);
      render(t);
      requestAnimationFrame(frame);
    }

    layout();
    requestAnimationFrame(frame);

    return { show, closePanel, player, objects };
  }

  global.WEDDING = WEDDING;
  global.Room = Room;

})(window);
