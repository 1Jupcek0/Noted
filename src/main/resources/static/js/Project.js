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

// Nová funkce speciálně pro rozbalovací seznamy (selecty)
function safelySetSelectValue(elementId, idValue, textValue) {
    const select = document.getElementById(elementId);
    if (!select) return;

    // 1. Pokus: Nastavit podle ID (např. 2)
    if (idValue) {
        select.value = idValue;
        // Pokud se výběr chytil (není prázdný), končíme
        if (select.value == idValue) return;
    }

    // 2. Pokus (Fallback): Pokud Java posílá text (např. "Úklid"), najdeme ho a vybereme
    if (textValue) {
        for (let i = 0; i < select.options.length; i++) {
            if (select.options[i].text === textValue) {
                select.selectedIndex = i;
                return;
            }
        }
    }

    // Pokud se nepovedlo ani jedno, necháme tam "Vyberte..."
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
    if (imgEl) {
        if (base64Data) {
            imgEl.src = 'data:image/jpeg;base64,' + base64Data;
        } else {
            imgEl.src = '/assets/pics/ProjectWorkImg.jpg'; // Výchozí obrázek
        }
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

    // NEJDŘÍV NAČTEME ČÍSELNÍKY...
    loadDropdowns().then(() => {
        // ...A AŽ PAK STÁHNEME DATA PROJEKTU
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

        // Zde prostě jen načteme číselníky, aby byly roletky připravené na výběr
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

// Zavření přes křížek
const closeBtn = document.getElementById('closeBtn');
if (closeBtn) {
    closeBtn.addEventListener('click', closeProjectDetail);
}

// Zavření přes klávesu Escape
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
        closeProjectDetail();
    }
});

// Ukládání projektu (Nový i Editace)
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
            alert("Název projektu nesmí být prázdný!");
            return;
        }

        const method = projectId ? 'PUT' : 'POST';
        const url = projectId ? `/api/projects/${projectId}` : `/api/projects`;

        // 1. Vytáhneme CSRF token z HTML hlavičky
        const csrfToken = document.querySelector('meta[name="_csrf"]')?.getAttribute('content');
        const csrfHeader = document.querySelector('meta[name="_csrf_header"]')?.getAttribute('content');

        // 2. Připravíme hlavičky
        const requestHeaders = {
            'Content-Type': 'application/json'
        };

        // 3. Pokud token existuje, přidáme ho do hlaviček
        if (csrfToken && csrfHeader) {
            requestHeaders[csrfHeader] = csrfToken;
        }

        // 4. Odešleme s tokenem
        fetch(url, {
            method: method,
            headers: requestHeaders, // Použijeme naše nové hlavičky
            body: JSON.stringify(payload)
        })
        .then(response => {
            if (!response.ok) throw new Error("Chyba při ukládání: " + response.status);
            return response.json();
        })
        .then(data => {
            if (data && data.id) {
                document.getElementById('project-page').dataset.currentProjectId = data.id;
            }
        })
        .catch(error => {
            console.error("Chyba:", error);
            alert("Nepodařilo se uložit projekt.");
        });
    });
}

// --- 4. FUNKCE PRO VNITŘNÍ ÚKOLY (TASK LOGIC) ---

function openNewTaskModal() {
    const taskBox = document.getElementById('project-inner-taskBox');
    if (taskBox) {
        taskBox.style.display = 'block';
    }
}

function addNewTaskCancle() {
    const taskBox = document.getElementById('project-inner-taskBox');
    if (taskBox) {
        taskBox.style.display = 'none';
        const titleInput = taskBox.querySelector('.task-title');
        const descInput = taskBox.querySelector('.task-desc');
        if (titleInput) titleInput.value = '';
        if (descInput) descInput.value = '';
    }
}

function saveTask() {
    const taskBox = document.getElementById('project-inner-taskBox');
    if (!taskBox) return;

    const titleInput = taskBox.querySelector('.task-title');
    const descInput = taskBox.querySelector('.task-desc');

    if (titleInput && titleInput.value.trim() === '') {
        alert("Task title cannot be empty!");
        return;
    }

    console.log("Saving new task:", {
        title: titleInput ? titleInput.value : '',
        description: descInput ? descInput.value : ''
    });

    // TODO: Zde pak bude fetch pro uložení úkolu do DB

    addNewTaskCancle();
    alert("Úkol byl zpracován (zatím jen ve frontendu).");
}

// --- FUNKCE PRO NAČTENÍ ČÍSELNÍKŮ ---
function loadDropdowns() {
    const categorySelect = document.getElementById('detail-category');
    const stateSelect = document.getElementById('detail-state');

    if (categorySelect && categorySelect.options.length > 1) {
        return Promise.resolve();
    }

    // Stáhneme kategorie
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

    // OPRAVENO: Stáhneme stavy (ne priority) z endpointu /states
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

    // OPRAVENO: Vrátíme slib (Promise) pro kategorie a stavy
    return Promise.all([fetchCategories, fetchStates]);
}

function processImageFile(file) {
    if (!file.type.startsWith('image/')) {
        alert('Prosím vyberte pouze obrázek.');
        return;
    }
    const reader = new FileReader();
    reader.onload = function(e) {
        const dataUrl = e.target.result;
        // Uřízneme hlavičku "data:image/jpeg;base64," protože backend chce jen čistý Base64 kód
        const base64Data = dataUrl.split(',')[1];

        // Okamžitě zobrazíme obrázek uživateli
        document.getElementById('detail-image').src = dataUrl;

        // Uložíme Base64 do paměti stránky, aby si ho vyzvedlo tlačítko "Uložit"
        document.getElementById('project-page').dataset.imageBase64 = base64Data;
    };
    reader.readAsDataURL(file);
}

const uploadZone = document.getElementById('image-upload-zone');
const fileInput = document.getElementById('image-file-input');

if (uploadZone && fileInput) {
    // Po kliknutí na zónu simulujeme kliknutí na skrytý input
    uploadZone.addEventListener('click', () => fileInput.click());

    // Pokud uživatel vybere soubor přes dialog
    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) processImageFile(e.target.files[0]);
    });

    // Eventy pro Drag & Drop
    uploadZone.addEventListener('dragover', (e) => {
        e.preventDefault(); // Nutné povolit drop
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