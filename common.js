// ===== Umumiy funksiyalar (barcha sahifalar uchun) =====
const STORAGE_KEY = 'it_employees';
const THEME_KEY = 'it_theme';
const ATT_KEY = 'it_attendance';
const SESSION_KEY = 'it_session';
const HISTORY_KEY = 'it_history';
const PROJECTS_KEY = 'it_projects';
const LEAVE_KEY = 'it_leaves';
const PAYROLL_KEY = 'it_payroll';
const GIFT_KEY = 'it_gifts';                            // tug'ilgan kun bonuslari
const EMP_PASS_KEY = 'it_emp_pass';                     // serversiz rejimda shifrlangan xodim parollari
const EMP_PAGES = ['xodim.html', 'xodim-login.html'];   // xodim sahifalari

// ===== Rollar alohida: admin va xodim bitta brauzerda bir-biriga xalaqit bermaydi =====
const IS_EMP = EMP_PAGES.includes(currentPage());       // shu sahifa xodimnikimi?
const LOCAL_ONLY = ['it_session', 'it_theme', 'it_token', 'it_emp_lock', 'it_emp_pass'];
const ROLE_KEYS = ['it_session', 'it_token', 'it_emp_lock'];   // har bir rol uchun alohida saqlanadi
const _ls = { get: Storage.prototype.getItem, set: Storage.prototype.setItem, del: Storage.prototype.removeItem };

// Xodim sahifalarida kalitlar 'emp_' bilan boshlanadi (admin kalitlari o'zgarmaydi)
function _nk(k) {
    if (!IS_EMP || typeof k !== 'string' || !k.startsWith('it_')) return k;
    if (ROLE_KEYS.includes(k)) return 'emp_' + k;
    if (k === 'it_theme' || k === 'it_emp_pass') return k;     // umumiy
    const t = _ls.get.call(localStorage, 'emp_it_token');       // ma'lumot: server rejimida alohida, serversiz rejimda umumiy
    return t && t !== 'local' ? 'emp_' + k : k;
}
const _rawGet = k => _ls.get.call(localStorage, _nk(k));
const _rawSet = (k, v) => _ls.set.call(localStorage, _nk(k), v);
const _rawDel = k => _ls.del.call(localStorage, _nk(k));
const _online = () => { const t = _rawGet('it_token'); return !!t && t !== 'local'; };   // 'local' = serversiz rejim
const _srv = r => !!(r && r.json && typeof r.json === 'object');   // Node serveri doim JSON qaytaradi; Live Server va hosting HTML yoki xato qaytaradi

// Joriy rolning mantiqiy kalitlari ro'yxati
function _lkeys() {
    return Object.keys(localStorage)
        .map(k => IS_EMP ? (k.startsWith('emp_it_') ? k.slice(4) : null) : (k.startsWith('it_') ? k : null))
        .filter(Boolean);
}

function _xhr(method, url, body) {
    try {
        const x = new XMLHttpRequest();
        x.open(method, url, false);
        x.setRequestHeader('Content-Type', 'application/json');
        const t = _rawGet('it_token');
        if (t && t !== 'local') x.setRequestHeader('Authorization', 'Bearer ' + t);
        x.send(body ? JSON.stringify(body) : null);
        let json = null; try { json = JSON.parse(x.responseText); } catch (e) {}
        return { status: x.status, json };
    } catch (e) { return { status: 0, json: null }; }
}
function _authLost() {
    _rawDel('it_token');
    _rawDel('it_session');
    location.replace(IS_EMP ? 'xodim-login.html' : 'login.html');
}
function _pull() {
    if (!_online()) return;
    const r = _xhr('GET', '/api/state');
    if (r.status === 401) return _authLost();
    if (r.status !== 200 || !r.json) return;
    const s = r.json.state || {}, mine = k => k.startsWith('it_') && !LOCAL_ONLY.includes(k);
    if (r.json.role !== 'employee' && !Object.keys(s).length) {   // server bo'sh: brauzerdagi ma'lumotni serverga ko'taramiz
        _lkeys().filter(mine).forEach(k => _xhr('PUT', '/api/kv', { key: k, value: _rawGet(k) }));
        return;
    }
    _lkeys().filter(mine).forEach(k => { if (!(k in s)) _rawDel(k); });
    Object.entries(s).forEach(([k, v]) => _rawSet(k, v));
}

