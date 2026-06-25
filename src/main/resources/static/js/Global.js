
// ==========================================
// SKRYTÍ / ROZBALENÍ SIDEBARU (funguje na všech stránkách + pamatuje si stav)
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    const toggleBtn = document.getElementById('toggle-sidebar');
    const sidebar = document.querySelector('.sidebar');
    if (!toggleBtn || !sidebar) return;

    if (localStorage.getItem('sidebarCollapsed') === '1') {
        sidebar.classList.add('collapsed');
    }

    toggleBtn.addEventListener('click', () => {
        sidebar.classList.toggle('collapsed');
        localStorage.setItem('sidebarCollapsed', sidebar.classList.contains('collapsed') ? '1' : '0');
    });
});

// ==========================================
// TOAST NOTIFIKACE (elegantní náhrada za alert)
// ==========================================
window.showToast = function(message, type = 'error') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }

    const icons = { error: 'fa-circle-exclamation', success: 'fa-circle-check', info: 'fa-circle-info', warning: 'fa-triangle-exclamation' };
    const toast = document.createElement('div');
    toast.className = 'toast toast-' + type;
    toast.innerHTML = `<i class="fa-solid ${icons[type] || icons.info}"></i><span></span>`;
    toast.querySelector('span').textContent = message;
    container.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3600);
};

// ==========================================
// CHYTRÁ OBNOVA POHLEDU PO ZMĚNĚ ÚKOLU
// Překreslí jen aktuální pohled (projekt / kalendář / schránka)
// místo tvrdého reloadu celé stránky. Funguje napříč všemi stránkami.
// ==========================================
window.refreshTaskViews = function() {
    const projectPage = document.getElementById('project-page');
    const isProjectOpen = projectPage && !projectPage.classList.contains('hidden');

    if (isProjectOpen && typeof loadProjectBoard === 'function' && projectPage.dataset.currentProjectId) {
        loadProjectBoard(projectPage.dataset.currentProjectId);
    } else if (typeof loadEvents === 'function') {
        loadEvents();
    } else if (typeof reloadInboxBoard === 'function' && document.querySelector('.board-container')) {
        reloadInboxBoard();
    } else {
        window.location.reload();
    }
};

window.goToFavoriteProject = function(projectId) {
    // Kontrolujeme, jestli už jsme na stránce s projekty (bere ohled na /Project)
    if (window.location.pathname.toLowerCase().includes('/project')) {
        // Už jsme na stránce projektů! Otevřeme detail.
        if (typeof openProjectDetail === 'function') {
            openProjectDetail(projectId);
        } else {
            console.error("Funkce openProjectDetail chybí!");
        }
    } else {
        // Jsme jinde (např. v Inboxu). Přesměrujeme na Projekty a přidáme parametr do URL.
        window.location.href = '/Project?open=' + projectId;
    }
};

// --- AUTO-OPEN PROJEKTU PO PŘESMĚROVÁNÍ ---
// Tohle zajistí, že když tě to přesměruje z Inboxu, projekt se rovnou sám otevře
document.addEventListener('DOMContentLoaded', () => {
    const urlParams = new URLSearchParams(window.location.search);
    const projectIdToOpen = urlParams.get('open');

    if (projectIdToOpen && typeof openProjectDetail === 'function') {
        openProjectDetail(projectIdToOpen);

        // Vyčistíme URL, aby tam nezůstalo to ?open=... po refreshi
        window.history.replaceState({}, document.title, window.location.pathname);
    }
});



// --- CHYTRÁ NAVIGACE DO PROJEKTU ---
function goToFavoriteProject(projectId) {
    // Zjistíme, na jaké URL se zrovna nacházíme
    if (window.location.pathname.includes('/projects')) {
        // Už jsme na stránce projektů! Stačí zavolat tvou existující funkci.
        if (typeof openProjectDetail === 'function') {
            openProjectDetail(projectId);
        } else {
            console.error("Funkce openProjectDetail není na této stránce dostupná.");
        }
    } else {
        // Nejsme na projektech. Přesměrujeme uživatele a do URL přidáme parametr ?open=ID
        window.location.href = '/projects?open=' + projectId;
    }
}

