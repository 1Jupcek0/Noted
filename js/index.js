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



const toggleBtn = document.getElementById('aside-toggle');

toggleBtn.addEventListener('click', () => {
  aside.classList.toggle('collapsed');

  // zapamatování stavu
  localStorage.setItem('asideCollapsed', aside.classList.contains('collapsed'));
});

// načtení stavu při načtení stránky
if (localStorage.getItem('asideCollapsed') === 'true') {
  aside.classList.add('collapsed');
}






function redirect(url){
    window.location.href = url;
}