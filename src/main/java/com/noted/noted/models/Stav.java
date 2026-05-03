package com.noted.noted.models;

import jakarta.persistence.*;

@Entity
@Table(name = "STAVY") // Změň, pokud se tabulka v DB jmenuje jinak (např. "STATUS")
public class Stav {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_stavu") // Změň, pokud je sloupec v DB pojmenovaný jinak
    private Long id;

    @Column(name = "nazev", nullable = false, length = 50)
    private String nazev;

    // Prázdný konstruktor (nutný pro Hibernate)
    public Stav() {
    }

    public Stav(String nazev) {
        this.nazev = nazev;
    }

    // --- GETTERY A SETTERY ---

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getNazev() {
        return nazev;
    }

    public void setNazev(String nazev) {
        this.nazev = nazev;
    }
}