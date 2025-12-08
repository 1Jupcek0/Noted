var newTaskInput = document.getElementById('newTaskBox');

function addNewTaskFromSidebar(event) {
    console.log(event);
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

    const overlay = document.getElementById("project-overlay");
        overlay.addEventListener("click", (e) => {
        if (e.target === overlay) {
            overlay.classList.add("hidden");
        }
        });
            const closeBtn = document.querySelector("#calceBtn");
            // Zavření na křížek
        closeBtn.addEventListener("click", () => {
            overlay.classList.add("hidden");
        });
overlay.classList.remove("hidden");
    newTaskInput.style.display = 'block';
}

function addNewTaskCancle() {
    newTaskInput.style.display = 'none';
}



document.addEventListener("DOMContentLoaded", () => {

    const mainContent = document.querySelector(".main-content");
    const projectPage = document.getElementById("project-page");
    const projectTitle = document.getElementById("project-title-input");
    const closeBtn = document.querySelector("#closeBtn");

    // otevři projekt
    document.querySelectorAll(".app-item").forEach(item => {
    
    // 1. Listener pro celou kartu (otevření projektu)
    item.addEventListener("click", () => {
        const title = item.querySelector(".app-label").innerText;
        projectTitle.value = title;
        mainContent.style.display = "none";
        projectPage.classList.remove("hidden");
    });

    // 2. Najdeme hvězdu uvnitř této konkrétní karty
    const star = item.querySelector(".fa-star"); // Zkontroluj, zda máš třídu .fa-star nebo jinou

    if (star) {
        // Listener pouze pro hvězdu
        star.addEventListener("click", (e) => {
            e.stopPropagation(); // TOTO JE KLÍČOVÉ - zastaví kliknutí, aby nešlo dál na kartu
            
            if(star.classList.contains("favorite")){
                star.classList.remove("favorite");
            }
            else{
                star.classList.add("favorite");
            }
        });
    }
});

    // zavři projekt
    closeBtn.addEventListener("click", () => {
        projectPage.classList.add("hidden");
        mainContent.style.display = "block";
    });


    // Odstranit
    //projectPage.classList.remove("hidden");
    //mainContent.style.display = "none";
});
