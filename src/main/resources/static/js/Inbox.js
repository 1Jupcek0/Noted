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

            // Čteme název sloupce přímo z toho inputu, kam uživatel píše!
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

            const csrfToken = document.querySelector('meta[name="_csrf"]')?.getAttribute('content');
            const csrfHeader = document.querySelector('meta[name="_csrf_header"]')?.getAttribute('content');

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

    // 2. Naplníme ho HTML strukturou - ZMĚNA: onclick="openNewTaskModal(this)"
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
    if (typeof initializeSortable === "function") {
        initializeSortable(newDropZone);
    }

    // 5. Automaticky zaostříme (focus) na ten nový input a označíme text,
    // aby ho uživatel mohl rovnou přepsat!
    const headerInput = newColumn.querySelector('.column-header');
    if(headerInput) {
        headerInput.focus();
        headerInput.select();
    }
}

// ==========================================
// ZOBRAZENÍ / SKRYTÍ FORMULÁŘE (MODALU)
// ==========================================

function showTaskModal() {
    const overlay = document.getElementById('project-overlay');
    if(overlay) overlay.style.display = 'flex';
    const box = document.getElementById('newTaskBox');
    if(box) box.style.display = 'block';
}

function closeTaskModal() {
    const overlay = document.getElementById('project-overlay');
    if(overlay) overlay.style.display = 'none';
    const box = document.getElementById('newTaskBox');
    if(box) box.style.display = 'none';
}

function addNewTaskCancle() {
    closeTaskModal();
}

// ==========================================
// POMOCNÁ FUNKCE PRO NASTAVENÍ SELECTU PODLE TEXTU
// ==========================================
function setSelectByText(selectId, textToFind) {
    const select = document.getElementById(selectId);
    if (!select) return;

    for (let i = 0; i < select.options.length; i++) {
        if (select.options[i].text.trim().toLowerCase() === textToFind.trim().toLowerCase()) {
            select.selectedIndex = i;
            return;
        }
    }
}

// ==========================================
// PŘÍPRAVA FORMULÁŘE PRO NOVÝ ÚKOL
// ==========================================
function openNewTaskModal(buttonElement) {
    document.getElementById('task-delete-btn').style.display = 'none';
    // 1. Vyčištění předchozích textů
    document.getElementById('task-id-input').value = '';
    document.getElementById('task-add-title').value = '';
    document.getElementById('task-desc-input').value = '';

    // 2. Nastavení VÝCHOZÍCH HODNOT
    document.getElementById('task-type-input').value = 'JEDNORAZOVY_UKOL';
    setSelectByText('task-priority-input', 'Základní');
    setSelectByText('task-project-input', 'Schránka');

    // Vyčištění termínu úkolu
    const dueInput = document.getElementById('task-due-input');
    const dueEndInput = document.getElementById('task-due-end-input');
    if (dueInput) dueInput.value = '';
    if (dueEndInput) dueEndInput.value = '';

    // 3. Dynamické získání názvu sloupce (funguje z Inboxu i nově vytvořeného sloupce)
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

    // Uložíme název sloupce do skrytého inputu
    const swimInput = document.getElementById('task-swimline-input');
    if (swimInput) swimInput.value = swimlaneName;

    const submitBtn = document.querySelector('.task-bottom-input .add');
    if (submitBtn) submitBtn.textContent = 'Přidat úkol';

    showTaskModal();
}

