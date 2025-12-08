document.addEventListener("DOMContentLoaded", () => {

    const mainContent = document.querySelector(".main-content");
    const projectPage = document.getElementById("project-page");
    const projectTitle = document.getElementById("project-title-input");
    const closeBtn = document.querySelector("#closeBtn");

    // otevři projekt
    document.querySelectorAll(".app-item").forEach(item => {
        item.addEventListener("click", () => {
            const title = item.querySelector(".app-label").innerText;

            projectTitle.value  = title;

            mainContent.style.display = "none";
            projectPage.classList.remove("hidden");
        });
    });

    // zavři projekt
    closeBtn.addEventListener("click", () => {
        projectPage.classList.add("hidden");
        mainContent.style.display = "block";
    });


    // Odstranit
    projectPage.classList.remove("hidden");
mainContent.style.display = "none";
});


