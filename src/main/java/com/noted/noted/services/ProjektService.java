package com.noted.noted.services;

import com.noted.noted.models.Projekt;
import com.noted.noted.repositories.ProjektRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ProjektService {
    private final ProjektRepository m_projektRepository;


    /**
     * Konstruktor pro injektování závislostí.
     *
     * @param projektRepository Repozitář pro manipulaci s projekty.
     */
    @Autowired
    public ProjektService(ProjektRepository projektRepository) {
        this.m_projektRepository = projektRepository;
    }

    /**
     * Získá všechny projekty v databázi.
     *
     * @return Seznam všech projektů.
     */
    public List<Projekt> findAll() {
        return m_projektRepository.findAll();
    }

    /**
     * Získá všechny projekty patřící konkrétnímu uživateli.
     *
     * @param userId ID vlastníka.
     * @return Seznam uživatelových projektů.
     */
    public List<Projekt> getAllUsersProjects(Long userId) {
        return m_projektRepository.findByIdUzivatele(userId);
    }

    /**
     * Získá všechny projekty uživatele s výjimkou výchozí "Schránky".
     *
     * @param userId ID vlastníka.
     * @return Seznam filtrovaných projektů.
     */
    public List<Projekt> getProjectsForUserWOInbox(Long userId) {
        return m_projektRepository.getProjectsForUserWOInbox(userId);
    }

    /**
     * Alternativní metoda pro vyhledání projektů podle uživatele.
     *
     * @param idUzivatele ID vlastníka.
     * @return Seznam projektů.
     */
    public List<Projekt> najdiProjektyPodleUzivatele(Long idUzivatele) {
        return m_projektRepository.najdiProjektyPodleUzivatele(idUzivatele);
    }

    /**
     * Spočítá počet projektů uživatele, kromě specifikovaného názvu.
     *
     * @param projectName Název k vyloučení (např. "Schránka").
     * @param userId      ID uživatele.
     * @return Počet odpovídajících projektů.
     */
    public Long getCountUsersProjectsAccept(String projectName, Long userId) {
        return m_projektRepository.getCountUsersProjectsAccept(projectName, userId);
    }
}