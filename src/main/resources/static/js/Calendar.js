// =============================================================================
//  Calendar.js – logika stránky Kalendář
//  - vykreslení týdenní / denní mřížky
//  - načítání událostí i naplánovaných úkolů z /api/calendar/events
//  - správa kalendářů (interní + napojení externích přes ICS)
//  - CRUD událostí
// =============================================================================

const HOUR_HEIGHT = 48;                 // výška jedné hodiny v px
const DAY_NAMES = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'];
const MONTHS = ['ledna', 'února', 'března', 'dubna', 'května', 'června',
    'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];

const state = {
    current: new Date(),    // referenční datum (libovolný den v zobrazeném období)
    view: 'week',           // 'week' | 'day'
    calendars: [],          // seznam kalendářů uživatele
    events: []              // poslední načtené položky (události + úkoly)
};

// --- CSRF hlavičky ---
function csrfHeaders(extra = {}) {
    const token = document.querySelector('meta[name="_csrf"]')?.getAttribute('content');
    const header = document.querySelector('meta[name="_csrf_header"]')?.getAttribute('content');
    const headers = { ...extra };
    if (token && header) headers[header] = token;
    return headers;
}

// --- Pomocné funkce pro datum ---
function startOfDay(d) {
    const c = new Date(d);
    c.setHours(0, 0, 0, 0);
    return c;
}

// Pondělí daného týdne
function startOfWeek(d) {
    const c = startOfDay(d);
    const day = (c.getDay() + 6) % 7; // 0 = pondělí
    c.setDate(c.getDate() - day);
    return c;
}

function addDays(d, n) {
    const c = new Date(d);
    c.setDate(c.getDate() + n);
    return c;
}

function ymd(d) {
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
}

// "2026-06-24T13:00" pro odeslání na server (lokální čas, bez zóny)
function toLocalIso(d) {
    return `${ymd(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function isSameDate(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

// Dny aktuálně zobrazeného období
function visibleDays() {
    if (state.view === 'day') {
        return [startOfDay(state.current)];
    }
    const start = startOfWeek(state.current);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

// =============================================================================
//  NAČÍTÁNÍ DAT
// =============================================================================

async function loadCalendars() {
    try {
        const res = await fetch('/api/calendar/calendars');
        state.calendars = await res.json();
    } catch (e) {
        console.error('Nepodařilo se načíst kalendáře:', e);
        state.calendars = [];
    }
    renderCalendarList();
    fillCalendarSelect();
}

async function loadEvents() {
    const days = visibleDays();
    const from = ymd(days[0]);
    const to = ymd(days[days.length - 1]);
    try {
        const res = await fetch(`/api/calendar/events?from=${from}&to=${to}`);
        state.events = await res.json();
    } catch (e) {
        console.error('Nepodařilo se načíst události:', e);
        state.events = [];
    }
    renderEvents();
}

// =============================================================================
//  VYKRESLENÍ MŘÍŽKY
// =============================================================================

function renderGridSkeleton() {
    const view = document.getElementById('calendar-view');
    const days = visibleDays();

    let headerCols = '<div class="cal-corner"></div>';
    let allDayCols = '<div class="cal-allday-gutter">celý den</div>';
    let bodyCols = '<div class="cal-time-gutter">' +
        Array.from({ length: 24 }, (_, h) =>
            `<div class="cal-hour-label" style="height:${HOUR_HEIGHT}px">${String(h).padStart(2, '0')}:00</div>`
        ).join('') + '</div>';

    const today = new Date();
    days.forEach((d, i) => {
        const isToday = isSameDate(d, today);
        headerCols += `<div class="cal-day-head ${isToday ? 'is-today' : ''}">
                <span class="cal-day-name">${DAY_NAMES[i % 7]}</span>
                <span class="cal-day-num">${d.getDate()}. ${d.getMonth() + 1}.</span>
            </div>`;
        allDayCols += `<div class="cal-allday-col" data-day="${ymd(d)}"></div>`;
        bodyCols += `<div class="cal-day-col ${isToday ? 'is-today' : ''}" data-day="${ymd(d)}" data-index="${i}">
                ${Array.from({ length: 24 }, () => `<div class="cal-hour-cell" style="height:${HOUR_HEIGHT}px"></div>`).join('')}
            </div>`;
    });

    view.innerHTML = `
        <div class="cal-head-row" style="--day-count:${days.length}">${headerCols}</div>
        <div class="cal-allday-row" style="--day-count:${days.length}">${allDayCols}</div>
        <div class="cal-body" style="--day-count:${days.length}">${bodyCols}</div>
    `;

    // klik do plochy dne = nová událost v daném čase
    view.querySelectorAll('.cal-day-col').forEach(col => {
        col.addEventListener('click', (ev) => {
            const rect = col.getBoundingClientRect();
            const minutes = Math.floor(((ev.clientY - rect.top) / HOUR_HEIGHT) * 60 / 30) * 30;
            const day = col.getAttribute('data-day');
            openNewEventModal(day, Math.max(0, Math.min(23 * 60 + 30, minutes)));
        });
    });

    // posuneme scroll na ranní hodiny
    const body = view.querySelector('.cal-body');
    if (body) body.scrollTop = 7 * HOUR_HEIGHT;

    updateRangeLabel();
}

function updateRangeLabel() {
    const days = visibleDays();
    const label = document.getElementById('cal-range-label');
    if (state.view === 'day') {
        const d = days[0];
        label.textContent = `${d.getDate()}. ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    } else {
        const a = days[0], b = days[6];
        if (a.getMonth() === b.getMonth()) {
            label.textContent = `${a.getDate()}. – ${b.getDate()}. ${MONTHS[a.getMonth()]} ${a.getFullYear()}`;
        } else {
            label.textContent = `${a.getDate()}. ${MONTHS[a.getMonth()]} – ${b.getDate()}. ${MONTHS[b.getMonth()]} ${b.getFullYear()}`;
        }
    }
}

