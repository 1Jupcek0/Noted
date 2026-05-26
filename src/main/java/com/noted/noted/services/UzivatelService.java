package com.noted.noted.services;

import com.noted.noted.models.Preference;
import com.noted.noted.models.Projekt;
import com.noted.noted.models.Uzivatel;
import com.noted.noted.repositories.PreferenceRepository;
import com.noted.noted.repositories.ProjektRepository;
import com.noted.noted.repositories.UzivatelRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.List;

@Service
public class UzivatelService {
    private final UzivatelRepository m_uzivatelRepository;
    private final PasswordEncoder m_passwordEncoder;
    private final PreferenceRepository m_preferenceRepository;
    private final ProjektRepository m_projektRepository;

    /**
     * Konstruktor pro injektování závislostí.
     *
     * @param uzivatelRepository   Repozitář uživatelů.
     * @param passwordEncoder      Nástroj pro bezpečné hashování hesel.
     * @param preferenceRepository Repozitář uživatelských preferencí.
     * @param projektRepository    Repozitář projektů.
     */
    @Autowired
    public UzivatelService(UzivatelRepository uzivatelRepository,
                           PasswordEncoder passwordEncoder,
                           PreferenceRepository preferenceRepository,
                           ProjektRepository projektRepository) {
        this.m_uzivatelRepository = uzivatelRepository;
        this.m_passwordEncoder = passwordEncoder;
        this.m_preferenceRepository = preferenceRepository;
        this.m_projektRepository = projektRepository;
    }

    /**
     * Zaregistruje nového uživatele do systému.
     * Zajišťuje hashování hesla, nastavení výchozích dat, vygenerování
     * počátečních preferencí a vytvoření výchozí "Schránky".
     *
     * @param newUser Objekt nového uživatele načtený z registračního formuláře.
     */
    public void UserRegistration(Uzivatel newUser) {
        // Zabezpečení hesla
        String passwordHash = m_passwordEncoder.encode(newUser.getHeslo());
        newUser.setHeslo(passwordHash);

        newUser.setDatumZalozeni(new Date());
        newUser.setDatumPosledniZmeny(new Date());

        // Generování výchozích preferencí
        Preference novePreference = new Preference();
        novePreference.setDatumZalozeni(new Date());
        novePreference.setDatumPosledniZmeny(new Date());
        novePreference.setTmavyVzhled("A");
        novePreference.setIdJazyka(1L);
        novePreference.setIdCasoveZony(1L);
        novePreference.setIdFormatuCasu(1L);

        Preference ulozenePreference = m_preferenceRepository.save(novePreference);
        newUser.setIdPreference(ulozenePreference.getId());

        // Uložení uživatele
        m_uzivatelRepository.save(newUser);

        // Vytvoření výchozí systémové Schránky
        Projekt schranka = new Projekt();
        schranka.setDatumZalozeni(new Date());
        schranka.setDatumPosledniZmeny(new Date());
        schranka.setNazev("Schránka");
        schranka.setIdUzivatele(newUser.getId());

        m_projektRepository.save(schranka);
    }

    /**
     * Najde uživatele podle jeho unikátního uživatelského jména.
     *
     * @param username Přihlašovací jméno.
     * @return Nalezený uživatel, nebo null pokud neexistuje.
     */
    public Uzivatel getUserByUsername(String username) {
        return m_uzivatelRepository.findByUzivatelskeJmeno(username).orElse(null);
    }

    /**
     * Získá všechny registrované uživatele.
     *
     * @return Seznam všech uživatelů.
     */
    public List<Uzivatel> findAll() {
        return m_uzivatelRepository.findAll();
    }
}