Storage.prototype.getItem = function (k) {
    return _ls.get.call(this, this === localStorage ? _nk(k) : k);
};
Storage.prototype.setItem = function (k, v) {
    const own = this === localStorage, rk = own ? _nk(k) : k;
    _ls.set.call(this, rk, v);
    if (own && String(k).startsWith('it_') && !LOCAL_ONLY.includes(k) && _online()) {
        const r = _xhr('PUT', '/api/kv', { key: k, value: String(v) });
        if (r.status === 401) _authLost();
        else if (r.json && 'value' in r.json) {              // xodim uchun serverdagi (filtrlangan) qiymat
            if (r.json.value === null) _ls.del.call(this, rk); else _ls.set.call(this, rk, r.json.value);
        }
    }
};
Storage.prototype.removeItem = function (k) {
    const own = this === localStorage;
    _ls.del.call(this, own ? _nk(k) : k);
    if (own && String(k).startsWith('it_') && !LOCAL_ONLY.includes(k) && _online())
        _xhr('DELETE', '/api/kv?key=' + encodeURIComponent(k));
};
_pull();   // har sahifa ochilganda serverdan yangi ma'lumot olinadi

// Sozlamalar sahifasidan o'zgaradigan qiymatlar
const _SET = JSON.parse(localStorage.getItem('it_settings') || '{}');
const TAX_RATE = (_SET.tax ?? 12) / 100;      // Daromad solig'i
const ANNUAL_LEAVE_DAYS = _SET.leave ?? 24;   // Yillik ta'til limiti (kun)
const TRIAL_MONTHS = _SET.trialMonths ?? 3;   // Sinov muddati (oy)
const TRIAL_PAY = (_SET.trialPay ?? 80) / 100; // Sinov davridagi maosh ulushi

// --- Menyu ---
const PAGES = [
    ['dashboard.html', '🏠 Bosh sahifa'],
    ['index.html', '👥 Xodimlar'],
    ['qoshish.html', "➕ Qo'shish"],
    ['davomat.html', '📅 Davomat'],
    ['loyihalar.html', '💼 Loyihalar'],
    ['tatil.html', "🏖️ Ta'til"],
    ['kalendar.html', '📆 Kalendar'],
    ['kabinet.html', '🧑‍💼 Kabinet'],
    ['maosh.html', '💰 Maosh'],
    ['analitika.html', '📊 Analitika'],
    ['tarix.html', '🕓 Tarix'],
    ['sozlamalar.html', '⚙️ Sozlamalar']
];

