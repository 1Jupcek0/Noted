// --- 1. POMOCNÉ FUNKCE ---

function formatDate(dateString) {
    if (!dateString) return '';

    const date = new Date(dateString);

    if (isNaN(date.getTime())) {
        return dateString.split('T')[0].split(' ')[0];
    }

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    return `${day}.${month}.${year}`;
}

function safelySetSelectValue(elementId, idValue, textValue) {
    const select = document.getElementById(elementId);
    if (!select) return;

    if (idValue) {
        select.value = idValue;
        if (select.value == idValue) return;
    }

    if (textValue) {
        for (let i = 0; i < select.options.length; i++) {
            if (select.options[i].text === textValue) {
                select.selectedIndex = i;
                return;
            }
        }
    }

    select.value = "";
}

function safelySetInputValue(elementId, value) {
    const element = document.getElementById(elementId);
    if (element) {
        element.value = value;
    } else {
        console.warn(`HTML element s ID '${elementId}' nebyl nalezen!`);
    }
}

function safelySetImage(elementId, base64Data) {
    const imgEl = document.getElementById(elementId);
    const placeholder = document.getElementById('image-placeholder');
    if (!imgEl) return;

    if (base64Data) {
        imgEl.src = 'data:image/jpeg;base64,' + base64Data;
        imgEl.style.display = 'block';
        if (placeholder) placeholder.style.display = 'none';
    } else {
        imgEl.removeAttribute('src');
        imgEl.style.display = 'none';
        if (placeholder) placeholder.style.display = 'flex';
    }
}

function clearProjectFields() {
    safelySetInputValue('project-title-input', '');
    safelySetInputValue('detail-desc', '');
    safelySetInputValue('detail-category', '');
    safelySetInputValue('detail-state', '');
    safelySetInputValue('detail-created', '');
    safelySetInputValue('detail-deadline', '');
    safelySetInputValue('detail-owner', '');
    safelySetImage('detail-image', null);

    document.getElementById('project-page').dataset.imageBase64 = '';

    const projectPage = document.getElementById('project-page');
    if (projectPage) {
        projectPage.dataset.currentProjectId = '';
    }
}

// --- 2. HLAVNÍ FUNKCE PRO PROJEKTY (OTEVÍRÁNÍ A ZAVÍRÁNÍ) ---
function openProjectDetail(projectId) {
    const projectPage = document.getElementById('project-page');
    if (projectPage) {
        projectPage.classList.remove('hidden');
    }

    if (!projectId) {
        console.error("Chybí ID projektu!");
        return;
    }

    projectPage.dataset.currentProjectId = projectId;

    loadDropdowns().then(() => {
        fetch(`/api/projects/${projectId}`)
            .then(response => {
                if (!response.ok) throw new Error(`Server vrátil chybu ${response.status}`);
                return response.json();
            })
            .then(data => {
                safelySetInputValue('project-title-input', data.title || '');
                safelySetInputValue('detail-desc', data.description || '');
                safelySetInputValue('detail-owner', data.owner || '');
                safelySetInputValue('detail-created', formatDate(data.createdAt));
                safelySetInputValue('detail-deadline', formatDate(data.deadline));
                safelySetImage('detail-image', data.imageBase64);

                safelySetSelectValue('detail-category', data.categoryId, data.category);
                safelySetSelectValue('detail-state', data.stateId, data.state);

                loadProjectBoard(projectId);
            })
            .catch(error => {
                console.error("Chyba při stahování detailu projektu:", error);
            });
    });
}

function openNewProjectModal() {
    const projectPage = document.getElementById('project-page');
    if (projectPage) {
        clearProjectFields();
        safelySetInputValue('detail-created', formatDate(new Date().toISOString()));

        const currentUserName = document.getElementById('current-user-full-name')?.value;
        safelySetInputValue('detail-owner', currentUserName || 'Nepřihlášený uživatel');

        setTimeout(() => {
            const titleInput = document.getElementById('project-title-input');
            if (titleInput) titleInput.value = '';
        }, 10);

        loadDropdowns().then(() => {
            projectPage.classList.remove('hidden');
        });
    }
}

function closeProjectDetail() {
    const projectPage = document.getElementById('project-page');
    if (projectPage) {
        projectPage.classList.add('hidden');
        clearProjectFields();
    }
}

// --- 3. EVENT LISTENERY (KLIKÁNÍ A KLÁVESNICE) ---

const closeBtn = document.getElementById('closeBtn');
if (closeBtn) {
    closeBtn.addEventListener('click', closeProjectDetail);
}

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
        closeProjectDetail();
    }
});

