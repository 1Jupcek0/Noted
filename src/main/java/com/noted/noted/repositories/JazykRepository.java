package com.noted.noted.repositories;

import com.noted.noted.models.Jazyk;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface JazykRepository extends JpaRepository<Jazyk, Long> {
    // Spring Data JPA sem automaticky dodá metody jako findAll(), findById() atd.
}