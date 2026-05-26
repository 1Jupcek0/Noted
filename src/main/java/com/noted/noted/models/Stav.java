package com.noted.noted.models;

import jakarta.persistence.*;

@Entity
@Table(name = "STAVY")
public class Stav {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_stavu")
    private Long id;

    @Column(name = "nazev", nullable = false, length = 50)
    private String nazev;

    public Stav() {}
    public Stav(String nazev) { this.nazev = nazev; }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getNazev() { return nazev; }
    public void setNazev(String nazev) { this.nazev = nazev; }
}