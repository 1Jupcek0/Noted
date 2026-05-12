package com.noted.noted.services;

import com.noted.noted.models.Preference;
import com.noted.noted.models.Projekt;
import com.noted.noted.models.Uzivatel;
import com.noted.noted.repositories.PreferenceRepository;
import com.noted.noted.repositories.ProjektRepository;
import com.noted.noted.repositories.UzivatelRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.List;

@Service
public class UzivatelService {
    private final UzivatelRepository m_repository;
    private final PasswordEncoder m_passwordEncoder;
    private final PreferenceRepository m_preferenceRepository;

    private final ProjektRepository m_projektRepository;

    // Upravený konstruktor
    public UzivatelService(UzivatelRepository repo,
                           PasswordEncoder passwordEncoder,
                           PreferenceRepository preferenceRepository,
                           ProjektRepository projektRepository) {
        this.m_repository = repo;
        this.m_passwordEncoder = passwordEncoder;
        this.m_preferenceRepository = preferenceRepository;
        this.m_projektRepository = projektRepository; // <--- Uloženo sem
    }

    public void UserRegistration(Uzivatel newUser) {
        String passwordHash = m_passwordEncoder.encode(newUser.getHeslo());
        newUser.setHeslo(passwordHash);

        newUser.setDatumZalozeni(new Date());
        newUser.setDatumPosledniZmeny(new Date());

        Preference novePreference = new Preference();
        novePreference.setDatumZalozeni(new Date());
        novePreference.setDatumPosledniZmeny(new Date());
        novePreference.setTmavyVzhled("A");
        novePreference.setIdJazyka(1L);
        novePreference.setIdCasoveZony(1L);
        novePreference.setIdFormatuCasu(1L);

        Preference ulozenePreference = m_preferenceRepository.save(novePreference);
        newUser.setIdPreference(ulozenePreference.getId());

        m_repository.save(newUser);

        Projekt schranka = new Projekt();
        schranka.setDatumZalozeni(new Date());
        schranka.setDatumPosledniZmeny(new Date());
        schranka.setNazev("Schránka");

        schranka.setIdUzivatele(newUser.getId());

        m_projektRepository.save(schranka);
    }

    public Uzivatel getUserByUsername(String username){
        return m_repository.findByUzivatelskeJmeno(username).orElse(null);
    }

    public List<Uzivatel> findAll(){
        return m_repository.findAll();
    }
}