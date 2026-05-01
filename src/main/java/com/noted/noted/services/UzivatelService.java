package com.noted.noted.services;

import com.noted.noted.models.Uzivatel;
import com.noted.noted.repositories.UzivatelRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.List;

@Service
public class UzivatelService {
    private final UzivatelRepository m_repository;
    private final PasswordEncoder m_passwordEncoder;

    public UzivatelService(UzivatelRepository repo, PasswordEncoder passwordEncoder) {
        this.m_repository = repo;
        this.m_passwordEncoder = passwordEncoder;
    }

    public void UserRegistration(Uzivatel newUser) {
        // TODO
        String passwordHash = m_passwordEncoder.encode(newUser.getHeslo());
        newUser.setHeslo(passwordHash);
        newUser.setUzivatelskeJmeno(newUser.getUzivatelskeJmeno());

        newUser.setJmeno("EmptyTest");
        newUser.setPrijmeni("EmptyTest");
        newUser.setEmail("EmptyTest");
        newUser.setDatumZalozeni(new Date());
        newUser.setDatumPosledniZmeny(new Date());
        newUser.setIdPreference(1L);

        m_repository.save(newUser);
    }

    public Uzivatel getUserByUsername(String username){
        return m_repository.findByUzivatelskeJmeno(username).orElse(null);
    }

    public List<Uzivatel> findAll(){
        return m_repository.findAll();
    }
}