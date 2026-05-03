package com.noted.noted.models;

import jakarta.persistence.*;
import tools.jackson.core.ObjectReadContext;

import java.util.Base64;
import java.util.Date;

@Entity
@Table(name = "PROJEKTY")
public class Projekt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_projektu")
    private Long id;

    @Column(name = "nazev", nullable = false, length = 80)
    private String nazev;

    @Column(name = "popis", length = 255)
    private String popis;

    @Column(name = "datum_zalozeni", nullable = false)
    private Date datumZalozeni;

    @Column(name = "datum_posledni_zmeny", nullable = false)
    private Date datumPosledniZmeny;

    // --- Cizí klíče (F) ---

    @Column(name = "STAV_id_stavu", nullable = false)
    private Long idStavu;

    @Column(name = "UZIVATEL_id_uzivatele", nullable = false)
    private Long idUzivatele;

    @Column(name = "KATEGORIE_id_kategorie", nullable = false)
    private Long idKategorie;

    @Lob
    @Column(name = "OBRAZEK")
    private byte[] obrazek;

    public byte[] getObrazek() {
        return obrazek;
    }

    public void setObrazek(byte[] obrazek) {
        this.obrazek = obrazek;
    }
    public Projekt() {}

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

    public String getPopis() {
        return popis;
    }

    public void setPopis(String popis) {
        this.popis = popis;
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

    public Long getIdStavu() {
        return idStavu;
    }

    public void setIdStavu(Long idStavu) {
        this.idStavu = idStavu;
    }

    public Long getIdUzivatele() {
        return idUzivatele;
    }

    public void setIdUzivatele(Long idUzivatele) {
        this.idUzivatele = idUzivatele;
    }

    public Long getIdKategorie() {
        return idKategorie;
    }

    public void setIdKategorie(Long idKategorie) {
        this.idKategorie = idKategorie;
    }

    @Transient
    public String getObrazekBase64() {
        if (this.obrazek != null && this.obrazek.length > 0) {
            return Base64.getEncoder().encodeToString(this.obrazek);
        }
        return null;
    }

    public void setObrazekBase64(String pic){
        this.setObrazek(Base64.getDecoder().decode(pic));
    }

    @Column(name = "OBLIBENE")
    private boolean oblibene = false;

    // Getter a Setter
    public boolean isOblibene() {
        return oblibene;
    }

    public void setOblibene(boolean oblibene) {
        this.oblibene = oblibene;
    }
}