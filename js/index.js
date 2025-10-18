console.log("INIT index.js");


const body = document.getElementById('body');
const header = document.getElementById('header');
const aside = document.getElementById('aside');
const main = document.getElementById('main');


document.getElementById("dark-toggle").addEventListener("click", () => {
    body.classList.toggle('dark');
    header.classList.toggle('dark');
    aside.classList.toggle('dark');
    main.classList.toggle('dark');


});

body.classList.toggle('dark');
header.classList.toggle('dark');
aside.classList.toggle('dark');
main.classList.toggle('dark');