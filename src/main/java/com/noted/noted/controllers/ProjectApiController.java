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
import java.text.SimpleDateFormat;
import java.util.*;

@RestController
@RequestMapping("/api/projects")
public class ProjectApiController {

    @Autowired
    private ProjektRepository projektRepository;

    @Autowired
    private UzivatelRepository uzivatelRepository;

    @Autowired
    private KategorieRepository kategorieRepository;

    @Autowired
    private UkolProjektuRepository ukolRepository;

    @Autowired
    private StavRepository stavRepository;

    @Autowired
    private UzivatelService uzivatelService;

    // NOVÉ: Endpoint pro stažení všech kategorií
    @GetMapping("/categories")
    public ResponseEntity<?> getAllCategories() {
        return ResponseEntity.ok(kategorieRepository.findAll());
    }

    // NOVÉ: Endpoint pro stažení všech priorit
    @GetMapping("/states")
    public ResponseEntity<?> getAllStates() {
        return ResponseEntity.ok(stavRepository.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> getProjectById(@PathVariable Long id) {
        Optional<Projekt> optionalProject = projektRepository.findById(id);

        if (optionalProject.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        Projekt project = optionalProject.get();
        Map<String, Object> response = new HashMap<>();

        // Map native fields
        response.put("id", project.getId());
        response.put("title", project.getNazev());
        response.put("description", project.getPopis());

        response.put("createdAt", project.getDatumZalozeni() != null ? project.getDatumZalozeni().toString() : "");
        response.put("deadline", project.getDatumPosledniZmeny() != null ? project.getDatumPosledniZmeny().toString() : "");

        response.put("imageBase64", project.getObrazekBase64());

        // --- BEZPEČNÉ NAČÍTÁNÍ RELACÍ ---

        // 1. Majitel
        response.put("owner", project.getIdUzivatele() != null
                ? uzivatelRepository.getReferenceById(project.getIdUzivatele()).getUzivatelskeJmeno()
                : "");

        // 2. Kategorie (Posíláme i ID, aby se na frontendu správně nastavil Select)
        response.put("categoryId", project.getIdKategorie());
        response.put("category", project.getIdKategorie() != null
                ? kategorieRepository.getReferenceById(project.getIdKategorie()).getNazev()
                : "");

        // 3. Stav (Posíláme i ID, aby se na frontendu správně nastavil Select)
        response.put("stateId", project.getIdStavu());
        response.put("state", project.getIdStavu() != null
                ? stavRepository.getReferenceById(project.getIdStavu()).getNazev()
                : "");

        return ResponseEntity.ok(response);
    }

    @PostMapping
    public ResponseEntity<?> createNewProject(@RequestBody Map<String, String> payload, Principal principal) {
        try {
            Projekt novyProjekt = new Projekt();
            novyProjekt.setNazev(payload.get("title"));
            novyProjekt.setPopis(payload.get("description"));

            // Datum založení
            novyProjekt.setDatumZalozeni(new Date());

            // --- OPRAVA: BEZPEČNÉ ULOŽENÍ KATEGORIE ---
            String catStr = payload.get("category");
            if (catStr != null && !catStr.trim().isEmpty()) {
                novyProjekt.setIdKategorie(Long.parseLong(catStr));
            } else {
                novyProjekt.setIdKategorie(null);
            }

            // --- OPRAVA: BEZPEČNÉ ULOŽENÍ STAVU ---
            String stateStr = payload.get("state");
            if (stateStr != null && !stateStr.trim().isEmpty()) {
                novyProjekt.setIdStavu(Long.parseLong(stateStr));
            } else {
                novyProjekt.setIdStavu(null);
            }

            // 3. DEADLINE
            String deadlineStr = payload.get("deadline");
            if (deadlineStr != null && !deadlineStr.isEmpty()) {
                SimpleDateFormat sdf = new SimpleDateFormat("dd.MM.yyyy");
                novyProjekt.setDatumPosledniZmeny(sdf.parse(deadlineStr));
            } else {
                novyProjekt.setDatumPosledniZmeny(new Date());
            }

            Uzivatel prihlaseny = uzivatelService.getUserByUsername(principal.getName());
            novyProjekt.setIdUzivatele(prihlaseny.getId());

            String imageBase64 = payload.get("imageBase64");
            novyProjekt.setObrazekBase64(imageBase64);

            projektRepository.save(novyProjekt);

            return ResponseEntity.ok(Map.of("message", "Projekt vytvořen", "id", novyProjekt.getId()));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.badRequest().body("Chyba při ukládání: " + e.getMessage());
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateProject(@PathVariable Long id, @RequestBody Map<String, String> payload) {
        try {
            Optional<Projekt> existingProjectOpt = projektRepository.findById(id);

            if (existingProjectOpt.isEmpty()) {
                return ResponseEntity.notFound().build();
            }

            Projekt existujiciProjekt = existingProjectOpt.get();

            existujiciProjekt.setNazev(payload.get("title"));
            existujiciProjekt.setPopis(payload.get("description"));

            // --- OPRAVA: BEZPEČNÉ ULOŽENÍ KATEGORIE ---
            String catStr = payload.get("category");
            if (catStr != null && !catStr.trim().isEmpty()) {
                existujiciProjekt.setIdKategorie(Long.parseLong(catStr));
            } else {
                existujiciProjekt.setIdKategorie(null);
            }

            // --- OPRAVA: BEZPEČNÉ ULOŽENÍ STAVU ---
            String stateStr = payload.get("state");
            if (stateStr != null && !stateStr.trim().isEmpty()) {
                existujiciProjekt.setIdStavu(Long.parseLong(stateStr));
            } else {
                existujiciProjekt.setIdStavu(null);
            }

            // 3. UPDATE DEADLINE
            String deadlineStr = payload.get("deadline");
            if (deadlineStr != null && !deadlineStr.isEmpty()) {
                SimpleDateFormat sdf = new SimpleDateFormat("dd.MM.yyyy");
                existujiciProjekt.setDatumPosledniZmeny(sdf.parse(deadlineStr));
            }

            String imageBase64 = payload.get("imageBase64");
            existujiciProjekt.setObrazekBase64(imageBase64);

            projektRepository.save(existujiciProjekt);

            return ResponseEntity.ok(Map.of("message", "Projekt úspěšně aktualizován", "id", existujiciProjekt.getId()));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.badRequest().body("Chyba při aktualizaci: " + e.getMessage());
        }
    }

    @GetMapping("/{id}/tasks")
    public ResponseEntity<Map<String, List<UkolProjektu>>> getProjectTasks(@PathVariable Long id) {

        // 1. Vytáhneme všechny úkoly, které patří k tomuto projektu.
        List<UkolProjektu> projectTasks = ukolRepository.findByIdProjektu(id);

        // 2. Připravíme prázdnou Mapu (Klíč = Název sloupce, Hodnota = Seznam úkolů)
        Map<String, List<UkolProjektu>> groupedTasks = new HashMap<>();

        // 3. Rozdělíme úkoly do sloupců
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

    @PostMapping("/{id}/favorite")
    public ResponseEntity<?> toggleFavorite(@PathVariable Long id) {
        Optional<Projekt> projektOpt = projektRepository.findById(id);
        if (projektOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        Projekt projekt = projektOpt.get();
        // Přepneme hodnotu (true -> false / false -> true)
        projekt.setOblibene(!projekt.isOblibene());
        projektRepository.save(projekt);

        return ResponseEntity.ok(Map.of(
                "isFavorite", projekt.isOblibene(),
                "id", projekt.getId(),
                "nazev", projekt.getNazev()
        ));
    }
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteProject(@PathVariable Long id) {
        // Smazání projektu.
        projektRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }
}