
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
