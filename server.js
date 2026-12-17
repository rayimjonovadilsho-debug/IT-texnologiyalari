// Ishga tushirish: node server.js
process.env.TZ = process.env.TZ || 'Asia/Tashkent';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const PORT = process.env.PORT || 3000, ROOT = __dirname, DB = path.join(ROOT, 'data.json');
const WORK_START = '09:00', GRACE = 10;
const LOCAL = ['it_session', 'it_theme', 'it_token', 'it_emp_lock', 'it_emp_pass'];
const ADMINS = [
    { login: 'admin', password: process.env.ADMIN_PASS || 'admin123', role: 'admin', name: 'Administrator' },
    { login: 'hr', password: process.env.HR_PASS || 'hr123', role: 'hr', name: 'HR menejer' }
];

let db = { kv: {}, pw: {}, secret: '' };
try { db = { ...db, ...JSON.parse(fs.readFileSync(DB, 'utf8')) }; } catch (e) {}
if (!db.secret) db.secret = crypto.randomBytes(32).toString('hex');
const save = () => { fs.writeFileSync(DB + '.tmp', JSON.stringify(db)); fs.renameSync(DB + '.tmp', DB); };
save();

/* ---------- yordamchilar ---------- */
const J = k => { try { return JSON.parse(db.kv[k]); } catch (e) { return null; } };
const put = (k, v) => { db.kv[k] = JSON.stringify(v); };
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const nowHM = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const defPass = () => (J('it_settings') || {}).empPass || 'xodim123';

const hashPw = (p, salt = crypto.randomBytes(16).toString('hex')) => salt + ':' + crypto.scryptSync(p, salt, 32).toString('hex');
const checkPw = (p, stored) => {
    const [salt, h] = stored.split(':'), a = Buffer.from(h, 'hex'), b = crypto.scryptSync(p, salt, 32);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
};
const sign = o => {
    const b = Buffer.from(JSON.stringify(o)).toString('base64url');
    return b + '.' + crypto.createHmac('sha256', db.secret).update(b).digest('base64url');
};
const verify = t => {
    try {
        const [b, s] = String(t).split('.'), ok = crypto.createHmac('sha256', db.secret).update(b).digest('base64url');
        if (s.length !== ok.length || !crypto.timingSafeEqual(Buffer.from(s), Buffer.from(ok))) return null;
        const o = JSON.parse(Buffer.from(b, 'base64url').toString());
        return o.exp > Date.now() ? o : null;
    } catch (e) { return null; }
};
const auth = req => { const h = req.headers.authorization || ''; return h.startsWith('Bearer ') ? verify(h.slice(7)) : null; };
const send = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
const readBody = req => new Promise(ok => {
    let n = 0; const c = [];
    req.on('data', d => { n += d.length; if (n > 6e6) req.destroy(); else c.push(d); });
    req.on('end', () => { try { ok(JSON.parse(Buffer.concat(c).toString() || '{}')); } catch (e) { ok({}); } });
});

/* ---------- tug'ilgan kun bonusi (xodim kirganda, yilda 1 marta) ---------- */
function giveBirthdayGift(a) {
    const e = (J('it_employees') || []).find(x => x.id === a.empId);
    if (!e || !e.birthdate || e.birthdate.slice(5) !== today().slice(5)) return;
    const amount = Number((J('it_settings') || {}).bdBonus ?? 100000) || 0;
    const gifts = J('it_gifts') || {}, list = gifts[e.id] || [], y = today().slice(0, 4);
    if (list.some(g => String(g.date).startsWith(y))) return;
    list.push({ date: today(), amount, note: "Tug'ilgan kun sovg'asi" });
    gifts[e.id] = list; put('it_gifts', gifts);
    const h = J('it_history') || [];
    h.unshift({ time: new Date().toISOString(), user: 'Tizim', action: "Tug'ilgan kun bonusi", details: `${e.name}: ${amount} so'm` });
    put('it_history', h.slice(0, 500)); save();
}