// =============================================================================
//  VYKRESLENÍ UDÁLOSTÍ
// =============================================================================

function renderEvents() {
    const view = document.getElementById('calendar-view');
    if (!view) return;

    // úklid
    view.querySelectorAll('.cal-event, .cal-allday-event').forEach(e => e.remove());

    const days = visibleDays();
    days.forEach(day => {
        const dayKey = ymd(day);
        const dayCol = view.querySelector(`.cal-day-col[data-day="${dayKey}"]`);
        const allDayCol = view.querySelector(`.cal-allday-col[data-day="${dayKey}"]`);
        if (!dayCol) return;

        // položky tohoto dne
        const timed = [];
        state.events.forEach(ev => {
            const start = new Date(ev.start);
            const end = ev.end ? new Date(ev.end) : new Date(start.getTime() + 3600000);

            if (ev.allDay) {
                // celodenní – zobrazíme v pruhu "celý den", pokud den spadá do rozsahu
                if (startOfDay(start) <= startOfDay(day) && startOfDay(day) < end) {
                    if (allDayCol) allDayCol.appendChild(buildAllDayChip(ev));
                }
                return;
            }
            if (isSameDate(start, day)) {
                timed.push({ ev, start, end });
            }
        });

        layoutTimedEvents(dayCol, timed);
    });
}

// Rozmístění časových událostí včetně řešení překryvů (vedle sebe)
function layoutTimedEvents(dayCol, items) {
    items.sort((a, b) => a.start - b.start);

    // rozdělení do skupin, které se vzájemně překrývají
    const groups = [];
    let group = [];
    let groupEnd = null;
    items.forEach(it => {
        if (group.length && it.start >= groupEnd) {
            groups.push(group);
            group = [];
            groupEnd = null;
        }
        group.push(it);
        groupEnd = (groupEnd === null) ? it.end : new Date(Math.max(groupEnd, it.end));
    });
    if (group.length) groups.push(group);

    groups.forEach(g => {
        // přiřazení sloupců (greedy)
        const columns = [];
        g.forEach(it => {
            let placed = false;
            for (let c = 0; c < columns.length; c++) {
                if (it.start >= columns[c]) {
                    it.col = c;
                    columns[c] = it.end;
                    placed = true;
                    break;
                }
            }
            if (!placed) {
                it.col = columns.length;
                columns.push(it.end);
            }
        });
        const total = columns.length;
        g.forEach(it => dayCol.appendChild(buildTimedEvent(it, total)));
    });
}

function minutesFromMidnight(d) {
    return d.getHours() * 60 + d.getMinutes();
}

