package com.noted.noted.services;

import com.noted.noted.models.Priority;
import com.noted.noted.models.Projekt;
import com.noted.noted.models.Report;
import com.noted.noted.models.UkolProjektu;
import com.noted.noted.repositories.PriorityRepository;
import com.noted.noted.repositories.ReportRepository;
import com.noted.noted.repositories.UkolProjektuRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Logika reportů – zakládání výchozích reportů pro uživatele, CRUD a hlavně
 * dynamický výpočet dat reportu nad úkoly a projekty uživatele.
 */
@Service
public class ReportService {

    private final ReportRepository m_reportRepository;
    private final UkolProjektuRepository m_ukolRepository;
    private final ProjektService m_projektService;
    private final PriorityRepository m_priorityRepository;

    // Barvy pro grafy (sjednocené s motivem aplikace)
    private static final String[] PALETA = {
            "#6366f1", "#0ea5e9", "#22c55e", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6"
    };

    @Autowired
    public ReportService(ReportRepository reportRepository,
                         UkolProjektuRepository ukolRepository,
                         ProjektService projektService,
                         PriorityRepository priorityRepository) {
        this.m_reportRepository = reportRepository;
        this.m_ukolRepository = ukolRepository;
        this.m_projektService = projektService;
        this.m_priorityRepository = priorityRepository;
    }

    // -------------------------------------------------------------------------
    // CRUD
    // -------------------------------------------------------------------------

    public List<Report> getReportyUzivatele(Long idUzivatele) {
        return m_reportRepository.findByIdUzivateleOrderByIdAsc(idUzivatele);
    }

    public Report getById(Long id) {
        return m_reportRepository.findById(id).orElse(null);
    }

    public Report save(Report report) {
        LocalDateTime nyni = LocalDateTime.now();
        if (report.getDatumZalozeni() == null) {
            report.setDatumZalozeni(nyni);
        }
        report.setDatumPosledniZmeny(nyni);
        if (report.getObdobi() == null) report.setObdobi("VSE");
        if (report.getIkona() == null) report.setIkona(vychoziIkona(report.getTyp()));
        return m_reportRepository.save(report);
    }

    public void delete(Long id) {
        m_reportRepository.deleteById(id);
    }

    /**
     * Zajistí, že uživatel má založené výchozí (předpřipravené) reporty.
     * Volá se při otevření stránky Reporty.
     */
    public List<Report> zajistiVychoziReporty(Long idUzivatele) {
        if (m_reportRepository.countByIdUzivatele(idUzivatele) == 0) {
            vytvorVychozi(idUzivatele, "Týdenní přehled", "Souhrn úkolů a projektů za poslední týden", "PREHLED", "TYDEN");
            vytvorVychozi(idUzivatele, "Stav úkolů", "Poměr dokončených a otevřených úkolů", "STAV_UKOLU", "VSE");
            vytvorVychozi(idUzivatele, "Úkoly podle projektů", "Rozložení úkolů mezi projekty", "PODLE_PROJEKTU", "VSE");
            vytvorVychozi(idUzivatele, "Úkoly podle priority", "Kolik úkolů má kterou prioritu", "PODLE_PRIORITY", "VSE");
            vytvorVychozi(idUzivatele, "Nadcházející termíny", "Naplánované úkoly s blížícím se termínem", "NADCHAZEJICI", "VSE");
        }
        return getReportyUzivatele(idUzivatele);
    }

    private void vytvorVychozi(Long uid, String nazev, String popis, String typ, String obdobi) {
        Report r = new Report();
        r.setNazev(nazev);
        r.setPopis(popis);
        r.setTyp(typ);
        r.setObdobi(obdobi);
        r.setIkona(vychoziIkona(typ));
        r.setIdUzivatele(uid);
        save(r);
    }

    private String vychoziIkona(String typ) {
        return switch (typ == null ? "" : typ) {
            case "PREHLED" -> "fa-gauge-high";
            case "STAV_UKOLU" -> "fa-chart-pie";
            case "PODLE_PROJEKTU" -> "fa-diagram-project";
            case "PODLE_PRIORITY" -> "fa-flag";
            case "NADCHAZEJICI" -> "fa-clock";
            default -> "fa-chart-simple";
        };
    }

    // -------------------------------------------------------------------------
    // Výpočet dat reportu
    // -------------------------------------------------------------------------

    /**
     * Spočítá data konkrétního reportu. Vrací mapu s klíčem "kind"
     * ("stats" | "donut" | "bars" | "list") a odpovídajícím obsahem,
     * který si frontend vykreslí.
     */
    public Map<String, Object> spocitejData(Report report, Long idUzivatele) {
        List<UkolProjektu> vsechny = m_ukolRepository.findVsechnyUzivatele(idUzivatele);
        List<UkolProjektu> ukoly = filtrujObdobi(vsechny, report.getObdobi());

        return switch (report.getTyp()) {
            case "PREHLED" -> prehled(ukoly);
            case "STAV_UKOLU" -> stavUkolu(ukoly);
            case "PODLE_PROJEKTU" -> podleProjektu(ukoly, idUzivatele);
            case "PODLE_PRIORITY" -> podlePriority(ukoly);
            case "NADCHAZEJICI" -> nadchazejici(ukoly);
            default -> Map.of("kind", "stats", "items", List.of());
        };
    }

