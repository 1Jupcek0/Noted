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
    safelySetInputValue('detail-priority', ''); // OPRAVENO: Přidáno čištění priority
    safelySetInputValue('detail-created', '');
    safelySetInputValue('detail-deadline', '');
    safelySetInputValue('detail-owner', '');
    safelySetImage('detail-image', null);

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

                // OPRAVENO: Doplněny chybějící fallback textové argumenty
                safelySetSelectValue('detail-category', data.categoryId, data.category);
                safelySetSelectValue('detail-priority', data.priorityId, data.priority);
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

        // OPRAVENO: Přidána priorita do payloadu, který se odesílá do Javy
        const payload = {
            title: document.getElementById('project-title-input')?.value || '',
            description: document.getElementById('detail-desc')?.value || '',
            category: document.getElementById('detail-category')?.value || '',
            priority: document.getElementById('detail-priority')?.value || '',
            deadline: document.getElementById('detail-deadline')?.value || ''
        };

        if (!payload.title) {
            alert("Název projektu nesmí být prázdný!");
            return;
        }

        const method = projectId ? 'PUT' : 'POST';
        const url = projectId ? `/api/projects/${projectId}` : `/api/projects`;

        fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        })
        .then(response => {
            if (!response.ok) throw new Error("Chyba při ukládání");
            return response.json();
        })
        .then(data => {
            // Zavřeme panel a obnovíme stránku
            closeProjectDetail();
            window.location.reload();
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
    const prioritySelect = document.getElementById('detail-priority');

    // Pokud už v selectech něco máme (víc než jen výchozí "Vyberte..."), nestahujeme to znovu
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

    // Stáhneme priority
    const fetchPriorities = fetch('/api/projects/priorities')
        .then(res => res.json())
        .then(data => {
            if (prioritySelect) {
                data.forEach(prio => {
                    const option = document.createElement('option');
                    option.value = prio.id;
                    option.textContent = prio.nazev;
                    prioritySelect.appendChild(option);
                });
            }
        });

    // Vrátíme slib (Promise), že se obě věci stáhly
    return Promise.all([fetchCategories, fetchPriorities]);
}