document.addEventListener("DOMContentLoaded", () => {

    const mainContent = document.querySelector(".main-content");
    const projectPage = document.getElementById("project-page");
    const projectTitle = document.getElementById("project-page-title");
    const closeBtn = document.querySelector(".project-close-btn");

    // otevři projekt
    document.querySelectorAll(".app-item").forEach(item => {
        item.addEventListener("click", () => {
            const title = item.querySelector(".app-label").innerText;

            projectTitle.innerText = title;

            mainContent.style.display = "none";
            projectPage.classList.remove("hidden");
        });
    });

    // zavři projekt
    closeBtn.addEventListener("click", () => {
        projectPage.classList.add("hidden");
        mainContent.style.display = "block";
    });

});
