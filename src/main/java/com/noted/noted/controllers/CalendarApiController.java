package com.noted.noted.controllers;

import com.noted.noted.models.Kalendar;
import com.noted.noted.models.Udalost;
import com.noted.noted.models.UkolProjektu;
import com.noted.noted.models.Uzivatel;
import com.noted.noted.repositories.UkolProjektuRepository;
import com.noted.noted.services.KalendarService;
import com.noted.noted.services.UdalostService;
import com.noted.noted.services.UzivatelService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

/**
 * REST rozhraní kalendáře.
 * <p>
 * Poskytuje:
 * <ul>
 *     <li>správu kalendářů uživatele (interní i napojení externích přes ICS),</li>
 *     <li>CRUD nad událostmi,</li>
 *     <li>sjednocené čtení obsahu kalendáře pro vykreslení – tedy událostí
 *         <i>a zároveň</i> naplánovaných úkolů (s vyplněným termínem).</li>
 * </ul>
 * Všechny operace jsou vázané na aktuálně přihlášeného uživatele.
 */
@RestController
@RequestMapping("/api/calendar")
public class CalendarApiController {

    private final KalendarService m_kalendarService;
    private final UdalostService m_udalostService;
    private final UkolProjektuRepository m_ukolRepository;
    private final UzivatelService m_uzivatelService;

    private static final DateTimeFormatter ISO = DateTimeFormatter.ISO_LOCAL_DATE_TIME;

    @Autowired
    public CalendarApiController(KalendarService kalendarService,
                                 UdalostService udalostService,
                                 UkolProjektuRepository ukolRepository,
                                 UzivatelService uzivatelService) {
        this.m_kalendarService = kalendarService;
        this.m_udalostService = udalostService;
        this.m_ukolRepository = ukolRepository;
        this.m_uzivatelService = uzivatelService;
    }

    // =========================================================================
    // KALENDÁŘE
    // =========================================================================

    /** Vrátí seznam kalendářů přihlášeného uživatele (a založí výchozí, pokud žádný nemá). */
    @GetMapping("/calendars")
    public ResponseEntity<?> getCalendars(Principal principal) {
        Long uid = currentUserId(principal);
        return ResponseEntity.ok(m_kalendarService.zajistiVychoziKalendar(uid));
    }

    /**
     * Založí nový kalendář – buď prázdný interní, nebo napojení na externí
     * (iPhone / Outlook / Google) přes odkaz na ICS feed. Externí kalendář
     * se ihned po napojení poprvé synchronizuje.
     */
    @PostMapping("/calendars")
    public ResponseEntity<?> createCalendar(@RequestBody Map<String, String> payload, Principal principal) {
        Long uid = currentUserId(principal);

        Kalendar kalendar = new Kalendar();
        kalendar.setNazev(orDefault(payload.get("nazev"), "Nový kalendář"));
        kalendar.setPopis(payload.get("popis"));
        kalendar.setBarva(orDefault(payload.get("barva"), "#6366f1"));
        kalendar.setIdUzivatele(uid);

        String typ = orDefault(payload.get("typ"), "INTERNI").toUpperCase();
        kalendar.setTyp(typ);

        if ("EXTERNI".equals(typ)) {
            kalendar.setPoskytovatel(orDefault(payload.get("poskytovatel"), "OSTATNI").toUpperCase());
            kalendar.setUrlIcs(payload.get("urlIcs"));
        }

        m_kalendarService.save(kalendar);

        // První synchronizace externího kalendáře hned po napojení
        int naimportovano = 0;
        String chybaSync = null;
        if (kalendar.jeExterni() && kalendar.getUrlIcs() != null && !kalendar.getUrlIcs().isBlank()) {
            try {
                naimportovano = m_kalendarService.synchronizujExterni(kalendar);
            } catch (Exception e) {
                chybaSync = e.getMessage();
            }
        }

        Map<String, Object> odpoved = new HashMap<>();
        odpoved.put("id", kalendar.getId());
        odpoved.put("naimportovano", naimportovano);
        if (chybaSync != null) {
            odpoved.put("varovani", "Kalendář byl vytvořen, ale synchronizaci se nepodařilo dokončit: " + chybaSync);
        }
        return ResponseEntity.ok(odpoved);
    }

