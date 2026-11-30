/**
 * Yarashuv va Kelishuv sahifasi — Asosiy Frontend Skripti (script.js)
 * Barcha qurilmalar (telefon/kompyuter) o'rtasida jonli sinxronizatsiya bilan
 */
(() => {
  'use strict';

  // Barcha qurilmalarni bog'lovchi bulutli kanal (Render Static Site uchun ham ishlaydi)
  const CLOUD_TOPIC = 'ichmdagi_gaplar_live_9842_uz';
  const CLOUD_URL = `https://ntfy.sh/${CLOUD_TOPIC}`;

  /* ==================== 1. MATNLAR VA KELISHUV SHARTLARI ==================== */
  const STORY_SLIDES = [
    {
      badge: '1 / 3 • Sog‘inch',
      title: 'Salom, jonim… ❤',
      text: 'Bilaman, bu xabarni umuman kutmagandirsan. Oramiz uzilganiga qariyb 1 yil bo‘ldi… Lekin shu bir yil ichida seni o‘ylamagan, sog‘inmagan bironta kunim bo‘lmadi.',
      btn: 'Davom etish ➜'
    },
    {
      badge: '2 / 3 • Iqror',
      title: 'Seni hali ham sevaman ❤',
      text: 'Bu vaqt ichida ko‘p narsani tushundim — xatolarimni ham, seni qanchalik qadrlashim kerakligini ham. G‘ururimni bir chetga qo‘yib, yuragim nima desa shuni aytgani keldim: men sen bilan yarashishni juda-juda xohlayman.',
      btn: 'Davom etish ➜'
    },
    {
      badge: '3 / 3 • Kelishuv oldidan',
      title: 'Kel, kelishib olaylik 🤝',
      text: 'Seni baxtli qilish mening qo‘limdan keladi va bunga va’da beraman. Bu safar hammasi boshqacha, mustahkam bo‘lishi uchun kel, avval 8 ta shart bo‘yicha kelishib olaylik. Tayyormisan?',
      btn: '❤ Kel, kelishib olaylik ➜'
    }
  ];

  const CONDITIONS = [
    'Qara, biz bir-birimiz bilan gaplashayotganimizni hech kimga aytmaymiz va hammadan sir tutamiz.',
    'Hech kimga — ya’ni “shu bola mening sevgilim” yoki “shu mening sevgan qizim” deb aytmaymiz, yashiramiz. Kimdir so‘rasa, shunchaki “bor, sevganim bor” deb aytamiz.',
    'Bir-birimizni har qanday vaziyatda to‘g‘ri tushunamiz va har doim bir-birimizga suyanamiz.',
    'Bir-birimizni aldamaslikka, nima bo‘lsa ham rost gapirib, bir-birimizni to‘g‘ri tushunishga kelishamiz.',
    'Men qizlarga ko‘z olaytirmaslikka va qizlardan uzoq bo‘lishga, sen esa bolalarga yaqinlashmaslikka va ular bilan gaplashmaslikka kelishamiz.',
    'Bir-birimizga yordam kerak bo‘lganda yashirmaslikka va darhol bir-birimizga aytishga kelishamiz.',
    'Hech kim bilan gaplashgimiz kelmasa, faqat ikkalamiz gaplashishga kelishamiz.',
    'Bir-birimizning gapimizga quloq solib, bir-birimizni qo‘llab-quvvatlashga (podderjka qilishga), urishib qolsak ozgina narsa deb tugatmaslikka, jahlimiz ketgandan keyin to‘g‘ri tushunib yana yarashib ketishga kelishamiz.'
  ];

  const YES_REACTIONS = [
    'Rahmat, jonim 🥰',
    'Bilardim, sen eng zo‘risan ❤',
    'Yuragim quvonib ketdi 💓',
    'Sen bilan hammasi chiroyli bo‘ladi 💞'
  ];

  const NO_REACTIONS = [
    'Mayli, buni o‘zimiz alohida gaplashib olamiz 🙏',
    'Tushundim, bu haqda birga kelishib olamiz 🤍'
  ];

  /* ==================== 2. DOM ELEMENTLARI ==================== */
  const $ = (sel) => document.querySelector(sel);
  const canvas = $('#heartsCanvas');
  const ctx = canvas.getContext('2d');
  const audio = $('#bgm');
  const muteBtn = $('#muteBtn');

  const startHeartBtn = $('#startHeartBtn');
  const startTextBtn = $('#startTextBtn');

  const storyBadge = $('#storyBadge');
  const storyTitle = $('#storyTitle');
  const storyText = $('#storyText');
  const storyDots = $('#storyDots');
  const storyNextBtn = $('#storyNextBtn');
  const storyNextLabel = $('#storyNextLabel');

  const condNum = $('#condNum');
  const condProgressText = $('#condProgressText');
  const condText = $('#condText');
  const condReaction = $('#condReaction');
  const condDots = $('#condDots');
  const btnCondYes = $('#btnCondYes');
  const btnCondNo = $('#btnCondNo');

  const btnFinalYes = $('#btnFinalYes');
  const btnFinalNo = $('#btnFinalNo');

  const doneEmoji = $('#doneEmoji');
  const doneTitle = $('#doneTitle');
  const doneText = $('#doneText');

  /* ==================== 3. SERVER VA BULUT ORQALI ADMIN PANELGA YUBORISH ==================== */
  const SID = (() => {
    try {
      let s = sessionStorage.getItem('sid');
      if (!s) {
        s = Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 6);
        sessionStorage.setItem('sid', s);
      }
      return s;
    } catch {
      return Math.random().toString(36).slice(2, 8);
    }
  })();

  const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('yarashuv_live') : null;

  function saveLocalAnswer(item) {
    try {
      const list = JSON.parse(localStorage.getItem('yarashuv_answers') || '[]');
      list.push(item);
      localStorage.setItem('yarashuv_answers', JSON.stringify(list));
      if (bc) bc.postMessage(item);
    } catch {}
  }

  function sendAnswer(data) {
    const payload = {
      id: Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7),
      time: new Date().toISOString(),
      session: SID,
      ...data
    };

    // 1) Shu qurilmaning o'ziga saqlash
    saveLocalAnswer(payload);

    // 2) Bulut orqali (ntfy.sh) yuborish — boshqa telefon yoki kompyuterdan kirganda ham Admin panelda ko'rinadi!
    fetch(CLOUD_URL, {
      method: 'POST',
      body: JSON.stringify(payload),
      keepalive: true
    }).catch(() => {});

    // 3) Agar Node server (server.js) ishlab turgan bo'lsa, unga ham yuborish
    fetch('/api/answer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true
    }).catch(() => {});
  }

  function showScene(id) {
    document.querySelectorAll('.scene').forEach((el) => {
      el.classList.toggle('active', el.id === id);
    });
  }

  /* ==================== 4. YURAKLAR ANIMATSIYASI (CANVAS) ==================== */
  const TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  let W = window.innerWidth;
  let H = window.innerHeight;
  let bgGrad = null;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    bgGrad = ctx.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.42, Math.max(W, H) * 0.85);
    bgGrad.addColorStop(0, '#5a1240');
    bgGrad.addColorStop(0.5, '#2b0a35');
    bgGrad.addColorStop(1, '#0e0418');
  }
  window.addEventListener('resize', resize);
  resize();

  function drawHeartShape(g, size) {
    const s = size * 0.5;
    g.beginPath();
    g.moveTo(0, s * 0.35);
    g.bezierCurveTo(-s * 0.1, -s * 0.55, -s, -s * 0.5, -s, s * 0.05);
    g.bezierCurveTo(-s, s * 0.55, -s * 0.2, s * 0.8, 0, s * 1.1);
    g.bezierCurveTo(s * 0.2, s * 0.8, s, s * 0.55, s, s * 0.05);
    g.bezierCurveTo(s, -s * 0.5, s * 0.1, -s * 0.55, 0, s * 0.35);
    g.closePath();
  }

  const COLORS = [
    ['#ff2e63', '#ff8fab'],
    ['#ff4d8d', '#ffc2d6'],
    ['#e0115f', '#ff6f91'],
    ['#ff7aa2', '#fff0f5'],
    ['#c9184a', '#ff4d6d']
  ];

  const SPRITES = COLORS.map(([c1, c2]) => {
    const c = document.createElement('canvas');
    const S = 96;
    c.width = S;
    c.height = S;
    const g = c.getContext('2d');
    g.translate(S / 2, S * 0.38);
    g.shadowColor = c1;
    g.shadowBlur = 12;
    const gr = g.createLinearGradient(-25, -25, 25, 35);
    gr.addColorStop(0, c2);
    gr.addColorStop(1, c1);
    g.fillStyle = gr;
    drawHeartShape(g, 58);
    g.fill();
    return c;
  });

  const hearts = [];
  function spawnHeart(o = {}) {
    hearts.push({
      x: o.x ?? rnd(0, W),
      y: o.y ?? H + 40,
      vx: o.vx ?? rnd(-0.25, 0.25),
      vy: o.vy ?? -rnd(0.45, 1.35),
      s: o.s ?? rnd(14, 38),
      r: rnd(-0.35, 0.35),
      vr: rnd(-0.01, 0.01),
      ph: rnd(0, TAU),
      a: o.a ?? rnd(0.4, 0.92),
      c: Math.floor(rnd(0, SPRITES.length)),
      g: o.g ?? 0,
      life: o.life ?? Infinity
    });
  }

  for (let i = 0; i < 28; i++) {
    spawnHeart({ y: rnd(0, H) });
  }

  function burstHearts(x, y, count = 55, power = 9) {
    const cx = x || W / 2;
    const cy = y || H / 2;
    for (let i = 0; i < count; i++) {
      const ang = rnd(0, TAU);
      const spd = rnd(2, power);
      spawnHeart({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 2,
        s: rnd(12, 30),
        a: 1,
        g: 0.12,
        life: rnd(65, 125)
      });
    }
  }

  const heartDots = Array.from({ length: 420 }, () => {
    const t = rnd(0, TAU);
    const k = Math.random() < 0.62 ? 1 : Math.sqrt(Math.random());
    return {
      x: 16 * Math.pow(Math.sin(t), 3) * k,
      y: -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k,
      ph: rnd(0, TAU),
      r: rnd(0.9, 2.3)
    };
  });

  let bigHeartAlpha = 0.25;
  let bigHeartTarget = 0.35;
  let rainRate = 1;
  const t0 = performance.now();

  function animate(now) {
    const t = (now - t0) / 1000;
    ctx.globalAlpha = 1;
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    bigHeartAlpha += (bigHeartTarget - bigHeartAlpha) * 0.04;
    if (bigHeartAlpha > 0.01) {
      const ph = (t % 1.15) / 1.15;
      const beat = 1 + 0.08 * (Math.exp(-Math.pow((ph - 0.03) / 0.06, 2)) + 0.6 * Math.exp(-Math.pow((ph - 0.25) / 0.07, 2)));
      const sc = (Math.min(W, H) / 38) * beat;
      const rot = Math.sin(t * 0.65);

      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < heartDots.length; i++) {
        const d = heartDots[i];
        const x = W / 2 + d.x * sc * Math.cos(rot * 0.55);
        const y = H * 0.46 + d.y * sc;
        ctx.globalAlpha = bigHeartAlpha * (0.25 + 0.4 * Math.pow(Math.sin(t * 2 + d.ph), 2));
        ctx.fillStyle = '#ff6f91';
        ctx.beginPath();
        ctx.arc(x, y, d.r, 0, TAU);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    if (Math.random() < 0.07 * rainRate && hearts.length < 150) {
      spawnHeart();
    }

    for (let i = hearts.length - 1; i >= 0; i--) {
      const h = hearts[i];
      h.vy += h.g;
      h.x += h.vx + Math.sin(t * 1.3 + h.ph) * 0.35;
      h.y += h.vy;
      h.r += h.vr;
      if (h.g) {
        h.vx *= 0.985;
        h.life--;
      }
      if (h.y < -60 || h.y > H + 80 || h.life <= 0) {
        hearts.splice(i, 1);
        continue;
      }
      const pul = 1 + 0.08 * Math.sin(t * 4 + h.ph);
      ctx.globalAlpha = h.g ? Math.min(1, h.life / 40) : h.a;
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.rotate(h.r);
      const s = h.s * pul;
      ctx.drawImage(SPRITES[h.c], -s / 2, -s / 2, s, s);
      ctx.restore();
    }

    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);

  /* ==================== 5. MUSIQA BOSHQARUVI ==================== */
  function playMusic() {
    if (!audio) return;
    audio.volume = 1;
    audio.play().catch(() => {});
  }

  window.addEventListener('DOMContentLoaded', playMusic);
  window.addEventListener('pointerdown', playMusic, { once: true });

  muteBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    audio.muted = !audio.muted;
    muteBtn.textContent = audio.muted ? '🔇' : '🔊';
  });

  /* ==================== 6. BOSQICHMA-BOSQICH O'TISH MANTIG'I ==================== */
  let hasStarted = false;
  let storyIndex = 0;
  let condIndex = 0;
  let condBusy = false;

  function renderStorySlide() {
    const slide = STORY_SLIDES[storyIndex];
    storyBadge.textContent = slide.badge;
    storyTitle.textContent = slide.title;
    storyText.textContent = slide.text;
    storyNextLabel.textContent = slide.btn;
    storyDots.innerHTML = STORY_SLIDES.map((_, idx) =>
      `<i class="${idx < storyIndex ? 'done' : idx === storyIndex ? 'cur' : ''}"></i>`
    ).join('');
  }

  function handleStart(e) {
    if (hasStarted) return;
    hasStarted = true;
    playMusic();
    burstHearts(e?.clientX || W / 2, e?.clientY || H / 2, 85, 11);
    bigHeartTarget = 0.85;

    sendAnswer({
      num: '',
      question: 'Saytni ochdi va yurakchani bosdi 👀',
      answer: 'visit',
      label: 'Kirish'
    });

    storyIndex = 0;
    renderStorySlide();
    showScene('sceneStory');
  }

  startHeartBtn.addEventListener('click', handleStart);
  startTextBtn.addEventListener('click', handleStart);
  $('#sceneStart').addEventListener('click', handleStart);

  // 2-bosqich: Yarashish gaplaridan keyingi slaydga o'tish
  storyNextBtn.addEventListener('click', (e) => {
    burstHearts(e.clientX, e.clientY, 30, 7);
    storyIndex++;
    if (storyIndex < STORY_SLIDES.length) {
      renderStorySlide();
    } else {
      bigHeartTarget = 0.4;
      condIndex = 0;
      renderCondition();
      showScene('sceneCond');
    }
  });

  // 3-bosqich: 8 ta kelishuv sharti
  function renderCondition() {
    condBusy = false;
    const total = CONDITIONS.length;
    condNum.textContent = condIndex + 1;
    condProgressText.textContent = `${condIndex + 1} / ${total} • Kelishuv sharti`;
    condText.textContent = CONDITIONS[condIndex];
    condReaction.classList.remove('visible');
    condReaction.textContent = '';
    condDots.innerHTML = CONDITIONS.map((_, idx) =>
      `<i class="${idx < condIndex ? 'done' : idx === condIndex ? 'cur' : ''}"></i>`
    ).join('');
  }

  function handleConditionAnswer(answerType, e) {
    if (condBusy) return;
    condBusy = true;

    const isYes = answerType === 'yes';
    const currentNum = condIndex + 1;
    const currentQ = CONDITIONS[condIndex];

    // Admin panelga (ham bulutga, ham serverga) darhol yuborish
    sendAnswer({
      num: currentNum,
      question: currentQ,
      answer: isYes ? 'yes' : 'no',
      label: isYes ? '✓ Roziman (Pitichka bosdi)' : '✗ Rozi emasman (X bosdi)'
    });

    if (isYes) {
      burstHearts(e.clientX, e.clientY, 50, 9);
      condReaction.textContent = YES_REACTIONS[condIndex % YES_REACTIONS.length];
    } else {
      condReaction.textContent = NO_REACTIONS[condIndex % NO_REACTIONS.length];
    }
    condReaction.classList.add('visible');

    setTimeout(() => {
      condIndex++;
      if (condIndex < CONDITIONS.length) {
        renderCondition();
      } else {
        bigHeartTarget = 0.9;
        showScene('sceneFinal');
      }
    }, 950);
  }

  btnCondYes.addEventListener('click', (e) => handleConditionAnswer('yes', e));
  btnCondNo.addEventListener('click', (e) => handleConditionAnswer('no', e));

  // 4-bosqich: Yakuniy "Men bilan yarashasanmi?" savoli
  function handleFinalAnswer(answerType, e) {
    const isYes = answerType === 'yes';
    sendAnswer({
      num: 'FINAL',
      question: 'Men bilan yarashasanmi?',
      answer: isYes ? 'yes' : 'no',
      label: isYes ? '✓ Roziman, yarashamiz ❤' : '✗ Yana gaplashib olaylik'
    });

    if (isYes) {
      doneEmoji.textContent = '🥰';
      doneTitle.textContent = 'Unda kel, jonim! ❤';
      doneText.textContent = 'Men seni kutyapman… Seni boshqa hech qachon yo‘qotmayman. Bu safar hammasi eng chiroyli bo‘ladi, senga va’da beraman! 💞';
      rainRate = 3;
      for (let k = 0; k < 5; k++) {
        setTimeout(() => burstHearts(rnd(W * 0.2, W * 0.8), rnd(H * 0.2, H * 0.6), 65, 11), k * 400);
      }
    } else {
      doneEmoji.textContent = '🤍';
      doneTitle.textContent = 'Mayli, jonim 🤝';
      doneText.textContent = 'Kel, uchrashib yoki yozishib hammasini bafurja gaplashib, kelishib olaylik. Men seni kutaman — qancha kerak bo‘lsa, shuncha ❤';
      rainRate = 1.8;
      burstHearts(e.clientX, e.clientY, 35, 8);
    }

    showScene('sceneDone');
  }

  btnFinalYes.addEventListener('click', (e) => handleFinalAnswer('yes', e));
  btnFinalNo.addEventListener('click', (e) => handleFinalAnswer('no', e));
})();
