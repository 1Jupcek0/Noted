package com.noted.noted.controllers;

import com.noted.noted.models.*;
import com.noted.noted.repositories.*;
import com.noted.noted.services.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.ui.Model;

import java.security.Principal;
import java.util.*;

@Controller
public class WebController {

    private final UzivatelService m_UzivatelService;
    private final ProjektService m_ProjektService;
    private final UkolProjektuService m_UkolProjektuService;
    private final PriorityRepository m_PriorityRepository;

    private final ProjektRepository m_projektRepository;

    @Autowired
    private JazykRepository m_JazykRepository;

    @Autowired
    private CasovaZonaRepository m_CasovaZonaRepository;

    @Autowired
    private FormatCasuRepository m_FormatCasuRepository;

    @Autowired
    private PreferenceRepository m_PreferenceRepository;

    public WebController(UzivatelService uzivatelService, ProjektService projektService, UkolProjektuService ukolProjektuService,
                         PriorityRepository priorityRepository, ProjektRepository projektRepository) {
        this.m_UzivatelService = uzivatelService;
        this.m_ProjektService = projektService;
        this.m_UkolProjektuService = ukolProjektuService;
        this.m_PriorityRepository = priorityRepository;
        this.m_projektRepository = projektRepository;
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
        if (principal == null) {
            return "redirect:/login"; // Přesměruje nepřihlášeného uživatele na login
        }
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
        model.addAttribute("user", prihlaseny);

        addCommonDataToPage(model, principal);

        return "Inbox";
    }

    @GetMapping("/Project")
    public String getProjectPage(Model model, Principal principal) {
        Uzivatel prihlaseny = m_UzivatelService.getUserByUsername(principal.getName());
        model.addAttribute("user", prihlaseny);

        List<Projekt> allProjects = m_ProjektService.getProjectsForUserWOInbox(prihlaseny.getId());

        model.addAttribute("projekty", allProjects);

        List<Priority> allPriorities = m_PriorityRepository.findAll();
        List<Projekt> userProjects = m_ProjektService.najdiProjektyPodleUzivatele(prihlaseny.getId());
        model.addAttribute("priorityList", allPriorities);
        model.addAttribute("projectList", userProjects);

        addCommonDataToPage(model, principal);


        return "Project";
    }

    @GetMapping("/Account")
    public String getAccountPage(Model model, Principal principal) {
        // 1. Najdeme aktuálně přihlášeného uživatele a pošleme ho do HTML (kvůli Jménu, Emailu atd.)
        Uzivatel prihlaseny = m_UzivatelService.getUserByUsername(principal.getName());
        model.addAttribute("user", prihlaseny);

        if (prihlaseny.getProfilovyObrazek() != null) {
            String base64Image = java.util.Base64.getEncoder().encodeToString(prihlaseny.getProfilovyObrazek());
            model.addAttribute("avatarBase64", base64Image);
        }

        // 2. Tahání preferencí uživatele (pokud už nějaké má uložené)
        // Předpokládám, že máš v modelu Uzivatel nastavené getPreferenceId()
        if (prihlaseny.getIdPreference() != null) {
            model.addAttribute("preference", m_PreferenceRepository.findById(prihlaseny.getIdPreference()).orElse(null));
        }

        // 3. TAHÁNÍ ČÍSELNÍKŮ - Tady to pošleme do těch select roletek!
        model.addAttribute("jazyky", m_JazykRepository.findAll());
        model.addAttribute("casoveZony", m_CasovaZonaRepository.findAll());
        model.addAttribute("formatyCasu", m_FormatCasuRepository.findAll());

        addCommonDataToPage(model, principal);

        return "Account";
    }

    @GetMapping("/Calendar")
    public String getCalendarPage(Model model, Principal principal) {
        addCommonDataToPage(model, principal);
        return "Calendar";
    }

    @GetMapping("/Search")
    public String getSearchPage(Model model, Principal principal) {
        addCommonDataToPage(model, principal);
        return "Search";
    }

    @GetMapping("/Activity")
    public String getActivityPage(Model model, Principal principal) {
        addCommonDataToPage(model, principal);

        return "Activity";
    }

    private void addCountToSidebar(Model model, Principal principal) {
        Uzivatel logedUser = m_UzivatelService.getUserByUsername(principal.getName());

        Long userId = logedUser.getId();

        long inboxCount = m_UkolProjektuService.getCountOfUsersTasksAccept("Schránka", userId);
        long projectsCount = m_ProjektService.getCountUsersProjectsAccept("Schránka", userId);

        model.addAttribute("inboxCount", inboxCount);
        model.addAttribute("projectsCount", projectsCount);
    }

    private void addCommonDataToPage(Model model, Principal principal){
        addCountToSidebar(model, principal);

        Uzivatel logedUser = m_UzivatelService.getUserByUsername(principal.getName());

        model.addAttribute("favoriteProjects", m_projektRepository.findByIdUzivateleAndOblibeneTrue(logedUser.getId()));

        List<Priority> allPriorities = m_PriorityRepository.findAll();
        List<Projekt> userProjects = m_ProjektService.najdiProjektyPodleUzivatele(logedUser.getId());

        model.addAttribute("priorityList", allPriorities);
        model.addAttribute("projectList", userProjects);

        if (logedUser.getProfilovyObrazek() != null) {
            String base64Image = java.util.Base64.getEncoder().encodeToString(logedUser.getProfilovyObrazek());
            model.addAttribute("avatarBase64", base64Image);
        }
    }
}