function buildTimedEvent(it, totalCols) {
    const { ev, start, end } = it;
    const topMin = minutesFromMidnight(start);
    const endMin = Math.max(topMin + 20, Math.min(24 * 60, minutesFromMidnight(end) || 24 * 60));
    const top = (topMin / 60) * HOUR_HEIGHT;
    // minimálně 42 px, aby se vešel název i čas (krátké úkoly se neořezávaly)
    const height = Math.max(42, ((endMin - topMin) / 60) * HOUR_HEIGHT);

    const widthPct = 100 / totalCols;
    const editable = !ev.external;        // události z napojených kalendářů jsou jen ke čtení
    const el = document.createElement('div');
    el.className = 'cal-event' + (ev.type === 'UKOL' ? ' cal-event-task' : '') + (ev.completed ? ' is-done' : '');
    el.style.top = `${top}px`;
    el.style.height = `${height - 2}px`;
    el.style.left = `calc(${it.col * widthPct}% + 2px)`;
    el.style.width = `calc(${widthPct}% - 4px)`;
    el.style.borderLeftColor = ev.color || '#6366f1';
    el.style.background = hexToRgba(ev.color || '#6366f1', 0.22);
    if (editable) el.style.cursor = 'grab';

    const timeLabel = `${fmtTime(start)}–${fmtTime(end)}`;
    const checkbox = ev.type === 'UKOL'
        ? `<input type="checkbox" class="cal-task-check" ${ev.completed ? 'checked' : ''}>`
        : '';
    el.innerHTML = `
        <div class="cal-event-title">${checkbox}<span>${escapeHtml(ev.title || '')}</span></div>
        <div class="cal-event-time">${timeLabel}${ev.location ? ' · ' + escapeHtml(ev.location) : ''}</div>
    `;

    // Odškrtnutí úkolu jako splněného přímo z kalendáře
    const cb = el.querySelector('.cal-task-check');
    if (cb) {
        cb.addEventListener('mousedown', (e) => e.stopPropagation());   // ať to nezačne táhnout
        cb.addEventListener('click', (e) => e.stopPropagation());
        cb.addEventListener('change', (e) => {
            e.stopPropagation();
            toggleTaskDone(ev.id, cb.checked, el);
        });
    }

    el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (dragJustHappened) { dragJustHappened = false; return; }   // po tažení neotevírat detail
        if (ev.type === 'UKOL') {
            if (typeof editTask === 'function') editTask(ev.id);
        } else {
            openEditEventModal(ev.id);
        }
    });

    if (editable) attachEventDrag(el, ev, start, end);
    return el;
}

// Přepne splnění úkolu z kalendáře (optimisticky + uloží na pozadí)
async function toggleTaskDone(id, done, el) {
    if (el) el.classList.toggle('is-done', done);
    try {
        await fetch(`/api/tasks/${id}/toggle`, {
            method: 'POST',
            headers: csrfHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({ completed: done })
        });
    } catch (err) {
        console.error('Nepodařilo se uložit stav úkolu:', err);
    } finally {
        loadEvents();
    }
}

// příznak, že právě proběhlo tažení (aby následný "click" neotevřel detail)
let dragJustHappened = false;

// --- Pomocné funkce pro určení cíle tažení ---
function dayColAt(x, y) {
    return Array.from(document.querySelectorAll('.cal-day-col')).find(c => {
        const r = c.getBoundingClientRect();
        return x >= r.left && x < r.right && y >= r.top && y < r.bottom;
    });
}

function allDayColAt(x) {
    return Array.from(document.querySelectorAll('.cal-allday-col')).find(c => {
        const r = c.getBoundingClientRect();
        return x >= r.left && x < r.right;
    });
}

function isOverAllDayRow(x, y) {
    const row = document.querySelector('.cal-allday-row');
    if (!row) return false;
    const r = row.getBoundingClientRect();
    return x >= r.left && x < r.right && y >= r.top && y < r.bottom;
}

