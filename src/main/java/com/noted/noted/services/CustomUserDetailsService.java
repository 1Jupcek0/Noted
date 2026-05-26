package com.noted.noted.services;

import com.noted.noted.models.Uzivatel;
import com.noted.noted.repositories.UzivatelRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class CustomUserDetailsService implements UserDetailsService {
    private final UzivatelRepository m_uzivatelRepository;

    /**
     * Konstruktor pro injektování závislostí.
     *
     * @param uzivatelRepository Repozitář pro přístup k datům uživatelů.
     */
    @Autowired
    public CustomUserDetailsService(UzivatelRepository uzivatelRepository) {
        this.m_uzivatelRepository = uzivatelRepository;
    }

    /**
     * Načte uživatele podle uživatelského jména pro potřeby autentizace Spring Security.
     *
     * @param username Přihlašovací jméno uživatele.
     * @return UserDetails objekt obsahující přihlašovací údaje a role.
     * @throws UsernameNotFoundException Výjimka vyhozená, pokud uživatel v databázi neexistuje.
     */
    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        Uzivatel uzivatel = m_uzivatelRepository.findByUzivatelskeJmeno(username)
                .orElseThrow(() -> new UsernameNotFoundException("Uživatel nenalezen"));

        return User.builder()
                .username(uzivatel.getUzivatelskeJmeno())
                .password(uzivatel.getHeslo())
                .roles("USER") // Výchozí role pro všechny registrované
                .build();
    }
}