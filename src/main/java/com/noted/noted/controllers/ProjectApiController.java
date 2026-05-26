package com.noted.noted.controllers;

import com.noted.noted.models.Projekt;
import com.noted.noted.models.UkolProjektu;
import com.noted.noted.models.Uzivatel;
import com.noted.noted.repositories.*;
import com.noted.noted.services.UzivatelService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.*;

@RestController
@RequestMapping("/api/projects")
public class ProjectApiController {
    private final ProjektRepository m_projektRepository;
    private final UzivatelRepository m_uzivatelRepository;
    private final KategorieRepository m_kategorieRepository;
    private final UkolProjektuRepository m_ukolRepository;
    private final StavRepository m_stavRepository;
    private final UzivatelService m_uzivatelService;

    /**
     * Konstruktor pro injektování závislostí.
     *
     * @param projektRepository   Repozitář pro přístup k projektům.
     * @param uzivatelRepository  Repozitář pro přístup k uživatelům.
     * @param kategorieRepository Repozitář pro přístup ke kategoriím.
     * @param ukolRepository      Repozitář pro přístup k úkolům.
     * @param stavRepository      Repozitář pro přístup ke stavům.
     * @param uzivatelService     Služba zapouzdřující logiku uživatelů.
     */
    @Autowired
    public ProjectApiController(ProjektRepository projektRepository,
                                UzivatelRepository uzivatelRepository,
                                KategorieRepository kategorieRepository,
                                UkolProjektuRepository ukolRepository,
                                StavRepository stavRepository,
                                UzivatelService uzivatelService) {
        this.m_projektRepository = projektRepository;
        this.m_uzivatelRepository = uzivatelRepository;
        this.m_kategorieRepository = kategorieRepository;
        this.m_ukolRepository = ukolRepository;
        this.m_stavRepository = stavRepository;
        this.m_uzivatelService = uzivatelService;
    }

    // -------------------------------------------------------------------------
    // Endpoints
    // -------------------------------------------------------------------------

    /**
     * Vrací seznam všech dostupných kategorií.
     *
     * @return ResponseEntity obsahující JSON pole všech kategorií.
     */
    @GetMapping("/categories")
    public ResponseEntity<?> getAllCategories() {
        return ResponseEntity.ok(m_kategorieRepository.findAll());
    }

    /**
     * Vrací seznam všech dostupných stavů.
     *
     * @return ResponseEntity obsahující JSON pole všech stavů.
     */
    @GetMapping("/states")
    public ResponseEntity<?> getAllStates() {
        return ResponseEntity.ok(m_stavRepository.findAll());
    }

