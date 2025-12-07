document.addEventListener("DOMContentLoaded", () => {

    const overlay = document.getElementById("project-overlay");
    const overlayTitle = document.getElementById("project-title");
    const closeBtn = document.querySelector(".close-btn");

    // Po kliknutí na app-item
    document.querySelectorAll(".app-item").forEach(item => {
        item.addEventListener("click", () => {
            const title = item.querySelector(".app-label").innerText;
            overlayTitle.innerText = title;
            overlay.classList.remove("hidden");
        });
    });

    // Zavření na křížek
    closeBtn.addEventListener("click", () => {
        overlay.classList.add("hidden");
    });

    // Zavření kliknutím mimo okno
    overlay.addEventListener("click", (e) => {
        if (e.target === overlay) {
            overlay.classList.add("hidden");
        }
    });

});
