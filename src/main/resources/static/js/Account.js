// --- ŽIVÉ PŘEPNUTÍ MOTIVU (světlý / tmavý) ---
// Přepínač "Tmavý vzhled": zaškrtnuto = tmavý, odškrtnuto = světlý.
function applyThemeFromToggle() {
    const dark = document.getElementById('darkTheme')?.checked;
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
}

document.addEventListener('DOMContentLoaded', () => {
    const cb = document.getElementById('darkTheme');
    if (cb) cb.addEventListener('change', applyThemeFromToggle);
});

// --- ULOŽENÍ OSOBNÍCH ÚDAJŮ ---
function saveProfile() {
    const csrfToken = document.querySelector('meta[name="_csrf"]')?.getAttribute('content');
    const csrfHeader = document.querySelector('meta[name="_csrf_header"]')?.getAttribute('content');

    const payload = {
        jmeno: document.getElementById('jmeno').value,
        prijmeni: document.getElementById('prijmeni').value,
        email: document.getElementById('email').value
    };

    fetch('/api/account/profile', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            [csrfHeader]: csrfToken
        },
        body: JSON.stringify(payload)
    })
    .then(res => {
        if (!res.ok) {
            showToast("Chyba při ukládání profilu.");
        }
        else{
            showSuccessFeedback();
        }
    })
    .catch(error => console.error("Chyba:", error));
}

// --- ULOŽENÍ PŘEDVOLEB ---
function savePreferences() {
    const csrfToken = document.querySelector('meta[name="_csrf"]')?.getAttribute('content');
    const csrfHeader = document.querySelector('meta[name="_csrf_header"]')?.getAttribute('content');

    const payload = {
        darkTheme: document.getElementById('darkTheme').checked,
        language: document.getElementById('language').value,
        timezone: document.getElementById('timezone').value,
        timeformat: document.getElementById('timeformat').value
    };

    fetch('/api/account/preferences', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            [csrfHeader]: csrfToken
        },
        body: JSON.stringify(payload)
    })
    .then(res => {
        if (!res.ok) {
            showToast("Chyba při ukládání předvoleb.");
        }
        else{
            showSuccessFeedback();
        }
    })
    .catch(error => console.error("Chyba:", error));
}

function uploadAvatar(input) {
    if (!input.files || !input.files[0]) return;

    const file = input.files[0];
    const formData = new FormData();
    formData.append("image", file);

    const csrfToken = document.querySelector('meta[name="_csrf"]')?.getAttribute('content');
    const csrfHeader = document.querySelector('meta[name="_csrf_header"]')?.getAttribute('content');

    fetch('/api/account/avatar', {
        method: 'POST',
        headers: {
            [csrfHeader]: csrfToken
            // U FormData NESMÍTE nastavovat Content-Type, prohlížeč ho nastaví sám včetně boundary
        },
        body: formData
    })
    .then(res => {
        if (res.ok) {
            // Rychlá vizuální aktualizace bez refreshování stránky
            const reader = new FileReader();
            reader.onload = function(e) {
                const img = document.getElementById('profileImage');
                const icon = document.getElementById('userIcon');

                if (img) {
                    img.src = e.target.result;
                } else {
                    // Pokud tam předtím byla ikona, vytvoříme img element
                    const circle = document.querySelector('.avatar-circle');
                    circle.innerHTML = `<img id="profileImage" src="${e.target.result}" style="width: 100%; height: 100%; object-fit: cover;">`;
                }
            };
            reader.readAsDataURL(file);
        } else {
            showToast("Chyba při nahrávání obrázku.");
        }
    })
    .catch(err => console.error("Chyba:", err));
}