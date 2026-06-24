package com.noted.noted.models;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.Date;

@Entity
@Table(name = "UKOLY_PROJEKTU")
public class UkolProjektu {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ID_UKOL_PROJEKTU")
    private Long id;

    @Column(name = "NAZEV", nullable = false, length = 255)
    private String nazev;

    @Column(name = "POPIS", length = 255)
    private String popis;

    @Column(name = "SPLNENO", nullable = false, length = 1)
    private String splneno;

    @Column(name = "TYP_UKOLU", nullable = false, length = 16)
    private String typUkolu;

    @Column(name = "DATUM_ZALOZENI", nullable = false)
    private Date datumZalozeni;

    @Column(name = "DATUM_POSLEDNI_ZMENY", nullable = false)
    private Date datumPosledniZmeny;

    @Column(name = "PROJEKT_ID_PROJEKTU")
    private Long idProjektu;

    @Column(name = "PRIORITA_ID_PRIORITY", nullable = false)
    private Long idPriority;

    @Column(name = "POCET_OPAKOVANI")
    private Integer pocetOpakovani;

    @Column(name = "SWIMLINE", length = 255)
    private String swimline;

    @Column(name = "SWIMLINE_ORDER")
    private Integer swimlineOrder;

    /**
     * Začátek termínu úkolu (datum + čas). Pokud je vyplněn,
     * úkol se zobrazí v kalendáři jako naplánovaná položka.
     */
    @Column(name = "DATUM_TERMINU")
    private LocalDateTime datumTerminu;

    /**
     * Konec termínu úkolu (datum + čas). Volitelné – pokud chybí,
     * kalendář vykreslí úkol jako blok o pevné délce od {@link #datumTerminu}.
     */
    @Column(name = "DATUM_TERMINU_DO")
    private LocalDateTime datumTerminuDo;

    public UkolProjektu() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getNazev() { return nazev; }
    public void setNazev(String nazev) { this.nazev = nazev; }
    public String getPopis() { return popis; }
    public void setPopis(String popis) { this.popis = popis; }
    public String getSplneno() { return splneno; }
    public void setSplneno(String splneno) { this.splneno = splneno; }
    public String getTypUkolu() { return typUkolu; }
    public void setTypUkolu(String typUkolu) { this.typUkolu = typUkolu; }
    public Date getDatumZalozeni() { return datumZalozeni; }
    public void setDatumZalozeni(Date datumZalozeni) { this.datumZalozeni = datumZalozeni; }
    public Date getDatumPosledniZmeny() { return datumPosledniZmeny; }
    public void setDatumPosledniZmeny(Date datumPosledniZmeny) { this.datumPosledniZmeny = datumPosledniZmeny; }
    public Long getIdProjektu() { return idProjektu; }
    public void setIdProjektu(Long idProjektu) { this.idProjektu = idProjektu; }
    public Long getIdPriority() { return idPriority; }
    public void setIdPriority(Long idPriority) { this.idPriority = idPriority; }
    public Integer getPocetOpakovani() { return pocetOpakovani; }
    public void setPocetOpakovani(Integer pocetOpakovani) { this.pocetOpakovani = pocetOpakovani; }
    public String getSwimline() { return swimline; }
    public void setSwimline(String swimline) { this.swimline = swimline; }
    public Integer getSwimlineOrder() { return swimlineOrder; }
    public void setSwimlineOrder(Integer swimlineOrder) { this.swimlineOrder = swimlineOrder; }
    public LocalDateTime getDatumTerminu() { return datumTerminu; }
    public void setDatumTerminu(LocalDateTime datumTerminu) { this.datumTerminu = datumTerminu; }
    public LocalDateTime getDatumTerminuDo() { return datumTerminuDo; }
    public void setDatumTerminuDo(LocalDateTime datumTerminuDo) { this.datumTerminuDo = datumTerminuDo; }
}