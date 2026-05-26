package com.noted.noted.services;

import com.noted.noted.models.UkolProjektu;
import com.noted.noted.repositories.UkolProjektuRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.List;

@Service
public class UkolProjektuService {
    private final UkolProjektuRepository m_ukolProjektuRepository;

    /**
     * Konstruktor pro injektování závislostí.
     *
     * @param ukolProjektuRepository Repozitář pro manipulaci s úkoly.
     */
    @Autowired
    public UkolProjektuService(UkolProjektuRepository ukolProjektuRepository) {
        this.m_ukolProjektuRepository = ukolProjektuRepository;
    }

    /**
     * Vrátí všechny úkoly napříč databází.
     *
     * @return Seznam všech úkolů.
     */
    public List<UkolProjektu> getAllUkoly() {
        return m_ukolProjektuRepository.findAll();
    }

    /**
     * Najde konkrétní úkol podle jeho ID.
     *
     * @param id ID hledaného úkolu.
     * @return Nalezený úkol, nebo null pokud neexistuje.
     */
    public UkolProjektu getUkolById(Long id) {
        return m_ukolProjektuRepository.findById(id).orElse(null);
    }

    /**
     * Získá všechny úkoly patřící do specifikovaného projektu.
     *
     * @param idProjektu ID domovského projektu.
     * @return Seznam úkolů projektu.
     */
    public List<UkolProjektu> getUkolyProProjekt(Long idProjektu) {
        return m_ukolProjektuRepository.findByIdProjektu(idProjektu);
    }

    /**
     * Získá všechny úkoly nacházející se ve výchozí "Schránce" uživatele.
     *
     * @param idUzivatele ID vlastníka Schránky.
     * @return Seznam nezařazených úkolů.
     */
    public List<UkolProjektu> getUkolyVeSchrance(Long idUzivatele) {
        return m_ukolProjektuRepository.findUkolyVeSchrance(idUzivatele);
    }

    /**
     * Uloží nový nebo aktualizovaný úkol do databáze.
     * Automaticky řeší vyplnění datumu založení a poslední změny.
     *
     * @param ukol Entita úkolu k uložení.
     * @return Uložená entita s případně vygenerovaným ID.
     */
    public UkolProjektu saveUkol(UkolProjektu ukol) {
        if (ukol.getDatumZalozeni() == null) {
            ukol.setDatumZalozeni(new Date());
        }
        ukol.setDatumPosledniZmeny(new Date());

        return m_ukolProjektuRepository.save(ukol);
    }

    /**
     * Smaže úkol z databáze podle jeho ID.
     *
     * @param id ID odstraňovaného úkolu.
     */
    public void deleteUkol(Long id) {
        m_ukolProjektuRepository.deleteById(id);
    }

    /**
     * Spočítá všechny úkoly uživatele v určitém projektu.
     *
     * @param projectName Název projektu (např. "Schránka").
     * @param userId      ID vlastníka úkolů.
     * @return Celkový počet úkolů odpovídajících filtru.
     */
    public Long getCountOfUsersTasksAccept(String projectName, Long userId) {
        return m_ukolProjektuRepository.getCountOfUsersTasksAccept(projectName, userId);
    }
}