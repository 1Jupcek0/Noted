package com.noted.noted.services;

import com.noted.noted.models.UkolProjektu;
import com.noted.noted.repositories.UkolProjektuRepository;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.List;

@Service
public class UkolProjektuService {

    private final UkolProjektuRepository m_repository;

    public UkolProjektuService(UkolProjektuRepository ukolProjektuRepository) {
        this.m_repository = ukolProjektuRepository;
    }

    // Vráti všechny úkoly v databázi
    public List<UkolProjektu> getAllUkoly() {
        return m_repository.findAll();
    }

    // Vrátí úkol podle ID
    public UkolProjektu getUkolById(Long id) {
        return m_repository.findById(id).orElse(null);
    }

    // Vrátí všechny úkoly, které patří k jednomu konkrétnímu projektu
    public List<UkolProjektu> getUkolyProProjekt(Long idProjektu) {
        return m_repository.findByIdProjektu(idProjektu);
    }

    public List<UkolProjektu> getUkolyVeSchrance(Long idUzivatele) {
        return m_repository.findUkolyVeSchrance(idUzivatele);
    }

    // Uložení nového nebo upraveného úkolu
    public UkolProjektu saveUkol(UkolProjektu ukol) {
        // Automaticky nastaví data změn, pokud je ukládán nový záznam
        if (ukol.getDatumZalozeni() == null) {
            ukol.setDatumZalozeni(new Date());
        }
        ukol.setDatumPosledniZmeny(new Date());

        return m_repository.save(ukol);
    }

    // Smazání úkolu
    public void deleteUkol(Long id) {
        m_repository.deleteById(id);
    }

    public Long getCountOfUsersTasksAccept(String projectName, Long userId){
        return m_repository.getCountOfUsersTasksAccept(projectName, userId);
    }
}