const defaultEmployees = [
    { id: 'XOD-101', name: 'Aziz Rahimov', dept: 'Server Dasturlash', pos: 'Katta Node.js Dasturchi', project: 'Moliya Tizimi', salary: 40000000, format: 'Offisda', status: 'Faol', email: 'aziz@it.uz', phone: '+998 90 111 22 33', birthdate: '1995-12-03', hired: '2021-03-15' },
    { id: 'XOD-102', name: 'Malika Karimova', dept: 'Dizayn', pos: 'Bosh Dizayner', project: "Onlayn Do'kon Veb-sayti", salary: 30000000, format: 'Offisda', status: 'Faol', email: 'malika@it.uz', phone: '+998 90 222 33 44', birthdate: '1997-05-21', hired: '2022-01-10' },
    { id: 'XOD-103', name: 'Jasur Umarov', dept: 'Foydalanuvchi Interfeysi', pos: "O'rta React Dasturchi", project: 'Boshqaruv Tizimi (CRM)', salary: 22000000, format: 'Masofaviy', status: 'Faol', email: 'jasur@it.uz', phone: '+998 90 333 44 55', birthdate: '1999-12-07', hired: '2023-06-01' },
    { id: 'XOD-104', name: 'Sardor Salimov', dept: 'Mobil Dasturlash', pos: 'Katta Flutter Dasturchi', project: 'Bank Mobil Ilovasi', salary: 38000000, format: 'Offisda', status: 'Faol', email: 'sardor@it.uz', phone: '+998 90 444 55 66', birthdate: '1994-08-11', hired: '2020-09-01' },
    { id: 'XOD-105', name: 'Elena Smirnova', dept: 'Sifat va Sinov', pos: "Sifat Nazorati Boshlig'i", project: 'Moliya Tizimi', salary: 27000000, format: 'Offisda', status: "Ta'tilda", email: 'elena@it.uz', phone: '+998 90 555 66 77', birthdate: '1993-02-14', hired: '2019-11-20' },
    { id: 'XOD-106', name: 'Diyorbek Alimov', dept: 'Server Dasturlash', pos: 'DevOps Muhandisi', project: 'Bulutli Infratuzilma', salary: 35000000, format: 'Masofaviy', status: 'Faol', email: 'diyor@it.uz', phone: '+998 90 666 77 88', birthdate: '1996-10-30', hired: '2021-07-05' },
    { id: 'XOD-107', name: 'Madina Ismoilova', dept: 'Loyiha Boshqaruvi', pos: 'IT Loyiha Menejeri', project: 'Barcha Loyihalar', salary: 25000000, format: 'Offisda', status: 'Faol', email: 'madina@it.uz', phone: '+998 90 777 88 99', birthdate: '1992-04-02', hired: '2018-02-12' },
    { id: 'XOD-108', name: 'Bekzod Rustamov', dept: 'Server Dasturlash', pos: "Sun'iy Intelekt Muhandisi", project: 'Aqlli Muloqot Tizimi', salary: 34000000, format: 'Masofaviy', status: 'Faol', email: 'bekzod@it.uz', phone: '+998 90 888 99 00', birthdate: '1998-12-15', hired: '2023-01-16' },
    { id: 'XOD-109', name: 'Javohir Qodirov', dept: 'Server Dasturlash', pos: "O'rta Python Dasturchi", project: 'Tahlil Portali', salary: 24000000, format: 'Offisda', status: 'Faol', email: 'javohir@it.uz', phone: '+998 90 999 00 11', birthdate: '2000-06-25', hired: '2024-02-01' },
    { id: 'XOD-110', name: 'Nilufar Toirova', dept: 'Dizayn', pos: 'UX Tahlilchi va Dizayner', project: 'Bank Mobil Ilovasi', salary: 20000000, format: 'Gibrid', status: 'Faol', email: 'nilufar@it.uz', phone: '+998 91 111 22 33', birthdate: '2001-01-19', hired: '2024-05-13' },
    { id: 'XOD-111', name: 'Otabek Hasanov', dept: 'Foydalanuvchi Interfeysi', pos: 'Katta Vue.js Dasturchi', project: "Onlayn Do'kon Veb-sayti", salary: 32000000, format: 'Offisda', status: 'Faol', email: 'otabek@it.uz', phone: '+998 91 222 33 44', birthdate: '1995-03-08', hired: '2020-04-20' },
    { id: 'XOD-112', name: 'Kamola Ahmedova', dept: 'Sifat va Sinov', pos: 'Avtomatlashtirilgan Sinovchi', project: 'Boshqaruv Tizimi (CRM)', salary: 18000000, format: 'Masofaviy', status: 'Faol', email: 'kamola@it.uz', phone: '+998 91 333 44 55', birthdate: '2001-09-09', hired: '2024-09-02' },
    { id: 'XOD-113', name: 'Shohruh Mahmudov', dept: 'Server Dasturlash', pos: 'Axborot Xavfsizligi Mutaxassisi', project: 'Moliya Tizimi', salary: 36000000, format: 'Offisda', status: 'Faol', email: 'shohruh@it.uz', phone: '+998 91 444 55 66', birthdate: '1994-11-27', hired: '2019-08-19' },
    { id: 'XOD-114', name: 'Zuhra Ergasheva', dept: 'Loyiha Boshqaruvi', pos: 'Biznes Tahlilchi', project: 'Tahlil Portali', salary: 21000000, format: 'Gibrid', status: 'Faol', email: 'zuhra@it.uz', phone: '+998 91 555 66 77', birthdate: '1998-07-04', hired: '2023-03-27' },
    { id: 'XOD-115', name: 'Farrux Yunusov', dept: 'Mobil Dasturlash', pos: 'Android Dasturchi (Kotlin)', project: 'Bank Mobil Ilovasi', salary: 28000000, format: 'Masofaviy', status: 'Faol', email: 'farrux@it.uz', phone: '+998 91 666 77 88', birthdate: '1997-12-24', hired: '2022-10-10' }
];

const DEPARTMENTS = ['Server Dasturlash', 'Foydalanuvchi Interfeysi', 'Mobil Dasturlash', 'Dizayn', 'Sifat va Sinov', 'Loyiha Boshqaruvi'];

