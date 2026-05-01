package com.noted.noted.controllers;

import com.noted.noted.models.Uzivatel;
import com.noted.noted.services.UzivatelService;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;

@Controller
public class AuthController {

    private final UzivatelService uzivatelService;

    public AuthController(UzivatelService uzivatelService) {
        this.uzivatelService = uzivatelService;
    }

    @GetMapping("/Login")
    public String login(Model login) {
        login.addAttribute("uzivatel", new Uzivatel());
        return "Login";
    }

    @GetMapping("/Register")
    public String showRegistrationForm(Model model) {
        model.addAttribute("uzivatel", new Uzivatel());
        return "Register";
    }

    @PostMapping("/Register")
    public String registerUser(@ModelAttribute("uzivatel") Uzivatel uzivatel) {
        uzivatelService.UserRegistration(uzivatel);
        return "redirect:/Login?success";
    }
}