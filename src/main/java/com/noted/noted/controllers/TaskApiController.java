package com.noted.noted.controllers;

import com.noted.noted.models.UkolProjektu;
import com.noted.noted.services.UkolProjektuService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/tasks")
public class TaskApiController {
    private final UkolProjektuService m_taskService;

    /**
     * Konstruktor pro injektování závislostí (Dependency Injection).
     *
     * @param taskService Služba pro logiku správy úkolů.
     */
    @Autowired
    public TaskApiController(UkolProjektuService taskService) {
        this.m_taskService = taskService;
    }

    // -------------------------------------------------------------------------
    // Endpoints
    // -------------------------------------------------------------------------

    /**
     * Přeuspořádá úkoly ve sloupci (Kanban swimlane) po provedení Drag and Drop.
     *
     * @param request Objekt obsahující název sloupce a nové pořadí ID úkolů.
     * @return ResponseEntity se statusem 200 (OK).
     */
    @PostMapping("/reorder")
    public ResponseEntity<?> reorderTasks(@RequestBody TaskReorderRequest request) {

        List<Long> taskIds = request.getTaskIds();
        String swimlane = request.getSwimlane();

        // Projdeme přijatá ID a zaktualizujeme jejich pořadí (index)
        for (int i = 0; i < taskIds.size(); i++) {
            UkolProjektu task = m_taskService.getUkolById(taskIds.get(i));

            if (task != null) {
                task.setSwimline(swimlane);
                task.setSwimlineOrder(i); // První prvek dostane 0, druhý 1 atd.
                m_taskService.saveUkol(task);
            }
        }

        return ResponseEntity.ok().build();
    }

    /**
     * Získá data konkrétního úkolu (např. pro zobrazení v editačním formuláři).
     *
     * @param id ID hledaného úkolu.
     * @return ResponseEntity obsahující objekt úkolu, nebo 404 (Not Found).
     */
    @GetMapping("/{id}")
    public ResponseEntity<UkolProjektu> getTaskDetails(@PathVariable Long id) {
        UkolProjektu task = m_taskService.getUkolById(id);

        if (task != null) {
            return ResponseEntity.ok(task);
        }

        return ResponseEntity.notFound().build();
    }

    /**
     * Vytvoří nový úkol, nebo aktualizuje existující (pokud bylo předáno ID).
     *
     * @param request Objekt obsahující data z editačního/vytvářecího formuláře.
     * @return ResponseEntity se statusem 200 (OK), nebo 404 (Not Found) při neplatném ID u aktualizace.
     */
    @PostMapping("/save")
    public ResponseEntity<?> saveOrUpdateTask(@RequestBody TaskSaveRequest request) {
        UkolProjektu task;

        if (request.getId() != null) {
            task = m_taskService.getUkolById(request.getId());
            if (task == null) {
                return ResponseEntity.notFound().build();
            }
        } else {
            task = new UkolProjektu();
            task.setSplneno("N");
        }

        task.setNazev(request.getTitle());
        task.setPopis(request.getDescription());

        // Dynamické uložení sloupce z frontendu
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

        // Termín úkolu (datum + čas) – promítne se do kalendáře
        task.setDatumTerminu(parseDateTime(request.getDueDate()));
        task.setDatumTerminuDo(parseDateTime(request.getDueDateEnd()));

        m_taskService.saveUkol(task);

        return ResponseEntity.ok().build();
    }

