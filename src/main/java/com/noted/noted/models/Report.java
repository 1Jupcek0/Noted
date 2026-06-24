package com.noted.noted.models;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * Uložený report (dříve „aktivita") – pojmenovaný přehled nad úkoly a projekty
 * uživatele. Konkrétní čísla se nepočítají dopředu, ale dynamicky podle
 * {@link #typ typu} a {@link #obdobi období} při zobrazení.
 * <p>
 * Každý report patří právě jednomu uživateli.
 */
@Entity
@Table(name = "REPORTY")
public class Report {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ID_REPORTU")
    private Long id;

    @Column(name = "NAZEV", nullable = false, length = 100)
    private String nazev;

    @Column(name = "POPIS", length = 255)
    private String popis;

    /**
     * Typ reportu (co se počítá):
     * PREHLED, STAV_UKOLU, PODLE_PROJEKTU, PODLE_PRIORITY, NADCHAZEJICI.
     */
    @Column(name = "TYP", nullable = false, length = 24)
    private String typ;

    /** Období, za které se report počítá: TYDEN, MESIC, VSE. */
    @Column(name = "OBDOBI", nullable = false, length = 16)
    private String obdobi = "VSE";

    /** Font Awesome ikona pro kartu reportu (např. "fa-chart-pie"). */
    @Column(name = "IKONA", length = 40)
    private String ikona;

    @Column(name = "DATUM_ZALOZENI", nullable = false)
    private LocalDateTime datumZalozeni;

    @Column(name = "DATUM_POSLEDNI_ZMENY", nullable = false)
    private LocalDateTime datumPosledniZmeny;

    @Column(name = "UZIVATEL_ID_UZIVATELE", nullable = false)
    private Long idUzivatele;

    public Report() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getNazev() { return nazev; }
    public void setNazev(String nazev) { this.nazev = nazev; }
    public String getPopis() { return popis; }
    public void setPopis(String popis) { this.popis = popis; }
    public String getTyp() { return typ; }
    public void setTyp(String typ) { this.typ = typ; }
    public String getObdobi() { return obdobi; }
    public void setObdobi(String obdobi) { this.obdobi = obdobi; }
    public String getIkona() { return ikona; }
    public void setIkona(String ikona) { this.ikona = ikona; }
    public LocalDateTime getDatumZalozeni() { return datumZalozeni; }
    public void setDatumZalozeni(LocalDateTime datumZalozeni) { this.datumZalozeni = datumZalozeni; }
    public LocalDateTime getDatumPosledniZmeny() { return datumPosledniZmeny; }
    public void setDatumPosledniZmeny(LocalDateTime datumPosledniZmeny) { this.datumPosledniZmeny = datumPosledniZmeny; }
    public Long getIdUzivatele() { return idUzivatele; }
    public void setIdUzivatele(Long idUzivatele) { this.idUzivatele = idUzivatele; }
}