    /**
     * Získá detail konkrétního projektu podle jeho ID.
     *
     * @param id ID hledaného projektu.
     * @return ResponseEntity obsahující mapu s detaily projektu, nebo 404 (Not Found).
     */
    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> getProjectById(@PathVariable Long id) {
        Optional<Projekt> optionalProject = m_projektRepository.findById(id);

        if (optionalProject.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        Projekt project = optionalProject.get();
        Map<String, Object> response = new HashMap<>();

        // Mapování nativních polí
        response.put("id", project.getId());
        response.put("title", project.getNazev());
        response.put("description", project.getPopis());
        response.put("createdAt", project.getDatumZalozeni() != null ? project.getDatumZalozeni().toString() : "");
        response.put("deadline", project.getDatumPosledniZmeny() != null ? project.getDatumPosledniZmeny().toString() : "");
        response.put("imageBase64", project.getObrazekBase64());

        // Bezpečné načítání relací
        response.put("owner", project.getIdUzivatele() != null
                ? m_uzivatelRepository.getReferenceById(project.getIdUzivatele()).getUzivatelskeJmeno()
                : "");

        response.put("categoryId", project.getIdKategorie());
        response.put("category", project.getIdKategorie() != null
                ? m_kategorieRepository.getReferenceById(project.getIdKategorie()).getNazev()
                : "");

        response.put("stateId", project.getIdStavu());
        response.put("state", project.getIdStavu() != null
                ? m_stavRepository.getReferenceById(project.getIdStavu()).getNazev()
                : "");

        return ResponseEntity.ok(response);
    }

    /**
     * Vytvoří nový projekt pro aktuálně přihlášeného uživatele.
     *
     * @param payload   Mapa obsahující data nového projektu.
     * @param principal Objekt reprezentující aktuálně přihlášeného uživatele.
     * @return ResponseEntity s informací o úspěchu a ID nového projektu, nebo 400 (Bad Request) při chybě.
     */
    @PostMapping
    public ResponseEntity<?> createNewProject(@RequestBody Map<String, String> payload, Principal principal) {
        try {
            Projekt novyProjekt = new Projekt();
            novyProjekt.setNazev(payload.get("title"));
            novyProjekt.setPopis(payload.get("description"));
            novyProjekt.setDatumZalozeni(new Date());

            // Bezpečné uložení relací
            novyProjekt.setIdKategorie(parseIdFromPayload(payload.get("category")));
            novyProjekt.setIdStavu(parseIdFromPayload(payload.get("state")));

            // Deadline
            novyProjekt.setDatumPosledniZmeny(parseDateFromPayload(payload.get("deadline")));

            // Propojení s přihlášeným uživatelem
            Uzivatel prihlaseny = m_uzivatelService.getUserByUsername(principal.getName());
            novyProjekt.setIdUzivatele(prihlaseny.getId());

            novyProjekt.setObrazekBase64(payload.get("imageBase64"));

            m_projektRepository.save(novyProjekt);

            return ResponseEntity.ok(Map.of("message", "Projekt vytvořen", "id", novyProjekt.getId()));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.badRequest().body("Chyba při ukládání: " + e.getMessage());
        }
    }

    /**
     * Aktualizuje existující projekt.
     *
     * @param id      ID upravovaného projektu.
     * @param payload Mapa obsahující nová data projektu.
     * @return ResponseEntity s informací o úspěchu, 404 (Not Found) pokud projekt neexistuje, nebo 400 (Bad Request) při chybě.
     */
    @PutMapping("/{id}")
    public ResponseEntity<?> updateProject(@PathVariable Long id, @RequestBody Map<String, String> payload) {
        try {
            Optional<Projekt> existingProjectOpt = m_projektRepository.findById(id);

            if (existingProjectOpt.isEmpty()) {
                return ResponseEntity.notFound().build();
            }

            Projekt existujiciProjekt = existingProjectOpt.get();
            existujiciProjekt.setNazev(payload.get("title"));
            existujiciProjekt.setPopis(payload.get("description"));

            // Bezpečné uložení relací
            existujiciProjekt.setIdKategorie(parseIdFromPayload(payload.get("category")));
            existujiciProjekt.setIdStavu(parseIdFromPayload(payload.get("state")));

            // Update Deadline
            Date parsedDate = parseDateFromPayload(payload.get("deadline"));
            if (parsedDate != null) {
                existujiciProjekt.setDatumPosledniZmeny(parsedDate);
            }

            existujiciProjekt.setObrazekBase64(payload.get("imageBase64"));

            m_projektRepository.save(existujiciProjekt);

            return ResponseEntity.ok(Map.of("message", "Projekt úspěšně aktualizován", "id", existujiciProjekt.getId()));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.badRequest().body("Chyba při aktualizaci: " + e.getMessage());
        }
    }

    /**
     * Získá všechny úkoly patřící ke konkrétnímu projektu a seskupí je podle sloupců (Swimlanes).
     *
     * @param id ID projektu.
     * @return ResponseEntity obsahující mapu strukturovanou jako { "Název sloupce" : [Seznam úkolů] }.
     */
    @GetMapping("/{id}/tasks")
    public ResponseEntity<Map<String, List<UkolProjektu>>> getProjectTasks(@PathVariable Long id) {
        List<UkolProjektu> projectTasks = m_ukolRepository.findByIdProjektu(id);
        Map<String, List<UkolProjektu>> groupedTasks = new HashMap<>();

        for (UkolProjektu ukol : projectTasks) {
            String sloupec = ukol.getSwimline();

            if (sloupec == null || sloupec.trim().isEmpty()) {
                sloupec = "K vyřízení"; // Výchozí sloupec, pokud úkol žádný nemá
            }

            if (!groupedTasks.containsKey(sloupec)) {
                groupedTasks.put(sloupec, new ArrayList<>());
            }
            groupedTasks.get(sloupec).add(ukol);
        }

        return ResponseEntity.ok(groupedTasks);
    }

    /**
     * Přepne stav oblíbenosti projektu (přidá/odebere hvězdičku).
     *
     * @param id ID projektu.
     * @return ResponseEntity se statusem 200 (OK) a novým stavem, nebo 404 (Not Found).
     */
    @PostMapping("/{id}/favorite")
    public ResponseEntity<?> toggleFavorite(@PathVariable Long id) {
        Optional<Projekt> projektOpt = m_projektRepository.findById(id);

        if (projektOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        Projekt projekt = projektOpt.get();
        projekt.setOblibene(!projekt.isOblibene());
        m_projektRepository.save(projekt);

        return ResponseEntity.ok(Map.of(
                "isFavorite", projekt.isOblibene(),
                "id", projekt.getId(),
                "nazev", projekt.getNazev()
        ));
    }

    /**
     * Smaže projekt z databáze.
     *
     * @param id ID odstraňovaného projektu.
     * @return ResponseEntity se statusem 200 (OK).
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteProject(@PathVariable Long id) {
        m_projektRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }

    // -------------------------------------------------------------------------
    // Pomocné privátní metody
    // -------------------------------------------------------------------------

    /**
     * Bezpečně získá instanci typu Long ze String payloadu.
     * Zamezuje chybě NumberFormatException.
     *
     * @param value Textová reprezentace ID.
     * @return Naparsované ID typu Long, nebo null, pokud je vstup prázdný či neplatný.
     */
    private Long parseIdFromPayload(String value) {
        if (value == null || value.trim().isEmpty()) {
            return null;
        }
        try {
            return Long.parseLong(value);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    /**
     * Bezpečně získá instanci typu Date ze String payloadu.
     * Zamezuje chybě ParseException.
     *
     * @param dateStr Textová reprezentace data ve formátu "dd.MM.yyyy".
     * @return Naparsované Date, nebo null pokud je vstup prázdný či neplatný (při tvorbě se vrací aktuální datum).
     */
    private Date parseDateFromPayload(String dateStr) {
        if (dateStr == null || dateStr.trim().isEmpty()) {
            return new Date(); // Výchozí návrat při tvorbě, u updatu se ošetřuje
        }
        try {
            SimpleDateFormat sdf = new SimpleDateFormat("dd.MM.yyyy");
            return sdf.parse(dateStr);
        } catch (ParseException e) {
            return new Date();
        }
    }
}