// Tažení časované události: přesun v mřížce, NEBO přetažení do pruhu "celý den" → stane se celodenní
function attachEventDrag(el, ev, start, end) {
    el.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        e.preventDefault();

        const durationMin = Math.max(15, (end - start) / 60000);
        const cols = Array.from(document.querySelectorAll('.cal-day-col'));
        const allDayRow = document.querySelector('.cal-allday-row');
        const startRect = el.getBoundingClientRect();
        const grabOffsetY = e.clientY - startRect.top;

        let moved = false;
        let overAllDay = false;
        let targetDay = el.parentElement.dataset.day;
        let newStartMin = minutesFromMidnight(start);

        el.classList.add('dragging');
        el.style.cursor = 'grabbing';
        el.style.zIndex = 200;

        function onMove(me) {
            if (!moved && Math.abs(me.clientY - e.clientY) < 3 && Math.abs(me.clientX - e.clientX) < 3) return;
            moved = true;

            // Nad pruhem "celý den"? (jen události lze převést na celodenní)
            overAllDay = ev.type !== 'UKOL' && isOverAllDayRow(me.clientX, me.clientY);
            if (allDayRow) allDayRow.classList.toggle('cal-drop-target', overAllDay);
            if (overAllDay) {
                const adc = allDayColAt(me.clientX);
                if (adc) targetDay = adc.dataset.day;
                return;
            }

            // jinak normální přesun v mřížce
            let col = cols.find(c => {
                const r = c.getBoundingClientRect();
                return me.clientX >= r.left && me.clientX < r.right;
            }) || el.parentElement;

            const r = col.getBoundingClientRect();
            let topPx = me.clientY - grabOffsetY - r.top;
            let minutes = Math.round((topPx / HOUR_HEIGHT * 60) / 15) * 15;
            minutes = Math.max(0, Math.min(24 * 60 - durationMin, minutes));

            if (col !== el.parentElement) col.appendChild(el);
            el.style.left = '2px';
            el.style.width = 'calc(100% - 4px)';
            el.style.top = `${(minutes / 60) * HOUR_HEIGHT}px`;

            targetDay = col.dataset.day;
            newStartMin = minutes;
        }

        function onUp() {
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseup', onUp);
            el.classList.remove('dragging');
            el.style.cursor = 'grab';
            if (allDayRow) allDayRow.classList.remove('cal-drop-target');

            if (!moved) return;
            dragJustHappened = true;

            const [y, mo, d] = targetDay.split('-').map(Number);

            if (overAllDay) {
                // převod na celodenní událost
                const ds = new Date(y, mo - 1, d, 0, 0);
                const de = new Date(y, mo - 1, d + 1, 0, 0);
                saveEventTimes(ev, ds, de, true);
                return;
            }

            const ns = new Date(y, mo - 1, d, Math.floor(newStartMin / 60), newStartMin % 60);
            const ne = new Date(ns.getTime() + durationMin * 60000);
            saveEventTimes(ev, ns, ne, false);
        }

        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
    });
}

// Tažení celodenní události: přetažení do mřížky (na čas) → stane se časovanou, jinak přesun na jiný den
function attachAllDayDrag(el, ev) {
    el.style.cursor = 'grab';
    el.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        e.preventDefault();

        const cols = Array.from(document.querySelectorAll('.cal-day-col'));
        let moved = false;
        let overTime = false;
        let targetDay = el.parentElement.dataset.day;
        let newStartMin = 9 * 60;   // výchozí čas při převodu

        el.classList.add('dragging');
        el.style.cursor = 'grabbing';

        function clearHighlights() {
            cols.forEach(c => c.classList.remove('cal-drop-target'));
        }

        function onMove(me) {
            if (!moved && Math.abs(me.clientY - e.clientY) < 3 && Math.abs(me.clientX - e.clientX) < 3) return;
            moved = true;

            const col = dayColAt(me.clientX, me.clientY);
            if (col) {
                overTime = true;
                targetDay = col.dataset.day;
                const r = col.getBoundingClientRect();
                let minutes = Math.round(((me.clientY - r.top) / HOUR_HEIGHT * 60) / 15) * 15;
                newStartMin = Math.max(0, Math.min(23 * 60, minutes));
                clearHighlights();
                col.classList.add('cal-drop-target');
            } else {
                overTime = false;
                clearHighlights();
                const adc = allDayColAt(me.clientX);
                if (adc) targetDay = adc.dataset.day;
            }
        }

        function onUp() {
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseup', onUp);
            el.classList.remove('dragging');
            el.style.cursor = 'grab';
            clearHighlights();

            if (!moved) return;
            dragJustHappened = true;

            const [y, mo, d] = targetDay.split('-').map(Number);
            if (overTime) {
                // převod na časovanou událost (délka 1 h)
                const ns = new Date(y, mo - 1, d, Math.floor(newStartMin / 60), newStartMin % 60);
                const ne = new Date(ns.getTime() + 60 * 60000);
                saveEventTimes(ev, ns, ne, false);
            } else {
                // přesun na jiný den, zůstává celodenní
                const ds = new Date(y, mo - 1, d, 0, 0);
                const de = new Date(y, mo - 1, d + 1, 0, 0);
                saveEventTimes(ev, ds, de, true);
            }
        }

        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
    });
}