const saveProjectBtn = document.getElementById('saveProjectBtn');
if (saveProjectBtn) {
    saveProjectBtn.addEventListener('click', () => {
        const projectPage = document.getElementById('project-page');
        const projectId = projectPage.dataset.currentProjectId;

        const payload = {
            title: document.getElementById('project-title-input')?.value || '',
            description: document.getElementById('detail-desc')?.value || '',
            category: document.getElementById('detail-category')?.value || '',
            state: document.getElementById('detail-state')?.value || '',
            deadline: document.getElementById('detail-deadline')?.value || '',
            imageBase64: projectPage.dataset.imageBase64 || ''
        };

        if (!payload.title) {
            showToast("Název projektu nesmí být prázdný!");
            return;
        }

        const method = projectId ? 'PUT' : 'POST';
        const url = projectId ? `/api/projects/${projectId}` : `/api/projects`;

        const csrfToken = document.querySelector('meta[name="_csrf"]')?.getAttribute('content');
        const csrfHeader = document.querySelector('meta[name="_csrf_header"]')?.getAttribute('content');

        const requestHeaders = {
            'Content-Type': 'application/json'
        };

        if (csrfToken && csrfHeader) {
            requestHeaders[csrfHeader] = csrfToken;
        }

        fetch(url, {
            method: method,
            headers: requestHeaders,
            body: JSON.stringify(payload)
        })
        .then(response => {
            if (!response.ok) throw new Error("Chyba při ukládání: " + response.status);
            showSuccessFeedback();

            return response.json();
        })
        .then(data => {
            if (data && data.id) {
                document.getElementById('project-page').dataset.currentProjectId = data.id;
            }
        })
        .catch(error => {
            console.error("Chyba:", error);
            showToast("Nepodařilo se uložit projekt.");
        });
    });
}

// --- FUNKCE PRO NAČTENÍ ČÍSELNÍKŮ ---
function loadDropdowns() {
    const categorySelect = document.getElementById('detail-category');
    const stateSelect = document.getElementById('detail-state');

    if (categorySelect && categorySelect.options.length > 1) {
        return Promise.resolve();
    }

    const fetchCategories = fetch('/api/projects/categories')
        .then(res => res.json())
        .then(data => {
            if (categorySelect) {
                data.forEach(cat => {
                    const option = document.createElement('option');
                    option.value = cat.id;
                    option.textContent = cat.nazev;
                    categorySelect.appendChild(option);
                });
            }
        });

    const fetchStates = fetch('/api/projects/states')
        .then(res => res.json())
        .then(data => {
            if (stateSelect) {
                data.forEach(state => {
                    const option = document.createElement('option');
                    option.value = state.id;
                    option.textContent = state.nazev;
                    stateSelect.appendChild(option);
                });
            }
        });

    return Promise.all([fetchCategories, fetchStates]);
}

// --- ZPRACOVÁNÍ OBRÁZKŮ ---
function processImageFile(file) {
    if (!file.type.startsWith('image/')) {
        showToast('Prosím vyberte pouze obrázek.');
        return;
    }
    const reader = new FileReader();
    reader.onload = function(e) {
        const dataUrl = e.target.result;
        const base64Data = dataUrl.split(',')[1];

        const imgEl = document.getElementById('detail-image');
        imgEl.src = dataUrl;
        imgEl.style.display = 'block';
        const placeholder = document.getElementById('image-placeholder');
        if (placeholder) placeholder.style.display = 'none';
        document.getElementById('project-page').dataset.imageBase64 = base64Data;
    };
    reader.readAsDataURL(file);
}

const uploadZone = document.getElementById('image-upload-zone');
const fileInput = document.getElementById('image-file-input');

if (uploadZone && fileInput) {
    uploadZone.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) processImageFile(e.target.files[0]);
    });

    uploadZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadZone.classList.add('drag-over');
    });

    uploadZone.addEventListener('dragleave', (e) => {
        e.preventDefault();
        uploadZone.classList.remove('drag-over');
    });

    uploadZone.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadZone.classList.remove('drag-over');
        if (e.dataTransfer.files.length > 0) {
            processImageFile(e.dataTransfer.files[0]);
        }
    });
}

// ==========================================
// KANBAN BOARD V DETAILU PROJEKTU
// ==========================================

