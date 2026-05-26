package com.noted.noted.models;

import jakarta.persistence.*;

@Entity
@Table(name = "PRIORITY")
public class Priority {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ID_PRIORITY")
    private Long id;

    @Column(name = "NAZEV")
    private String nazev;

    public Priority() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getNazev() { return nazev; }
    public void setNazev(String nazev) { this.nazev = nazev; }
}