// Uloží nový čas události/úkolu na pozadí a poté překreslí mřížku.
// allDayOverride: true/false vynutí (ne)celodenní; jinak se zachová původní stav.
async function saveEventTimes(ev, newStart, newEnd, allDayOverride) {
    const allDay = (allDayOverride !== undefined) ? allDayOverride : ev.allDay;
    try {
        if (ev.type === 'UKOL') {
            await fetch(`/api/tasks/${ev.id}/schedule`, {
                method: 'POST',
                headers: csrfHeaders({ 'Content-Type': 'application/json' }),
                body: JSON.stringify({ start: toLocalIso(newStart), end: toLocalIso(newEnd) })
            });
        } else {
            // u události posíláme i ostatní pole, aby je PUT nepřepsal
            await fetch(`/api/calendar/events/${ev.id}`, {
                method: 'PUT',
                headers: csrfHeaders({ 'Content-Type': 'application/json' }),
                body: JSON.stringify({
                    title: ev.title,
                    description: ev.description,
                    location: ev.location,
                    allDay: allDay,
                    color: ev.color,
                    calendarId: ev.calendarId,
                    start: toLocalIso(newStart),
                    end: toLocalIso(newEnd)
                })
            });
        }
    } catch (err) {
        console.error('Přeplánování selhalo:', err);
    } finally {
        loadEvents();   // znovu načteme a překreslíme (vyřeší i překryvy)
    }
}

function buildAllDayChip(ev) {
    const el = document.createElement('div');
    el.className = 'cal-allday-event';
    el.style.background = ev.color || '#8b5cf6';
    el.textContent = ev.title || '';
    el.title = ev.title || '';
    el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (dragJustHappened) { dragJustHappened = false; return; }
        if (ev.type === 'UKOL') {
            if (typeof editTask === 'function') editTask(ev.id);
        } else {
            openEditEventModal(ev.id);
        }
    });

    // celodenní událost lze přetáhnout na čas (→ časovaná) nebo na jiný den
    if (!ev.external && ev.type !== 'UKOL') attachAllDayDrag(el, ev);
    return el;
}

// =============================================================================
//  PANEL S KALENDÁŘI
// =============================================================================

function providerIcon(p) {
    switch ((p || '').toUpperCase()) {
        case 'ICLOUD': return 'fa-brands fa-apple';
        case 'OUTLOOK': return 'fa-solid fa-envelope';
        case 'GOOGLE': return 'fa-brands fa-google';
        default: return 'fa-solid fa-link';
    }
}

function renderCalendarList() {
    const list = document.getElementById('calendar-list');
    list.innerHTML = '';

    state.calendars.forEach(k => {
        const visible = k.viditelny === 'A';
        const external = k.typ === 'EXTERNI';
        const li = document.createElement('li');
        li.className = 'cal-list-item';
        li.innerHTML = `
            <label class="cal-list-check">
                <input type="checkbox" ${visible ? 'checked' : ''} data-id="${k.id}" class="cal-vis-toggle">
                <span class="cal-color-dot" style="background:${k.barva || '#6366f1'}"></span>
                <span class="cal-list-name" title="${escapeHtml(k.nazev)}">${escapeHtml(k.nazev)}</span>
            </label>
            <div class="cal-list-actions">
                ${external ? `<span class="cal-badge"><i class="${providerIcon(k.poskytovatel)}"></i></span>` : ''}
                ${external ? `<button class="cal-icon-btn cal-sync-btn" data-id="${k.id}" title="Synchronizovat"><i class="fa-solid fa-rotate"></i></button>` : ''}
                <button class="cal-icon-btn cal-del-btn" data-id="${k.id}" title="Odebrat"><i class="fa-solid fa-xmark"></i></button>
            </div>
        `;
        list.appendChild(li);
    });

    list.querySelectorAll('.cal-vis-toggle').forEach(cb =>
        cb.addEventListener('change', () => toggleCalendarVisibility(cb.getAttribute('data-id'))));
    list.querySelectorAll('.cal-sync-btn').forEach(b =>
        b.addEventListener('click', () => syncCalendar(b.getAttribute('data-id'), b)));
    list.querySelectorAll('.cal-del-btn').forEach(b =>
        b.addEventListener('click', () => deleteCalendar(b.getAttribute('data-id'))));
}

