package com.noted.noted.models;

import jakarta.persistence.*;

@Entity
@Table(name = "KATEGORIE")
public class Kategorie {

    @Id
    @Column(name = "id_kategorie")
    private Long id;

    @Column(name = "nazev")
    private String nazev;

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