// =============================================================================
//  Reports.js – stránka Reporty
//  - načte reporty uživatele a pro každý dopočítá a vykreslí data
//  - umožní vytvářet/upravovat/mazat vlastní reporty
// =============================================================================

function csrfHeaders(extra = {}) {
    const token = document.querySelector('meta[name="_csrf"]')?.getAttribute('content');
    const header = document.querySelector('meta[name="_csrf_header"]')?.getAttribute('content');
    const headers = { ...extra };
    if (token && header) headers[header] = token;
    return headers;
}

function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, c =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const PERIOD_LABEL = { VSE: 'Vše', TYDEN: 'Poslední týden', MESIC: 'Poslední měsíc' };

// =============================================================================
//  NAČTENÍ A VYKRESLENÍ KARET
// =============================================================================

async function loadReports() {
    const grid = document.getElementById('reports-grid');
    let reports = [];
    try {
        const res = await fetch('/api/reports');
        reports = await res.json();
    } catch (e) {
        console.error('Nepodařilo se načíst reporty:', e);
    }

    grid.innerHTML = '';
    reports.forEach(r => grid.appendChild(buildReportCard(r)));

    // dopočítáme data ke každé kartě
    reports.forEach(r => loadReportData(r.id));
}

function buildReportCard(r) {
    const card = document.createElement('div');
    card.className = 'report-card';
    card.dataset.id = r.id;
    card.innerHTML = `
        <div class="report-card-head">
            <div class="report-card-icon"><i class="fa-solid ${r.ikona || 'fa-chart-simple'}"></i></div>
            <div class="report-card-titles">
                <h3>${escapeHtml(r.nazev)}</h3>
                <p>${escapeHtml(r.popis || '')}</p>
            </div>
            <div class="report-card-menu">
                <button class="rep-icon-btn" title="Upravit" data-act="edit"><i class="fa-solid fa-pen"></i></button>
                <button class="rep-icon-btn" title="Smazat" data-act="del"><i class="fa-solid fa-xmark"></i></button>
            </div>
        </div>
        <div class="report-card-period"><i class="fa-regular fa-clock"></i> ${PERIOD_LABEL[r.obdobi] || r.obdobi}</div>
        <div class="report-card-body" id="report-body-${r.id}">
            <div class="report-loading"><i class="fa-solid fa-spinner fa-spin"></i></div>
        </div>
    `;
    card.querySelector('[data-act="edit"]').addEventListener('click', () => openEditReportModal(r));
    card.querySelector('[data-act="del"]').addEventListener('click', () => deleteReport(r));
    return card;
}

async function loadReportData(id) {
    const body = document.getElementById(`report-body-${id}`);
    if (!body) return;
    try {
        const res = await fetch(`/api/reports/${id}/data`);
        const data = await res.json();
        renderReportData(body, data);
    } catch (e) {
        body.innerHTML = '<p class="report-empty">Data se nepodařilo načíst.</p>';
    }
}

function renderReportData(body, data) {
    switch (data.kind) {
        case 'stats': return renderStats(body, data.items);
        case 'donut': return renderDonut(body, data.segments);
        case 'bars': return renderBars(body, data.items);
        case 'list': return renderList(body, data.items);
        default: body.innerHTML = '<p class="report-empty">Žádná data.</p>';
    }
}

// --- Vykreslovače jednotlivých typů --------------------------------------

function renderStats(body, items) {
    body.innerHTML = `<div class="stat-grid">${items.map(it => `
        <div class="stat-tile">
            <div class="stat-icon" style="color:${it.color}"><i class="fa-solid ${it.icon}"></i></div>
            <div class="stat-value">${it.value}</div>
            <div class="stat-label">${escapeHtml(it.label)}</div>
        </div>`).join('')}</div>`;
}

function renderDonut(body, segments) {
    const total = segments.reduce((a, s) => a + s.value, 0);
    if (total === 0) {
        body.innerHTML = '<p class="report-empty">Zatím žádné úkoly.</p>';
        return;
    }

    const radius = 40, cx = 50, cy = 50;
    const circ = 2 * Math.PI * radius;
    const GAP = 1.5;
    const avail = circ - GAP * segments.filter(s => s.value > 0).length;

    let offset = 0;
    let circles = '';
    segments.forEach(s => {
        if (s.value <= 0) return;
        const dash = (s.value / total) * avail;
        circles += `<circle r="${radius}" cx="${cx}" cy="${cy}" fill="none" stroke="${s.color}"
            stroke-width="12" stroke-dasharray="${dash} ${circ - dash}" stroke-dashoffset="${-offset}"></circle>`;
        offset += dash + GAP;
    });

    const legend = segments.map(s => `
        <div class="legend-item">
            <span class="legend-box" style="background:${s.color}"></span>
            <span class="legend-label">${escapeHtml(s.label)}</span>
            <span class="legend-value">${s.value}</span>
        </div>`).join('');

    body.innerHTML = `
        <div class="donut-wrap">
            <div class="donut-chart">
                <svg viewBox="0 0 100 100" width="150" height="150" style="transform:rotate(-90deg)">${circles}</svg>
                <div class="donut-center"><span>${total}</span><small>celkem</small></div>
            </div>
            <div class="donut-legend">${legend}</div>
        </div>`;
}

