package com.noted.noted.repositories;

import com.noted.noted.models.FormatCasu;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface FormatCasuRepository extends JpaRepository<FormatCasu, Long> {
}