function loadProjectBoard(projectId) {
    const boardContainer = document.getElementById('project-board-container');
    const addBtnWrapper = boardContainer.querySelector('.add-column-wrapper');

    // Vyčistíme staré sloupce (kromě tlačítka na přidání sloupce)
    Array.from(boardContainer.querySelectorAll('.column')).forEach(col => col.remove());

    fetch(`/api/projects/${projectId}/tasks`)
        .then(res => {
            if(!res.ok) throw new Error("Chyba načítání z backendu");
            return res.json();
        })
        .then(sloupceSUkoly => {
            let dataToIterate = sloupceSUkoly;
            if (!dataToIterate || Object.keys(dataToIterate).length === 0) {
                dataToIterate = { "K vyřízení": [] };
            }

            for (const [nazevSloupce, ukoly] of Object.entries(dataToIterate)) {

                const newColumn = document.createElement('div');
                newColumn.className = 'column';
                newColumn.dataset.swimline = nazevSloupce;

                let tasksHtml = '';
                if (Array.isArray(ukoly)) {
                    ukoly.forEach(ukol => {
                        const isCompleted = ukol.splneno === 'A';
                        tasksHtml += `
                            <article class="task-card ${isCompleted ? 'completed' : ''}"
                                     data-id="${ukol.id}"
                                     onclick="editTask(${ukol.id})">
                                <div class="task-main">
                                    <label class="checkbox-wrapper" onclick="event.stopPropagation()">
                                        <input type="checkbox" ${isCompleted ? 'checked' : ''} onchange="toggleTaskStatus(${ukol.id}, this.checked)">
                                        <span class="custom-checkbox"></span>
                                    </label>
                                    <div class="task-content">${ukol.nazev}</div>
                                </div>
                            </article>
                        `;
                    });
                }

                newColumn.innerHTML = `
                    <input class="column-header shadow-input" value="${nazevSloupce}" placeholder="(Nepojmenovaný sloupec)">
                    <div class="task-list-container">
                        ${tasksHtml}
                        <div class="add-task-inline" onclick="openNewTaskModalWithProject(${projectId}, this)">
                            <i class="fa-solid fa-plus"></i>Přidat úkol
                        </div>
                    </div>
                `;

                boardContainer.insertBefore(newColumn, addBtnWrapper);

                const containerForDrop = newColumn.querySelector('.task-list-container');
                if (typeof initializeSortable === "function") {
                    initializeSortable(containerForDrop);
                }
            }
        })
        .catch(err => console.error("Nelze načíst board:", err));
}

function createNewProjectColumn() {
    const boardContainer = document.getElementById('project-board-container');
    const addBtnWrapper = boardContainer.querySelector('.add-column-wrapper');

    const newColumn = document.createElement('div');
    newColumn.className = 'column';

    const projectPage = document.getElementById('project-page');
    const currentProjectId = projectPage ? projectPage.dataset.currentProjectId : null;

    newColumn.innerHTML = `
        <input class="column-header shadow-input" value="Nový sloupec" placeholder="Zadejte název sloupce...">
        <div class="task-list-container"></div>
        <div class="add-task-inline" onclick="openNewTaskModalWithProject(${currentProjectId}, this)">
            <i class="fa-solid fa-plus"></i>Přidat úkol
        </div>
    `;

    boardContainer.insertBefore(newColumn, addBtnWrapper);

    if (typeof initializeSortable === "function") {
        initializeSortable(newColumn.querySelector('.task-list-container'));
    }

    const headerInput = newColumn.querySelector('.column-header');
    if(headerInput) {
        headerInput.focus();
        headerInput.select();
    }
}

function openNewTaskModalWithProject(projectId, buttonElement) {
    // Kontrola: úkol nelze přidat do projektu, který ještě nebyl uložen
    const pid = projectId || document.getElementById('project-page')?.dataset.currentProjectId;
    if (!pid || pid === 'null' || pid === 'undefined') {
        if (typeof showToast === 'function') {
            showToast('Nejdřív projekt ulož – teprve pak do něj půjde přidávat úkoly.', 'warning');
        }
        return;
    }
    projectId = pid;

    openNewTaskModal();

    // 1. DYNAMICKÉ ZÍSKÁNÍ NÁZVU SLOUPCE (podle toho, co uživatel reálně napsal)
    let swimlaneName = "";
    if (typeof buttonElement === 'string') {
        swimlaneName = buttonElement;
    } else if (buttonElement && buttonElement.closest) {
        // Najdeme nejbližší sloupec a z něj vytáhneme aktuální hodnotu inputu
        const column = buttonElement.closest('.column');
        if (column) {
            const headerInput = column.querySelector('.column-header');
            if (headerInput && headerInput.value.trim() !== '') {
                swimlaneName = headerInput.value.trim();
            }
        }
    }

    // 2. NASTAVENÍ PROJEKTU V MODALU
    const projInput = document.getElementById('task-project-input');
    if (projInput) {
        let optionExists = Array.from(projInput.options).some(opt => opt.value == projectId);

        if (!optionExists) {
            const title = document.getElementById('project-title-input').value || "Tento projekt";
            const newOption = new Option(title, projectId);
            projInput.add(newOption);
        }

        projInput.value = projectId;
    }

    // 3. NASTAVENÍ SLOUPCE V MODALU
    const swimlineInput = document.getElementById('task-swimline-input') || document.getElementById('task-swimlane-input');
    if (swimlineInput) {
        swimlineInput.value = swimlaneName;
    } else {
        console.warn("Nenalezen input pro swimline (sloupec) v modalu pro vytvoření úkolu!");
    }
}

