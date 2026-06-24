package com.noted.noted.repositories;

import com.noted.noted.models.Udalost;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface UdalostRepository extends JpaRepository<Udalost, Long> {

    /** Všechny události konkrétního kalendáře. */
    List<Udalost> findByIdKalendare(Long idKalendare);

    /** Najde událost v daném kalendáři podle UID z externího feedu (pro synchronizaci). */
    Udalost findByIdKalendareAndExterniUid(Long idKalendare, String externiUid);

    /**
     * Vrátí události z vybraných kalendářů, které zasahují do zadaného časového okna.
     * Událost se do okna počítá, pokud začíná před koncem okna a končí po jeho začátku
     * (tedy klasický překryv intervalů).
     *
     * @param idKalendaru seznam ID kalendářů, ze kterých se má číst
     * @param od          začátek zobrazovaného okna
     * @param do_         konec zobrazovaného okna
     */
    @Query("SELECT u FROM Udalost u WHERE u.idKalendare IN :idKalendaru " +
            "AND u.zacatek < :do_ AND u.konec > :od")
    List<Udalost> findVOkne(@Param("idKalendaru") List<Long> idKalendaru,
                            @Param("od") LocalDateTime od,
                            @Param("do_") LocalDateTime do_);

    /** Smaže všechny události kalendáře – využito při odpojení/smazání kalendáře. */
    void deleteByIdKalendare(Long idKalendare);
}
