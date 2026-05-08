document.addEventListener('DOMContentLoaded', function () {
    // Najdeme všechny existující sloupce po načtení stránky a zaktivujeme v nich drag & drop
    const taskContainers = document.querySelectorAll('.task-list-container');
    taskContainers.forEach(container => {
        initializeSortable(container);
    });
});

// ==========================================
// DRAG & DROP LOGIKA (SORTABLE.JS)
// ==========================================

function initializeSortable(container) {
    new Sortable(container, {
        group: 'kanban',
        animation: 150,
        ghostClass: 'sortable-ghost',

        onEnd: function (evt) {
            const newColumn = evt.to.closest('.column');

            // VYLEPŠENÍ: Čteme název sloupce přímo z toho inputu, kam uživatel píše!
            const headerInput = newColumn.querySelector('.column-header');
            let newSwimlaneName = headerInput ? headerInput.value.trim() : "";

            // Záchrana: Pokud uživatel sloupec nepojmenuje, dáme výchozí název
            if (!newSwimlaneName) {
                newSwimlaneName = "Nezatříděné";
            }

            // Posbíráme všechna ID úkolů v tomto sloupci (v jejich novém pořadí)
            const taskCards = newColumn.querySelectorAll('.task-card');
            const orderedTaskIds = Array.from(taskCards).map(card => card.getAttribute('data-id'));

            console.log(`Aktualizuji sloupec: ${newSwimlaneName} s novým pořadím:`, orderedTaskIds);

            const csrfToken = document.querySelector('meta[name="_csrf"]').getAttribute('content');
            const csrfHeader = document.querySelector('meta[name="_csrf_header"]').getAttribute('content');

            // Pošleme nové pořadí a nový název sloupce do Spring Boot API
            fetch('/api/tasks/reorder', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    [csrfHeader]: csrfToken
                },
                body: JSON.stringify({
                    swimlane: newSwimlaneName,
                    taskIds: orderedTaskIds
                })
            })
            .then(response => {
                if (!response.ok) {
                    console.error("Nepodařilo se uložit nové pořadí úkolů.");
                }
            })
            .catch(error => {
                console.error("Chyba sítě při přesunu úkolu:", error);
            });
        }
    });
}


// ==========================================
// VYTVÁŘENÍ NOVÝCH SLOUPCŮ (SWIMLANES)
// ==========================================
function createNewColumn() {
    const boardContainer = document.querySelector('.board-container');
    const addBtnWrapper = document.querySelector('.add-column-wrapper');

    // 1. Vytvoříme nový HTML element pro sloupec
    const newColumn = document.createElement('div');
    newColumn.className = 'column';

    // 2. Naplníme ho HTML strukturou - ZDE JE ZMĚNA VE value=""
       newColumn.innerHTML = `
        <input class="column-header shadow-input" value="Nepojmenovaný sloupec" placeholder="Zadejte název sloupce...">
        <div class="task-list-container" style="min-height: 60px; padding-bottom: 10px;">
            </div>
        <div class="add-task-inline" onclick="openNewTaskModal(this)">
            <i class="fa-solid fa-plus"></i>Přidat úkol
        </div>
    `;

    // 3. Vložíme sloupec na nástěnku těsně před to tlačítko "Přidat sloupec"
    boardContainer.insertBefore(newColumn, addBtnWrapper);

    // 4. Zaktivujeme drag & drop pro tento nový, prázdný sloupec
    const newDropZone = newColumn.querySelector('.task-list-container');
    initializeSortable(newDropZone);

    // 5. Automaticky zaostříme (focus) na ten nový input a označíme text,
    // aby ho uživatel mohl rovnou přepsat!
    const headerInput = newColumn.querySelector('.column-header');
    headerInput.focus();
    headerInput.select(); // Označí text "Nepojmenovaný sloupec", takže hned jak uživatel začne psát, text se přemaže
}
// ==========================================
// ZOBRAZENÍ / SKRYTÍ FORMULÁŘE
// ==========================================

function showTaskModal() {
    const overlay = document.getElementById('project-overlay');
    overlay.style.display = 'flex';
    document.getElementById('newTaskBox').style.display = 'block';
}

function closeTaskModal() {
    document.getElementById('project-overlay').style.display = 'none';
    document.getElementById('newTaskBox').style.display = 'none';
}

function addNewTaskCancle() {
    closeTaskModal();
}


