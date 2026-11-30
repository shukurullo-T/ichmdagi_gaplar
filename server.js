// Yarashuv sayti — server (hech qanday qo'shimcha paket kerak emas)
// Ishga tushirish:  node server.js   ->  http://localhost:3000   |   admin: http://localhost:3000/admin
const http = require('http');
const fs = require('fs');
const path = require('path');
const https = require('https');

const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';    // <-- o'zgartir!
const TG_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';               // ixtiyoriy: Telegramga xabar
const TG_CHAT = process.env.TELEGRAM_CHAT_ID || '';
const ROOT = __dirname;
const DATA_DIR = path.join(__dirname, 'data');
const DATA = path.join(DATA_DIR, 'answers.json');

fs.mkdirSync(DATA_DIR, { recursive: true });
let answers = [];
try { answers = JSON.parse(fs.readFileSync(DATA, 'utf8')); } catch { answers = []; }
const save = () => fs.writeFile(DATA, JSON.stringify(answers, null, 2), () => {});

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

function send(res, code, body, type = 'application/json; charset=utf-8', extra = {}) {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', ...extra });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
function isAdmin(req, url) {
  const h = req.headers['x-admin-key'] || url.searchParams.get('key');
  return h === ADMIN_PASSWORD;
}
function telegram(text) {
  if (!TG_TOKEN || !TG_CHAT) return;
  const body = JSON.stringify({ chat_id: TG_CHAT, text });
  const r = https.request({ hostname: 'api.telegram.org', path: `/bot${TG_TOKEN}/sendMessage`, method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } });
  r.on('error', () => {}); r.end(body);
}
function serveFile(res, file) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'Topilmadi', 'text/plain; charset=utf-8');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Content-Length': st.size, 'Accept-Ranges': 'bytes' });
    fs.createReadStream(file).pipe(res);
  });
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;

  // --- qiz javob bosganda ---
  if (p === '/api/answer' && req.method === 'POST') {
    let raw = '';
    req.on('data', c => { raw += c; if (raw.length > 5000) req.destroy(); });
    req.on('end', () => {
      try {
        const d = JSON.parse(raw);
        const item = {
          time: new Date().toISOString(),
          session: String(d.session || '').slice(0, 40),
          num: String(d.num ?? '').slice(0, 10),
          question: String(d.question || '').slice(0, 600),
          answer: d.answer === 'yes' ? 'yes' : 'no',
          label: String(d.label || '').slice(0, 100),
          device: String(req.headers['user-agent'] || '').slice(0, 200)
        };
        answers.push(item); save();
        telegram(`${item.answer === 'yes' ? '✅' : '❌'} ${item.num ? item.num + '-shart' : ''}\n${item.question}\nJavob: ${item.label}`);
        send(res, 200, { ok: true });
      } catch { send(res, 400, { ok: false }); }
    });
    return;
  }
  // --- sahifani ochganini bilish ---
  if (p === '/api/visit' && req.method === 'POST') {
    const sid = url.searchParams.get('s') || '';
    answers.push({ time: new Date().toISOString(), session: sid.slice(0, 40), num: '', question: 'Saytni ochdi 👀', answer: 'visit', label: '', device: String(req.headers['user-agent'] || '').slice(0, 200) });
    save(); telegram('👀 U saytni ochdi!');
    return send(res, 200, { ok: true });
  }
  // --- admin API ---
  if (p === '/api/answers') {
    if (!isAdmin(req, url)) return send(res, 401, { error: 'Parol noto‘g‘ri' });
    if (req.method === 'DELETE') { answers = []; save(); return send(res, 200, { ok: true }); }
    return send(res, 200, answers);
  }
  if (p === '/admin' || p === '/admin/' || p === '/admin.html') return serveFile(res, path.join(ROOT, 'admin.html'));

  // --- statik fayllar ---
  const safe = path.normalize(decodeURIComponent(p)).replace(/^(\.\.[\/\\])+/, '');
  const rel = (safe === '/' || safe === '\\' || safe === '') ? 'index.html' : safe.replace(/^[\/\\]+/, '');
  if (rel.startsWith('data') || rel === 'server.js' || rel === 'package.json') return send(res, 403, 'No');
  const file = path.join(ROOT, rel);
  if (!file.startsWith(ROOT)) return send(res, 403, 'No');
  serveFile(res, file);
}).listen(PORT, () => console.log(`❤  http://localhost:${PORT}   |   admin: http://localhost:${PORT}/admin  (parol: ${ADMIN_PASSWORD})`));
