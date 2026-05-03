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

    @Autowired
    private ProjektRepository projektRepository;

    @Autowired
    private UkolProjektuRepository ukolRepository;

    @Autowired
    private UzivatelService uzivatelService;

    // Pomocná třída pro sjednocení výsledků (Projekty i Úkoly v jednom listu)
    public static class SearchResult {
        public String type; // "PROJECT" nebo "TASK"
        public Long id;
        public String title;
        public String description;
        public String imageBase64; // Jen pro projekty
        public boolean completed;  // Jen pro úkoly

        public SearchResult(String type, Long id, String title, String description, String imageBase64, boolean completed) {
            this.type = type;
            this.id = id;
            this.title = title;
            this.description = description;
            this.imageBase64 = imageBase64;
            this.completed = completed;
        }
    }

    @GetMapping
    public ResponseEntity<List<SearchResult>> search(@RequestParam("q") String query, Principal principal) {
        Uzivatel prihlaseny = uzivatelService.getUserByUsername(principal.getName());
        List<SearchResult> results = new ArrayList<>();

        if (query == null || query.trim().isEmpty()) {
            return ResponseEntity.ok(results);
        }

        String q = query.toLowerCase();

        // 1. NAJDI PROJEKTY (Tohle je zjednodušené hledání. Pokud máš v DB tisíce záznamů, je lepší to řešit přes @Query v Repository)
        List<Projekt> userProjects = projektRepository.findByidUzivatele(prihlaseny.getId());
        for (Projekt p : userProjects) {
            boolean matchTitle = p.getNazev() != null && p.getNazev().toLowerCase().contains(q);
            boolean matchDesc = p.getPopis() != null && p.getPopis().toLowerCase().contains(q);

            if (matchTitle || matchDesc) {
                results.add(new SearchResult("PROJECT", p.getId(), "Projekt - " + p.getNazev(), p.getPopis(), p.getObrazekBase64(), false));
            }
        }

        // 2. NAJDI ÚKOLY (Tady záleží, jak máš úkoly propojené s uživatelem. Pokud přes projekt, musíš filtrovat.
        // Pro ukázku prohledáme všechny a ty si to případně omezíš na `idUzivatele` jako u projektů).
        List<UkolProjektu> vsechnyUkoly = ukolRepository.findAll(); // ZDE UPRAV PODLE SVÉHO REPOSITORY (např. najdi jen úkoly přihlášeného)
        for (UkolProjektu u : vsechnyUkoly) {
            boolean matchTitle = u.getNazev() != null && u.getNazev().toLowerCase().contains(q);
            boolean matchDesc = u.getPopis() != null && u.getPopis().toLowerCase().contains(q);

            if (matchTitle || matchDesc) {
                boolean isDone = "A".equals(u.getSplneno());
                results.add(new SearchResult("TASK", u.getId(), "Úkol - " + u.getNazev(), u.getPopis(), null, isDone));
            }
        }

        return ResponseEntity.ok(results);
    }
}