    /** Upraví kalendář (přejmenování, barva, viditelnost, odkaz na feed). */
    @PutMapping("/calendars/{id}")
    public ResponseEntity<?> updateCalendar(@PathVariable Long id,
                                            @RequestBody Map<String, String> payload,
                                            Principal principal) {
        Kalendar kalendar = nactiVlastniKalendar(id, principal);
        if (kalendar == null) {
            return ResponseEntity.notFound().build();
        }

        if (payload.containsKey("nazev")) kalendar.setNazev(payload.get("nazev"));
        if (payload.containsKey("popis")) kalendar.setPopis(payload.get("popis"));
        if (payload.containsKey("barva")) kalendar.setBarva(payload.get("barva"));
        if (payload.containsKey("viditelny")) kalendar.setViditelny(payload.get("viditelny"));
        if (payload.containsKey("urlIcs")) kalendar.setUrlIcs(payload.get("urlIcs"));

        m_kalendarService.save(kalendar);
        return ResponseEntity.ok().build();
    }

    /** Přepne viditelnost kalendáře v mřížce (zapnutí/vypnutí "vrstvy"). */
    @PostMapping("/calendars/{id}/visibility")
    public ResponseEntity<?> toggleVisibility(@PathVariable Long id, Principal principal) {
        Kalendar kalendar = nactiVlastniKalendar(id, principal);
        if (kalendar == null) {
            return ResponseEntity.notFound().build();
        }
        kalendar.setViditelny("A".equals(kalendar.getViditelny()) ? "N" : "A");
        m_kalendarService.save(kalendar);
        return ResponseEntity.ok(Map.of("viditelny", kalendar.getViditelny()));
    }

