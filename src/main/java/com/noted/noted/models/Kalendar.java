package com.noted.noted.models;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * Reprezentuje jeden kalendář uživatele.
 * <p>
 * Kalendář může být:
 * <ul>
 *     <li><b>INTERNI</b> – plně spravovaný v této aplikaci (události se ukládají do DB).</li>
 *     <li><b>EXTERNI</b> – napojený na cizí zdroj (iPhone / iCloud, Outlook, Google),
 *         odkud se události stahují přes odkaz na ICS feed.</li>
 * </ul>
 * Každý kalendář vždy patří právě jednomu uživateli.
 */
@Entity
@Table(name = "KALENDARE")
public class Kalendar {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ID_KALENDARE")
    private Long id;

    @Column(name = "NAZEV", nullable = false, length = 100)
    private String nazev;

    @Column(name = "POPIS", length = 255)
    private String popis;

    /** Barva kalendáře v HEX formátu (např. #6366f1) pro odlišení v UI. */
    @Column(name = "BARVA", length = 7)
    private String barva;

    /** Typ kalendáře: "INTERNI" nebo "EXTERNI". */
    @Column(name = "TYP", nullable = false, length = 16)
    private String typ;

    /** Příznak "A"/"N" – zda se kalendář aktuálně zobrazuje v mřížce. */
    @Column(name = "VIDITELNY", nullable = false, length = 1)
    private String viditelny = "A";

    /** Příznak "A"/"N" – výchozí kalendář pro nově zakládané události. */
    @Column(name = "VYCHOZI", nullable = false, length = 1)
    private String vychozi = "N";

    /** Poskytovatel externího kalendáře: "ICLOUD", "OUTLOOK", "GOOGLE", "OSTATNI". */
    @Column(name = "POSKYTOVATEL", length = 16)
    private String poskytovatel;

    /** Odkaz na ICS feed externího kalendáře (https:// nebo webcal://). */
    @Column(name = "URL_ICS", length = 1000)
    private String urlIcs;

    /** Čas posledního úspěšného stažení událostí z externího zdroje. */
    @Column(name = "POSLEDNI_SYNC")
    private LocalDateTime posledniSync;

    @Column(name = "DATUM_ZALOZENI", nullable = false)
    private LocalDateTime datumZalozeni;

    @Column(name = "DATUM_POSLEDNI_ZMENY", nullable = false)
    private LocalDateTime datumPosledniZmeny;

    @Column(name = "UZIVATEL_ID_UZIVATELE", nullable = false)
    private Long idUzivatele;

    public Kalendar() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getNazev() { return nazev; }
    public void setNazev(String nazev) { this.nazev = nazev; }
    public String getPopis() { return popis; }
    public void setPopis(String popis) { this.popis = popis; }
    public String getBarva() { return barva; }
    public void setBarva(String barva) { this.barva = barva; }
    public String getTyp() { return typ; }
    public void setTyp(String typ) { this.typ = typ; }
    public String getViditelny() { return viditelny; }
    public void setViditelny(String viditelny) { this.viditelny = viditelny; }
    public String getVychozi() { return vychozi; }
    public void setVychozi(String vychozi) { this.vychozi = vychozi; }
    public String getPoskytovatel() { return poskytovatel; }
    public void setPoskytovatel(String poskytovatel) { this.poskytovatel = poskytovatel; }
    public String getUrlIcs() { return urlIcs; }
    public void setUrlIcs(String urlIcs) { this.urlIcs = urlIcs; }
    public LocalDateTime getPosledniSync() { return posledniSync; }
    public void setPosledniSync(LocalDateTime posledniSync) { this.posledniSync = posledniSync; }
    public LocalDateTime getDatumZalozeni() { return datumZalozeni; }
    public void setDatumZalozeni(LocalDateTime datumZalozeni) { this.datumZalozeni = datumZalozeni; }
    public LocalDateTime getDatumPosledniZmeny() { return datumPosledniZmeny; }
    public void setDatumPosledniZmeny(LocalDateTime datumPosledniZmeny) { this.datumPosledniZmeny = datumPosledniZmeny; }
    public Long getIdUzivatele() { return idUzivatele; }
    public void setIdUzivatele(Long idUzivatele) { this.idUzivatele = idUzivatele; }

    @Transient
    public boolean jeExterni() {
        return "EXTERNI".equalsIgnoreCase(typ);
    }
}