const defaultProjects = [
    { name: 'Moliya Tizimi', client: 'Sharq Bank', deadline: '2027-03-31', progress: 65, status: 'Jarayonda', budget: 450000000, desc: 'Bank ichki moliyaviy hisobot tizimi' },
    { name: "Onlayn Do'kon Veb-sayti", client: 'Savdo Market', deadline: '2027-01-15', progress: 80, status: 'Jarayonda', budget: 180000000, desc: "Internet-do'kon va to'lov tizimi" },
    { name: 'Boshqaruv Tizimi (CRM)', client: 'Ichki loyiha', deadline: '2027-02-28', progress: 45, status: 'Jarayonda', budget: 120000000, desc: 'Mijozlar bilan ishlash tizimi' },
    { name: 'Bank Mobil Ilovasi', client: 'Sharq Bank', deadline: '2027-05-01', progress: 30, status: 'Jarayonda', budget: 520000000, desc: 'iOS va Android uchun mobil bank' },
    { name: 'Bulutli Infratuzilma', client: 'Ichki loyiha', deadline: '2026-12-20', progress: 90, status: 'Jarayonda', budget: 90000000, desc: "Serverlarni bulutga ko'chirish" },
    { name: 'Aqlli Muloqot Tizimi', client: 'Mega Telecom', deadline: '2027-04-10', progress: 20, status: 'Rejalashtirilgan', budget: 300000000, desc: "Sun'iy intellektli chat-bot" },
    { name: 'Tahlil Portali', client: 'Statistika markazi', deadline: '2026-11-30', progress: 85, status: 'Jarayonda', budget: 150000000, desc: "Statistik ma'lumotlar portali" }
];

const defaultLeaves = [
    { id: 1, empId: 'XOD-105', type: 'Yillik', from: dateOffset(-3), to: dateOffset(10), note: "Yillik mehnat ta'tili" },
    { id: 2, empId: 'XOD-102', type: 'Yillik', from: '2026-07-01', to: '2026-07-14', note: 'Yozgi dam olish' },
    { id: 3, empId: 'XOD-109', type: 'Kasallik', from: '2026-10-05', to: '2026-10-09', note: 'Kasallik varaqasi' },
    { id: 4, empId: 'XOD-104', type: 'Yillik', from: dateOffset(14), to: dateOffset(20), note: 'Rejalashtirilgan' }
];

// --- localStorage yordamchilari ---
function getJSON(key, def) {
    try { const v = JSON.parse(localStorage.getItem(key)); return v ?? def; } catch (e) { return def; }
}
function setJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); }
    catch (e) { alert("Xotira to'ldi! Ba'zi rasmlarni o'chiring."); }
}

// --- Xodimlar ---
function getEmployees() {
    const d = getJSON(STORAGE_KEY, null);
    return Array.isArray(d) ? d : defaultEmployees.map(e => ({ ...e }));
}
function saveEmployees(list) { setJSON(STORAGE_KEY, list); }
function nextEmployeeId(list) {
    const max = list.reduce((m, e) => Math.max(m, parseInt(String(e.id).replace(/\D/g, '')) || 0), 100);
    return 'XOD-' + (max + 1);
}

// --- Loyihalar ---
function getProjects() {
    const d = getJSON(PROJECTS_KEY, null);
    return Array.isArray(d) ? d : defaultProjects.map(p => ({ ...p }));
}
function saveProjects(list) { setJSON(PROJECTS_KEY, list); }

// --- Ta'tillar ---
function getLeaves() {
    const d = getJSON(LEAVE_KEY, null);
    return Array.isArray(d) ? d : defaultLeaves.map(l => ({ ...l }));
}
function saveLeaves(list) { setJSON(LEAVE_KEY, list); }
function leaveState(l) {
    const t = todayStr();
    return t < l.from ? 'Rejalashtirilgan' : t > l.to ? 'Tugagan' : 'Davom etmoqda';
}
function usedAnnualLeave(empId, year = new Date().getFullYear()) {
    return getLeaves().filter(l => l.empId === empId && l.type === 'Yillik' && l.from.startsWith(String(year)))
        .reduce((s, l) => s + daysBetween(l.from, l.to), 0);
}
function syncLeaveStatuses() {
    const list = getEmployees();
    const leaves = getLeaves();
    let changed = false;
    list.forEach(e => {
        const onLeave = leaves.some(l => l.empId === e.id && leaveState(l) === 'Davom etmoqda');
        if (onLeave && e.status !== "Ta'tilda" && e.status !== 'Ishdan ketgan') { e.prevStatus = e.status; e.status = "Ta'tilda"; changed = true; }
        else if (!onLeave && e.status === "Ta'tilda") {
            e.status = e.prevStatus === 'Sinov muddatida' ? 'Sinov muddatida' : 'Faol';
            delete e.prevStatus; changed = true;
        }
    });
    if (changed) saveEmployees(list);
}