document.addEventListener('DOMContentLoaded', () => {
    // Přečteme parametry z URL
    const urlParams = new URLSearchParams(window.location.search);
    const projectIdToOpen = urlParams.get('open');

    if (projectIdToOpen) {
        // Zavoláme tvoji otevírací funkci
        openProjectDetail(projectIdToOpen);

        // Vizuální "fígl" - vyčistíme to ID z URL lišty prohlížeče,
        // aby to vypadalo hezky čistě (např. jen /projects) a neotevíralo se to znovu při F5
        window.history.replaceState({}, document.title, window.location.pathname);
    }
});

function toggleFavorite(event, projectId) {
    event.stopPropagation();

    const starIcon = event.currentTarget;
    const csrfToken = document.querySelector('meta[name="_csrf"]')?.getAttribute('content');
    const csrfHeader = document.querySelector('meta[name="_csrf_header"]')?.getAttribute('content');

    fetch(`/api/projects/${projectId}/favorite`, {
        method: 'POST',
        headers: {
            [csrfHeader]: csrfToken
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.isFavorite) {
            starIcon.classList.add('favorite');
            // ZMĚNA: Přidáme projekt do sidebaru!
            addProjectToSidebar(data.id, data.nazev);
        } else {
            starIcon.classList.remove('favorite');
            // ZMĚNA: Smažeme projekt ze sidebaru!
            removeProjectFromSidebar(data.id);
        }
    })
    .catch(error => console.error("Chyba při ukládání oblíbeného projektu:", error));
}

// --- NOVÉ POMOCNÉ FUNKCE PRO SIDEBAR ---

function addProjectToSidebar(id, nazev) {
    const ul = document.getElementById('sidebar-fav-list');
    if (!ul) return;

    // Pokud už tam je, neděláme nic
    if (document.getElementById('sidebar-fav-' + id)) return;

    // Schováme/Smažeme hlášku "Žádné oblíbené projekty"
    const emptyMsg = document.getElementById('empty-fav-msg');
    if (emptyMsg) emptyMsg.style.display = 'none';

    // Vytvoříme nové HTML pro položku v sidebaru
    const li = document.createElement('li');
    li.className = 'nav-item projectItem';
    li.id = 'sidebar-fav-' + id;
    li.style.cursor = 'pointer';
    li.onclick = () => goToFavoriteProject(id); // Použije tu tvou chytrou navigaci

    li.innerHTML = `
        <i class="fa-solid fa-star" style="color: gold; margin-right: 8px; font-size: 12px;"></i>
        <span>${nazev}</span>
    `;

    ul.appendChild(li);
}

function removeProjectFromSidebar(id) {
    // Najdeme projekt v sidebaru a smazeme ho
    const li = document.getElementById('sidebar-fav-' + id);
    if (li) {
        li.remove();
    }

    // Pokud to byl poslední projekt a seznam je teď prázdný, vrátíme hlášku
    const ul = document.getElementById('sidebar-fav-list');
    if (ul && ul.querySelectorAll('.projectItem').length === 0) {
        let emptyMsg = document.getElementById('empty-fav-msg');
        if (emptyMsg) {
            emptyMsg.style.display = 'block'; // Znovu ukážeme skrytou hlášku
        } else {
            // Nebo ji vytvoříme, pokud úplně chybí
            ul.innerHTML = `<li class="nav-item" id="empty-fav-msg" style="color: #666; font-style: italic; font-size: 14px; padding-left: 20px;">Žádné oblíbené projekty</li>`;
        }
    }
}

window.promptDeleteProject = function() {
    const projectPage = document.getElementById('project-page');
    const projectId = projectPage ? projectPage.dataset.currentProjectId : null;

    if (!projectId) return;

    showConfirmDialog(
        "Smazat projekt?",
        "Opravdu chcete smazat tento projekt? Všechny úkoly v něm budou rovněž ztraceny!",
        function() {
            const csrfToken = document.querySelector('meta[name="_csrf"]')?.getAttribute('content');
            const csrfHeader = document.querySelector('meta[name="_csrf_header"]')?.getAttribute('content');

            fetch(`/api/projects/${projectId}`, {
                method: 'DELETE',
                headers: {
                    [csrfHeader]: csrfToken
                }
            })
            .then(res => {
                if (res.ok) {
                    closeProjectDetail();
                    showSuccessFeedback();
                    setTimeout(() => window.location.href = '/Project', 1000); // Návrat na seznam projektů
                } else {
                    showToast("Projekt se nepodařilo smazat.");
                }
            });
        }
    );
};