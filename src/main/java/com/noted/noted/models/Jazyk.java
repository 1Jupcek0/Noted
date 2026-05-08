package com.noted.noted.models;

import jakarta.persistence.*;

@Entity
@Table(name = "JAZYKY")
public class Jazyk {

    @Id
    @Column(name = "id_jazyka")
    private Long id;

    @Column(name = "nazev", nullable = false, length = 80)
    private String nazev;

    @Column(name = "kod", nullable = false, length = 5, unique = true)
    private String kod;

    // Gettery a Settery
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getNazev() { return nazev; }
    public void setNazev(String nazev) { this.nazev = nazev; }
    public String getKod() { return kod; }
    public void setKod(String kod) { this.kod = kod; }
}