// --- Tug'ilgan kun bonusi ---
function giftFor(empId, month) {
    return ((getJSON(GIFT_KEY, {})[empId]) || [])
        .filter(g => String(g.date).slice(0, 7) === month)
        .reduce((s, g) => s + (Number(g.amount) || 0), 0);
}

// --- Sinov muddati ---
function defaultTrialEnd(hired) {
    const d = hired ? new Date(hired) : new Date();
    d.setMonth(d.getMonth() + TRIAL_MONTHS);
    return toDateStr(d);
}
function isOnTrial(e) {
    return e.status === 'Sinov muddatida' || (e.status === "Ta'tilda" && e.prevStatus === 'Sinov muddatida');
}
function onTrialAt(e, dateStr) {
    if (e.confirmedAt) return dateStr < e.confirmedAt;
    return isOnTrial(e);
}
function trialDaysLeft(e) {
    return e.trialEnd ? Math.round((new Date(e.trialEnd) - new Date(todayStr())) / 86400000) : null;
}
function trialEndingList(list, days = 7) {
    return list.filter(e => isOnTrial(e) && e.trialEnd)
        .map(e => ({ ...e, trialLeft: trialDaysLeft(e) }))
        .filter(e => e.trialLeft <= days)
        .sort((a, b) => a.trialLeft - b.trialLeft);
}
function trialLeftText(n) {
    return n < 0 ? `${-n} kun o'tib ketdi` : n === 0 ? 'Bugun tugaydi' : `${n} kun qoldi`;
}
function confirmEmployee(id) {
    const list = getEmployees();
    const e = list.find(x => x.id === id);
    if (!e) return null;
    e.status = 'Faol';
    e.confirmedAt = todayStr();
    delete e.prevStatus;
    saveEmployees(list);
    logHistory('Ishga qabul qilindi', `${e.name} (${e.id}) sinov muddatidan o'tdi va doimiy ishga o'tkazildi`);
    return e;
}

// --- Kirish / chiqish ---
function currentUser() { return getJSON(SESSION_KEY, null); }
function isAdmin() { const u = currentUser(); return !u || u.role === 'admin'; }

// Server ishlamaganda (fayl ochilgan, Live Server) admin shu brauzerda ishlashi uchun
const LOCAL_USERS = [
    { login: 'admin', password: 'admin123', role: 'admin', name: 'Administrator' },
    { login: 'hr', password: 'hr123', role: 'hr', name: 'HR menejer' }
];

// Admin / HR kirishi (login.html): avval server tekshiradi, server yo'q bo'lsa brauzer ichida
function login(l, p) {
    const r = _xhr('POST', '/api/login', { login: l, password: p });
    if (_srv(r)) {                                                       // server bor
        if (r.status === 200 && r.json.token && ['admin', 'hr'].includes(r.json.session.role)) {
            _rawSet('it_token', r.json.token);
            setJSON(SESSION_KEY, { ...r.json.session, time: new Date().toISOString() });
            _pull();
            logHistory('Kirish', r.json.session.name + ' tizimga kirdi');
            return true;
        }
        return false;
    }
    const u = LOCAL_USERS.find(x => x.login === l && x.password === p); // server yo'q → mahalliy rejim
    if (!u) return false;
    _rawSet('it_token', 'local');
    setJSON(SESSION_KEY, { login: u.login, role: u.role, name: u.name, time: new Date().toISOString() });
    logHistory('Kirish', u.name + ' tizimga kirdi (mahalliy rejim)');
    return true;
}

// --- Xodim parollari (serversiz rejim uchun shifrlash) ---
async function hashPass(p) {
    const s = 'it-hr:' + p;
    try {
        const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
        return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
    } catch (e) {
        let h = 5381;
        for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
        return 'f' + (h >>> 0).toString(16);
    }
}

