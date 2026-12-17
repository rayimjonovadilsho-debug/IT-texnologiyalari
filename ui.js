// ===== ui.js — yon menyu, ikonkalar, Ctrl+K qidiruv, bildirishnomalar, animatsiya =====
(function () {
    const P = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
    const ICONS = {
        'dashboard.html': P('<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>'),
        'index.html': P('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.4c2 .7 3.5 2.6 3.5 5.6"/>'),
        'qoshish.html': P('<circle cx="10" cy="8" r="3.5"/><path d="M3 20c0-3.6 3-6 7-6M18 14v6M15 17h6"/>'),
        'davomat.html': P('<rect x="3" y="4" width="18" height="17" rx="2.5"/><path d="M3 9h18M8 2.5V6M16 2.5V6M8.5 15l2.5 2.5 4.5-5"/>'),
        'loyihalar.html': P('<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>'),
        'tatil.html': P('<path d="M12 3a9 9 0 0 1 9 9H3a9 9 0 0 1 9-9zM12 12v8a2 2 0 0 0 4 0"/>'),
        'maosh.html': P('<rect x="2.5" y="6" width="19" height="13" rx="2.5"/><path d="M16 12.5h2.5M2.5 10h19M6 6l9-3 1 3"/>'),
        'analitika.html': P('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
        'tarix.html': P('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>')
    };
    const BELL = P('<path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9zM10 20a2 2 0 0 0 4 0"/>');
    const SEARCH = P('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>');

    const css = `
    @keyframes uiUp { from { opacity:0; transform: translateY(12px) } to { opacity:1; transform:none } }
    section, .stat-card, .chart-card, .p-card, .dash-card { animation: uiUp .5s ease both; }
    .stat-card:nth-child(2){animation-delay:.05s}.stat-card:nth-child(3){animation-delay:.1s}.stat-card:nth-child(4){animation-delay:.15s}.stat-card:nth-child(5){animation-delay:.2s}
    .stat-card, .p-card { transition: transform .2s, box-shadow .2s, border-color .2s !important; }
    .stat-card:hover, .p-card:hover { transform: translateY(-3px); box-shadow: 0 12px 28px rgba(0,0,0,.25); }
    .btn:active, button:active { transform: scale(.97); }
    ::-webkit-scrollbar { height: 8px; width: 8px } ::-webkit-scrollbar-thumb { background: var(--border-color); border-radius: 8px }

    @media (min-width: 901px) {
        body { padding-left: 262px !important; }
        nav#mainNav { position: fixed; left: 14px; top: 14px; bottom: 14px; width: 230px; margin: 0 !important; padding: 18px 12px !important; border-radius: 18px !important; overflow-y: auto; z-index: 50; display: flex; flex-direction: column; }
        nav#mainNav::before { content: "IT-HR"; font-weight: 800; font-size: 20px; letter-spacing: -.5px; padding: 4px 12px 18px; background: linear-gradient(135deg,#60a5fa,#3b82f6); -webkit-background-clip: text; background-clip: text; color: transparent; }
        nav#mainNav ul { flex-direction: column !important; flex-wrap: nowrap !important; gap: 4px !important; }
        nav#mainNav li { flex: none !important; min-width: 0 !important; text-align: left !important; }
        nav#mainNav a { display: flex !important; align-items: center; gap: 12px; padding: 11px 14px !important; }
    }
    @media (max-width: 900px) {
        body { padding-bottom: 86px !important; }
        nav#mainNav { position: fixed; left: 0; right: 0; bottom: 0; top: auto; margin: 0 !important; border-radius: 18px 18px 0 0 !important; padding: 6px !important; z-index: 50; box-shadow: 0 -8px 24px rgba(0,0,0,.35); }
        nav#mainNav ul { flex-wrap: nowrap !important; overflow-x: auto; gap: 2px !important; }
        nav#mainNav li { flex: 0 0 auto !important; min-width: 68px !important; }
        nav#mainNav a { display: flex !important; flex-direction: column; align-items: center; gap: 3px; padding: 7px 8px !important; font-size: 10.5px !important; }
        nav#mainNav a svg { width: 21px; height: 21px; }
        input, select, textarea { font-size: 16px !important; }
    }
    .ui-ico-btn { position: relative; background: rgba(255,255,255,.15); border: 1px solid rgba(255,255,255,.25); color: #fff; width: 40px; height: 38px; border-radius: 10px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
    .ui-ico-btn:hover { background: rgba(255,255,255,.28); }
    .ui-dot { position: absolute; top: -5px; right: -5px; background: #ef4444; color: #fff; font-size: 10px; font-weight: 700; min-width: 17px; height: 17px; border-radius: 9px; display: flex; align-items: center; justify-content: center; }
    .ui-panel { position: fixed; top: 76px; right: 24px; width: 340px; max-width: calc(100vw - 24px); max-height: 70vh; overflow-y: auto; background: var(--bg-card); color: var(--text-color); border: 1px solid var(--border-color); border-radius: 14px; box-shadow: 0 20px 50px rgba(0,0,0,.45); z-index: 2000; display: none; }
    .ui-panel.open { display: block; animation: uiUp .2s ease; }
    .ui-panel h4 { padding: 14px 16px; border-bottom: 1px solid var(--border-color); font-size: 14px; }
    .ui-n { padding: 12px 16px; font-size: 13px; border-bottom: 1px solid var(--border-color); display: flex; gap: 10px; }
    .ui-n:last-child { border-bottom: none; } .ui-n small { color: var(--text-sub); display: block; margin-top: 2px; }
    .ui-k { position: fixed; inset: 0; background: rgba(0,0,0,.6); backdrop-filter: blur(5px); z-index: 3000; display: none; align-items: flex-start; justify-content: center; padding-top: 12vh; }
    .ui-k.open { display: flex; }
    .ui-kbox { width: 92%; max-width: 560px; background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 16px; overflow: hidden; box-shadow: 0 30px 70px rgba(0,0,0,.5); }
    .ui-kbox input { width: 100%; padding: 18px 20px; font-size: 16px !important; background: transparent; border: none; border-bottom: 1px solid var(--border-color); color: var(--text-color); outline: none; }
    .ui-kitem { padding: 13px 20px; display: flex; align-items: center; gap: 12px; cursor: pointer; font-size: 14px; color: var(--text-color); }
    .ui-kitem.sel, .ui-kitem:hover { background: var(--accent-blue); color: #fff; }
    .ui-kh { font-size: 11px; color: var(--text-sub); padding: 10px 20px; border-top: 1px solid var(--border-color); }
    .ui-h { display: flex; justify-content: space-between; align-items: center; }
    .ui-click { cursor: pointer; } .ui-click:hover { background: var(--bg-inner); }
    .ui-x { margin-left: auto; background: none; border: none; color: var(--text-sub); cursor: pointer; font-size: 14px; }
    .ui-clear { background: none; border: none; color: var(--accent-blue); cursor: pointer; font-size: 12px; font-weight: 600; }
    `;

    function notifications() {
        // [belgi, sarlavha, tafsilot, id, (ixtiyoriy) o'tiladigan sahifa]
        const out = [], yr = todayStr().slice(0, 4);
        try {
            const emps = getEmployees(), name = id => (emps.find(x => x.id === id) || {}).name || id;
            upcomingBirthdays(emps, 7).forEach(e => out.push([e.daysLeft === 0 ? '🎉' : '🎂', `${e.name}ning tug'ilgan kuni`, e.daysLeft === 0 ? 'Bugun!' : e.daysLeft + ' kundan keyin', `bd:${e.id}:${yr}`]));
            Object.entries(getJSON('it_gifts', {})).forEach(([id, list]) => (list || []).filter(g => g.date >= dateOffset(-7)).forEach(g =>
                out.push(['🎁', `${name(id)}ga tug'ilgan kun bonusi berildi`, `${formatMoney(g.amount)} · maoshga qo'shiladi`, `gf:${id}:${g.date}`])));
            getJSON('it_leave_requests', []).filter(r => r.status === 'Kutilmoqda').forEach(r =>
                out.push(['📨', `${name(r.empId)}: ta'til so'rovi`, `${r.type}: ${r.from} — ${r.to}`, `rq:${r.id}`, 'kabinet.html']));
            getLeaves().filter(l => leaveState(l) === 'Davom etmoqda').forEach(l => {
                const e = emps.find(x => x.id === l.empId);
                if (e) out.push(['🏖️', `${e.name} ta'tilda`, `${l.type}: ${l.from} — ${l.to}`, `lv:${l.id ?? l.empId + l.from}`]);
            });
            getProjects().filter(p => p.status !== 'Yakunlangan').forEach(p => {
                const d = Math.ceil((new Date(p.deadline) - new Date(todayStr())) / 86400000);
                if (d < 0) out.push(['⚠️', `"${p.name}" muddati o'tgan`, -d + ' kun kechikdi', `pj:${p.name}:over`]);
                else if (d <= 14) out.push(['⏳', `"${p.name}" muddati yaqin`, d + ' kun qoldi', `pj:${p.name}:near`]);
            });
        } catch (e) {}
        return out;
    }

    function init() {
        if (typeof currentPage === 'function' && currentPage() === 'login.html') return;
        const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

        // Yon menyu: ikonkalar
        document.querySelectorAll('#mainNav a').forEach(a => {
            const f = a.getAttribute('href');
            a.innerHTML = (ICONS[f] || '') + '<span>' + a.textContent.replace(/^[^\p{L}]+/u, '') + '</span>';
        });

        // Tepada: qidiruv va qo'ng'iroq (bildirishnoma bosilsa yo'qoladi)
        const box = document.querySelector('.user-box');
        if (box) {
            const DIS = 'it_dismissed', dismissed = () => getJSON(DIS, []);
            const visible = () => { const d = dismissed(); return notifications().filter(n => !d.includes(n[3])); };
            const s = document.createElement('button'); s.className = 'ui-ico-btn'; s.title = 'Qidiruv (Ctrl+K)'; s.innerHTML = SEARCH; s.onclick = openK;
            const b = document.createElement('button'); b.className = 'ui-ico-btn'; b.title = 'Bildirishnomalar'; b.innerHTML = BELL + '<span class="ui-dot"></span>';
            box.insertBefore(b, box.firstChild); box.insertBefore(s, box.firstChild);
            const panel = document.createElement('div'); panel.className = 'ui-panel';
            document.body.appendChild(panel);
            const draw = () => {
                const items = visible(), dot = b.querySelector('.ui-dot');
                dot.style.display = items.length ? 'flex' : 'none'; dot.textContent = items.length;
                panel.innerHTML = `<h4 class="ui-h">🔔 Bildirishnomalar${items.some(n => !n[4]) ? '<button class="ui-clear" id="uiClr">Hammasini tozalash</button>' : ''}</h4>` +
                    (items.length ? items.map((n, i) => `<div class="ui-n ui-click" data-i="${i}"><span>${n[0]}</span><div>${escapeHtml(n[1])}<small>${escapeHtml(n[2])}</small></div>${n[4] ? '' : '<button class="ui-x" title="O\'chirish">✕</button>'}</div>`).join('') : '<div class="ui-n">Yangi bildirishnoma yo\'q</div>');
            };
            panel.addEventListener('click', e => {
                e.stopPropagation();
                const items = visible();
                if (e.target.id === 'uiClr') { setJSON(DIS, [...dismissed(), ...items.filter(n => !n[4]).map(n => n[3])]); return draw(); }
                const row = e.target.closest('.ui-click'); if (!row) return;
                const n = items[+row.dataset.i]; if (!n) return;
                if (n[4]) { location.href = n[4]; return; }          // ta'til so'rovi: kabinetga o'tadi
                row.style.transition = 'opacity .2s'; row.style.opacity = '0';
                setTimeout(() => { setJSON(DIS, [...dismissed(), n[3]]); draw(); }, 200);
            });
            b.onclick = e => { e.stopPropagation(); draw(); panel.classList.toggle('open'); };
            document.addEventListener('click', e => { if (!panel.contains(e.target)) panel.classList.remove('open'); });
            draw();
        }

        // Ctrl+K
        const k = document.createElement('div'); k.className = 'ui-k';
        k.innerHTML = '<div class="ui-kbox"><input placeholder="Sahifa yoki amalni yozing..."><div id="uiKl"></div><div class="ui-kh">↑↓ tanlash · Enter ochish · Esc yopish</div></div>';
        document.body.appendChild(k);
        const inp = k.querySelector('input'), list = k.querySelector('#uiKl');
        const cmds = [...document.querySelectorAll('#mainNav a')].map(a => ({ t: a.textContent.trim(), run: () => location.href = a.getAttribute('href'), i: ICONS[a.getAttribute('href')] || '' }))
            .concat(getEmployees().map(e => ({ t: e.name + ' — profil', run: () => location.href = 'profil.html?id=' + e.id, i: '👤' })))
            .concat([{ t: 'Maosh varaqasi', run: () => location.href = 'payslip.html', i: '📄' }, { t: 'Demo ma\'lumotlar', run: () => location.href = 'demo.html', i: '🚀' }])
            .concat([{ t: 'Rejimni almashtirish (qorong\'i / yorug\')', run: () => toggleTheme(), i: '🌙' }]);
        let sel = 0, shown = [];
        function draw() {
            const q = inp.value.toLowerCase();
            shown = cmds.filter(c => c.t.toLowerCase().includes(q)); sel = Math.min(sel, Math.max(0, shown.length - 1));
            list.innerHTML = shown.map((c, i) => `<div class="ui-kitem ${i === sel ? 'sel' : ''}" data-i="${i}">${c.i}<span>${escapeHtml(c.t)}</span></div>`).join('') || '<div class="ui-kitem">Topilmadi</div>';
        }
        function openK() { k.classList.add('open'); inp.value = ''; sel = 0; draw(); inp.focus(); }
        function closeK() { k.classList.remove('open'); }
        list.addEventListener('click', e => { const it = e.target.closest('.ui-kitem'); if (it && shown[it.dataset.i]) { closeK(); shown[it.dataset.i].run(); } });
        k.addEventListener('click', e => { if (e.target === k) closeK(); });
        inp.addEventListener('input', draw);
        inp.addEventListener('keydown', e => {
            if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, shown.length - 1); draw(); e.preventDefault(); }
            if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, 0); draw(); e.preventDefault(); }
            if (e.key === 'Enter' && shown[sel]) { closeK(); shown[sel].run(); }
        });
        document.addEventListener('keydown', e => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openK(); }
            if (e.key === 'Escape') closeK();
        });

        // Raqamlar 0 dan sanab chiqadi
        setTimeout(() => document.querySelectorAll('.stat-card .value, .count-up').forEach(el => {
            const m = el.textContent.trim().match(/^(\d{1,4})(\s?(nafar|kun|ta)|%)?$/);
            if (!m) return;
            const end = +m[1], tail = el.textContent.trim().slice(m[1].length), t0 = performance.now();
            (function step(t) { const p = Math.min(1, (t - t0) / 900); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + tail; if (p < 1) requestAnimationFrame(step); })(t0);
        }), 80);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();