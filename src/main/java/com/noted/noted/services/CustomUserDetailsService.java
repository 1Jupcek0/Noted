package com.noted.noted.services;

import com.noted.noted.models.Uzivatel;
import com.noted.noted.repositories.UzivatelRepository;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UzivatelRepository repository;

    public CustomUserDetailsService(UzivatelRepository repo) {
        this.repository = repo;
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        Uzivatel uzivatel = repository.findByUzivatelskeJmeno(username)
                .orElseThrow(() -> new UsernameNotFoundException("Uživatel nenalezen"));

        return User.builder()
                .username(uzivatel.getUzivatelskeJmeno())
                .password(uzivatel.getHeslo())
                .roles("USER")
                .build();
    }
}