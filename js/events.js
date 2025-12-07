var newTaskInput = document.getElementById('newTaskBox');

function addNewTaskFromSidebar(event) {
    if (event !== undefined) {

        // Pokud kliknul na checkbox nebo label -> NIC NEDĚLAT
        if (
            event.target.classList.contains("custom-checkbox") ||
            event.target.closest(".checkbox-wrapper") !== null
        ) {
            return;
        }

        const card = event.target.closest(".task-card");

        if (!card) return;

        const content = card.querySelector(".task-content").innerText;
        document.getElementById("task-add-title").value = content;
    } 
    else {
        document.getElementById("task-add-title").value = "";
    }

    newTaskInput.style.display = 'block';
}

function addNewTaskCancle() {
    newTaskInput.style.display = 'none';
}
