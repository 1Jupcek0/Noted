package com.noted.noted.services;

import com.noted.noted.models.Udalost;
import com.noted.noted.repositories.UdalostRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Aplikační logika pro práci s událostmi v kalendáři.
 */
@Service
public class UdalostService {
    private final UdalostRepository m_udalostRepository;

    @Autowired
    public UdalostService(UdalostRepository udalostRepository) {
        this.m_udalostRepository = udalostRepository;
    }

    public Udalost getById(Long id) {
        return m_udalostRepository.findById(id).orElse(null);
    }

    /**
     * Vrátí události z daných kalendářů zasahující do okna [od, do].
     *
     * @param idKalendaru kalendáře, ze kterých se čte (zpravidla viditelné kalendáře uživatele)
     * @param od          začátek okna
     * @param do_         konec okna
     */
    public List<Udalost> getVOkne(List<Long> idKalendaru, LocalDateTime od, LocalDateTime do_) {
        if (idKalendaru == null || idKalendaru.isEmpty()) {
            return List.of();
        }
        return m_udalostRepository.findVOkne(idKalendaru, od, do_);
    }

    /**
     * Uloží novou nebo upravenou událost a dopočítá audit sloupce.
     */
    public Udalost save(Udalost udalost) {
        LocalDateTime nyni = LocalDateTime.now();
        if (udalost.getDatumZalozeni() == null) {
            udalost.setDatumZalozeni(nyni);
        }
        udalost.setDatumPosledniZmeny(nyni);
        if (udalost.getCelyDen() == null) {
            udalost.setCelyDen("N");
        }
        return m_udalostRepository.save(udalost);
    }

    public void delete(Long id) {
        m_udalostRepository.deleteById(id);
    }
}