/* ---------- xodim faqat o'z ma'lumotini ko'radi ---------- */
function stateFor(a) {
    if (a.role !== 'employee') return { ...db.kv };
    const id = a.empId, s = {}, set = (k, v) => { if (v !== undefined && v !== null) s[k] = JSON.stringify(v); };
    const me = (J('it_employees') || []).find(e => e.id === id);
    set('it_employees', me ? [me] : []);
    const att = J('it_attendance');
    if (att && att.days) {
        const days = {};
        Object.keys(att.days).forEach(d => { if (att.days[d] && att.days[d][id]) days[d] = { [id]: att.days[d][id] }; });
        set('it_attendance', { days, perf: att.perf && id in att.perf ? { [id]: att.perf[id] } : {} });
    }
    const ci = J('it_checkins');
    if (ci) { const o = {}; Object.keys(ci).forEach(d => { if (ci[d] && ci[d][id]) o[d] = { [id]: ci[d][id] }; }); set('it_checkins', o); }
    set('it_leaves', (J('it_leaves') || []).filter(l => l.empId === id));
    set('it_leave_requests', (J('it_leave_requests') || []).filter(r => r.empId === id));
    const pay = J('it_payroll');
    if (pay) { const o = {}; Object.keys(pay).forEach(m => { if (pay[m] && id in pay[m]) o[m] = { [id]: pay[m][id] }; }); set('it_payroll', o); }
    const all = me && me.project === 'Barcha Loyihalar';
    set('it_projects', (J('it_projects') || []).filter(p => all || (me && p.name === me.project)).map(({ budget, ...p }) => p));
    set('it_announcements', J('it_announcements') || []);
    const gf = J('it_gifts') || {}; set('it_gifts', gf[id] ? { [id]: gf[id] } : {});
    const { empPass, ...pub } = J('it_settings') || {};
    set('it_settings', pub);
    return s;
}

/* ---------- xodim faqat ruxsat etilgan narsani yoza oladi ---------- */
function employeeWrite(a, key, raw) {
    const id = a.empId; let v;
    try { v = JSON.parse(raw); } catch (e) { return; }
    if (key === 'it_employees') {                       // faqat telefon, email, rasm
        const emps = J(key) || [], me = emps.find(e => e.id === id), inc = Array.isArray(v) && v.find(e => e && e.id === id);
        if (!me || !inc) return;
        if (typeof inc.phone === 'string') me.phone = inc.phone.slice(0, 30);
        if (typeof inc.email === 'string') me.email = inc.email.slice(0, 80);
        if (typeof inc.photo === 'string' && inc.photo.startsWith('data:image/') && inc.photo.length < 200000) me.photo = inc.photo;
        put(key, emps);
    } else if (key === 'it_checkins') {                 // vaqt va kechikish SERVER soatiga qarab yoziladi
        const t = today(), inc = v && v[t] && v[t][id], wd = new Date().getDay();
        if (!inc || wd === 0 || wd === 6) return;
        if ((J('it_leaves') || []).some(l => l.empId === id && l.from <= t && t <= l.to)) return;
        const ci = J(key) || {}; ci[t] = ci[t] || {};
        const rec = ci[t][id] || {}, hm = nowHM();
        if (inc.in && !rec.in) {
            rec.in = hm; ci[t][id] = rec; put(key, ci);
            const att = J('it_attendance') || { days: {}, perf: {} };
            att.days = att.days || {}; att.days[t] = att.days[t] || {};
            if (!att.days[t][id]) {
                const [h, m] = WORK_START.split(':').map(Number), [ch, cm] = hm.split(':').map(Number);
                att.days[t][id] = ch * 60 + cm > h * 60 + m + GRACE ? 'kechikdi' : 'keldi';
                put('it_attendance', att);
            }
        } else if (inc.out && rec.in && !rec.out) { rec.out = hm; ci[t][id] = rec; put(key, ci); }
    } else if (key === 'it_leave_requests') {          // faqat yangi so'rov yuborish va o'zinikini bekor qilish
        if (!Array.isArray(v)) return;
        const all = J(key) || [], mine = all.filter(r => r.empId === id), others = all.filter(r => r.empId !== id);
        let next = Math.max(0, ...all.map(r => r.id || 0)) + 1;
        const out = mine.filter(r => r.status !== 'Kutilmoqda');
        mine.filter(r => r.status === 'Kutilmoqda').forEach(p => { if (v.some(r => r && r.id === p.id && r.empId === id)) out.push(p); });
        const dt = /^\d{4}-\d\d-\d\d$/;
        v.filter(r => r && r.empId === id && ['Yillik', 'Kasallik', 'Oilaviy', "O'z hisobidan"].includes(r.type) && dt.test(r.from) && dt.test(r.to) && r.to >= r.from && r.from >= today())
            .forEach(r => {
                if (!all.some(x => x.id === r.id && x.empId === id))
                    out.push({ id: next++, empId: id, type: r.type, from: r.from, to: r.to, note: String(r.note || '').slice(0, 200), status: 'Kutilmoqda', created: today(), reply: '' });
            });
        put(key, [...others, ...out]);
    } else if (key === 'it_history') {                  // faqat yangi yozuv qo'shish
        if (Array.isArray(v) && v[0] && typeof v[0] === 'object') {
            const h = J(key) || [];
            h.unshift({ time: new Date().toISOString(), user: a.name, action: String(v[0].action || '').slice(0, 60), details: String(v[0].details || '').slice(0, 200) });
            put(key, h.slice(0, 500));
        }
    }
    // qolgan hamma narsa (davomat, ta'til, maosh, loyiha, sozlama, e'lon, sovg'a) xodim uchun faqat o'qish
}