// ==========================================
// PŘÍPRAVA FORMULÁŘE PRO NOVÝ/EXISTUJÍCÍ ÚKOL
// ==========================================
function openNewTaskModal(buttonElement) {
    document.getElementById('task-id-input').value = '';
    document.getElementById('task-add-title').value = '';
    document.getElementById('task-desc-input').value = '';

    document.getElementById('task-priority-input').value = '';
    document.getElementById('task-project-input').value = '';
    document.getElementById('task-type-input').value = 'JEDNORAZOVY_UKOL';

    // --- NOVÉ: Získání názvu sloupce (funguje v Inboxu i Projektech) ---
    let swimlaneName = "Nezatříděné";
    if (typeof buttonElement === 'string') {
        swimlaneName = buttonElement;
    } else if (buttonElement && buttonElement.closest) {
        const column = buttonElement.closest('.column');
        if (column) {
            const headerInput = column.querySelector('.column-header');
            if (headerInput && headerInput.value.trim() !== '') {
                swimlaneName = headerInput.value.trim();
            }
        }
    }

    // Uložíme název sloupce do nového skrytého inputu
    const swimInput = document.getElementById('task-swimline-input');
    if (swimInput) swimInput.value = swimlaneName;
    // ------------------------------------

    document.querySelector('.task-bottom-input .add').textContent = 'Přidat úkol';
    showTaskModal();
}

function editTask(taskId) {
    fetch(`/api/tasks/${taskId}`)
        .then(response => response.json())
        .then(task => {
            document.getElementById('task-id-input').value = task.id;
            document.getElementById('task-add-title').value = task.nazev;
            document.getElementById('task-desc-input').value = task.popis || '';

            document.getElementById('task-priority-input').value = task.idPriority || '';
            document.getElementById('task-project-input').value = task.idProjektu || '';
            document.getElementById('task-type-input').value = task.typUkolu || 'JEDNORAZOVY_UKOL';

            document.querySelector('.task-bottom-input .add').textContent = 'Uložit změny';
            showTaskModal();
        })
        .catch(error => console.error("Chyba při stahování dat úkolu:", error));
}


// ==========================================
// ULOŽENÍ ÚKOLU DO DATABÁZE
// ==========================================

function saveTask() {
    const id = document.getElementById('task-id-input').value;
    const title = document.getElementById('task-add-title').value;
    const desc = document.getElementById('task-desc-input').value;
    const priorityId = document.getElementById('task-priority-input').value;
    const projectId = document.getElementById('task-project-input').value;
    const taskType = document.getElementById('task-type-input').value;

    // --- NOVÉ: Přečteme název sloupce z HTML ---
    const swimlane = document.getElementById('task-swimline-input')?.value || 'Nezatříděné';

    if (!title.trim()) {
        alert('Prosím, vyplňte název úkolu.');
        return;
    }

    if (!projectId) {
        alert('Prosím, vyberte do jakého projektu (nebo schránky) úkol patří!');
        return;
    }

    const csrfToken = document.querySelector('meta[name="_csrf"]').getAttribute('content');
    const csrfHeader = document.querySelector('meta[name="_csrf_header"]').getAttribute('content');

    const payload = {
        id: id ? parseInt(id) : null,
        title: title,
        description: desc,
        priorityId: priorityId ? parseInt(priorityId) : null,
        projectId: projectId ? parseInt(projectId) : null,
        taskType: taskType,
        swimlane: swimlane // --- NOVÉ: Přidáno do payloadu pro backend! ---
    };

    fetch('/api/tasks/save', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            [csrfHeader]: csrfToken
        },
        body: JSON.stringify(payload)
    })
    .then(response => {
        if (response.ok) {
            closeTaskModal();
            // 2. Podíváme se, jestli je zrovna otevřený velký modal projektu
            const projectPage = document.getElementById('project-page');
            const isProjectOpen = projectPage && !projectPage.classList.contains('hidden');

            if (isProjectOpen) {
                // JSME V PROJEKTU: Neobnovujeme stránku! Jen potichu překreslíme sloupce.
                const currentProjectId = projectPage.dataset.currentProjectId;
                if (currentProjectId) {
                    loadProjectBoard(currentProjectId);
                }
            } else {
                // JSME V INBOXU: Zde tvrdý refresh zatím necháme (nebo si ho časem taky můžeš předělat na potichý)
                window.location.reload();
            }
        } else {
            alert("Nastala chyba při ukládání úkolu. Zkontrolujte vyplněná data.");
            console.error("Server vrátil chybu při ukládání.");
        }
    })
    .catch(error => console.error("Chyba při komunikaci se serverem:", error));
}