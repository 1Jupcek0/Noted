document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('searchInput');
    const searchList = document.getElementById('searchList');
    let debounceTimer;

    // Pokud jsme na stránce s vyhledáváním
    if (searchInput && searchList) {
        searchInput.addEventListener('input', (e) => {
            clearTimeout(debounceTimer);
            const query = e.target.value.trim();

            if (query.length === 0) {
                searchList.innerHTML = ''; // Vyprázdníme, když se hledání smaže
                return;
            }

            // Počkáme 300ms po posledním stisku klávesy
            debounceTimer = setTimeout(() => {
                fetchSearchResults(query);
            }, 300);
        });
    }

    function fetchSearchResults(query) {
        fetch(`/api/search?q=${encodeURIComponent(query)}`)
            .then(res => res.json())
            .then(data => {
                renderResults(data);
            })
            .catch(err => console.error("Chyba hledání:", err));
    }

    function renderResults(results) {
        searchList.innerHTML = '';

        if (results.length === 0) {
            searchList.innerHTML = '<div style="color: #666; text-align: center; margin-top: 20px;">Žádné výsledky nenalezeny.</div>';
            return;
        }

        results.forEach(item => {
            const card = document.createElement('div');
            card.className = 'search-card';
            card.style.cursor = 'pointer'; // Aby to vypadalo, že se na to dá kliknout

            // Připravíme si popis (pokud existuje).
            // white-space: pre-wrap; zajistí, že odřádkování z DB (tvoje odrážky) se zobrazí správně.
            const descHtml = item.description
                ? `<p class="search-description" style="white-space: pre-wrap;">${item.description}</p>`
                : '';

            if (item.type === 'PROJECT') {
                // --- KARTIČKA PROJEKTU ---
                const imgSrc = item.imageBase64 ? `data:image/jpeg;base64,${item.imageBase64}` : '/assets/pics/ProjectWorkImg.jpg';

                card.innerHTML = `
                    <img class="search-card-img" src="${imgSrc}">
                    <div>
                        <div class="search-header">${item.title}</div>
                        ${descHtml}
                    </div>
                `;

                // Kliknutí otevře projekt (pomocí tvé globální funkce)
                card.onclick = () => window.goToFavoriteProject(item.id);

            } else if (item.type === 'TASK') {
                // --- KARTIČKA ÚKOLU ---
                const checkedAttr = item.completed ? 'checked' : '';

                card.innerHTML = `
                    <label class="checkbox-wrapper" onclick="event.stopPropagation()">
                        <input type="checkbox" ${checkedAttr} onchange="toggleTaskStatus(${item.id}, this.checked)">
                        <span class="custom-checkbox"></span>
                    </label>
                    <div>
                        <div class="search-header">${item.title}</div>
                        ${descHtml}
                    </div>
                `;

                // Kliknutí na kartu otevře editaci úkolu (Modal)
                card.onclick = () => {
                    if (typeof editTask === 'function') {
                        editTask(item.id);
                    } else {
                        console.error("Funkce editTask není definovaná!");
                    }
                };
            }

            searchList.appendChild(card);
        });
    }
});