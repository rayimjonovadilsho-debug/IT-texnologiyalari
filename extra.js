// ===== extra.js — e'lonlar, oy xodimi, tug'ilgan kun tabrigi, klaviatura yorliqlari =====
(function () {
    const page = typeof currentPage === 'function' ? currentPage() : '';
    if (page === 'login.html') return;
    const AN_KEY = 'it_announcements';

    function init() {
        // ---- Dashboard vidjetlari ----
        if (page === 'dashboard.html') {
            const anchor = document.querySelector('.stats-grid');
            if (anchor) {
                const emps = getEmployees().filter(e => e.status !== 'Ishdan ketgan');
                const att = getJSON(ATT_KEY, { days: {}, perf: {} });
                const days = Object.keys(att.days).sort().slice(-30);
                const best = emps.map(e => {
                    let t = 0, s = 0;
                    days.forEach(d => { const v = (att.days[d] || {})[e.id]; if (v) { t++; s += v === 'keldi' || v === 'sababli' ? 1 : v === 'kechikdi' ? .5 : 0; } });
                    const a = t ? s / t * 100 : 0, p = (att.perf || {})[e.id] ?? 80;
                    return { e, score: Math.round(a * .4 + p * .6), a: Math.round(a) };
                }).sort((x, y) => y.score - x.score)[0];

                const box = document.createElement('div');
                box.className = 'grid2';
                box.innerHTML = `
                    <div class="dash-card"><h3>📢 E'lonlar</h3><div id="anList"></div>
                        <div class="admin-only" style="display:flex;gap:8px;margin-top:12px"><input id="anInp" placeholder="Yangi e'lon yozing..." style="flex:1;padding:9px 12px;border:1px solid var(--border-color);background:var(--bg-inner);color:var(--text-color);border-radius:8px;font-size:13px"><button class="btn btn-primary" id="anAdd">Qo'shish</button></div></div>
                    <div class="dash-card"><h3>🏆 Oy xodimi</h3>${best ? `
                        <div style="text-align:center;padding:10px 0"><div style="font-size:42px">🏆</div>
                        <div style="display:flex;justify-content:center;margin:8px 0">${avatarHtml(best.e, 72)}</div>
                        <strong style="font-size:18px">${escapeHtml(best.e.name)}</strong>
                        <div class="sub-text">${escapeHtml(best.e.pos)}</div>
                        <div style="margin-top:12px"><span class="badge badge-success">Ball: ${best.score}</span> <span class="badge badge-info">Davomat: ${best.a}%</span></div></div>` : '<div class="empty-s">Ma\'lumot yo\'q</div>'}</div>`;
                anchor.after(box);

                const list = () => getJSON(AN_KEY, [{ t: "Tizimga xush kelibsiz! Yangi e'lonlar shu yerda chiqadi.", d: todayStr() }]);
                const draw = () => {
                    document.getElementById('anList').innerHTML = list().map((a, i) => `<div class="row"><div class="grow">${escapeHtml(a.t)}<small>${a.d}</small></div>${isAdmin() ? `<button class="btn btn-sm" onclick="delAn(${i})">✕</button>` : ''}</div>`).join('') || '<div class="empty-s">E\'lon yo\'q</div>';
                };
                window.delAn = i => { const l = list(); l.splice(i, 1); setJSON(AN_KEY, l); draw(); };
                document.getElementById('anAdd').onclick = () => {
                    const v = document.getElementById('anInp').value.trim(); if (!v) return;
                    setJSON(AN_KEY, [{ t: v, d: todayStr() }, ...list()].slice(0, 20));
                    document.getElementById('anInp').value = ''; draw(); showToast("📢 E'lon qo'shildi");
                };
                draw();
            }
        }

        // ---- Tug'ilgan kun tabrigi + konfeti ----
        const today = getEmployees().filter(e => isBirthdayToday(e.birthdate));
        if (today.length && !sessionStorage.getItem('it_bday_shown')) {
            sessionStorage.setItem('it_bday_shown', '1');
            const o = document.createElement('div');
            o.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.65);z-index:5000;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(4px)';
            o.innerHTML = `<canvas id="cf" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none"></canvas>
                <div style="position:relative;background:var(--bg-card);color:var(--text-color);border:1px solid var(--border-color);border-radius:20px;padding:34px 40px;text-align:center;max-width:90%;box-shadow:0 30px 70px rgba(0,0,0,.5)">
                <div style="font-size:60px">🎂</div><h2 style="margin:8px 0">Tug'ilgan kun muborak!</h2>
                <p style="font-size:16px;margin-bottom:6px"><strong>${today.map(e => escapeHtml(e.name)).join(', ')}</strong></p>
                <p class="sub-text" style="margin-bottom:18px">Bugun jamoamizning bayrami 🎉</p>
                <button class="btn btn-primary" id="bdClose">Tabriklayman!</button></div>`;
            document.body.appendChild(o);
            o.querySelector('#bdClose').onclick = () => o.remove();
            const cv = o.querySelector('#cf'), ctx = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight;
            const ps = Array.from({ length: 140 }, () => ({ x: Math.random() * cv.width, y: -Math.random() * cv.height, r: 4 + Math.random() * 5, v: 2 + Math.random() * 4, c: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'][Math.floor(Math.random() * 6)], s: Math.random() * 2 - 1 }));
            (function fall() {
                if (!document.body.contains(o)) return;
                ctx.clearRect(0, 0, cv.width, cv.height);
                ps.forEach(p => { p.y += p.v; p.x += p.s; if (p.y > cv.height) { p.y = -10; p.x = Math.random() * cv.width; } ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, p.r, p.r * 1.6); });
                requestAnimationFrame(fall);
            })();
        }

        // ---- Klaviatura yorliqlari: ? va g + harf ----
        const go = { d: 'dashboard.html', x: 'index.html', v: 'davomat.html', t: 'tatil.html', m: 'maosh.html', l: 'loyihalar.html', k: 'kalendar.html', s: 'tuzilma.html' };
        let g = false;
        document.addEventListener('keydown', ev => {
            if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || ev.ctrlKey || ev.metaKey) return;
            if (ev.key === '?') {
                const old = document.getElementById('kbHelp'); if (old) return old.remove();
                const h = document.createElement('div'); h.id = 'kbHelp';
                h.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:4000;display:flex;align-items:center;justify-content:center';
                h.innerHTML = `<div style="background:var(--bg-card);color:var(--text-color);border:1px solid var(--border-color);border-radius:16px;padding:26px 30px;max-width:420px;width:92%;font-size:14px;line-height:2">
                    <h3 style="margin-bottom:8px">⌨️ Tezkor tugmalar</h3>
                    <div><b>Ctrl+K</b> — qidiruv</div><div><b>?</b> — shu oyna</div><div><b>g</b> so'ng <b>d</b> — Bosh sahifa</div><div><b>g</b> so'ng <b>x</b> — Xodimlar</div>
                    <div><b>g</b> so'ng <b>v</b> — Davomat</div><div><b>g</b> so'ng <b>t</b> — Ta'til</div><div><b>g</b> so'ng <b>k</b> — Kalendar</div>
                    <div><b>g</b> so'ng <b>m</b> — Maosh</div><div><b>g</b> so'ng <b>s</b> — Tuzilma</div><div><b>Esc</b> — yopish</div></div>`;
                h.onclick = () => h.remove(); document.body.appendChild(h); return;
            }
            if (ev.key === 'Escape') { const h = document.getElementById('kbHelp'); if (h) h.remove(); }
            if (g && go[ev.key]) { g = false; location.href = go[ev.key]; return; }
            g = ev.key === 'g'; if (g) setTimeout(() => g = false, 1200);
        });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();