function fillCalendarSelect() {
    const sel = document.getElementById('event-calendar-input');
    if (!sel) return;
    sel.innerHTML = '';
    state.calendars.filter(k => k.typ === 'INTERNI').forEach(k => {
        const opt = document.createElement('option');
        opt.value = k.id;
        opt.textContent = k.nazev;
        sel.appendChild(opt);
    });
}

async function toggleCalendarVisibility(id) {
    await fetch(`/api/calendar/calendars/${id}/visibility`, { method: 'POST', headers: csrfHeaders() });
    const k = state.calendars.find(c => String(c.id) === String(id));
    if (k) k.viditelny = (k.viditelny === 'A') ? 'N' : 'A';
    loadEvents();
}

async function syncCalendar(id, btn) {
    const icon = btn.querySelector('i');
    icon?.classList.add('fa-spin');
    try {
        const res = await fetch(`/api/calendar/calendars/${id}/sync`, { method: 'POST', headers: csrfHeaders() });
        const data = await res.json();
        if (res.ok) {
            if (typeof showSuccessFeedback === 'function') showSuccessFeedback();
            loadEvents();
        } else {
            showToast('Synchronizace selhala: ' + (data.error || 'neznámá chyba'));
        }
    } catch (e) {
        showToast('Synchronizace selhala: ' + e.message);
    } finally {
        icon?.classList.remove('fa-spin');
    }
}

function deleteCalendar(id) {
    const k = state.calendars.find(c => String(c.id) === String(id));
    const confirmFn = (title, text, cb) =>
        (typeof showConfirmDialog === 'function') ? showConfirmDialog(title, text, cb) : (confirm(text) && cb());

    confirmFn('Odebrat kalendář?',
        `Opravdu odebrat kalendář „${k ? k.nazev : ''}" včetně jeho událostí?`,
        async () => {
            await fetch(`/api/calendar/calendars/${id}`, { method: 'DELETE', headers: csrfHeaders() });
            await loadCalendars();
            loadEvents();
        });
}

// =============================================================================
//  MODÁL UDÁLOSTI
// =============================================================================

function openNewEventModal(dayStr, minutes) {
    document.getElementById('event-id-input').value = '';
    document.getElementById('event-title-input').value = '';
    document.getElementById('event-desc-input').value = '';
    document.getElementById('event-location-input').value = '';
    document.getElementById('event-allday-input').checked = false;
    document.getElementById('event-delete-btn').style.display = 'none';

    const day = dayStr ? new Date(dayStr + 'T00:00') : new Date();
    const min = (minutes != null) ? minutes : (new Date().getHours() * 60);
    const start = new Date(day);
    start.setHours(Math.floor(min / 60), min % 60, 0, 0);
    const end = new Date(start.getTime() + 3600000);

    document.getElementById('event-start-input').value = toLocalIso(start);
    document.getElementById('event-end-input').value = toLocalIso(end);

    showOverlay('event-overlay');
    setTimeout(() => document.getElementById('event-title-input').focus(), 30);
}

async function openEditEventModal(id) {
    try {
        const res = await fetch(`/api/calendar/events/${id}`);
        if (!res.ok) return;
        const ev = await res.json();

        document.getElementById('event-id-input').value = ev.id;
        document.getElementById('event-title-input').value = ev.title || '';
        document.getElementById('event-desc-input').value = ev.description || '';
        document.getElementById('event-location-input').value = ev.location || '';
        document.getElementById('event-allday-input').checked = !!ev.allDay;
        document.getElementById('event-start-input').value = (ev.start || '').slice(0, 16);
        document.getElementById('event-end-input').value = (ev.end || '').slice(0, 16);
        document.getElementById('event-delete-btn').style.display = '';

        const sel = document.getElementById('event-calendar-input');
        if (sel && ev.calendarId != null) sel.value = ev.calendarId;

        showOverlay('event-overlay');
    } catch (e) {
        console.error(e);
    }
}

function closeEventModal() {
    hideOverlay('event-overlay');
}

