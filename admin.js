/**
 * Admin Panel JavaScript — Uning javoblarini jonli kuzatish (admin.js)
 */
(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const loginBox = $('#loginBox');
  const panelBox = $('#panelBox');
  const pwInput = $('#pwInput');
  const loginBtn = $('#loginBtn');
  const errMsg = $('#errMsg');
  const notifBtn = $('#notifBtn');
  const clearBtn = $('#clearBtn');
  const logoutBtn = $('#logoutBtn');
  const finalBox = $('#finalBox');
  const condGrid = $('#condGrid');
  const historyList = $('#historyList');

  let KEY = localStorage.getItem('adminKey') || '';
  let lastCount = -1;
  let pollTimer = null;

  function getLocalAnswers() {
    try {
      return JSON.parse(localStorage.getItem('yarashuv_answers') || '[]');
    } catch {
      return [];
    }
  }

  function formatTime(iso) {
    return new Date(iso).toLocaleString('uz-UZ', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"]/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;'
    }[ch]));
  }

  async function loadAnswers() {
    let serverData = null;
    try {
      const res = await fetch('/api/answers', {
        headers: { 'x-admin-key': KEY }
      });
      if (res.status === 401) {
        logout('Parol noto‘g‘ri!');
        return;
      }
      if (res.ok) {
        serverData = await res.json();
      }
    } catch {}

    const localData = getLocalAnswers();
    let data = [];

    if (Array.isArray(serverData)) {
      data = serverData.length >= localData.length ? serverData : localData;
    } else {
      if (KEY !== 'admin123') {
        logout('Parol noto‘g‘ri (oddiy parol: admin123)');
        return;
      }
      data = localData;
    }

    renderPanel(data);
    if (lastCount >= 0 && data.length > lastCount) {
      notifyNew(data[data.length - 1]);
    }
    lastCount = data.length;
  }

  function renderPanel(data) {
    const latestByNum = {};
    data.forEach((item) => {
      if (item.num) {
        latestByNum[item.num] = item;
      }
    });

    // 1 dan 8 gacha shartlar holati
    let gridHtml = '';
    for (let i = 1; i <= 8; i++) {
      const d = latestByNum[i];
      const boxCls = d ? (d.answer === 'yes' ? 'yes-box' : 'no-box') : '';
      const icon = d ? (d.answer === 'yes' ? '✅' : '❌') : '⏳';
      const txt = d
        ? (d.answer === 'yes' ? `${i}-shart: Pitichka ✓` : `${i}-shart: ✗ bosdi`)
        : 'Kutilmoqda';
      gridHtml += `
        <div class="cond-box ${boxCls}">
          <div class="num-label">${i}-shart</div>
          <div class="status-val">${icon}</div>
          <div class="status-txt">${txt}</div>
        </div>
      `;
    }
    condGrid.innerHTML = gridHtml;

    // Yakuniy savol natijasi
    const fin = latestByNum.FINAL;
    if (fin) {
      finalBox.innerHTML = `
        <div class="final-banner">
          💞 <b>Yakuniy javob:</b>
          ${fin.answer === 'yes'
            ? '✅ <b>ROZI! “Roziman, yarashamiz ❤”</b> — Pitichka bosdi! 🥰'
            : '❌ <b>“Yana gaplashib olaylik”</b> — ✗ tugmasini bosdi 🤝'}
          <div class="muted" style="margin-top:6px">${formatTime(fin.time)}</div>
        </div>
      `;
    } else {
      finalBox.innerHTML = '';
    }

    if (!data.length) {
      historyList.innerHTML = '<p class="muted">Hali hech qanday javob kelmadi…</p>';
      return;
    }

    historyList.innerHTML = data.slice().reverse().map((d, idx) => {
      const cls = d.answer === 'visit' ? 'visit' : d.answer;
      const icon = d.answer === 'visit' ? '👀' : (d.answer === 'yes' ? '✓' : '✗');
      const isNew = idx === 0 && lastCount >= 0 && data.length > lastCount;

      let titleHtml = '';
      if (d.answer === 'visit') {
        titleHtml = '<b>U saytni ochdi va yurakchani bosdi 👀</b>';
      } else if (d.num === 'FINAL') {
        titleHtml = `<b>YAKUNIY SAVOL:</b> ${d.answer === 'yes' ? '✅ Pitichka (✓) bosdi' : '❌ (✗) bosdi'} — ${escapeHtml(d.label)}<br><span style="opacity:.78">${escapeHtml(d.question)}</span>`;
      } else {
        titleHtml = `<b>${escapeHtml(d.num)}-shartga:</b> ${d.answer === 'yes' ? '✅ Pitichka (✓) bosdi!' : '❌ Rozi emasman (✗) bosdi!'}<br><span style="opacity:.78">${escapeHtml(d.question)}</span>`;
      }

      return `
        <div class="history-item ${cls} ${isNew ? 'new-item' : ''}">
          <div class="badge-icon">${icon}</div>
          <div class="item-body">
            <div class="item-title">${titleHtml}</div>
            <div class="item-meta">${formatTime(d.time)} • Sessiya: ${escapeHtml(d.session || '')}</div>
          </div>
        </div>
      `;
    }).join('');
  }

  function notifyNew(d) {
    const txt = d.answer === 'visit'
      ? 'U saytni ochdi 👀'
      : `${d.num === 'FINAL' ? 'Yakuniy savol' : d.num + '-shart'}: ${d.answer === 'yes' ? '✓ pitichka bosdi!' : '✗ ga bosdi!'}`;
    document.title = '🔴 ' + txt;

    try {
      const ac = new AudioContext();
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.frequency.value = 880;
      gain.gain.value = 0.15;
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + 0.25);
    } catch {}

    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('❤ Yangi javob keldi!', { body: txt });
    }
  }

  function enterPanel() {
    loginBox.hidden = true;
    panelBox.hidden = false;
    loadAnswers();
    clearInterval(pollTimer);
    pollTimer = setInterval(loadAnswers, 2000);
  }

  function logout(msg) {
    clearInterval(pollTimer);
    localStorage.removeItem('adminKey');
    KEY = '';
    panelBox.hidden = true;
    loginBox.hidden = false;
    errMsg.textContent = msg || '';
  }

  loginBtn.addEventListener('click', () => {
    KEY = pwInput.value.trim() || 'admin123';
    localStorage.setItem('adminKey', KEY);
    enterPanel();
  });

  pwInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') loginBtn.click();
  });

  logoutBtn.addEventListener('click', () => logout());

  notifBtn.addEventListener('click', () => {
    if ('Notification' in window) Notification.requestPermission();
  });

  clearBtn.addEventListener('click', async () => {
    if (!confirm('Barcha javoblarni o‘chirib tozalaysizmi?')) return;
    localStorage.removeItem('yarashuv_answers');
    try {
      await fetch('/api/answers', {
        method: 'DELETE',
        headers: { 'x-admin-key': KEY }
      });
    } catch {}
    lastCount = 0;
    loadAnswers();
  });

  window.addEventListener('storage', loadAnswers);
  if (typeof BroadcastChannel !== 'undefined') {
    new BroadcastChannel('yarashuv_live').onmessage = () => loadAnswers();
  }
  window.addEventListener('focus', () => {
    if (document.title.startsWith('🔴')) {
      document.title = 'Admin Panel — Uning Javoblari 🔐';
    }
  });

  if (KEY) enterPanel();
})();
