package com.noted.noted.controllers;

import com.noted.noted.models.UkolProjektu;
import com.noted.noted.services.UkolProjektuService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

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
}