package com.noted.noted.repositories;

import com.noted.noted.models.Uzivatel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UzivatelRepository extends JpaRepository<Uzivatel, Long> {
    Optional<Uzivatel> findByUzivatelskeJmeno(String uzivatelskeJmeno);
}