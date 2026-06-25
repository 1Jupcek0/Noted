// =============================================================================
//  Search.js – vyhledávání v projektech a úkolech
//  - prázdný stav zobrazí relevantní návrhy (projekty + otevřené úkoly)
//  - při psaní zobrazuje výsledky seskupené podle typu v moderních kartách
// =============================================================================

document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('searchInput');
    const searchList = document.getElementById('searchList');
    if (!searchInput || !searchList) return;

    let debounceTimer;

    function escapeHtml(s) {
        return String(s ?? '').replace(/[&<>"']/g, c =>
            ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    // --- Karty ---------------------------------------------------------------

    function projectCard(item) {
        const card = document.createElement('div');
        card.className = 'search-card';
        const thumbStyle = item.imageBase64
            ? `style="background-image:url(data:image/jpeg;base64,${item.imageBase64})"`
            : '';
        card.innerHTML = `
            <div class="sc-thumb ${item.imageBase64 ? '' : 'sc-thumb-grad'}" ${thumbStyle}>
                ${item.imageBase64 ? '' : '<i class="fa-solid fa-folder-open"></i>'}
            </div>
            <div class="sc-body">
                <div class="sc-title">${escapeHtml(item.title)}</div>
                ${item.description ? `<div class="sc-desc">${escapeHtml(item.description)}</div>` : ''}
            </div>
            <span class="sc-badge sc-badge-project"><i class="fa-solid fa-diagram-project"></i> Projekt</span>
            <i class="sc-arrow fa-solid fa-chevron-right"></i>
        `;
        card.onclick = () => window.goToFavoriteProject(item.id);
        return card;
    }

    function taskCard(item) {
        const card = document.createElement('div');
        card.className = 'search-card';
        card.innerHTML = `
            <label class="checkbox-wrapper sc-check" onclick="event.stopPropagation()">
                <input type="checkbox" ${item.completed ? 'checked' : ''} onchange="toggleTaskStatus(${item.id}, this.checked)">
                <span class="custom-checkbox"></span>
            </label>
            <div class="sc-body">
                <div class="sc-title ${item.completed ? 'sc-done' : ''}">${escapeHtml(item.title)}</div>
                ${item.description ? `<div class="sc-desc">${escapeHtml(item.description)}</div>` : ''}
            </div>
            <span class="sc-badge sc-badge-task"><i class="fa-regular fa-circle-check"></i> Úkol</span>
            <i class="sc-arrow fa-solid fa-chevron-right"></i>
        `;
        card.onclick = () => { if (typeof editTask === 'function') editTask(item.id); };
        return card;
    }

    function sectionTitle(text, count) {
        const h = document.createElement('div');
        h.className = 'search-section-title';
        h.innerHTML = `${escapeHtml(text)} <span>${count}</span>`;
        return h;
    }

    // --- Vykreslení ----------------------------------------------------------

    function render(results, { heading } = {}) {
        searchList.innerHTML = '';

        const projects = results.filter(r => r.type === 'PROJECT');
        const tasks = results.filter(r => r.type === 'TASK');

        if (heading) {
            const lead = document.createElement('div');
            lead.className = 'search-lead';
            lead.textContent = heading;
            searchList.appendChild(lead);
        }

        if (projects.length === 0 && tasks.length === 0) {
            searchList.innerHTML += `
                <div class="search-empty">
                    <i class="fa-solid fa-magnifying-glass"></i>
                    <p>Nic nenalezeno</p>
                    <span>Zkuste jiný název projektu nebo úkolu.</span>
                </div>`;
            return;
        }

        if (projects.length) {
            searchList.appendChild(sectionTitle('Projekty', projects.length));
            projects.forEach(p => searchList.appendChild(projectCard(p)));
        }
        if (tasks.length) {
            searchList.appendChild(sectionTitle('Úkoly', tasks.length));
            tasks.forEach(t => searchList.appendChild(taskCard(t)));
        }
    }

    // --- Data ----------------------------------------------------------------

    function loadSuggestions() {
        fetch('/api/search/suggestions')
            .then(res => res.json())
            .then(data => render(data, { heading: 'Návrhy pro vás' }))
            .catch(err => console.error('Chyba načtení návrhů:', err));
    }

    function loadResults(query) {
        fetch(`/api/search?q=${encodeURIComponent(query)}`)
            .then(res => res.json())
            .then(data => render(data))
            .catch(err => console.error('Chyba hledání:', err));
    }

    // --- Události -------------------------------------------------------------

    searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        const query = e.target.value.trim();
        if (query.length === 0) {
            loadSuggestions();
            return;
        }
        debounceTimer = setTimeout(() => loadResults(query), 250);
    });

    // Výchozí stav – návrhy
    loadSuggestions();
});
