var newTaskInput = document.getElementById('newTaskBox');

function addNewTaskFromSidebar(event){
    if(event !== undefined){
        if (event.target.classList.contains("checkbox")) {
            return;
        }
        const card = event.target.closest(".task-card");

        // najdi text uvnitř .task-content
        const content = card.querySelector(".task-content").innerText;
        document.getElementById("task-add-title").value = content;
    }
    else{
        document.getElementById("task-add-title").value = "";
    }
    newTaskInput.style.display = 'block';
}

function addNewTaskCancle(){
    newTaskInput.style.display = 'none';
    // TODO udělat reset hodnot
}
