(() => {
  const scenes = Array.from(document.querySelectorAll('.scene'));
  const total = scenes.length;
  let current = 0;
  let autoTimer = null;
  let dmTimer = null;
  let soundOn = false;
  let audioCtx = null;
  let chordLoop = null;
  const playedTracks = new Set();

  const introGate = document.getElementById('introGate');
  const startWithSound = document.getElementById('startWithSound');
  const startSilent = document.getElementById('startSilent');
  const soundToggle = document.getElementById('soundToggle');
  const progressDots = document.getElementById('progressDots');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const navHint = document.getElementById('navHint');
  const dmTyped = document.getElementById('dmTyped');
  const dmStatus = document.getElementById('dmStatus');
  const vinylDisc = document.getElementById('vinylDisc');
  const vinylLabel = document.getElementById('vinylLabel');
  const vinylLabelNum = document.getElementById('vinylLabelNum');
  const trackList = document.getElementById('trackList');
  const trackCount = document.getElementById('trackCount');
  const trackNote = document.getElementById('trackNote');
  const toPosterBtn = document.getElementById('toPosterBtn');
  const headlineForm = document.getElementById('headlineForm');
  const headlineInput = document.getElementById('headlineInput');
  const posterHeadline = document.getElementById('posterHeadline');
  const encoreBtn = document.getElementById('encoreBtn');
  const replayBtn = document.getElementById('replayBtn');
  const reelBar = document.getElementById('reelBar');
  const copyHandleBtn = document.getElementById('copyHandleBtn');
  const copyStatus = document.getElementById('copyStatus');
  const stageEl = document.querySelector('.stage');

  const tracks = [
    { num: '01', title: 'Fearless Leaps', color: '#ff6b35', freqs: [220, 261.63, 329.63, 392], wish: 'May you say yes to the bold ideas that give you butterflies.' },
    { num: '02', title: 'Golden Hour Laughs', color: '#ffb703', freqs: [174.61, 220, 261.63, 329.63], wish: 'Endless sunset drives, loud music, and friends who feel like home.' },
    { num: '03', title: 'Big Wins Only', color: '#e63973', freqs: [196, 246.94, 293.66, 392], wish: 'Every goal you quietly worked for? Watching it land right on cue.' },
    { num: '04', title: 'Pure Good Energy', color: '#2ec4b6', freqs: [164.81, 196, 246.94, 293.66], wish: 'Zero drama, lighter shoulders, and joy that stays effortlessly.' }
  ];

  // ---------- Geometric Starburst Canvas ----------
  const canvas = document.getElementById('burstCanvas');
  const ctx = canvas.getContext('2d');
  let W = 0;
  let H = 0;
  const rays = [];
  const colors = ['#ff6b35', '#ffb703', '#e63973', '#2ec4b6', '#fdf3e7'];

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function starburst(x = W / 2, y = H / 3, tint = null) {
    const c = tint || colors[Math.floor(Math.random() * colors.length)];
    const count = 28;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count;
      const spd = 3 + Math.random() * 4.2;
      rays.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 1,
        color: i % 3 === 0 ? '#fdf3e7' : c,
        size: i % 2 === 0 ? 4 : 2.5
      });
    }
  }

  function encoreShow(n = 4) {
    for (let i = 0; i < n; i++) {
      setTimeout(() => starburst(W * (0.18 + Math.random() * 0.64), H * (0.18 + Math.random() * 0.42)), i * 280);
    }
  }

  function loop() {
    ctx.clearRect(0, 0, W, H);
    for (let i = rays.length - 1; i >= 0; i--) {
      const r = rays[i];
      const ox = r.x;
      const oy = r.y;
      r.x += r.vx;
      r.y += r.vy;
      r.vx *= 0.96;
      r.vy *= 0.96;
      r.life -= 0.018;
      if (r.life <= 0) {
        rays.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = r.life;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(r.x + r.vx * 2.2, r.y + r.vy * 2.2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(loop);
  }
  window.addEventListener('resize', resize);
  resize();
  loop();

  // ---------- Groovy Rhodes-Style Web Audio ----------
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function playChord(freqs, dur = 1.65, vol = 0.035) {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;
    freqs.forEach((f, idx) => {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.detune.setValueAtTime((idx - 1.5) * 4, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(vol, now + 0.04 + idx * 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g).connect(ac.destination);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    });
  }

  let chordStep = 0;
  function startMusic() {
    soundOn = true;
    soundToggle.classList.add('playing');
    soundToggle.setAttribute('aria-pressed', 'true');
    ensureAudio();
    if (chordLoop) clearInterval(chordLoop);
    playChord(tracks[chordStep % tracks.length].freqs);
    chordStep++;
    chordLoop = setInterval(() => {
      if (!soundOn) return;
      playChord(tracks[chordStep % tracks.length].freqs);
      chordStep++;
    }, 1850);
  }

  function stopMusic() {
    soundOn = false;
    soundToggle.classList.remove('playing');
    soundToggle.setAttribute('aria-pressed', 'false');
    if (chordLoop) {
      clearInterval(chordLoop);
      chordLoop = null;
    }
  }

  soundToggle.addEventListener('click', () => (soundOn ? stopMusic() : startMusic()));

  // ---------- Progress Dots & Reel Bar ----------
  scenes.forEach((_, i) => {
    const d = document.createElement('button');
    d.type = 'button';
    d.className = 'progress-dot';
    d.setAttribute('aria-label', `Scene ${i + 1}`);
    d.addEventListener('click', () => goTo(i));
    progressDots.appendChild(d);

    const seg = document.createElement('div');
    seg.className = 'reel-seg';
    seg.innerHTML = '<span class="reel-fill"></span>';
    reelBar.appendChild(seg);
  });

  function updateHud() {
    progressDots.querySelectorAll('.progress-dot').forEach((d, i) => {
      d.classList.toggle('active', i === current);
      d.classList.toggle('done', i < current);
    });
    reelBar.querySelectorAll('.reel-seg').forEach((seg, i) => {
      seg.classList.toggle('filled', i <= current);
    });
    prevBtn.disabled = current === 0;
    nextBtn.style.visibility = current === total - 1 ? 'hidden' : 'visible';
    navHint.textContent = current === 4 ? 'Spin all 4 tracks!' : 'Tap Next anytime';
  }

  window.addEventListener('pointermove', (e) => {
    const dx = (e.clientX / window.innerWidth - 0.5) * -9;
    const dy = (e.clientY / window.innerHeight - 0.5) * -7;
    stageEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  });

  if (copyHandleBtn) {
    copyHandleBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText('@i_m_manish_chouhan');
        copyStatus.textContent = 'Copied @i_m_manish_chouhan — drop it in your story!';
      } catch {
        copyStatus.textContent = 'Mention @i_m_manish_chouhan in your story!';
      }
      if (soundOn) playChord(tracks[0].freqs, 1.0, 0.04);
    });
  }

  // ---------- Typing -> Backspace -> Retype ----------
  function runDmSequence() {
    clearTimeout(dmTimer);
    const first = 'hny 2027 kirti!!';
    const second = "Let's make this one unforgettable.";
    let i = 0;
    dmStatus.textContent = 'typing draft #1...';
    dmTyped.textContent = '';

    function typeFirst() {
      if (current !== 2) return;
      if (i <= first.length) {
        dmTyped.textContent = first.slice(0, i++);
        dmTimer = setTimeout(typeFirst, 58);
      } else {
        dmStatus.textContent = 'nope. too basic. deleting...';
        dmTimer = setTimeout(eraseFirst, 750);
      }
    }

    function eraseFirst() {
      if (current !== 2) return;
      if (i >= 0) {
        dmTyped.textContent = first.slice(0, i--);
        dmTimer = setTimeout(eraseFirst, 34);
      } else {
        i = 0;
        dmStatus.textContent = 'much better.';
        dmTimer = setTimeout(typeSecond, 320);
      }
    }

    function typeSecond() {
      if (current !== 2) return;
      if (i <= second.length) {
        dmTyped.textContent = second.slice(0, i++);
        dmTimer = setTimeout(typeSecond, 46);
      } else {
        dmStatus.textContent = 'ready to press track 2027!';
        scheduleAuto(1800);
      }
    }

    typeFirst();
  }

  // ---------- Vinyl Tracks ----------
  function buildTracks() {
    trackList.innerHTML = '';
    tracks.forEach((t, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'track-btn';
      btn.innerHTML = `<span class="track-num">${t.num}</span><span>${t.title}</span>`;
      btn.addEventListener('click', () => {
        playedTracks.add(idx);
        trackCount.textContent = String(playedTracks.size);
        trackList.querySelectorAll('.track-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('played', 'active');
        vinylDisc.classList.add('spinning');
        vinylLabel.style.background = t.color;
        vinylLabelNum.textContent = t.num;
        document.documentElement.style.setProperty('--accent', t.color);
        trackNote.textContent = t.wish;
        starburst(W * 0.5, H * 0.35, t.color);
        if (soundOn) playChord(t.freqs, 1.5, 0.055);
        if (playedTracks.size === tracks.length) {
          toPosterBtn.classList.add('show');
          encoreShow(3);
        }
      });
      trackList.appendChild(btn);
    });
  }
  buildTracks();
  toPosterBtn.addEventListener('click', () => goTo(5));

  // ---------- Custom Poster Headline ----------
  headlineForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = headlineInput.value.trim();
    if (!val) return;
    posterHeadline.textContent = val;
    headlineInput.value = '';
    starburst(W * 0.35, H * 0.45, '#ffb703');
    if (soundOn) playChord(tracks[1].freqs, 1.2, 0.05);
  });

  // ---------- Navigation ----------
  function clearAuto() {
    if (autoTimer) {
      clearTimeout(autoTimer);
      autoTimer = null;
    }
  }
  function scheduleAuto(ms) {
    clearAuto();
    autoTimer = setTimeout(() => {
      if (current < total - 1) goTo(current + 1);
    }, ms);
  }

  function goTo(idx) {
    clearAuto();
    clearTimeout(dmTimer);
    current = Math.max(0, Math.min(total - 1, idx));
    scenes.forEach((sc, i) => sc.classList.toggle('active', i === current));
    updateHud();
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (current === 0) scheduleAuto(4200);
    else if (current === 1) scheduleAuto(4200);
    else if (current === 2) runDmSequence();
    else if (current === 3) {
      encoreShow(2);
      scheduleAuto(4200);
    } else if (current === 5) {
      encoreShow(3);
    } else if (current === 6) {
      encoreShow(4);
    }
  }

  prevBtn.addEventListener('click', () => goTo(current - 1));
  nextBtn.addEventListener('click', () => goTo(current + 1));
  encoreBtn.addEventListener('click', () => encoreShow(5));
  replayBtn.addEventListener('click', () => {
    playedTracks.clear();
    trackCount.textContent = '0';
    trackNote.textContent = 'Pick Track 01 to drop the needle!';
    vinylDisc.classList.remove('spinning');
    vinylLabelNum.textContent = '00';
    toPosterBtn.classList.remove('show');
    buildTracks();
    goTo(0);
  });

  startWithSound.addEventListener('click', () => {
    introGate.classList.add('hidden');
    startMusic();
    goTo(0);
  });
  startSilent.addEventListener('click', () => {
    introGate.classList.add('hidden');
    goTo(0);
  });
  updateHud();
})();
