package com.noted.noted.models;

import jakarta.persistence.*;

@Entity
@Table(name = "FORMATY_CASU")
public class FormatCasu {

    @Id
    @Column(name = "id_formatu_casu")
    private Long id;

    @Column(name = "nazev", nullable = false, length = 80)
    private String nazev;

    @Column(name = "format", nullable = false, length = 255)
    private String format;

    public FormatCasu() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getNazev() { return nazev; }
    public void setNazev(String nazev) { this.nazev = nazev; }
    public String getFormat() { return format; }
    public void setFormat(String format) { this.format = format; }
}