    /**
     * Bezpečně naparsuje datum a čas z hodnoty HTML inputu typu datetime-local
     * (formát "yyyy-MM-ddTHH:mm"). Prázdný vstup znamená "bez termínu".
     *
     * @param value textová reprezentace data a času, nebo null
     * @return naparsovaný {@link LocalDateTime}, nebo null
     */
    private LocalDateTime parseDateTime(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            // datetime-local může vrátit i sekundy ("...:00"); LocalDateTime.parse zvládne obojí
            return LocalDateTime.parse(value);
        } catch (Exception e) {
            return null;
        }
    }

    /**
     * Přeplánuje úkol (změní jeho termín) – využívá drag &amp; drop v kalendáři.
     * Mění pouze termín, ostatní data úkolu zůstávají beze změny.
     *
     * @param id      ID úkolu.
     * @param payload Mapa s klíči "start" a "end" (ISO datum a čas, např. "2026-06-24T16:00").
     * @return ResponseEntity se statusem 200 (OK), nebo 404 (Not Found).
     */
    @PostMapping("/{id}/schedule")
    public ResponseEntity<?> scheduleTask(@PathVariable Long id, @RequestBody Map<String, String> payload) {
        UkolProjektu task = m_taskService.getUkolById(id);
        if (task == null) {
            return ResponseEntity.notFound().build();
        }
        task.setDatumTerminu(parseDateTime(payload.get("start")));
        task.setDatumTerminuDo(parseDateTime(payload.get("end")));
        m_taskService.saveUkol(task);
        return ResponseEntity.ok().build();
    }

    /**
     * Přepne stav splnění úkolu (checkbox na frontendu).
     *
     * @param id      ID úkolu.
     * @param payload Mapa obsahující boolean flag "completed".
     * @return ResponseEntity se statusem 200 (OK), nebo 404 (Not Found).
     */
    @PostMapping("/{id}/toggle")
    public ResponseEntity<?> toggleTaskStatus(@PathVariable Long id, @RequestBody Map<String, Boolean> payload) {
        UkolProjektu task = m_taskService.getUkolById(id);

        if (task == null) {
            return ResponseEntity.notFound().build();
        }

        Boolean isCompleted = payload.getOrDefault("completed", false);
        task.setSplneno(isCompleted ? "A" : "N");

        m_taskService.saveUkol(task);

        return ResponseEntity.ok().build();
    }

    /**
     * Smaže úkol z databáze.
     *
     * @param id ID úkolu k odstranění.
     * @return ResponseEntity se statusem 200 (OK).
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteTask(@PathVariable Long id) {
        m_taskService.deleteUkol(id);
        return ResponseEntity.ok().build();
    }

    // -------------------------------------------------------------------------
    // DTO Třídy (Data Transfer Objects)
    // -------------------------------------------------------------------------

    /**
     * Třída sloužící pro mapování požadavku na změnu pořadí úkolů.
     */
    public static class TaskReorderRequest {
        private String m_swimlane;
        private List<Long> m_taskIds;

        public String getSwimlane() {
            return m_swimlane;
        }

        public void setSwimlane(String swimlane) {
            this.m_swimlane = swimlane;
        }

        public List<Long> getTaskIds() {
            return m_taskIds;
        }

        public void setTaskIds(List<Long> taskIds) {
            this.m_taskIds = taskIds;
        }
    }

    /**
     * Třída sloužící pro mapování požadavku na vytvoření nebo aktualizaci úkolu.
     */
    public static class TaskSaveRequest {
        private Long m_id;
        private String m_title;
        private String m_description;
        private Long m_priorityId;
        private Long m_projectId;
        private String m_taskType;
        private String m_swimlane;
        private String m_dueDate;
        private String m_dueDateEnd;

        public Long getId() {
            return m_id;
        }

        public void setId(Long id) {
            this.m_id = id;
        }

        public String getTitle() {
            return m_title;
        }

        public void setTitle(String title) {
            this.m_title = title;
        }

        public String getDescription() {
            return m_description;
        }

        public void setDescription(String description) {
            this.m_description = description;
        }

        public Long getPriorityId() {
            return m_priorityId;
        }

        public void setPriorityId(Long priorityId) {
            this.m_priorityId = priorityId;
        }

        public Long getProjectId() {
            return m_projectId;
        }

        public void setProjectId(Long projectId) {
            this.m_projectId = projectId;
        }

        public String getTaskType() {
            return m_taskType;
        }

        public void setTaskType(String taskType) {
            this.m_taskType = taskType;
        }

        public String getSwimlane() {
            return m_swimlane;
        }

        public void setSwimlane(String swimlane) {
            this.m_swimlane = swimlane;
        }

        public String getDueDate() {
            return m_dueDate;
        }

        public void setDueDate(String dueDate) {
            this.m_dueDate = dueDate;
        }

        public String getDueDateEnd() {
            return m_dueDateEnd;
        }

        public void setDueDateEnd(String dueDateEnd) {
            this.m_dueDateEnd = dueDateEnd;
        }
    }
}