async function saveEvent() {
    const id = document.getElementById('event-id-input').value;
    const payload = {
        title: document.getElementById('event-title-input').value.trim(),
        description: document.getElementById('event-desc-input').value,
        location: document.getElementById('event-location-input').value,
        allDay: document.getElementById('event-allday-input').checked,
        start: document.getElementById('event-start-input').value,
        end: document.getElementById('event-end-input').value,
        calendarId: document.getElementById('event-calendar-input').value
    };

    if (!payload.title) { showToast('Vyplňte název události.'); return; }
    if (!payload.calendarId) { showToast('Vyberte kalendář (nejprve si vytvořte interní kalendář).'); return; }

    const url = id ? `/api/calendar/events/${id}` : '/api/calendar/events';
    const method = id ? 'PUT' : 'POST';

    const res = await fetch(url, {
        method,
        headers: csrfHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload)
    });

    if (res.ok) {
        closeEventModal();
        if (typeof showSuccessFeedback === 'function') showSuccessFeedback();
        loadEvents();
    } else {
        const data = await res.json().catch(() => ({}));
        showToast('Uložení selhalo: ' + (data.error || res.status));
    }
}

function deleteEvent() {
    const id = document.getElementById('event-id-input').value;
    if (!id) return;
    const confirmFn = (title, text, cb) =>
        (typeof showConfirmDialog === 'function') ? showConfirmDialog(title, text, cb) : (confirm(text) && cb());

    confirmFn('Smazat událost?', 'Opravdu chcete tuto událost smazat?', async () => {
        await fetch(`/api/calendar/events/${id}`, { method: 'DELETE', headers: csrfHeaders() });
        closeEventModal();
        if (typeof showSuccessFeedback === 'function') showSuccessFeedback();
        loadEvents();
    });
}

// =============================================================================
//  MODÁL NAPOJENÍ KALENDÁŘE
// =============================================================================

const PROVIDER_HELP = {
    ICLOUD: 'V iPhonu: Kalendář → sdílet kalendář jako veřejný → zkopírujte webcal odkaz.',
    OUTLOOK: 'V Outlooku: Nastavení → Kalendář → Sdílené kalendáře → publikovat → zkopírujte ICS odkaz.',
    GOOGLE: 'V Google Kalendáři: Nastavení kalendáře → Integrace → „Veřejná adresa ve formátu iCal".',
    OSTATNI: 'Vložte veřejný odkaz na ICS / webcal feed kalendáře.'
};

function openCalendarConnectModal() {
    document.getElementById('connect-name-input').value = '';
    document.getElementById('connect-url-input').value = '';
    document.getElementById('connect-name-input').placeholder = 'Název kalendáře';
    setConnectMode('INTERNI');
    updateConnectHelp();
    showOverlay('calendar-connect-overlay');
}

function closeCalendarConnectModal() {
    hideOverlay('calendar-connect-overlay');
}

function setConnectMode(mode) {
    document.querySelectorAll('.connect-tab').forEach(t =>
        t.classList.toggle('active', t.getAttribute('data-mode') === mode));
    document.getElementById('connect-external-fields').style.display = (mode === 'EXTERNI') ? '' : 'none';
}

function currentConnectMode() {
    return document.querySelector('.connect-tab.active')?.getAttribute('data-mode') || 'EXTERNI';
}

function updateConnectHelp() {
    const prov = document.getElementById('connect-provider-input').value;
    document.getElementById('connect-help-text').textContent = PROVIDER_HELP[prov] || '';
    if (!document.getElementById('connect-name-input').value) {
        const labels = { ICLOUD: 'iPhone (iCloud)', OUTLOOK: 'Outlook', GOOGLE: 'Google kalendář', OSTATNI: 'Externí kalendář' };
        document.getElementById('connect-name-input').placeholder = labels[prov] || 'Název kalendáře';
    }
}

async function connectCalendar() {
    const mode = currentConnectMode();
    const payload = {
        nazev: document.getElementById('connect-name-input').value.trim(),
        barva: document.getElementById('connect-color-input').value,
        typ: mode
    };

    if (mode === 'EXTERNI') {
        payload.poskytovatel = document.getElementById('connect-provider-input').value;
        payload.urlIcs = document.getElementById('connect-url-input').value.trim();
        if (!payload.nazev) payload.nazev = document.getElementById('connect-name-input').placeholder;
        if (!payload.urlIcs) { showToast('Vložte odkaz na ICS / webcal feed.'); return; }
    } else {
        if (!payload.nazev) { showToast('Zadejte název kalendáře.'); return; }
    }

    const res = await fetch('/api/calendar/calendars', {
        method: 'POST',
        headers: csrfHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));

    if (res.ok) {
        closeCalendarConnectModal();
        if (data.varovani) showToast(data.varovani);
        else if (typeof showSuccessFeedback === 'function') showSuccessFeedback();
        await loadCalendars();
        loadEvents();
    } else {
        showToast('Napojení selhalo: ' + (data.error || res.status));
    }
}

