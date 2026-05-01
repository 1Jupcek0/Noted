package com.noted.noted.services;

import com.noted.noted.models.UkolProjektu;
import com.noted.noted.repositories.UkolProjektuRepository;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.List;
import java.util.Optional;

@Service
public class UkolProjektuService {

    private final UkolProjektuRepository ukolProjektuRepository;

    public UkolProjektuService(UkolProjektuRepository ukolProjektuRepository) {
        this.ukolProjektuRepository = ukolProjektuRepository;
    }

    // Vráti všechny úkoly v databázi
    public List<UkolProjektu> getAllUkoly() {
        return ukolProjektuRepository.findAll();
    }

    // Vrátí úkol podle ID
    public UkolProjektu getUkolById(Long id) {
        return ukolProjektuRepository.findById(id).orElse(null);
    }

    // Vrátí všechny úkoly, které patří k jednomu konkrétnímu projektu
    public List<UkolProjektu> getUkolyProProjekt(Long idProjektu) {
        return ukolProjektuRepository.findByIdProjektu(idProjektu);
    }

    public List<UkolProjektu> getUkolyVeSchrance(Long idUzivatele) {
        return ukolProjektuRepository.findUkolyVeSchrance(idUzivatele);
    }

    // Uložení nového nebo upraveného úkolu
    public UkolProjektu saveUkol(UkolProjektu ukol) {
        // Automaticky nastaví data změn, pokud je ukládán nový záznam
        if (ukol.getDatumZalozeni() == null) {
            ukol.setDatumZalozeni(new Date());
        }
        ukol.setDatumPosledniZmeny(new Date());

        return ukolProjektuRepository.save(ukol);
    }

    // Smazání úkolu
    public void deleteUkol(Long id) {
        ukolProjektuRepository.deleteById(id);
    }
}