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
    private final UzivatelService m_uzivatelService;
    private final ProjektService m_projektService;
    private final UkolProjektuService m_ukolProjektuService;
    private final KalendarService m_kalendarService;
    private final ReportService m_reportService;
    private final PriorityRepository m_priorityRepository;
    private final ProjektRepository m_projektRepository;
    private final JazykRepository m_jazykRepository;
    private final CasovaZonaRepository m_casovaZonaRepository;
    private final FormatCasuRepository m_formatCasuRepository;
    private final PreferenceRepository m_preferenceRepository;

    /**
     * Hlavní konstruktor pro injektování všech závislostí.
     *
     * @param uzivatelService       Služba pro uživatele.
     * @param projektService        Služba pro projekty.
     * @param ukolProjektuService   Služba pro úkoly.
     * @param priorityRepository    Repozitář priorit.
     * @param projektRepository     Repozitář projektů.
     * @param jazykRepository       Repozitář jazyků.
     * @param casovaZonaRepository  Repozitář časových zón.
     * @param formatCasuRepository  Repozitář formátů času.
     * @param preferenceRepository  Repozitář preferencí.
     */
    @Autowired
    public WebController(UzivatelService uzivatelService,
                         ProjektService projektService,
                         UkolProjektuService ukolProjektuService,
                         KalendarService kalendarService,
                         ReportService reportService,
                         PriorityRepository priorityRepository,
                         ProjektRepository projektRepository,
                         JazykRepository jazykRepository,
                         CasovaZonaRepository casovaZonaRepository,
                         FormatCasuRepository formatCasuRepository,
                         PreferenceRepository preferenceRepository) {
        this.m_uzivatelService = uzivatelService;
        this.m_projektService = projektService;
        this.m_ukolProjektuService = ukolProjektuService;
        this.m_kalendarService = kalendarService;
        this.m_reportService = reportService;
        this.m_priorityRepository = priorityRepository;
        this.m_projektRepository = projektRepository;
        this.m_jazykRepository = jazykRepository;
        this.m_casovaZonaRepository = casovaZonaRepository;
        this.m_formatCasuRepository = formatCasuRepository;
        this.m_preferenceRepository = preferenceRepository;
    }

    // -------------------------------------------------------------------------
    // Endpoints
    // -------------------------------------------------------------------------

    /**
     * Zpřístupní objekt přihlášeného uživatele všem šablonám,
     * aby nebylo nutné ho přidávat v každém endpointu zvlášť.
     *
     * @param principal Objekt Spring Security reprezentující přihlášeného uživatele.
     * @return Instance aktuálního uživatele, nebo null, pokud není přihlášen.
     */
    @ModelAttribute("user")
    public Uzivatel addGlobalUserToModel(Principal principal) {
        if (principal != null) {
            return m_uzivatelService.getUserByUsername(principal.getName());
        }
        return null;
    }

    /**
     * Zpřístupní všem šablonám aktuální vzhled (světlý / tmavý) podle preferencí
     * uživatele. Použije se v atributu {@code data-theme} na elementu &lt;html&gt;,
     * takže vzhled zůstává zachovaný i po načtení stránky.
     *
     * @param principal Aktuálně přihlášený uživatel.
     * @return "light" pokud má uživatel vypnutý tmavý vzhled, jinak "dark".
     */
    @ModelAttribute("uiTheme")
    public String addThemeToModel(Principal principal) {
        if (principal == null) {
            return "dark";
        }
        Uzivatel u = m_uzivatelService.getUserByUsername(principal.getName());
        if (u != null && u.getIdPreference() != null) {
            Preference pref = m_preferenceRepository.findById(u.getIdPreference()).orElse(null);
            if (pref != null && "N".equals(pref.getTmavyVzhled())) {
                return "light";
            }
        }
        return "dark";
    }

    /**
     * Zobrazí hlavní stránku aplikace (Schránka / Inbox).
     *
     * @param model     Model pro předání dat do šablony.
     * @param principal Aktuálně přihlášený uživatel.
     * @return Název Thymeleaf šablony ("Inbox") nebo přesměrování na login.
     */
    @GetMapping("/")
    public String getInboxPage(Model model, Principal principal) {
        if (principal == null) {
            return "redirect:/login";
        }

        Uzivatel prihlaseny = m_uzivatelService.getUserByUsername(principal.getName());

        List<UkolProjektu> allTasks = m_ukolProjektuService.getUkolyVeSchrance(prihlaseny.getId());
        allTasks.sort(Comparator.comparing(UkolProjektu::getSwimlineOrder, Comparator.nullsLast(Comparator.naturalOrder())));

        // 1. Vytvoření mapy s vynuceným výchozím sloupcem na prvním místě
        Map<String, List<UkolProjektu>> kanbanColumns = new LinkedHashMap<>();
        kanbanColumns.put("Nezatříděné", new ArrayList<>());

        // 2. Roztřídění úkolů do sloupců
        for (UkolProjektu task : allTasks) {
            String swimlaneName = (task.getSwimline() != null && !task.getSwimline().trim().isEmpty())
                    ? task.getSwimline()
                    : "Nezatříděné";

            kanbanColumns.computeIfAbsent(swimlaneName, k -> new ArrayList<>()).add(task);
        }

        // 3. Odeslání do Thymeleafu
        model.addAttribute("sloupceSUkoly", kanbanColumns);

        addCommonDataToPage(model, principal);

        return "Inbox";
    }

    /**
     * Zobrazí přehled všech projektů uživatele.
     *
     * @param model     Model pro předání dat.
     * @param principal Aktuálně přihlášený uživatel.
     * @return Název Thymeleaf šablony ("Project").
     */
    @GetMapping("/Project")
    public String getProjectPage(Model model, Principal principal) {
        Uzivatel prihlaseny = m_uzivatelService.getUserByUsername(principal.getName());

        // Načteme pouze plnohodnotné projekty (bez výchozí Schránky)
        List<Projekt> allProjects = m_projektService.getProjectsForUserWOInbox(prihlaseny.getId());
        model.addAttribute("projekty", allProjects);

        // Procento splnění každého projektu (hotové vs. všechny úkoly).
        // Projekty bez úkolů v mapě nejsou → v UI se u nich graf nezobrazí.
        Map<Long, Integer> projektProgress = new HashMap<>();
        for (Projekt p : allProjects) {
            if (p == null) continue;
            List<UkolProjektu> ukoly = m_ukolProjektuService.getUkolyProProjekt(p.getId());
            if (ukoly == null || ukoly.isEmpty()) continue;
            long hotovo = ukoly.stream().filter(u -> "A".equals(u.getSplneno())).count();
            projektProgress.put(p.getId(), (int) Math.round(hotovo * 100.0 / ukoly.size()));
        }
        model.addAttribute("projektProgress", projektProgress);

        addCommonDataToPage(model, principal);

        return "Project";
    }

    /**
     * Zobrazí stránku nastavení účtu a preferencí.
     *
     * @param model     Model pro předání dat.
     * @param principal Aktuálně přihlášený uživatel.
     * @return Název Thymeleaf šablony ("Account").
     */
    @GetMapping("/Account")
    public String getAccountPage(Model model, Principal principal) {
        Uzivatel prihlaseny = m_uzivatelService.getUserByUsername(principal.getName());

        // Tahání preferencí uživatele
        if (prihlaseny.getIdPreference() != null) {
            model.addAttribute("preference", m_preferenceRepository.findById(prihlaseny.getIdPreference()).orElse(null));
        }

        // Naplnění číselníků pro formulář (Select dropdowny)
        model.addAttribute("jazyky", m_jazykRepository.findAll());
        model.addAttribute("casoveZony", m_casovaZonaRepository.findAll());
        model.addAttribute("formatyCasu", m_formatCasuRepository.findAll());

        addCommonDataToPage(model, principal);

        return "Account";
    }

    /**
     * Zobrazí stránku s kalendářem.
     *
     * @param model     Model pro předání dat.
     * @param principal Aktuálně přihlášený uživatel.
     * @return Název Thymeleaf šablony ("Calendar").
     */
    @GetMapping("/Calendar")
    public String getCalendarPage(Model model, Principal principal) {
        Uzivatel prihlaseny = m_uzivatelService.getUserByUsername(principal.getName());

        // Zajistíme, že uživatel má alespoň výchozí interní kalendář, a předáme seznam do šablony
        model.addAttribute("kalendare", m_kalendarService.zajistiVychoziKalendar(prihlaseny.getId()));

        addCommonDataToPage(model, principal);
        return "Calendar";
    }

    /**
     * Zobrazí dedikovanou stránku pro vyhledávání.
     *
     * @param model     Model pro předání dat.
     * @param principal Aktuálně přihlášený uživatel.
     * @return Název Thymeleaf šablony ("Search").
     */
    @GetMapping("/Search")
    public String getSearchPage(Model model, Principal principal) {
        addCommonDataToPage(model, principal);
        return "Search";
    }

    /**
     * Zobrazí stránku s reporty (přehledy a statistiky) uživatele.
     *
     * @param model     Model pro předání dat.
     * @param principal Aktuálně přihlášený uživatel.
     * @return Název Thymeleaf šablony ("Reports").
     */
    @GetMapping("/Reports")
    public String getReportsPage(Model model, Principal principal) {
        Uzivatel prihlaseny = m_uzivatelService.getUserByUsername(principal.getName());
        model.addAttribute("reporty", m_reportService.zajistiVychoziReporty(prihlaseny.getId()));
        addCommonDataToPage(model, principal);
        return "Reports";
    }

    // -------------------------------------------------------------------------
    // Pomocné privátní metody
    // -------------------------------------------------------------------------

    /**
     * Vypočítá a přidá do modelu počty úkolů a projektů pro levé navigační menu.
     *
     * @param model     Model pro předání dat do šablony.
     * @param principal Aktuálně přihlášený uživatel.
     */
    private void addCountToSidebar(Model model, Principal principal) {
        Uzivatel loggedUser = m_uzivatelService.getUserByUsername(principal.getName());
        Long userId = loggedUser.getId();

        long inboxCount = m_ukolProjektuService.getCountOfUsersTasksAccept("Schránka", userId);
        long projectsCount = m_projektService.getCountUsersProjectsAccept("Schránka", userId);

        model.addAttribute("inboxCount", inboxCount);
        model.addAttribute("projectsCount", projectsCount);
    }

    /**
     * Přidává do modelu globální data nezbytná pro vykreslení hlavního layoutu
     * (navigační menu, oblíbené projekty, modální okna, avatar).
     *
     * @param model     Model pro předání dat.
     * @param principal Aktuálně přihlášený uživatel.
     */
    private void addCommonDataToPage(Model model, Principal principal){
        addCountToSidebar(model, principal);

        Uzivatel loggedUser = m_uzivatelService.getUserByUsername(principal.getName());

        // Seznamy pro levé menu a modální okna
        model.addAttribute("favoriteProjects", m_projektRepository.findByIdUzivateleAndOblibeneTrue(loggedUser.getId()));
        model.addAttribute("priorityList", m_priorityRepository.findAll());
        model.addAttribute("projectList", m_projektService.najdiProjektyPodleUzivatele(loggedUser.getId()));

        // Bezpečné zpracování profilového obrázku
        String base64Image = encodeAvatarToBase64(loggedUser.getProfilovyObrazek());
        if (base64Image != null) {
            model.addAttribute("avatarBase64", base64Image);
        }
    }

    /**
     * Převede binární data profilového obrázku do formátu Base64 pro HTML <img> tag.
     *
     * @param imageBytes Pole bajtů reprezentující obrázek.
     * @return Textový řetězec v Base64, nebo null, pokud je vstup prázdný.
     */
    private String encodeAvatarToBase64(byte[] imageBytes) {
        if (imageBytes != null && imageBytes.length > 0) {
            return java.util.Base64.getEncoder().encodeToString(imageBytes);
        }
        return null;
    }
}