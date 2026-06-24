package com.noted.noted.models;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * Jedna událost (event) v kalendáři – schůzka, narozeniny, blok času apod.
 * <p>
 * Událost vždy patří do nějakého {@link Kalendar kalendáře} (vazba přes
 * {@code KALENDAR_ID_KALENDARE}), a tím nepřímo i konkrétnímu uživateli.
 * Události stažené z externího zdroje mají vyplněné {@link #externiUid},
 * podle kterého se při dalším synchronizování poznají a aktualizují.
 */
@Entity
@Table(name = "UDALOSTI")
public class Udalost {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ID_UDALOSTI")
    private Long id;

    @Column(name = "NAZEV", nullable = false, length = 255)
    private String nazev;

    @Column(name = "POPIS", length = 1000)
    private String popis;

    @Column(name = "MISTO", length = 255)
    private String misto;

    @Column(name = "ZACATEK", nullable = false)
    private LocalDateTime zacatek;

    @Column(name = "KONEC", nullable = false)
    private LocalDateTime konec;

    /** Příznak "A"/"N" – celodenní událost (čas se ignoruje). */
    @Column(name = "CELY_DEN", nullable = false, length = 1)
    private String celyDen = "N";

    /** Volitelné přebarvení události; pokud je null, použije se barva kalendáře. */
    @Column(name = "BARVA", length = 7)
    private String barva;

    /** UID události z externího ICS feedu – slouží k dedukplikaci při synchronizaci. */
    @Column(name = "EXTERNI_UID", length = 255)
    private String externiUid;

    @Column(name = "KALENDAR_ID_KALENDARE", nullable = false)
    private Long idKalendare;

    @Column(name = "DATUM_ZALOZENI", nullable = false)
    private LocalDateTime datumZalozeni;

    @Column(name = "DATUM_POSLEDNI_ZMENY", nullable = false)
    private LocalDateTime datumPosledniZmeny;

    public Udalost() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getNazev() { return nazev; }
    public void setNazev(String nazev) { this.nazev = nazev; }
    public String getPopis() { return popis; }
    public void setPopis(String popis) { this.popis = popis; }
    public String getMisto() { return misto; }
    public void setMisto(String misto) { this.misto = misto; }
    public LocalDateTime getZacatek() { return zacatek; }
    public void setZacatek(LocalDateTime zacatek) { this.zacatek = zacatek; }
    public LocalDateTime getKonec() { return konec; }
    public void setKonec(LocalDateTime konec) { this.konec = konec; }
    public String getCelyDen() { return celyDen; }
    public void setCelyDen(String celyDen) { this.celyDen = celyDen; }
    public String getBarva() { return barva; }
    public void setBarva(String barva) { this.barva = barva; }
    public String getExterniUid() { return externiUid; }
    public void setExterniUid(String externiUid) { this.externiUid = externiUid; }
    public Long getIdKalendare() { return idKalendare; }
    public void setIdKalendare(Long idKalendare) { this.idKalendare = idKalendare; }
    public LocalDateTime getDatumZalozeni() { return datumZalozeni; }
    public void setDatumZalozeni(LocalDateTime datumZalozeni) { this.datumZalozeni = datumZalozeni; }
    public LocalDateTime getDatumPosledniZmeny() { return datumPosledniZmeny; }
    public void setDatumPosledniZmeny(LocalDateTime datumPosledniZmeny) { this.datumPosledniZmeny = datumPosledniZmeny; }
}
