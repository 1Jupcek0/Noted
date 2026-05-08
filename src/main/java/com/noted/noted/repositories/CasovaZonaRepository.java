package com.noted.noted.repositories;

import com.noted.noted.models.CasovaZona;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CasovaZonaRepository extends JpaRepository<CasovaZona, Long> {
}