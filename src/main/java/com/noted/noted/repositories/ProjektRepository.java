package com.noted.noted.repositories;

import com.noted.noted.models.Projekt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProjektRepository extends JpaRepository<Projekt, Long> {
    List<Projekt> findByidUzivatele(Long idUzivatele);

    @Query("SELECT p FROM Projekt p WHERE p.idUzivatele = :id AND p.nazev <> 'Schránka'")
    List<Projekt> getProjectsForUserWOInbox(@Param("id") Long idUzivatele);

    @Query("SELECT p FROM Projekt p WHERE p.idUzivatele = :id")
    List<Projekt> najdiProjektyPodleUzivatele(@Param("id") Long id);
}