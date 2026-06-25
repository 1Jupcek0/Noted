package com.noted.noted.controllers;

import com.noted.noted.models.Projekt;
import com.noted.noted.models.UkolProjektu;
import com.noted.noted.models.Uzivatel;
import com.noted.noted.repositories.ProjektRepository;
import com.noted.noted.repositories.UkolProjektuRepository;
import com.noted.noted.services.UzivatelService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.ArrayList;
import java.util.List;

@RestController
@RequestMapping("/api/search")
public class SearchApiController {
    private final ProjektRepository m_projektRepository;
    private final UkolProjektuRepository m_ukolRepository;
    private final UzivatelService m_uzivatelService;

    /**
     * Konstruktor pro injektování závislostí.
     *
     * @param projektRepository Repozitář pro přístup k projektům.
     * @param ukolRepository    Repozitář pro přístup k úkolům.
     * @param uzivatelService   Služba zapouzdřující logiku uživatelů.
     */
    @Autowired
    public SearchApiController(ProjektRepository projektRepository,
                               UkolProjektuRepository ukolRepository,
                               UzivatelService uzivatelService) {
        this.m_projektRepository = projektRepository;
        this.m_ukolRepository = ukolRepository;
        this.m_uzivatelService = uzivatelService;
    }

    // -------------------------------------------------------------------------
    // Endpoints
    // -------------------------------------------------------------------------

    /**
     * Fulltextové vyhledávání v projektech a úkolech aktuálně přihlášeného uživatele.
     *
     * @param query     Hledaný text zadaný uživatelem z frontendu.
     * @param principal Objekt reprezentující aktuálně přihlášeného uživatele (Spring Security).
     * @return ResponseEntity obsahující seznam výsledků (SearchResult) odpovídajících hledání.
     */
    @GetMapping
    public ResponseEntity<List<SearchResult>> search(@RequestParam("q") String query, Principal principal) {
        List<SearchResult> results = new ArrayList<>();

        if (query == null || query.trim().isEmpty()) {
            return ResponseEntity.ok(results);
        }

        Uzivatel prihlaseny = m_uzivatelService.getUserByUsername(principal.getName());

        if (prihlaseny == null) {
            return ResponseEntity.notFound().build();
        }

        String q = query.toLowerCase();

        // 0. Stáhneme VŠECHNY projekty přihlášeného uživatele (Tímto se izolujeme od zbytku DB)
        List<Projekt> userProjects = m_projektRepository.findByIdUzivatele(prihlaseny.getId());

        // Nyní budeme procházet jen uživatelovy projekty a delegovat prohledávání na privátní metody
        for (Projekt p : userProjects) {
            searchInProject(p, q, results);
            searchInTasks(p.getId(), q, results);
        }

        return ResponseEntity.ok(results);
    }

    /**
     * Vrátí relevantní návrhy pro prázdný stav vyhledávání – pár projektů
     * uživatele a několik jeho otevřených úkolů, aby stránka nebyla prázdná.
     *
     * @param principal Aktuálně přihlášený uživatel.
     * @return Seznam návrhů (projekty + otevřené úkoly).
     */
    @GetMapping("/suggestions")
    public ResponseEntity<List<SearchResult>> suggestions(Principal principal) {
        Uzivatel prihlaseny = m_uzivatelService.getUserByUsername(principal.getName());
        if (prihlaseny == null) {
            return ResponseEntity.notFound().build();
        }

        List<SearchResult> results = new ArrayList<>();
        List<Projekt> userProjects = m_projektRepository.findByIdUzivatele(prihlaseny.getId());

        // Pár projektů (kromě výchozí Schránky)
        int pCount = 0;
        for (Projekt p : userProjects) {
            if ("Schránka".equals(p.getNazev())) {
                continue;
            }
            results.add(new SearchResult("PROJECT", p.getId(), p.getNazev(), p.getPopis(), p.getObrazekBase64(), false));
            if (++pCount >= 6) {
                break;
            }
        }

        // Několik otevřených úkolů
        int tCount = 0;
        for (Projekt p : userProjects) {
            for (UkolProjektu task : m_ukolRepository.findByIdProjektu(p.getId())) {
                if (!"A".equals(task.getSplneno())) {
                    results.add(new SearchResult("TASK", task.getId(), task.getNazev(), task.getPopis(), null, false));
                    if (++tCount >= 6) {
                        break;
                    }
                }
            }
            if (tCount >= 6) {
                break;
            }
        }

        return ResponseEntity.ok(results);
    }