/* ---------- statik fayllar ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
// Qisqa manzillar: admin va xodim har biri o'z kirish sahifasiga tushadi
const ROUTES = { '/': '/login.html', '/admin': '/login.html', '/xodim': '/xodim-login.html' };
function serveStatic(req, res, url) {
    let p = decodeURIComponent(url).replace(/\/+$/, '') || '/';
    if (ROUTES[p]) p = ROUTES[p];
    const f = path.join(ROOT, path.normalize(p)), ext = path.extname(f);
    if (!f.startsWith(ROOT + path.sep) || !MIME[ext] || (ext === '.json' && path.basename(f) !== 'manifest.json') || path.basename(f) === 'server.js') { res.writeHead(404); return res.end('Not found'); }
    fs.readFile(f, (e, d) => {
        if (e) { res.writeHead(404); return res.end('Not found'); }
        res.writeHead(200, { 'Content-Type': MIME[ext] }); res.end(d);
    });
}

/* ---------- API ---------- */
const fails = {};
http.createServer(async (req, res) => {
    try {
        const u = new URL(req.url, 'http://x'), url = u.pathname;
        if (!url.startsWith('/api/')) return serveStatic(req, res, url);
        const body = req.method === 'POST' || req.method === 'PUT' ? await readBody(req) : {};

        if (url === '/api/login' && req.method === 'POST') {
            const login = String(body.login || ''), password = String(body.password || '');
            const k = req.socket.remoteAddress + '|' + login.toLowerCase(), f = fails[k];
            if (f && f.until > Date.now()) return send(res, 429, { error: "Ko'p urinish, bir daqiqadan keyin urining" });
            let session = null;
            const adm = ADMINS.find(x => x.login === login && x.password === password);
            if (adm) session = { login: adm.login, role: adm.role, name: adm.name };
            else {
                const e = (J('it_employees') || []).find(x => x.id.toLowerCase() === login.trim().toLowerCase());
                if (e && e.status !== 'Ishdan ketgan') {
                    const rec = db.pw[e.id];
                    const ok = rec ? checkPw(password, rec.h) : password === defPass();
                    if (ok) session = { login: e.id, role: 'employee', name: e.name, empId: e.id, must: rec ? !!rec.must : true };
                }
            }
            if (!session) {
                const x = fails[k] || { n: 0, until: 0 }; x.n++;
                if (x.n >= 5) { x.until = Date.now() + 60000; x.n = 0; }
                fails[k] = x; return send(res, 401, { error: "Login yoki parol noto'g'ri" });
            }
            delete fails[k];
            return send(res, 200, { token: sign({ ...session, exp: Date.now() + 12 * 3600e3 }), session });
        }

        const a = auth(req);
        if (!a) return send(res, 401, { error: 'auth' });
        const admin = a.role === 'admin' || a.role === 'hr';

        if (url === '/api/state' && req.method === 'GET') {
            if (a.role === 'employee') giveBirthdayGift(a);
            return send(res, 200, { role: a.role, state: stateFor(a) });
        }

        if (url === '/api/kv' && req.method === 'PUT') {
            const { key, value } = body;
            if (!/^it_[a-z0-9_]+$/.test(String(key)) || LOCAL.includes(key) || typeof value !== 'string') return send(res, 400, { error: 'bad' });
            if (!admin) {
                employeeWrite(a, key, value); save();
                const s = stateFor(a); return send(res, 200, { value: key in s ? s[key] : null });
            }
            db.kv[key] = value; save(); return send(res, 200, { ok: true });
        }

        if (url === '/api/kv' && req.method === 'DELETE') {
            const key = u.searchParams.get('key');
            if (!admin || !/^it_[a-z0-9_]+$/.test(String(key)) || LOCAL.includes(key)) return send(res, 403, { error: 'forbidden' });
            delete db.kv[key]; save(); return send(res, 200, { ok: true });
        }

        if (url === '/api/change-password' && req.method === 'POST') {
            if (a.role !== 'employee') return send(res, 403, { error: 'forbidden' });
            const cur = String(body.current || ''), next = String(body.next || ''), rec = db.pw[a.empId];
            const ok = rec ? checkPw(cur, rec.h) : cur === defPass();
            if (!ok) return send(res, 400, { error: "Joriy parol noto'g'ri" });
            if (next.length < 6) return send(res, 400, { error: "Yangi parol kamida 6 belgi bo'lsin" });
            if (next === cur || next === defPass()) return send(res, 400, { error: "Yangi parol boshqacha bo'lsin" });
            db.pw[a.empId] = { h: hashPw(next), must: false }; save();
            const session = { login: a.login, role: 'employee', name: a.name, empId: a.empId, must: false };
            return send(res, 200, { token: sign({ ...session, exp: Date.now() + 12 * 3600e3 }), session });
        }

        if (url === '/api/set-password' && req.method === 'POST') {
            if (a.role !== 'admin') return send(res, 403, { error: "Parolni faqat admin o'rnata oladi" });
            const id = String(body.empId || ''), p = String(body.password || '');
            if (p.length < 6) return send(res, 400, { error: "Parol kamida 6 belgi bo'lsin" });
            if (!(J('it_employees') || []).some(e => e.id === id)) return send(res, 400, { error: 'Xodim serverda topilmadi. Sahifani yangilab qayta urining' });
            db.pw[id] = { h: hashPw(p), must: true }; save(); return send(res, 200, { ok: true });
        }

        if (url === '/api/password-status' && req.method === 'GET') {
            if (a.role !== 'admin') return send(res, 403, { error: 'forbidden' });
            const st = {}; Object.keys(db.pw).forEach(id => { st[id] = { must: !!db.pw[id].must }; });
            return send(res, 200, { status: st });
        }

        if (url === '/api/reset-password' && req.method === 'POST') {
            if (a.role !== 'admin') return send(res, 403, { error: 'forbidden' });
            delete db.pw[String(body.empId || '')]; save(); return send(res, 200, { ok: true });
        }

        send(res, 404, { error: 'not found' });
    } catch (e) { console.error(e); try { send(res, 500, { error: 'server' }); } catch (_) {} }
}).listen(PORT, '0.0.0.0', () => {
    console.log('Server ishlayapti:');
    console.log('  Admin / HR : http://localhost:' + PORT + '/admin');
    console.log('  Xodimlar   : http://localhost:' + PORT + '/xodim');
});