package com.noted.noted.repositories;

import com.noted.noted.models.UkolProjektu;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface UkolProjektuRepository extends JpaRepository<UkolProjektu, Long> {

    // Najde všechny úkoly patřící konkrétnímu projektu (díky Spring magii netřeba @Query)
    List<UkolProjektu> findByIdProjektu(Long idProjektu);

    // Najde úkoly, které aktuálně nejsou přiřazené k žádnému projektu (idProjektu je null)
    List<UkolProjektu> findByIdProjektuIsNull();

    @Query("SELECT u FROM UkolProjektu u WHERE u.idProjektu IN " +
            "(SELECT p.id FROM Projekt p WHERE p.nazev = 'Schránka' AND p.idUzivatele = :idUzivatele)")
    List<UkolProjektu> findUkolyVeSchrance(@Param("idUzivatele") Long idUzivatele);

    @Query(value = "SELECT COUNT(u.id_ukol_projektu) FROM UKOLY_PROJEKTU u " +
            "JOIN PROJEKTY p ON u.PROJEKT_id_projektu = p.id_projektu " +
            "WHERE p.nazev = :nazevProjektu " +
            "AND p.UZIVATEL_id_uzivatele = :idUzivatele", nativeQuery = true)
    long getCountOfUsersTasksAccept(@Param("nazevProjektu") String nazevProjektu, @Param("idUzivatele") Long idUzivatele);
}