package com.noted.noted.controllers;

import com.noted.noted.models.Projekt;
import com.noted.noted.models.Uzivatel;
import com.noted.noted.repositories.KategorieRepository;
import com.noted.noted.repositories.PriorityRepository;
import com.noted.noted.repositories.ProjektRepository;
import com.noted.noted.repositories.UzivatelRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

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
    private PriorityRepository priorityRepository;

    // NOVÉ: Endpoint pro stažení všech kategorií
    @GetMapping("/categories")
    public ResponseEntity<?> getAllCategories() {
        return ResponseEntity.ok(kategorieRepository.findAll());
    }

    // NOVÉ: Endpoint pro stažení všech priorit
    @GetMapping("/priorities")
    public ResponseEntity<?> getAllPriorities() {
        return ResponseEntity.ok(priorityRepository.findAll());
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

        // Handle dates safely (convert to String or formatted string)
        response.put("createdAt", project.getDatumZalozeni() != null ? project.getDatumZalozeni().toString() : "");
        response.put("deadline", project.getDatumPosledniZmeny() != null ? project.getDatumPosledniZmeny().toString() : "");

        // Include Base64 image directly so JS can render it
        response.put("imageBase64", project.getObrazekBase64());

        // Handle relations (Owner & Category) securely
        // Replace with your View properties if you used a DB View
        response.put("owner", uzivatelRepository.getReferenceById(project.getIdUzivatele()).getUzivatelskeJmeno());
        response.put("category", kategorieRepository.getReferenceById(project.getIdKategorie()).getNazev());

        return ResponseEntity.ok(response);
    }

    @PostMapping
    public ResponseEntity<?> createNewProject(@RequestBody Map<String, String> payload) {
        try {
            Projekt novyProjekt = new Projekt();
            novyProjekt.setNazev(payload.get("title"));
            novyProjekt.setPopis(payload.get("description"));

            // Datum založení a poslední změny na teď
            novyProjekt.setDatumZalozeni(new Date());

            // Zpracování deadlinu (z formátu DD.MM.YYYY do Date)
            String deadlineStr = payload.get("deadline");
            if (deadlineStr != null && !deadlineStr.isEmpty()) {
                SimpleDateFormat sdf = new SimpleDateFormat("dd.MM.yyyy");
                novyProjekt.setDatumPosledniZmeny(sdf.parse(deadlineStr));
            } else {
                novyProjekt.setDatumPosledniZmeny(new Date()); // Fallback
            }

            // TADY SI MUSÍŠ PŘIDAT SVOJI LOGIKU PRO NASTAVENÍ KATEGORIE A UŽIVATELE.
            // Např. natvrdo pro testování:
            // novyProjekt.setIdStavu(1L);
            // Uzivatel u = uzivatelRepository.getReferenceById(1L);
            // novyProjekt.setUzivatel(u);

            projektRepository.save(novyProjekt);

            return ResponseEntity.ok(Map.of("message", "Projekt vytvořen", "id", novyProjekt.getId()));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.badRequest().body("Chyba při ukládání: " + e.getMessage());
        }
    }
}