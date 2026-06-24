package com.noted.noted.repositories;

import com.noted.noted.models.Kalendar;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface KalendarRepository extends JpaRepository<Kalendar, Long> {

    /** Všechny kalendáře daného uživatele (interní i externí). */
    List<Kalendar> findByIdUzivatele(Long idUzivatele);

    /** Pouze viditelné kalendáře uživatele – tedy ty, které se mají vykreslit v mřížce. */
    List<Kalendar> findByIdUzivateleAndViditelny(Long idUzivatele, String viditelny);

    /** Počet kalendářů uživatele – využito např. pro založení výchozího kalendáře. */
    long countByIdUzivatele(Long idUzivatele);
}