// =============================================================================
//  POMOCNÉ FUNKCE
// =============================================================================

function showOverlay(id) {
    const el = document.getElementById(id);
    el.style.display = 'flex';
    // .task-box má v task.css výchozí display:none – musíme krabičku ručně zobrazit
    const box = el.querySelector('.task-box');
    if (box) box.style.display = 'block';
}
function hideOverlay(id) {
    const el = document.getElementById(id);
    el.style.display = 'none';
    const box = el.querySelector('.task-box');
    if (box) box.style.display = 'none';
}

function fmtTime(d) {
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, c =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function hexToRgba(hex, alpha) {
    const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '');
    if (!m) return `rgba(99,102,241,${alpha})`;
    return `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${alpha})`;
}

// =============================================================================
//  NAVIGACE A INICIALIZACE
// =============================================================================

function navigate(deltaPeriods) {
    const step = state.view === 'day' ? 1 : 7;
    state.current = addDays(state.current, deltaPeriods * step);
    renderGridSkeleton();
    loadEvents();
}

function setView(view) {
    state.view = view;
    document.querySelectorAll('.cal-view-btn').forEach(b =>
        b.classList.toggle('active', b.getAttribute('data-view') === view));
    renderGridSkeleton();
    loadEvents();
}

// Roztahování panelu "Moje kalendáře" táhnutím (min/max + uloží šířku)
function initPanelResize() {
    const panel = document.querySelector('.calendar-side-panel');
    const resizer = document.getElementById('cal-panel-resizer');
    if (!panel || !resizer) return;

    const MIN = 190, MAX = 460;
    const saved = parseInt(localStorage.getItem('calPanelWidth'), 10);
    if (saved) panel.style.width = Math.min(MAX, Math.max(MIN, saved)) + 'px';

    resizer.addEventListener('mousedown', (e) => {
        e.preventDefault();
        resizer.classList.add('dragging');
        document.body.style.userSelect = 'none';
        const startX = e.clientX;
        const startW = panel.getBoundingClientRect().width;

        function onMove(me) {
            let w = startW + (me.clientX - startX);
            w = Math.min(MAX, Math.max(MIN, w));
            panel.style.width = w + 'px';
        }
        function onUp() {
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseup', onUp);
            resizer.classList.remove('dragging');
            document.body.style.userSelect = '';
            localStorage.setItem('calPanelWidth', parseInt(panel.style.width, 10));
        }
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
    });
}

document.addEventListener('DOMContentLoaded', async () => {
    initPanelResize();
    document.getElementById('cal-prev').addEventListener('click', () => navigate(-1));
    document.getElementById('cal-next').addEventListener('click', () => navigate(1));
    document.getElementById('cal-today').addEventListener('click', () => {
        state.current = new Date();
        renderGridSkeleton();
        loadEvents();
    });
    document.querySelectorAll('.cal-view-btn').forEach(b =>
        b.addEventListener('click', () => setView(b.getAttribute('data-view'))));
    document.getElementById('cal-add-event').addEventListener('click', () => openNewEventModal(null, null));
    document.getElementById('cal-connect-btn').addEventListener('click', openCalendarConnectModal);

    document.querySelectorAll('.connect-tab').forEach(t =>
        t.addEventListener('click', () => setConnectMode(t.getAttribute('data-mode'))));
    document.getElementById('connect-provider-input').addEventListener('change', updateConnectHelp);

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeEventModal();
            closeCalendarConnectModal();
        }
    });

    // Na malých obrazovkách je týdenní mřížka nepoužitelná → výchozí denní pohled
    if (window.innerWidth <= 680) {
        state.view = 'day';
        document.querySelectorAll('.cal-view-btn').forEach(b =>
            b.classList.toggle('active', b.getAttribute('data-view') === 'day'));
    }

    renderGridSkeleton();
    await loadCalendars();
    await loadEvents();
});
