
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

window.showSuccessFeedback = function() {
    let overlay = document.getElementById('success-feedback-overlay');

    // Pokud element na stránce ještě není, vygenerujeme ho dynamicky do <body>
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'success-feedback-overlay';
        overlay.className = 'success-feedback-overlay hidden';
        overlay.innerHTML = `
            <div class="success-checkmark-wrapper">
                <div class="check-icon">
                    <span class="icon-line line-tip"></span>
                    <span class="icon-line line-long"></span>
                    <div class="icon-circle"></div>
                    <div class="icon-fix"></div>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);
    }

    // Malý trik, aby prohlížeč zaregistroval přidání do DOMu před spuštěním animace
    void overlay.offsetWidth;

    // Zobrazíme fajfku
    overlay.classList.remove('hidden');

    // Za 1 vteřinu (1000 ms) ji opět skryjeme
    setTimeout(() => {
        overlay.classList.add('hidden');
    }, 1000);
}