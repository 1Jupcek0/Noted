package com.noted.noted.repositories;

import com.noted.noted.models.Report;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ReportRepository extends JpaRepository<Report, Long> {

    /** Reporty daného uživatele seřazené od nejstaršího. */
    List<Report> findByIdUzivateleOrderByIdAsc(Long idUzivatele);

    long countByIdUzivatele(Long idUzivatele);
}