    private List<UkolProjektu> filtrujObdobi(List<UkolProjektu> ukoly, String obdobi) {
        if (obdobi == null || "VSE".equals(obdobi)) {
            return ukoly;
        }
        Date cutoff = switch (obdobi) {
            case "TYDEN" -> Date.from(LocalDateTime.now().minusDays(7).atZone(java.time.ZoneId.systemDefault()).toInstant());
            case "MESIC" -> Date.from(LocalDateTime.now().minusDays(30).atZone(java.time.ZoneId.systemDefault()).toInstant());
            default -> null;
        };
        if (cutoff == null) return ukoly;
        return ukoly.stream()
                .filter(u -> u.getDatumZalozeni() != null && !u.getDatumZalozeni().before(cutoff))
                .collect(Collectors.toList());
    }

    private boolean jeSplneny(UkolProjektu u) {
        return "A".equals(u.getSplneno());
    }

    private Map<String, Object> prehled(List<UkolProjektu> ukoly) {
        long celkem = ukoly.size();
        long hotovo = ukoly.stream().filter(this::jeSplneny).count();
        long otevrene = celkem - hotovo;
        long naplanovane = ukoly.stream().filter(u -> u.getDatumTerminu() != null).count();

        List<Map<String, Object>> items = List.of(
                statItem("Úkolů celkem", celkem, "fa-list-check", "#6366f1"),
                statItem("Dokončeno", hotovo, "fa-circle-check", "#22c55e"),
                statItem("Otevřené", otevrene, "fa-circle-half-stroke", "#f59e0b"),
                statItem("Naplánováno", naplanovane, "fa-calendar-day", "#0ea5e9")
        );
        return Map.of("kind", "stats", "items", items);
    }

    private Map<String, Object> stavUkolu(List<UkolProjektu> ukoly) {
        long hotovo = ukoly.stream().filter(this::jeSplneny).count();
        long otevrene = ukoly.size() - hotovo;
        List<Map<String, Object>> segs = List.of(
                segment("Dokončené", hotovo, "#22c55e"),
                segment("Otevřené", otevrene, "#f59e0b")
        );
        return Map.of("kind", "donut", "segments", segs);
    }

    private Map<String, Object> podlePriority(List<UkolProjektu> ukoly) {
        Map<Long, String> nazvy = m_priorityRepository.findAll().stream()
                .collect(Collectors.toMap(Priority::getId, Priority::getNazev, (a, b) -> a));

        Map<String, Long> pocty = new LinkedHashMap<>();
        for (UkolProjektu u : ukoly) {
            String nazev = nazvy.getOrDefault(u.getIdPriority(), "Neurčená");
            pocty.merge(nazev, 1L, Long::sum);
        }
        return Map.of("kind", "donut", "segments", segmentyZMapy(pocty));
    }

    private Map<String, Object> podleProjektu(List<UkolProjektu> ukoly, Long idUzivatele) {
        Map<Long, String> nazvy = m_projektService.najdiProjektyPodleUzivatele(idUzivatele).stream()
                .collect(Collectors.toMap(Projekt::getId, Projekt::getNazev, (a, b) -> a));

        Map<String, Long> pocty = new LinkedHashMap<>();
        for (UkolProjektu u : ukoly) {
            String nazev = u.getIdProjektu() != null ? nazvy.getOrDefault(u.getIdProjektu(), "Ostatní") : "Bez projektu";
            pocty.merge(nazev, 1L, Long::sum);
        }

        List<Map<String, Object>> bars = new ArrayList<>();
        int i = 0;
        for (Map.Entry<String, Long> e : pocty.entrySet()) {
            bars.add(Map.of("label", e.getKey(), "value", e.getValue(), "color", PALETA[i++ % PALETA.length]));
        }
        return Map.of("kind", "bars", "items", bars);
    }

    private Map<String, Object> nadchazejici(List<UkolProjektu> ukoly) {
        LocalDateTime ted = LocalDateTime.now();
        List<Map<String, Object>> items = ukoly.stream()
                .filter(u -> u.getDatumTerminu() != null && u.getDatumTerminu().isAfter(ted))
                .sorted(Comparator.comparing(UkolProjektu::getDatumTerminu))
                .limit(8)
                .map(u -> {
                    Map<String, Object> m = new HashMap<>();
                    m.put("label", u.getNazev());
                    m.put("date", u.getDatumTerminu().toString());
                    m.put("done", jeSplneny(u));
                    return m;
                })
                .collect(Collectors.toList());
        return Map.of("kind", "list", "items", items);
    }

    // -------------------------------------------------------------------------
    // Pomocné metody pro skládání výstupu
    // -------------------------------------------------------------------------

    private Map<String, Object> statItem(String label, long value, String ikona, String color) {
        Map<String, Object> m = new HashMap<>();
        m.put("label", label);
        m.put("value", value);
        m.put("icon", ikona);
        m.put("color", color);
        return m;
    }

    private Map<String, Object> segment(String label, long value, String color) {
        Map<String, Object> m = new HashMap<>();
        m.put("label", label);
        m.put("value", value);
        m.put("color", color);
        return m;
    }

    private List<Map<String, Object>> segmentyZMapy(Map<String, Long> pocty) {
        List<Map<String, Object>> segs = new ArrayList<>();
        int i = 0;
        for (Map.Entry<String, Long> e : pocty.entrySet()) {
            segs.add(segment(e.getKey(), e.getValue(), PALETA[i++ % PALETA.length]));
        }
        return segs;
    }
}