// Xodim kirishi (xodim-login.html): avval server, server yo'q bo'lsa shu brauzerdagi parol bilan
async function empLogin(id, pass) {
    let j = null, ok = false;
    try {
        const r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ login: id, password: pass }) });
        ok = r.ok; j = await r.json().catch(() => null);
    } catch (e) { j = null; }

    if (j && typeof j === 'object') {                                    // server bor
        if (!ok || !j.token || j.session.role !== 'employee') return false;
        _rawSet('it_token', j.token);
        setJSON(SESSION_KEY, { ...j.session, time: new Date().toISOString() });
        _pull();
        logHistory('Kirish', j.session.name + ' xodim kabinetiga kirdi');
        return true;
    }

    // Server yo'q → shu brauzerda saqlangan parol bilan
    const S = getJSON('it_settings', {});
    const e = getEmployees().find(x => x.id.toLowerCase() === String(id).trim().toLowerCase());
    if (!e || e.status === 'Ishdan ketgan') return false;
    const rec = getJSON(EMP_PASS_KEY, {})[e.id];
    let good, must = true;
    if (rec) { good = rec.h === await hashPass(pass); must = !!rec.must; }
    else good = pass === (S.empPass || 'xodim123');                      // birinchi kirish: boshlang'ich parol
    if (!good) return false;
    _rawSet('it_token', 'local');
    setJSON(SESSION_KEY, { login: e.id, role: 'employee', name: e.name, empId: e.id, must, time: new Date().toISOString() });
    logHistory('Kirish', e.name + ' xodim kabinetiga kirdi (mahalliy rejim)');
    return true;
}

// Chiqish: faqat o'z roli sessiyasini yopadi (admin chiqsa xodimga, xodim chiqsa adminga tegmaydi)
function logout() {
    const u = currentUser();
    if (u) logHistory('Chiqish', (u.name || u.login) + ' tizimdan chiqdi');
    _rawDel('it_session');
    _rawDel('it_token');
    if (IS_EMP) Object.keys(localStorage).filter(k => k.startsWith('emp_')).forEach(k => _ls.del.call(localStorage, k));  // xodim ma'lumoti qurilmada qolmasin
    location.href = IS_EMP ? 'xodim-login.html' : 'login.html';
}
function requireAdmin() { return true; }
function currentPage() { return location.pathname.split('/').pop() || 'index.html'; }

// --- Sahifaga kirish huquqi (har bir rol o'z sessiyasi bilan) ---
{
    const p = currentPage();
    let u = currentUser();
    if (u && !_rawGet('it_token')) { _rawDel('it_session'); u = null; }                       // token yo'q = kirmagan
    if (u && (u.role === 'employee') !== IS_EMP) { _rawDel('it_session'); _rawDel('it_token'); u = null; }   // noto'g'ri rol sessiyasi
    if (!u && !['login.html', 'xodim-login.html'].includes(p))
        location.replace(IS_EMP ? 'xodim-login.html' : 'login.html');
}

// Ma'lumot bo'sh bo'lsa, admin birinchi kirganda boshlang'ich ma'lumotlar yoziladi
{
    const u = currentUser();
    if (u && u.role !== 'employee' && _rawGet('it_token')) {
        if (localStorage.getItem(STORAGE_KEY) === null) saveEmployees(getEmployees());
        if (localStorage.getItem(PROJECTS_KEY) === null) saveProjects(getProjects());
        if (localStorage.getItem(LEAVE_KEY) === null) saveLeaves(getLeaves());
    }
}

// --- O'zgarishlar tarixi ---
function logHistory(action, details) {
    const h = getJSON(HISTORY_KEY, []);
    h.unshift({ time: new Date().toISOString(), user: (currentUser() || {}).name || 'Tizim', action, details: details || '' });
    setJSON(HISTORY_KEY, h.slice(0, 500));
}

// --- Formatlash ---
function formatMoney(n) { return (Number(n) || 0).toLocaleString('ru-RU') + " so'm"; }
function escapeHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function initials(name) {
    return String(name || '?').split(' ').filter(Boolean).map(n => n[0]).slice(0, 2).join('').toUpperCase();
}
function avatarHtml(emp, size = 32) {
    if (emp.photo && String(emp.photo).startsWith('data:image/')) {
        return `<img src="${escapeHtml(emp.photo)}" alt="" style="width:${size}px;height:${size}px;border-radius:50%;object-fit:cover;vertical-align:middle;flex-shrink:0">`;
    }
    return `<span class="mini-avatar" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.4)}px">${escapeHtml(initials(emp.name))}</span>`;
}

