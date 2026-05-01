package com.noted.noted.controllers;

import com.noted.noted.models.*;
import com.noted.noted.services.*;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.ui.Model;

import java.security.Principal;
import java.util.*;
import java.util.stream.Collectors;

@Controller
public class WebController {

    private final UzivatelService m_UzivatelService;
    private final ProjektService m_ProjektService;
    private final UkolProjektuService m_UkolProjektuService;

    public WebController(UzivatelService uzivatelService, ProjektService projektService, UkolProjektuService ukolProjektuService) {
        this.m_UzivatelService = uzivatelService;
        this.m_ProjektService = projektService;
        this.m_UkolProjektuService = ukolProjektuService;
    }

    @ModelAttribute("user")
    public Uzivatel AllUserToAllPages(Principal principal) {
        if (principal != null) {
            return m_UzivatelService.getUserByUsername(principal.getName());
        }
        return null;
    }


    @GetMapping("/")
    public String getInboxPage(Model model, Principal principal) {
        Uzivatel prihlaseny = m_UzivatelService.getUserByUsername(principal.getName());

        List<UkolProjektu> allTasks = m_UkolProjektuService.getUkolyVeSchrance(prihlaseny.getId());
        allTasks.sort(Comparator.comparing(UkolProjektu::getSwimlineOrder, Comparator.nullsLast(Comparator.naturalOrder())));

        // 1. Create the map and explicitly put the default column first
        Map<String, List<UkolProjektu>> kanbanColumns = new LinkedHashMap<>();
        kanbanColumns.put("Nezatříděné", new ArrayList<>());

        // 2. Loop through tasks and put them in the correct column
        for (UkolProjektu task : allTasks) {
            String swimlaneName = (task.getSwimline() != null && !task.getSwimline().trim().isEmpty())
                    ? task.getSwimline()
                    : "Nezatříděné";

            // If the column doesn't exist yet (e.g., "Práce"), create it. Then add the task.
            kanbanColumns.computeIfAbsent(swimlaneName, k -> new ArrayList<>()).add(task);
        }

        // 3. Send to Thymeleaf
        model.addAttribute("sloupceSUkoly", kanbanColumns);

        return "Inbox";
    }

    @GetMapping("/Project")
    public String getProjectPage(Model model, Principal principal) {
        Uzivatel prihlaseny = m_UzivatelService.getUserByUsername(principal.getName());

        List<Projekt> allProjects = m_ProjektService.getProjectsForUserWOInbox(prihlaseny.getId());

        model.addAttribute("projects", allProjects);

        return "Project";
    }

    @GetMapping("/Account")
    public String getAccountPage() {
        return "Account";
    }

    @GetMapping("/Calendar")
    public String getCalendarPage() {
        return "Calendar";
    }

    @GetMapping("/Search")
    public String getSearchPage() {
        return "Search";
    }

    @GetMapping("/Activity")
    public String getActivityPage() {
        return "Activity";
    }
}