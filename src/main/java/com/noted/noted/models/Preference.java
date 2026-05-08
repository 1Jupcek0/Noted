package com.noted.noted.models;

import jakarta.persistence.*;
import java.util.Date;

@Entity
@Table(name = "PREFERENCE")
public class Preference {

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTmavyVzhled() {
        return tmavyVzhled;
    }

    public void setTmavyVzhled(String tmavyVzhled) {
        this.tmavyVzhled = tmavyVzhled;
    }

    public Date getDatumZalozeni() {
        return datumZalozeni;
    }

    public void setDatumZalozeni(Date datumZalozeni) {
        this.datumZalozeni = datumZalozeni;
    }

    public Date getDatumPosledniZmeny() {
        return datumPosledniZmeny;
    }

    public void setDatumPosledniZmeny(Date datumPosledniZmeny) {
        this.datumPosledniZmeny = datumPosledniZmeny;
    }

    public Long getIdJazyka() {
        return idJazyka;
    }

    public void setIdJazyka(Long idJazyka) {
        this.idJazyka = idJazyka;
    }

    public Long getIdCasoveZony() {
        return idCasoveZony;
    }

    public void setIdCasoveZony(Long idCasoveZony) {
        this.idCasoveZony = idCasoveZony;
    }

    public Long getIdFormatuCasu() {
        return idFormatuCasu;
    }

    public void setIdFormatuCasu(Long idFormatuCasu) {
        this.idFormatuCasu = idFormatuCasu;
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY) // Pokud se ID generuje automaticky
    @Column(name = "id_preference")
    private Long id;

    @Column(name = "tmavy_vzhled", length = 1)
    private String tmavyVzhled;

    @Column(name = "datum_zalozeni")
    private Date datumZalozeni;

    @Column(name = "datum_posledni_zmeny")
    private Date datumPosledniZmeny;

    // TADY JSOU TY CIZÍ KLÍČE (IDčka z číselníků)
    @Column(name = "JAZYKY_id_jazyka")
    private Long idJazyka;

    @Column(name = "CASOVA_ZONA_id_casove_zony")
    private Long idCasoveZony;

    @Column(name = "FORMAT_CASU_id_formatu_casu")
    private Long idFormatuCasu;


}