    /** Ručně spustí synchronizaci napojeného externího kalendáře. */
    @PostMapping("/calendars/{id}/sync")
    public ResponseEntity<?> syncCalendar(@PathVariable Long id, Principal principal) {
        Kalendar kalendar = nactiVlastniKalendar(id, principal);
        if (kalendar == null) {
            return ResponseEntity.notFound().build();
        }
        if (!kalendar.jeExterni()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Interní kalendář nelze synchronizovat."));
        }
        try {
            int pocet = m_kalendarService.synchronizujExterni(kalendar);
            return ResponseEntity.ok(Map.of("naimportovano", pocet, "posledniSync", kalendar.getPosledniSync().toString()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    /** Smaže kalendář i s jeho událostmi. */
    @DeleteMapping("/calendars/{id}")
    public ResponseEntity<?> deleteCalendar(@PathVariable Long id, Principal principal) {
        Kalendar kalendar = nactiVlastniKalendar(id, principal);
        if (kalendar == null) {
            return ResponseEntity.notFound().build();
        }
        m_kalendarService.delete(id);
        return ResponseEntity.ok().build();
    }

    // =========================================================================
    // OBSAH KALENDÁŘE (události + naplánované úkoly)
    // =========================================================================

    /**
     * Vrátí vše, co se má v zadaném okně vykreslit – události z viditelných
     * kalendářů uživatele i jeho úkoly s vyplněným termínem.
     *
     * @param from datum začátku okna ve formátu yyyy-MM-dd
     * @param to   datum konce okna ve formátu yyyy-MM-dd (včetně)
     */
    @GetMapping("/events")
    public ResponseEntity<?> getEvents(@RequestParam String from,
                                       @RequestParam String to,
                                       Principal principal) {
        Long uid = currentUserId(principal);

        LocalDateTime od = LocalDate.parse(from).atStartOfDay();
        LocalDateTime do_ = LocalDate.parse(to).plusDays(1).atStartOfDay();

        List<Kalendar> viditelne = m_kalendarService.getViditelneKalendare(uid);
        Map<Long, Kalendar> dleId = new HashMap<>();
        for (Kalendar k : viditelne) {
            dleId.put(k.getId(), k);
        }

        List<Map<String, Object>> polozky = new ArrayList<>();

        // 1) Klasické události z viditelných kalendářů
        List<Udalost> udalosti = m_udalostService.getVOkne(new ArrayList<>(dleId.keySet()), od, do_);
        for (Udalost u : udalosti) {
            Kalendar k = dleId.get(u.getIdKalendare());
            String barva = u.getBarva() != null ? u.getBarva() : (k != null ? k.getBarva() : "#6366f1");
            Map<String, Object> m = new HashMap<>();
            m.put("type", "UDALOST");
            m.put("id", u.getId());
            m.put("title", u.getNazev());
            m.put("description", u.getPopis());
            m.put("location", u.getMisto());
            m.put("start", u.getZacatek() != null ? u.getZacatek().format(ISO) : null);
            m.put("end", u.getKonec() != null ? u.getKonec().format(ISO) : null);
            m.put("allDay", "A".equals(u.getCelyDen()));
            m.put("color", barva);
            m.put("calendarId", u.getIdKalendare());
            m.put("calendarName", k != null ? k.getNazev() : null);
            m.put("external", k != null && k.jeExterni());
            polozky.add(m);
        }

        // 2) Naplánované úkoly (s termínem) – do kalendáře se promítají jako události
        List<UkolProjektu> ukoly = m_ukolRepository.findNaplanovaneVOkne(uid, od, do_);
        for (UkolProjektu ukol : ukoly) {
            LocalDateTime start = ukol.getDatumTerminu();
            LocalDateTime konec = ukol.getDatumTerminuDo() != null
                    ? ukol.getDatumTerminuDo()
                    : start.plusHours(1);
            Map<String, Object> m = new HashMap<>();
            m.put("type", "UKOL");
            m.put("id", ukol.getId());
            m.put("title", ukol.getNazev());
            m.put("description", ukol.getPopis());
            m.put("start", start.format(ISO));
            m.put("end", konec.format(ISO));
            m.put("allDay", false);
            m.put("color", "#20ca4b");
            m.put("completed", "A".equals(ukol.getSplneno()));
            polozky.add(m);
        }

        return ResponseEntity.ok(polozky);
    }

    /** Vrátí detail jedné události. */
    @GetMapping("/events/{id}")
    public ResponseEntity<?> getEvent(@PathVariable Long id, Principal principal) {
        Udalost u = m_udalostService.getById(id);
        if (u == null || nactiVlastniKalendar(u.getIdKalendare(), principal) == null) {
            return ResponseEntity.notFound().build();
        }
        Map<String, Object> m = new HashMap<>();
        m.put("id", u.getId());
        m.put("title", u.getNazev());
        m.put("description", u.getPopis());
        m.put("location", u.getMisto());
        m.put("start", u.getZacatek() != null ? u.getZacatek().format(ISO) : null);
        m.put("end", u.getKonec() != null ? u.getKonec().format(ISO) : null);
        m.put("allDay", "A".equals(u.getCelyDen()));
        m.put("color", u.getBarva());
        m.put("calendarId", u.getIdKalendare());
        return ResponseEntity.ok(m);
    }

    /** Vytvoří novou událost v některém z kalendářů uživatele. */
    @PostMapping("/events")
    public ResponseEntity<?> createEvent(@RequestBody Map<String, Object> payload, Principal principal) {
        Long calendarId = asLong(payload.get("calendarId"));
        Kalendar kalendar = calendarId != null ? nactiVlastniKalendar(calendarId, principal) : null;
        if (kalendar == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Neplatný nebo cizí kalendář."));
        }
        if (kalendar.jeExterni()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Do externího kalendáře nelze přidávat události."));
        }

        Udalost u = new Udalost();
        u.setIdKalendare(calendarId);
        naplnZPayloadu(u, payload);
        m_udalostService.save(u);
        return ResponseEntity.ok(Map.of("id", u.getId()));
    }

    /** Upraví existující událost. */
    @PutMapping("/events/{id}")
    public ResponseEntity<?> updateEvent(@PathVariable Long id, @RequestBody Map<String, Object> payload, Principal principal) {
        Udalost u = m_udalostService.getById(id);
        if (u == null || nactiVlastniKalendar(u.getIdKalendare(), principal) == null) {
            return ResponseEntity.notFound().build();
        }
        Long calendarId = asLong(payload.get("calendarId"));
        if (calendarId != null && nactiVlastniKalendar(calendarId, principal) != null) {
            u.setIdKalendare(calendarId);
        }
        naplnZPayloadu(u, payload);
        m_udalostService.save(u);
        return ResponseEntity.ok().build();
    }

    /** Smaže událost. */
    @DeleteMapping("/events/{id}")
    public ResponseEntity<?> deleteEvent(@PathVariable Long id, Principal principal) {
        Udalost u = m_udalostService.getById(id);
        if (u == null || nactiVlastniKalendar(u.getIdKalendare(), principal) == null) {
            return ResponseEntity.notFound().build();
        }
        m_udalostService.delete(id);
        return ResponseEntity.ok().build();
    }

    // =========================================================================
    // Pomocné metody
    // =========================================================================

    private void naplnZPayloadu(Udalost u, Map<String, Object> payload) {
        u.setNazev(asString(payload.get("title")));
        u.setPopis(asString(payload.get("description")));
        u.setMisto(asString(payload.get("location")));

        boolean celyDen = Boolean.TRUE.equals(payload.get("allDay"))
                || "true".equalsIgnoreCase(asString(payload.get("allDay")));
        u.setCelyDen(celyDen ? "A" : "N");

        LocalDateTime start = parsujCas(asString(payload.get("start")));
        LocalDateTime konec = parsujCas(asString(payload.get("end")));
        if (start != null) {
            u.setZacatek(start);
        }
        u.setKonec(konec != null ? konec : (start != null ? start.plusHours(1) : u.getKonec()));

        String barva = asString(payload.get("color"));
        if (barva != null && !barva.isBlank()) {
            u.setBarva(barva);
        }
    }

    /** Naparsuje čas z klienta. Přijme jak "2026-06-24T13:00", tak "2026-06-24" (celý den). */
    private LocalDateTime parsujCas(String hodnota) {
        if (hodnota == null || hodnota.isBlank()) {
            return null;
        }
        try {
            if (hodnota.length() == 10) {
                return LocalDate.parse(hodnota).atStartOfDay();
            }
            return LocalDateTime.parse(hodnota);
        } catch (Exception e) {
            return null;
        }
    }

    /** Načte kalendář a ověří, že patří přihlášenému uživateli; jinak vrátí null. */
    private Kalendar nactiVlastniKalendar(Long id, Principal principal) {
        Kalendar kalendar = m_kalendarService.getById(id);
        if (kalendar == null || !Objects.equals(kalendar.getIdUzivatele(), currentUserId(principal))) {
            return null;
        }
        return kalendar;
    }

    private Long currentUserId(Principal principal) {
        Uzivatel u = m_uzivatelService.getUserByUsername(principal.getName());
        return u != null ? u.getId() : null;
    }

    private String orDefault(String value, String fallback) {
        return (value == null || value.isBlank()) ? fallback : value;
    }

    private String asString(Object o) {
        return o != null ? o.toString() : null;
    }

    private Long asLong(Object o) {
        if (o == null) return null;
        try {
            return Long.parseLong(o.toString());
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