function renderBars(body, items) {
    if (!items.length) {
        body.innerHTML = '<p class="report-empty">Žádné projekty s úkoly.</p>';
        return;
    }
    const max = Math.max(...items.map(i => i.value), 1);
    body.innerHTML = `<div class="bars">${items.map(i => `
        <div class="bar-row">
            <span class="bar-label" title="${escapeHtml(i.label)}">${escapeHtml(i.label)}</span>
            <div class="bar-track"><div class="bar-fill" style="width:${(i.value / max) * 100}%; background:${i.color}"></div></div>
            <span class="bar-value">${i.value}</span>
        </div>`).join('')}</div>`;
}

function renderList(body, items) {
    if (!items.length) {
        body.innerHTML = '<p class="report-empty">Žádné nadcházející termíny.</p>';
        return;
    }
    body.innerHTML = `<ul class="report-list">${items.map(i => {
        const d = new Date(i.date);
        const dateStr = d.toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
        return `<li class="${i.done ? 'is-done' : ''}">
            <i class="fa-regular ${i.done ? 'fa-circle-check' : 'fa-circle'}"></i>
            <span class="rl-label">${escapeHtml(i.label)}</span>
            <span class="rl-date">${dateStr}</span>
        </li>`;
    }).join('')}</ul>`;
}

// =============================================================================
//  MODÁL VYTVOŘENÍ / ÚPRAVY REPORTU
// =============================================================================

function openNewReportModal() {
    document.getElementById('report-id-input').value = '';
    document.getElementById('report-modal-title').textContent = 'Nový report';
    document.getElementById('report-name-input').value = '';
    document.getElementById('report-desc-input').value = '';
    document.getElementById('report-type-input').value = 'PREHLED';
    document.getElementById('report-period-input').value = 'VSE';
    showReportOverlay();
}

function openEditReportModal(r) {
    document.getElementById('report-id-input').value = r.id;
    document.getElementById('report-modal-title').textContent = 'Upravit report';
    document.getElementById('report-name-input').value = r.nazev || '';
    document.getElementById('report-desc-input').value = r.popis || '';
    document.getElementById('report-type-input').value = r.typ || 'PREHLED';
    document.getElementById('report-period-input').value = r.obdobi || 'VSE';
    showReportOverlay();
}

function showReportOverlay() {
    const ov = document.getElementById('report-overlay');
    ov.style.display = 'flex';
    ov.querySelector('.task-box').style.display = 'block';
}

function closeReportModal() {
    const ov = document.getElementById('report-overlay');
    ov.style.display = 'none';
    ov.querySelector('.task-box').style.display = 'none';
}

async function saveReport() {
    const id = document.getElementById('report-id-input').value;
    const payload = {
        nazev: document.getElementById('report-name-input').value.trim(),
        popis: document.getElementById('report-desc-input').value,
        typ: document.getElementById('report-type-input').value,
        obdobi: document.getElementById('report-period-input').value
    };
    if (!payload.nazev) { showToast('Zadejte název reportu.'); return; }

    const url = id ? `/api/reports/${id}` : '/api/reports';
    const method = id ? 'PUT' : 'POST';
    const res = await fetch(url, {
        method,
        headers: csrfHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload)
    });

    if (res.ok) {
        closeReportModal();
        if (typeof showSuccessFeedback === 'function') showSuccessFeedback();
        loadReports();
    } else {
        showToast('Uložení reportu selhalo.');
    }
}

function deleteReport(r) {
    const confirmFn = (title, text, cb) =>
        (typeof showConfirmDialog === 'function') ? showConfirmDialog(title, text, cb) : (confirm(text) && cb());
    confirmFn('Smazat report?', `Opravdu smazat report „${r.nazev}"?`, async () => {
        await fetch(`/api/reports/${r.id}`, { method: 'DELETE', headers: csrfHeaders() });
        if (typeof showSuccessFeedback === 'function') showSuccessFeedback();
        loadReports();
    });
}

// =============================================================================
//  INICIALIZACE
// =============================================================================

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('report-add-btn').addEventListener('click', openNewReportModal);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeReportModal(); });
    loadReports();
});
