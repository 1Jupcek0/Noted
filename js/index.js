console.log("INIT index.js");

const body = document.getElementById('body');
const header = document.getElementById('header');
const aside = document.getElementById('aside');
const main = document.getElementById('main');

document.getElementById("dark-toggle").addEventListener("click", () => {
    const darkMode = localStorage.getItem('darkMode');
    if(darkMode === 'true'){
        localStorage.setItem('darkMode', 'false'); 
    }
    else{
        localStorage.setItem('darkMode', 'true');
    }
    setDarkMode(!(darkMode === 'true'));


});

function setDarkMode(darkmode){
    if(darkmode){
        body.classList.add('dark');
        header.classList.add('dark');
        aside.classList.add('dark');
        main.classList.add('dark');
    }
    else{
        body.classList.remove('dark');
        header.classList.remove('dark');
        aside.classList.remove('dark');
        main.classList.remove('dark');
    }
    
}

setDarkMode(localStorage.getItem('darkMode') === 'true');