// --- Rasmni kichraytirish ---
function resizeImage(file, max = 160) {
    return new Promise((resolve, reject) => {
        if (!file || !file.type.startsWith('image/')) return reject(new Error('Rasm emas'));
        const reader = new FileReader();
        reader.onload = () => {
            const img = new Image();
            img.onload = () => {
                const s = Math.min(1, max / Math.max(img.width, img.height));
                const c = document.createElement('canvas');
                c.width = Math.round(img.width * s);
                c.height = Math.round(img.height * s);
                c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                resolve(c.toDataURL('image/jpeg', 0.8));
            };
            img.onerror = reject;
            img.src = reader.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// --- Fayl yuklab olish ---
function downloadFile(content, name, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content], { type }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function downloadCSV(name, head, rows) {
    const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    downloadFile('\uFEFF' + [head.map(esc).join(';'), ...rows.map(r => r.map(esc).join(';'))].join('\n'), name, 'text/csv;charset=utf-8');
}

// --- Rejim ---
function applySavedTheme() {
    if (localStorage.getItem(THEME_KEY) === 'light') document.body.classList.add('light-theme');
}
function toggleTheme() {
    document.body.classList.toggle('light-theme');
    localStorage.setItem(THEME_KEY, document.body.classList.contains('light-theme') ? 'light' : 'dark');
    if (typeof window.onThemeChange === 'function') window.onThemeChange();
}

// --- Toast ---
function showToast(message, type = 'success') {
    let box = document.getElementById('toastBox');
    if (!box) {
        box = document.createElement('div');
        box.id = 'toastBox';
        box.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:6000;display:flex;flex-direction:column;gap:8px;';
        document.body.appendChild(box);
    }
    const colors = { success: '#10b981', error: '#ef4444', info: '#3b82f6', warning: '#f59e0b' };
    const t = document.createElement('div');
    t.textContent = message;
    t.style.cssText = `background:${colors[type] || colors.info};color:#fff;padding:12px 18px;border-radius:10px;font-size:13px;font-weight:600;box-shadow:0 8px 20px rgba(0,0,0,.25);opacity:0;transform:translateY(10px);transition:all .3s;`;
    box.appendChild(t);
    requestAnimationFrame(() => { t.style.opacity = '1'; t.style.transform = 'translateY(0)'; });
    setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }, 2800);
}

// --- Sanalar ---
function toDateStr(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function todayStr() { return toDateStr(new Date()); }
function dateOffset(days) { const d = new Date(); d.setDate(d.getDate() + days); return toDateStr(d); }
function daysBetween(a, b) { return Math.round((new Date(b) - new Date(a)) / 86400000) + 1; }
function workDaysInMonth(ym) {
    const [y, m] = ym.split('-').map(Number);
    let c = 0;
    for (let d = 1; d <= new Date(y, m, 0).getDate(); d++) {
        const w = new Date(y, m - 1, d).getDay();
        if (w !== 0 && w !== 6) c++;
    }
    return c;
}
function isBirthdayToday(b) { return !!b && b.slice(5) === todayStr().slice(5); }
function upcomingBirthdays(list, days = 7) {
    const now = new Date(); now.setHours(0, 0, 0, 0);
    return list.filter(e => e.birthdate).map(e => {
        const [, m, d] = e.birthdate.split('-').map(Number);
        let next = new Date(now.getFullYear(), m - 1, d);
        if (next < now) next = new Date(now.getFullYear() + 1, m - 1, d);
        return { ...e, daysLeft: Math.round((next - now) / 86400000) };
    }).filter(e => e.daysLeft <= days).sort((a, b) => a.daysLeft - b.daysLeft);
}

// --- Umumiy uslublar, menyu va chiqish tugmasi ---
function injectCommonStyles() {
    if (document.getElementById('commonInjectedStyle')) return;
    const s = document.createElement('style');
    s.id = 'commonInjectedStyle';
    s.textContent = `
        nav li { min-width: 105px !important; }
        nav a { font-size: 13px !important; padding: 10px 8px !important; white-space: nowrap; }
        .user-box { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .logout-btn { background: rgba(239,68,68,.9); border: none; color: #fff; padding: 9px 14px; border-radius: 10px; cursor: pointer; font-weight: 600; font-size: 13px; white-space: nowrap; }
        .logout-btn:hover { background: #dc2626; }
        .mini-avatar { display: inline-flex; align-items: center; justify-content: center; border-radius: 50%; background: linear-gradient(135deg,#2563eb,#1d4ed8); color: #fff; font-weight: 700; vertical-align: middle; flex-shrink: 0; }
        @media (max-width: 700px) {
            body { padding: 12px 10px !important; }
            header { flex-direction: column; align-items: flex-start !important; padding: 16px !important; }
            header h1 { font-size: 18px !important; }
            section { padding: 16px !important; }
            nav li { min-width: 45% !important; }
        }
        @media print { nav, .user-box, .no-print { display: none !important; } }
    `;
    document.head.appendChild(s);
}

function renderNav() {
    const nav = document.getElementById('mainNav');
    if (!nav) return;
    const p = currentPage();
    const list = PAGES.filter(x => !(x[0] === 'sozlamalar.html' && !isAdmin()));
    nav.innerHTML = '<ul>' + list
        .map(([f, t]) => `<li><a href="${f}" class="${f === p ? 'active' : ''}">${t}</a></li>`).join('') + '</ul>';
}

function renderUserBox() {
    const h = document.querySelector('header');
    if (!h || h.querySelector('.user-box')) return;
    const themeBtn = h.querySelector('.theme-toggle-btn');
    const box = document.createElement('div');
    box.className = 'user-box';
    if (themeBtn) box.appendChild(themeBtn);

    const out = document.createElement('button');
    out.className = 'logout-btn';
    out.textContent = '🚪 Chiqish';
    out.onclick = logout;
    box.appendChild(out);

    h.appendChild(box);
}

document.addEventListener('DOMContentLoaded', () => {
    applySavedTheme();
    if (['login.html', ...EMP_PAGES].includes(currentPage())) return;
    injectCommonStyles();
    renderNav();
    renderUserBox();
});

// --- Kompaniya nomi (Sozlamalar sahifasidan) hamma sahifada almashadi ---
document.addEventListener('DOMContentLoaded', () => {
    const c = _SET.company;
    if (!c || c === 'IT-Texnologiyalar') return;
    document.title = document.title.replace('IT-Texnologiyalar', c);
    document.querySelectorAll('header h1, .login-card h1').forEach(h => {
        h.textContent = h.textContent.replace('IT-Texnologiyalar', c);
    });
});

// ===== PWA va Mobil Jadval Moslashuvi =====
(function initPWAAndMobile() {
    if (!document.querySelector('link[rel="manifest"]')) {
        const link = document.createElement('link');
        link.rel = 'manifest';
        link.href = 'manifest.json';
        document.head.appendChild(link);
    }
    const themeMeta = document.createElement('meta');
    themeMeta.name = 'theme-color';
    themeMeta.content = '#1e40af';
    document.head.appendChild(themeMeta);

    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    let deferredPrompt = null;
    window.addEventListener('beforeinstallprompt', e => {
        e.preventDefault();
        deferredPrompt = e;
        const userBox = document.querySelector('.user-box');
        if (userBox && !document.getElementById('pwaInstallBtn')) {
            const btn = document.createElement('button');
            btn.id = 'pwaInstallBtn';
            btn.className = 'theme-toggle-btn';
            btn.style.background = '#10b981';
            btn.style.borderColor = '#10b981';
            btn.textContent = "📲 O'rnatish";
            btn.onclick = async () => {
                if (!deferredPrompt) return;
                deferredPrompt.prompt();
                const { outcome } = await deferredPrompt.userChoice;
                if (outcome === 'accepted') btn.remove();
                deferredPrompt = null;
            };
            userBox.prepend(btn);
        }
    });

    if (!document.getElementById('mobileTableStyle')) {
        const mobileStyle = document.createElement('style');
        mobileStyle.id = 'mobileTableStyle';
        mobileStyle.textContent = `
            @media (max-width: 768px) {
                .table-responsive { position: relative; -webkit-overflow-scrolling: touch; border-radius: 10px; border: 1px solid var(--border-color); }
                .table-responsive table { min-width: 680px; }
                .table-responsive th, .table-responsive td { padding: 9px 10px !important; font-size: 12px !important; white-space: nowrap; }
                .table-responsive th:first-child, .table-responsive td:first-child { position: sticky; left: 0; z-index: 2; background: var(--bg-card); box-shadow: 2px 0 6px rgba(0,0,0,0.15); }
                .table-responsive th:first-child { background: var(--bg-inner); z-index: 3; }
            }
        `;
        document.head.appendChild(mobileStyle);
    }
})();

// ===== Qo'shimcha skriptlar (faqat admin/HR sahifalarida; xodimda qidiruv hamma ismni ko'rsatib qo'yadi) =====
if (!EMP_PAGES.includes(currentPage())) {
    ['ui.js', 'extra.js'].forEach(src => {
        const s = document.createElement('script');
        s.src = src;
        document.body.appendChild(s);
    });
}