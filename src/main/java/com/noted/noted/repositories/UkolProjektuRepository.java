package com.noted.noted.repositories;

import com.noted.noted.models.UkolProjektu;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface UkolProjektuRepository extends JpaRepository<UkolProjektu, Long> {

    // Zase čisté Spring Data kouzlo
    List<UkolProjektu> findByIdProjektu(Long idProjektu);

    List<UkolProjektu> findByIdProjektuIsNull();

    @Query("SELECT u FROM UkolProjektu u WHERE u.idProjektu IN " +
            "(SELECT p.id FROM Projekt p WHERE p.nazev = 'Schránka' AND p.idUzivatele = :idUzivatele)")
    List<UkolProjektu> findUkolyVeSchrance(@Param("idUzivatele") Long idUzivatele);

    /**
     * Najde úkoly daného uživatele, které mají vyplněný termín spadající do
     * zobrazovaného okna kalendáře. Úkol patří uživateli přes svůj projekt.
     *
     * @param idUzivatele vlastník úkolů (přes projekt)
     * @param od          začátek okna
     * @param do_         konec okna
     */
    /** Všechny úkoly uživatele (napříč jeho projekty) – podklad pro reporty. */
    @Query("SELECT u FROM UkolProjektu u WHERE u.idProjektu IN " +
            "(SELECT p.id FROM Projekt p WHERE p.idUzivatele = :idUzivatele)")
    List<UkolProjektu> findVsechnyUzivatele(@Param("idUzivatele") Long idUzivatele);

    @Query("SELECT u FROM UkolProjektu u WHERE u.datumTerminu IS NOT NULL " +
            "AND u.datumTerminu < :do_ " +
            "AND COALESCE(u.datumTerminuDo, u.datumTerminu) >= :od " +
            "AND u.idProjektu IN (SELECT p.id FROM Projekt p WHERE p.idUzivatele = :idUzivatele)")
    List<UkolProjektu> findNaplanovaneVOkne(@Param("idUzivatele") Long idUzivatele,
                                            @Param("od") LocalDateTime od,
                                            @Param("do_") LocalDateTime do_);

    // Nativní SQL
    @Query(value = "SELECT COUNT(u.id_ukol_projektu) FROM UKOLY_PROJEKTU u " +
            "JOIN PROJEKTY p ON u.PROJEKT_id_projektu = p.id_projektu " +
            "WHERE p.nazev = :nazevProjektu " +
            "AND p.UZIVATEL_id_uzivatele = :idUzivatele", nativeQuery = true)
    long getCountOfUsersTasksAccept(@Param("nazevProjektu") String nazevProjektu, @Param("idUzivatele") Long idUzivatele);
}