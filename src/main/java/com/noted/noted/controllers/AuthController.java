package com.noted.noted.controllers;

import com.noted.noted.models.Uzivatel;
import com.noted.noted.services.UzivatelService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;

@Controller
public class AuthController {
    private final UzivatelService m_uzivatelService;

    /**
     * Konstruktor pro injektování závislostí (Dependency Injection).
     *
     * @param uzivatelService Služba zapouzdřující byznys logiku správy uživatelů a registraci.
     */
    @Autowired
    public AuthController(UzivatelService uzivatelService) {
        this.m_uzivatelService = uzivatelService;
    }

    // -------------------------------------------------------------------------
    // Endpoints
    // -------------------------------------------------------------------------

    /**
     * Zobrazí přihlašovací formulář.
     *
     * @param login Model pro předání prázdného objektu uživatele do HTML šablony.
     * @return Název Thymeleaf šablony pro přihlášení ("Login").
     */
    @GetMapping("/Login")
    public String login(Model login) {
        login.addAttribute("uzivatel", new Uzivatel());
        return "Login";
    }

    /**
     * Zobrazí registrační formulář pro nového uživatele.
     *
     * @param model Model pro předání prázdného objektu uživatele do HTML šablony.
     * @return Název Thymeleaf šablony pro registraci ("Register").
     */
    @GetMapping("/Register")
    public String showRegistrationForm(Model model) {
        model.addAttribute("uzivatel", new Uzivatel());
        return "Register";
    }

    /**
     * Zpracuje odeslaná data z registračního formuláře a vytvoří nového uživatele.
     *
     * @param uzivatel Objekt uživatele naplněný daty z formuláře (namapovaný přes @ModelAttribute).
     * @return URL přesměrování: na přihlašovací stránku při úspěchu, nebo zpět na registraci při chybě.
     */
    @PostMapping("/Register")
    public String registerUser(@ModelAttribute("uzivatel") Uzivatel uzivatel) {
        try {
            m_uzivatelService.UserRegistration(uzivatel);
            return "redirect:/Login?success";
        } catch (Exception e) {
            // Zachycení chyb (např. porušení unikátního klíče při duplicitním emailu)
            // Zabrání pádu aplikace a elegantně vrátí uživatele zpět s chybovým parametrem
            return "redirect:/Register?error";
        }
    }
}