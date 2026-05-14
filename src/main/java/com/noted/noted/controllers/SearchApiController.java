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

        // 0. Stáhneme VŠECHNY projekty přihlášeného uživatele (Tímto se izolujeme od zbytku DB)
        List<Projekt> userProjects = projektRepository.findByidUzivatele(prihlaseny.getId());

        // Nyní budeme procházet jen uživatelovy projekty
        for (Projekt p : userProjects) {

            // 1. ZKONTROLUJEME SAMOTNÝ PROJEKT
            boolean matchProjectTitle = p.getNazev() != null && p.getNazev().toLowerCase().contains(q);
            boolean matchProjectDesc = p.getPopis() != null && p.getPopis().toLowerCase().contains(q);

            if (matchProjectTitle || matchProjectDesc) {
                results.add(new SearchResult("PROJECT", p.getId(), "Projekt - " + p.getNazev(), p.getPopis(), p.getObrazekBase64(), false));
            }

            // 2. ZKONTROLUJEME ÚKOLY V TOMTO PROJEKTU (Tím je 100% zaručeno, že hledáme jen ve vlastních datech)
            // (Z předchozí komunikace vím, že metodu findByIdProjektu už v UkolProjektuRepository máš)
            List<UkolProjektu> projectTasks = ukolRepository.findByIdProjektu(p.getId());

            for (UkolProjektu u : projectTasks) {
                boolean matchTaskTitle = u.getNazev() != null && u.getNazev().toLowerCase().contains(q);
                boolean matchTaskDesc = u.getPopis() != null && u.getPopis().toLowerCase().contains(q);

                if (matchTaskTitle || matchTaskDesc) {
                    boolean isDone = "A".equals(u.getSplneno());
                    results.add(new SearchResult("TASK", u.getId(), "Úkol - " + u.getNazev(), u.getPopis(), null, isDone));
                }
            }
        }

        return ResponseEntity.ok(results);
    }
}