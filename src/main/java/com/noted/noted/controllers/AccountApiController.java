package com.noted.noted.controllers;

import com.noted.noted.models.Preference;
import com.noted.noted.models.Uzivatel;
import com.noted.noted.repositories.PreferenceRepository;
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

@RestController
@RequestMapping("/api/account")
public class AccountApiController {
    private final UzivatelService m_uzivatelService;
    private final UzivatelRepository m_uzivatelRepository;
    private final PreferenceRepository m_preferenceRepository;

    /**
     * Konstruktor pro injektování závislostí.
     *
     * @param uzivatelService      Služba pro logiku správy uživatelů.
     * @param uzivatelRepository   Repozitář pro přístup k datům uživatelů.
     * @param preferenceRepository Repozitář pro přístup k datům preferencí.
     */
    @Autowired
    public AccountApiController(UzivatelService uzivatelService,
                                UzivatelRepository uzivatelRepository,
                                PreferenceRepository preferenceRepository) {
        this.m_uzivatelService = uzivatelService;
        this.m_uzivatelRepository = uzivatelRepository;
        this.m_preferenceRepository = preferenceRepository;
    }

    // -------------------------------------------------------------------------
    // Endpoints
    // -------------------------------------------------------------------------

    /**
     * Aktualizace osobních údajů uživatele.
     *
     * @param payload   Mapa obsahující nová data uživatele (očekávané klíče: "jmeno", "prijmeni", "email").
     * @param principal Objekt reprezentující aktuálně přihlášeného uživatele (poskytuje Spring Security).
     * @return ResponseEntity se statusem 200 (OK) v případě úspěchu, nebo 404 (Not Found), pokud uživatel v databázi neexistuje.
     */
    @PostMapping("/profile")
    public ResponseEntity<?> updateProfile(@RequestBody Map<String, String> payload, Principal principal) {
        Uzivatel user = m_uzivatelService.getUserByUsername(principal.getName());

        if (user == null) {
            return ResponseEntity.notFound().build();
        }

        user.setJmeno(payload.get("jmeno"));
        user.setPrijmeni(payload.get("prijmeni"));
        user.setEmail(payload.get("email"));

        m_uzivatelRepository.save(user);

        return ResponseEntity.ok().build();
    }

    /**
     * Aktualizace uživatelských preferencí.
     *
     * @param payload   Mapa obsahující nová data preferencí (očekávané klíče: "darkTheme", "language", "timezone", "timeformat").
     * @param principal Objekt reprezentující aktuálně přihlášeného uživatele.
     * @return ResponseEntity se statusem 200 (OK) v případě úspěchu, nebo 404 (Not Found), pokud uživatel v databázi neexistuje.
     */
    @PostMapping("/preferences")
    public ResponseEntity<?> updatePreferences(@RequestBody Map<String, Object> payload, Principal principal) {
        Uzivatel user = m_uzivatelService.getUserByUsername(principal.getName());

        if (user == null) {
            return ResponseEntity.notFound().build();
        }

        Preference pref;
        if (user.getIdPreference() != null) {
            pref = m_preferenceRepository.findById(user.getIdPreference()).orElse(new Preference());
        } else {
            pref = new Preference();
            pref.setDatumZalozeni(new Date());
        }

        // Zpracování boolean hodnoty z frontendu
        Boolean isDark = (Boolean) payload.get("darkTheme");
        pref.setTmavyVzhled(isDark != null && isDark ? "A" : "N");

        // Bezpečné zpracování číselníků
        pref.setIdJazyka(parseIdFromPayload(payload.get("language")));
        pref.setIdCasoveZony(parseIdFromPayload(payload.get("timezone")));
        pref.setIdFormatuCasu(parseIdFromPayload(payload.get("timeformat")));
        pref.setDatumPosledniZmeny(new Date());

        Preference savedPref = m_preferenceRepository.save(pref);

        // Přiřazení ID preferencí, pokud je uživatel ještě neměl
        if (user.getIdPreference() == null) {
            user.setIdPreference(savedPref.getId());
            m_uzivatelRepository.save(user);
        }

        return ResponseEntity.ok().build();
    }

    /**
     * Aktualizace profilového obrázku.
     *
     * @param file      Nahraný soubor s obrázkem (MultipartFile) odeslaný z frontendu.
     * @param principal Objekt reprezentující aktuálně přihlášeného uživatele.
     * @return ResponseEntity se statusem 200 (OK) při úspěšném uložení, 400 (Bad Request) pokud chybí soubor, nebo 500 (Internal Server Error) při chybě čtení souboru.
     */
    @PostMapping("/avatar")
    public ResponseEntity<?> updateAvatar(@RequestParam("image") MultipartFile file, Principal principal) {
        if (file == null || file.isEmpty()) {
            return ResponseEntity.badRequest().body("Soubor je prázdný.");
        }

        try {
            Uzivatel user = m_uzivatelService.getUserByUsername(principal.getName());

            if (user == null) {
                return ResponseEntity.notFound().build();
            }

            user.setProfilovyObrazek(file.getBytes());
            m_uzivatelRepository.save(user);

            return ResponseEntity.ok().build();

        } catch (IOException e) {
            return ResponseEntity.internalServerError().body("Chyba při zpracování obrázku.");
        }
    }

    // -------------------------------------------------------------------------
    // Pomocné privátní metody
    // -------------------------------------------------------------------------

    /**
     * Bezpečně získá instanci typu Long z objektu v Mapě.
     * Zamezuje chybě NumberFormatException, pokud klient pošle neplatnou nebo prázdnou hodnotu.
     *
     * @param value Hodnota k parsování (typicky typu String nebo Integer z JSON payloadu).
     * @return Naparsované ID typu Long, nebo null, pokud je vstup prázdný či neplatný.
     */
    private Long parseIdFromPayload(Object value) {
        if (value == null || value.toString().trim().isEmpty()) {
            return null;
        }
        try {
            return Long.valueOf(value.toString());
        } catch (NumberFormatException e) {
            return null;
        }
    }
}