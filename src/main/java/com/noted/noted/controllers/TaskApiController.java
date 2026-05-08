package com.noted.noted.controllers;

import com.noted.noted.models.UkolProjektu;
import com.noted.noted.services.UkolProjektuService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/tasks")
public class TaskApiController {

    private final UkolProjektuService taskService;

    public TaskApiController(UkolProjektuService taskService) {
        this.taskService = taskService;
    }

    @PostMapping("/reorder")
    public ResponseEntity<?> reorderTasks(@RequestBody TaskReorderRequest request) {

        List<Long> taskIds = request.getTaskIds();
        String swimlane = request.getSwimlane();

        // Loop through the received IDs and update their order based on the loop index (i)
        for (int i = 0; i < taskIds.size(); i++) {
            UkolProjektu task = taskService.getUkolById(taskIds.get(i));

            if (task != null) {
                task.setSwimline(swimlane);
                task.setSwimlineOrder(i); // The first item gets 0, second gets 1, etc.
                taskService.saveUkol(task);
            }
        }

        return ResponseEntity.ok().build();
    }

    // --- Helper class to map the incoming JSON ---
    public static class TaskReorderRequest {
        private String swimlane;
        private List<Long> taskIds;

        public String getSwimlane() {
            return swimlane;
        }

        public void setSwimlane(String swimlane) {
            this.swimlane = swimlane;
        }

        public List<Long> getTaskIds() {
            return taskIds;
        }

        public void setTaskIds(List<Long> taskIds) {
            this.taskIds = taskIds;
        }
    }

    // 1. ENDPOINT PRO ZÍSKÁNÍ DAT ÚKOLU (Pro editaci)
    @GetMapping("/{id}")
    public ResponseEntity<UkolProjektu> getTaskDetails(@PathVariable Long id) {
        UkolProjektu task = taskService.getUkolById(id);
        if (task != null) {
            return ResponseEntity.ok(task);
        }
        return ResponseEntity.notFound().build();
    }

    @PostMapping("/save")
    public ResponseEntity<?> saveOrUpdateTask(@RequestBody TaskSaveRequest request) {
        UkolProjektu task;

        if (request.getId() != null) {
            task = taskService.getUkolById(request.getId());
            if (task == null) return ResponseEntity.notFound().build();
        } else {
            task = new UkolProjektu();
            task.setSplneno("N");
            // VYMAZÁNO: task.setSwimline("Nezatříděné"); <-- Tohle to celou dobu kazilo!
        }

        task.setNazev(request.getTitle());
        task.setPopis(request.getDescription());

        // --- NOVÉ: Dynamické uložení sloupce z frontendu ---
        if (request.getSwimlane() != null && !request.getSwimlane().trim().isEmpty()) {
            task.setSwimline(request.getSwimlane());
        } else {
            task.setSwimline("Nezatříděné");
        }

        String typ = request.getTaskType() != null ? request.getTaskType() : "JEDNORAZOVY_UKOL";
        task.setTypUkolu(typ);

        if ("JEDNORAZOVY_UKOL".equals(typ) || "UKOL_PROJEKTU".equals(typ)) {
            task.setPocetOpakovani(null);
        }

        task.setIdPriority(request.getPriorityId() != null ? request.getPriorityId() : 1L);
        task.setIdProjektu(request.getProjectId());

        taskService.saveUkol(task);

        return ResponseEntity.ok().build();
    }



    @PostMapping("/{id}/toggle")
    public ResponseEntity<?> toggleTaskStatus(@PathVariable Long id, @RequestBody Map<String, Boolean> payload) {
        // Získáme úkol z databáze
        UkolProjektu task = taskService.getUkolById(id);

        if (task == null) {
            return ResponseEntity.notFound().build();
        }

        // Zjistíme, jestli nám JS poslal true (zaškrtnuto) nebo false (odškrtnuto)
        Boolean isCompleted = payload.getOrDefault("completed", false);

        // U tebe v kódu používáš pro splněno "A" (Ano) a "N" (Ne)
        task.setSplneno(isCompleted ? "A" : "N");

        // Uložíme do databáze
        taskService.saveUkol(task);

        return ResponseEntity.ok().build();
    }

    // Úplně dole ve třídě TaskSaveRequest přidej getter a setter:
    public static class TaskSaveRequest {
        private Long id;
        private String title;
        private String description;
        private Long priorityId;
        private Long projectId;
        private String taskType;

        // PŘIDÁNO:
        private String swimlane;

        public String getSwimlane() { return swimlane; }
        public void setSwimlane(String swimlane) { this.swimlane = swimlane; }
        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public String getTitle() { return title; }
        public void setTitle(String title) { this.title = title; }
        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }

        public String getTaskType() { return taskType; }
        public void setTaskType(String taskType) { this.taskType = taskType; }

        // NEW Getters and Setters
        public Long getPriorityId() { return priorityId; }
        public void setPriorityId(Long priorityId) { this.priorityId = priorityId; }
        public Long getProjectId() { return projectId; }
        public void setProjectId(Long projectId) { this.projectId = projectId; }
    }
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteTask(@PathVariable Long id) {
        // Pokud máš service, použij ho. Např.: taskService.deleteUkol(id);
        // Pokud máš rovnou repository: ukolRepository.deleteById(id);
        taskService.deleteUkol(id);
        return ResponseEntity.ok().build();
    }
}