package com.noted.noted.controllers;

import com.noted.noted.models.Preference;
import com.noted.noted.models.Projekt;
import com.noted.noted.models.Uzivatel;
import com.noted.noted.repositories.PreferenceRepository;
import com.noted.noted.repositories.ProjektRepository;
import com.noted.noted.repositories.UzivatelRepository;
import com.noted.noted.services.UzivatelService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.security.Principal;
import java.util.Date;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/account")
public class AccountApiController {

    @Autowired
    private UzivatelService uzivatelService;

    @Autowired
    private UzivatelRepository uzivatelRepository;

    @Autowired
    private PreferenceRepository preferenceRepository;

    @Autowired
    private ProjektRepository projektRepository;

    // ULOŽENÍ OSOBNÍCH ÚDAJŮ
    @PostMapping("/profile")
    public ResponseEntity<?> updateProfile(@RequestBody Map<String, String> payload, Principal principal) {
        Uzivatel user = uzivatelService.getUserByUsername(principal.getName());

        user.setJmeno(payload.get("jmeno"));
        user.setPrijmeni(payload.get("prijmeni"));
        user.setEmail(payload.get("email"));

        uzivatelRepository.save(user);
        return ResponseEntity.ok().build();
    }

    // ULOŽENÍ PREFERENCÍ
    @PostMapping("/preferences")
    public ResponseEntity<?> updatePreferences(@RequestBody Map<String, Object> payload, Principal principal) {
        Uzivatel user = uzivatelService.getUserByUsername(principal.getName());

        Preference pref;
        if (user.getIdPreference() != null) {
            pref = preferenceRepository.findById(user.getIdPreference()).orElse(new Preference());
        } else {
            pref = new Preference();
            pref.setDatumZalozeni(new Date());
        }

        // Tmavý vzhled (Checkbox posílá boolean z JS)
        Boolean isDark = (Boolean) payload.get("darkTheme");
        pref.setTmavyVzhled(isDark != null && isDark ? "A" : "N");

        // Číselníky (IDčka ze selectů)
        pref.setIdJazyka(Long.valueOf(payload.get("language").toString()));
        pref.setIdCasoveZony(Long.valueOf(payload.get("timezone").toString()));
        pref.setIdFormatuCasu(Long.valueOf(payload.get("timeformat").toString()));

        pref.setDatumPosledniZmeny(new Date());
        Preference savedPref = preferenceRepository.save(pref);

        // Pokud uživatel ještě neměl preference, přiřadíme mu jejich ID
        if (user.getIdPreference() == null) {
            user.setIdPreference(savedPref.getId());
            uzivatelRepository.save(user);
        }

        // Vytvoření defaultní schránky

        Projekt proj = new Projekt();
        proj.setDatumZalozeni(new Date());
        proj.setDatumPosledniZmeny(new Date());
        proj.setIdUzivatele(user.getId());
        proj.setNazev("Schránka");

        projektRepository.save(proj);

        return ResponseEntity.ok().build();
    }
    @PostMapping("/avatar")
    public ResponseEntity<?> updateAvatar(@RequestParam("image") MultipartFile file, Principal principal) {
        try {
            if (file.isEmpty()) {
                return ResponseEntity.badRequest().body("Soubor je prázdný.");
            }

            Uzivatel user = uzivatelService.getUserByUsername(principal.getName());

            // Převedeme nahraný soubor na byte[] pro BLOB
            user.setProfilovyObrazek(file.getBytes());

            uzivatelRepository.save(user);

            return ResponseEntity.ok().build();
        } catch (IOException e) {
            return ResponseEntity.internalServerError().body("Chyba při zpracování obrázku.");
        }
    }
}