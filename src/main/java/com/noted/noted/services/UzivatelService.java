package com.noted.noted.services;

import com.noted.noted.models.Preference;
import com.noted.noted.models.Uzivatel;
import com.noted.noted.repositories.PreferenceRepository;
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

    public UzivatelService(UzivatelRepository repo, PasswordEncoder passwordEncoder, PreferenceRepository preferenceRepository) {
        this.m_repository = repo;
        this.m_passwordEncoder = passwordEncoder;
        this.m_preferenceRepository = preferenceRepository;
    }

    public void UserRegistration(Uzivatel newUser) {
        String passwordHash = m_passwordEncoder.encode(newUser.getHeslo());
        newUser.setHeslo(passwordHash);
        newUser.setUzivatelskeJmeno(newUser.getUzivatelskeJmeno());

        newUser.setDatumZalozeni(new Date());
        newUser.setDatumPosledniZmeny(new Date());

        newUser.setEmail(newUser.getEmail());

        Preference novePreference = new Preference();
        novePreference.setDatumZalozeni(new Date());
        novePreference.setDatumPosledniZmeny(new Date());

        novePreference.setTmavyVzhled("A");       // 'A' = výchozí je tmavý režim
        novePreference.setIdJazyka(1L);           // 1L = Čeština
        novePreference.setIdCasoveZony(1L);       // 1L = Europe/Prague
        novePreference.setIdFormatuCasu(1L);      // 1L = 24h formát
        Preference ulozenePreference = m_preferenceRepository.save(novePreference);
        newUser.setIdPreference(ulozenePreference.getId());

        m_repository.save(newUser);
    }

    public Uzivatel getUserByUsername(String username){
        return m_repository.findByUzivatelskeJmeno(username).orElse(null);
    }

    public List<Uzivatel> findAll(){
        return m_repository.findAll();
    }
}