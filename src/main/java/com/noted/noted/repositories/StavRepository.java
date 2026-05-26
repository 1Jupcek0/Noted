package com.noted.noted.repositories;

import com.noted.noted.models.Stav;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface StavRepository extends JpaRepository<Stav, Long> {
}