// ==========================================
// PŘÍPRAVA FORMULÁŘE PRO ÚPRAVU (EDITACI) EXISTUJÍCÍHO ÚKOLU
// ==========================================
function editTask(taskId) {
    document.getElementById('task-delete-btn').style.display = 'block';
    fetch(`/api/tasks/${taskId}`)
        .then(response => response.json())
        .then(task => {
            document.getElementById('task-id-input').value = task.id;
            document.getElementById('task-add-title').value = task.nazev;
            document.getElementById('task-desc-input').value = task.popis || '';

            document.getElementById('task-priority-input').value = task.idPriority || '';
            document.getElementById('task-project-input').value = task.idProjektu || '';
            document.getElementById('task-type-input').value = task.typUkolu || 'JEDNORAZOVY_UKOL';

            // DŮLEŽITÉ: Při editaci zachováme aktuální sloupec úkolu
            const swimInput = document.getElementById('task-swimline-input');
            if (swimInput) swimInput.value = task.swimline || 'Nezatříděné';

            // Termín úkolu (LocalDateTime přichází jako ISO řetězec "2026-06-24T16:00:00")
            const dueInput = document.getElementById('task-due-input');
            const dueEndInput = document.getElementById('task-due-end-input');
            if (dueInput) dueInput.value = task.datumTerminu ? task.datumTerminu.slice(0, 16) : '';
            if (dueEndInput) dueEndInput.value = task.datumTerminuDo ? task.datumTerminuDo.slice(0, 16) : '';

            const submitBtn = document.querySelector('.task-bottom-input .add');
            if(submitBtn) submitBtn.textContent = 'Uložit změny';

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

    // Přečteme název sloupce z nového skrytého HTML inputu
    const swimlane = document.getElementById('task-swimline-input')?.value || 'Nezatříděné';

    if (!title.trim()) {
        alert('Prosím, vyplňte název úkolu.');
        return;
    }

    if (!projectId) {
        alert('Prosím, vyberte do jakého projektu (nebo schránky) úkol patří!');
        return;
    }

    const csrfToken = document.querySelector('meta[name="_csrf"]')?.getAttribute('content');
    const csrfHeader = document.querySelector('meta[name="_csrf_header"]')?.getAttribute('content');

    const dueDate = document.getElementById('task-due-input')?.value || null;
    const dueDateEnd = document.getElementById('task-due-end-input')?.value || null;

    const payload = {
        id: id ? parseInt(id) : null,
        title: title,
        description: desc,
        priorityId: priorityId ? parseInt(priorityId) : null,
        projectId: projectId ? parseInt(projectId) : null,
        taskType: taskType,
        swimlane: swimlane,
        dueDate: dueDate,
        dueDateEnd: dueDateEnd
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
            if (typeof showSuccessFeedback === 'function') showSuccessFeedback();
            // Bez reloadu stránky – chytře překreslíme jen aktuální pohled
            if (typeof refreshTaskViews === 'function') {
                refreshTaskViews();
            } else {
                window.location.reload();
            }
        } else {
            alert("Nastala chyba při ukládání úkolu. Zkontrolujte vyplněná data.");
            console.error("Server vrátil chybu při ukládání.");
        }
    })
    .catch(error => console.error("Chyba při komunikaci se serverem:", error));
}

// ==========================================
// PŘEKRESLENÍ NÁSTĚNKY SCHRÁNKY BEZ RELOADU
// ==========================================
function reloadInboxBoard() {
    const board = document.querySelector('.board-container');
    if (!board) return Promise.resolve();

    const addColWrapper = board.querySelector('.add-column-wrapper');

    return fetch('/api/tasks/inbox')
        .then(res => res.json())
        .then(columns => {
            // odstraníme staré sloupce (necháme tlačítko "Přidat sloupec")
            board.querySelectorAll('.column').forEach(c => c.remove());

            Object.entries(columns).forEach(([name, tasks]) => {
                const col = document.createElement('div');
                col.className = 'column';
                col.dataset.swimline = name;

                let cards = '';
                (tasks || []).forEach(t => {
                    const done = t.splneno === 'A';
                    cards += `
                        <article class="task-card ${done ? 'completed' : ''}" data-id="${t.id}" onclick="editTask(${t.id})">
                            <div class="task-main">
                                <label class="checkbox-wrapper" onclick="event.stopPropagation()">
                                    <input type="checkbox" ${done ? 'checked' : ''} onchange="toggleTaskStatus(${t.id}, this.checked)">
                                    <span class="custom-checkbox"></span>
                                </label>
                                <div class="task-content">${escapeInbox(t.nazev)}</div>
                            </div>
                        </article>`;
                });

                col.innerHTML = `
                    <input class="column-header shadow-input" value="${escapeInbox(name)}" placeholder="(Nepojmenovaný sloupec)">
                    <div class="task-list-container" style="min-height: 60px; padding-bottom: 10px;">${cards}</div>
                    <div class="add-task-inline" onclick="openNewTaskModal(this);">
                        <i class="fa-solid fa-plus"></i> Přidat úkol
                    </div>`;

                board.insertBefore(col, addColWrapper);

                const container = col.querySelector('.task-list-container');
                if (typeof initializeSortable === 'function' && typeof Sortable !== 'undefined') {
                    initializeSortable(container);
                }
            });
        })
        .catch(err => {
            console.error('Překreslení schránky selhalo, dělám fallback reload:', err);
            window.location.reload();
        });
}

function escapeInbox(s) {
    return String(s ?? '').replace(/[&<>"']/g, c =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}