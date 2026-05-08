package com.noted.noted.models;

import jakarta.persistence.*;
import java.util.Date;

@Entity
@Table(name = "UZIVATELE")
public class Uzivatel {

    @Id
    @Column(name = "id_uzivatele")
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "uzivatelske_jmeno")
    private String uzivatelskeJmeno;

    @Column(name = "heslo")
    private String heslo;

    @Column(name = "jmeno")
    private String jmeno;

    @Column(name = "prijmeni")
    private String prijmeni;

    @Column(name = "email")
    private String email;

    @Column(name = "datum_zalozeni")
    private Date datumZalozeni;

    @Column(name = "datum_posledni_zmeny")
    private Date datumPosledniZmeny;

    @Column(name = "PREFERENCE_id_preference")
    private Long idPreference;

    public byte[] getProfilovyObrazek() {
        return profilovyObrazek;
    }

    public void setProfilovyObrazek(byte[] profilovyObrazek) {
        this.profilovyObrazek = profilovyObrazek;
    }

    @Lob
    @Column(name = "profilovy_obrazek", nullable = true)
    private byte[] profilovyObrazek;

    public Uzivatel() {}


    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getUzivatelskeJmeno() {
        return uzivatelskeJmeno;
    }

    public void setUzivatelskeJmeno(String uzivatelskeJmeno) {
        this.uzivatelskeJmeno = uzivatelskeJmeno;
    }

    public String getHeslo() {
        return heslo;
    }

    public void setHeslo(String heslo) {
        this.heslo = heslo;
    }

    public String getJmeno() {
        return jmeno;
    }

    public void setJmeno(String jmeno) {
        this.jmeno = jmeno;
    }

    public String getPrijmeni() {
        return prijmeni;
    }

    public void setPrijmeni(String prijmeni) {
        this.prijmeni = prijmeni;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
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

    public Long getIdPreference() {
        return idPreference;
    }

    public void setIdPreference(Long idPreference) {
        this.idPreference = idPreference;
    }
}