window.toggleTaskStatus = function(taskId, isChecked) {
    const csrfToken = document.querySelector('meta[name="_csrf"]')?.getAttribute('content');
    const csrfHeader = document.querySelector('meta[name="_csrf_header"]')?.getAttribute('content');

    // --- NOVÉ: OKAMŽITÁ ZMĚNA VZHLEDU (Optimistic UI update) ---
    // Najdeme kartičku úkolu podle data-id
    const taskCard = document.querySelector(`.task-card[data-id="${taskId}"]`);
    if (taskCard) {
        if (isChecked) {
            taskCard.classList.add('completed'); // Přidá přeškrtnutí a styly hotového úkolu
        } else {
            taskCard.classList.remove('completed'); // Vrátí zpět do normálu
        }
    }

    // Pošleme dotaz na server pro uložení do databáze
    fetch(`/api/tasks/${taskId}/toggle`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            [csrfHeader]: csrfToken
        },
        body: JSON.stringify({ completed: isChecked })
    })
    .then(response => {
        if (!response.ok) {
            console.error("Chyba při ukládání stavu úkolu na serveru.");
            // Pokud by server hodil chybu, mohli bychom tu vizuální změnu vrátit zpět,
            // ale pro běžné použití tohle bohatě stačí.
        }
    })
    .catch(error => console.error("Chyba komunikace se serverem:", error));
};

// Místo velké animované fajfky teď ukážeme elegantní toast vpravo nahoře.
window.showSuccessFeedback = function(message) {
    if (typeof showToast === 'function') {
        showToast(message || 'Uloženo', 'success');
    }
}

// ==========================================
// UNIVERZÁLNÍ POTVRZOVACÍ DIALOG
// ==========================================
let currentConfirmAction = null;

window.showConfirmDialog = function(title, text, actionCallback) {
    document.getElementById('confirm-title').innerText = title;
    document.getElementById('confirm-text').innerText = text;
    currentConfirmAction = actionCallback;

    const overlay = document.getElementById('custom-confirm-overlay');
    // ZMĚNA: Použijeme 'flex', aby fungovalo vycentrování uprostřed obrazovky
    overlay.style.setProperty('display', 'flex', 'important');
    overlay.classList.remove('hidden');
};

window.closeConfirmDialog = function() {
    const overlay = document.getElementById('custom-confirm-overlay');
    overlay.style.setProperty('display', 'none', 'important');
    overlay.classList.add('hidden');
    currentConfirmAction = null;
};

window.executeConfirmAction = function() {
    if (currentConfirmAction) {
        currentConfirmAction();
    }
    closeConfirmDialog();
};

// ==========================================
// MAZÁNÍ ÚKOLU
// ==========================================
window.promptDeleteTask = function() {
    const taskId = document.getElementById('task-id-input').value;
    if (!taskId) return;

    showConfirmDialog(
        "Smazat úkol?",
        "Opravdu chcete tento úkol smazat? Zmizí ze všech nástěnek a akce je nevratná.",
        function() {
            // Callback, který se spustí po kliknutí na "Ano"
            const csrfToken = document.querySelector('meta[name="_csrf"]')?.getAttribute('content');
            const csrfHeader = document.querySelector('meta[name="_csrf_header"]')?.getAttribute('content');

            fetch(`/api/tasks/${taskId}`, {
                method: 'DELETE',
                headers: {
                    [csrfHeader]: csrfToken
                }
            })
            .then(res => {
                if (res.ok) {
                    closeTaskModal();
                    showSuccessFeedback();
                    // Bez reloadu – překreslíme jen aktuální pohled
                    if (typeof refreshTaskViews === 'function') {
                        refreshTaskViews();
                    } else {
                        setTimeout(() => window.location.reload(), 1000);
                    }
                } else {
                    showToast("Chyba při mazání úkolu.");
                }
            });
        }
    );
};