    // -------------------------------------------------------------------------
    // Pomocné privátní metody
    // -------------------------------------------------------------------------

    /**
     * Zkontroluje, zda daný projekt odpovídá hledanému výrazu, a případně jej přidá do výsledků.
     *
     * @param project Projekt k prohledání.
     * @param query   Hledaný text (převedený na malá písmena).
     * @param results Seznam, do kterého se ukládají nalezené výsledky.
     */
    private void searchInProject(Projekt project, String query, List<SearchResult> results) {
        boolean matchTitle = project.getNazev() != null && project.getNazev().toLowerCase().contains(query);
        boolean matchDesc = project.getPopis() != null && project.getPopis().toLowerCase().contains(query);

        if (matchTitle || matchDesc) {
            results.add(new SearchResult(
                    "PROJECT",
                    project.getId(),
                    project.getNazev(),
                    project.getPopis(),
                    project.getObrazekBase64(),
                    false
            ));
        }
    }

    /**
     * Stáhne úkoly patřící do konkrétního projektu, prohledá je a shodující se přidá do výsledků.
     *
     * @param projectId ID domovského projektu, jehož úkoly se mají prohledat.
     * @param query     Hledaný text (převedený na malá písmena).
     * @param results   Seznam, do kterého se ukládají nalezené výsledky.
     */
    private void searchInTasks(Long projectId, String query, List<SearchResult> results) {
        List<UkolProjektu> projectTasks = m_ukolRepository.findByIdProjektu(projectId);

        for (UkolProjektu u : projectTasks) {
            boolean matchTitle = u.getNazev() != null && u.getNazev().toLowerCase().contains(query);
            boolean matchDesc = u.getPopis() != null && u.getPopis().toLowerCase().contains(query);

            if (matchTitle || matchDesc) {
                boolean isDone = "A".equals(u.getSplneno());
                results.add(new SearchResult(
                        "TASK",
                        u.getId(),
                        u.getNazev(),
                        u.getPopis(),
                        null,
                        isDone
                ));
            }
        }
    }

    // -------------------------------------------------------------------------
    // DTO Třídy
    // -------------------------------------------------------------------------

    /**
     * Pomocná Data Transfer Object (DTO) třída pro sjednocení výsledků hledání.
     * Zapouzdřuje data projektů i úkolů do jednotného formátu pro odeslání na frontend.
     */
    public static class SearchResult {

        private String type;
        private Long id;
        private String title;
        private String description;
        private String imageBase64;
        private boolean completed;

        /**
         * Konstruktor pro vytvoření výsledku hledání.
         * * @param type        Typ výsledku ("PROJECT" nebo "TASK").
         * @param id          ID entity.
         * @param title       Titulek výsledku (název projektu nebo úkolu).
         * @param description Popis entity.
         * @param imageBase64 Obrázek (pouze pro projekty).
         * @param completed   Příznak dokončení (pouze pro úkoly).
         */
        public SearchResult(String type, Long id, String title, String description, String imageBase64, boolean completed) {
            this.type = type;
            this.id = id;
            this.title = title;
            this.description = description;
            this.imageBase64 = imageBase64;
            this.completed = completed;
        }

        public String getType() {
            return type;
        }

        public Long getId() {
            return id;
        }

        public String getTitle() {
            return title;
        }

        public String getDescription() {
            return description;
        }

        public String getImageBase64() {
            return imageBase64;
        }

        public boolean isCompleted() {
            return completed;
        }
    }
}