package com.noted.noted.services;

import com.noted.noted.models.Kalendar;
import com.noted.noted.models.Udalost;
import com.noted.noted.repositories.KalendarRepository;
import com.noted.noted.repositories.UdalostRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;

/**
 * Aplikační logika pro práci s kalendáři uživatele – jejich zakládání,
 * úpravy, mazání a synchronizaci externích (iPhone / Outlook / Google) kalendářů
 * přes jejich ICS feed.
 */
@Service
public class KalendarService {

    private final KalendarRepository m_kalendarRepository;
    private final UdalostRepository m_udalostRepository;

    /** HTTP klient pro stahování ICS feedů z externích kalendářů. */
    private final RestClient m_restClient = RestClient.create();

    @Autowired
    public KalendarService(KalendarRepository kalendarRepository, UdalostRepository udalostRepository) {
        this.m_kalendarRepository = kalendarRepository;
        this.m_udalostRepository = udalostRepository;
    }

    // -------------------------------------------------------------------------
    // CRUD
    // -------------------------------------------------------------------------

    public List<Kalendar> getKalendareUzivatele(Long idUzivatele) {
        return m_kalendarRepository.findByIdUzivatele(idUzivatele);
    }

    public List<Kalendar> getViditelneKalendare(Long idUzivatele) {
        return m_kalendarRepository.findByIdUzivateleAndViditelny(idUzivatele, "A");
    }

    public Kalendar getById(Long id) {
        return m_kalendarRepository.findById(id).orElse(null);
    }

    /**
     * Uloží nový nebo upravený kalendář a dopočítá audit sloupce a výchozí hodnoty.
     */
    public Kalendar save(Kalendar kalendar) {
        LocalDateTime nyni = LocalDateTime.now();
        if (kalendar.getDatumZalozeni() == null) {
            kalendar.setDatumZalozeni(nyni);
        }
        kalendar.setDatumPosledniZmeny(nyni);
        if (kalendar.getBarva() == null || kalendar.getBarva().isBlank()) {
            kalendar.setBarva("#6366f1");
        }
        if (kalendar.getViditelny() == null) {
            kalendar.setViditelny("A");
        }
        if (kalendar.getVychozi() == null) {
            kalendar.setVychozi("N");
        }
        return m_kalendarRepository.save(kalendar);
    }

    /**
     * Smaže kalendář i se všemi jeho událostmi.
     */
    @Transactional
    public void delete(Long id) {
        m_udalostRepository.deleteByIdKalendare(id);
        m_kalendarRepository.deleteById(id);
    }

    /**
     * Zajistí, že uživatel má alespoň jeden (výchozí interní) kalendář.
     * Volá se při otevření stránky kalendáře, aby měl kam ukládat události.
     *
     * @return aktuální seznam kalendářů uživatele
     */
    public List<Kalendar> zajistiVychoziKalendar(Long idUzivatele) {
        if (m_kalendarRepository.countByIdUzivatele(idUzivatele) == 0) {
            Kalendar vychozi = new Kalendar();
            vychozi.setNazev("Můj kalendář");
            vychozi.setTyp("INTERNI");
            vychozi.setBarva("#6366f1");
            vychozi.setViditelny("A");
            vychozi.setVychozi("A");
            vychozi.setIdUzivatele(idUzivatele);
            save(vychozi);
        }
        return getKalendareUzivatele(idUzivatele);
    }

    // -------------------------------------------------------------------------
    // Synchronizace externího (ICS) kalendáře
    // -------------------------------------------------------------------------

    /**
     * Stáhne ICS feed napojeného externího kalendáře a uloží/aktualizuje jeho
     * události v databázi. Události se párují podle UID, takže opakovaná
     * synchronizace nevytváří duplicity.
     *
     * @param kalendar externí kalendář s vyplněným {@code urlIcs}
     * @return počet zpracovaných (vložených nebo aktualizovaných) událostí
     */
    @Transactional
    public int synchronizujExterni(Kalendar kalendar) {
        if (kalendar == null || kalendar.getUrlIcs() == null || kalendar.getUrlIcs().isBlank()) {
            throw new IllegalArgumentException("Kalendář nemá vyplněný odkaz na ICS feed.");
        }

        // webcal:// je jen alias pro https:// (případně http://)
        String url = kalendar.getUrlIcs().trim();
        if (url.startsWith("webcal://")) {
            url = "https://" + url.substring("webcal://".length());
        }

        String telo = m_restClient.get()
                .uri(url)
                .retrieve()
                .body(String.class);

        if (telo == null || telo.isBlank()) {
            throw new IllegalStateException("Z odkazu se nepodařilo stáhnout žádná data.");
        }

        int zpracovano = naparsujAUloz(telo, kalendar.getId());

        kalendar.setPosledniSync(LocalDateTime.now());
        m_kalendarRepository.save(kalendar);

        return zpracovano;
    }

    /**
     * Rozparsuje obsah ICS souboru na jednotlivé VEVENT bloky a uloží je
     * do databáze pod daný kalendář (upsert podle UID).
     */
    private int naparsujAUloz(String ics, Long idKalendare) {
        List<String> radky = rozbalRadky(ics);

        int zpracovano = 0;
        boolean vEvent = false;
        String uid = null, summary = null, description = null, location = null;
        IcsCas zacatek = null, konec = null;

        for (String radek : radky) {
            if (radek.startsWith("BEGIN:VEVENT")) {
                vEvent = true;
                uid = summary = description = location = null;
                zacatek = konec = null;
                continue;
            }
            if (radek.startsWith("END:VEVENT")) {
                if (vEvent && summary != null && zacatek != null) {
                    ulozUdalostZeSync(idKalendare, uid, summary, description, location, zacatek, konec);
                    zpracovano++;
                }
                vEvent = false;
                continue;
            }
            if (!vEvent) {
                continue;
            }

            int dvojtecka = radek.indexOf(':');
            if (dvojtecka < 0) {
                continue;
            }
            String klic = radek.substring(0, dvojtecka);          // např. DTSTART;TZID=Europe/Prague
            String hodnota = radek.substring(dvojtecka + 1).trim();
            String nazevVlastnosti = klic.split(";", 2)[0].toUpperCase();

            switch (nazevVlastnosti) {
                case "UID" -> uid = hodnota;
                case "SUMMARY" -> summary = odmaskuj(hodnota);
                case "DESCRIPTION" -> description = odmaskuj(hodnota);
                case "LOCATION" -> location = odmaskuj(hodnota);
                case "DTSTART" -> zacatek = parsujCas(hodnota);
                case "DTEND" -> konec = parsujCas(hodnota);
                default -> { /* ostatní vlastnosti nás nezajímají */ }
            }
        }
        return zpracovano;
    }

    private void ulozUdalostZeSync(Long idKalendare, String uid, String summary, String description,
                                   String location, IcsCas zacatek, IcsCas konec) {
        // Bez UID si vyrobíme náhradní klíč, aby šlo událost dohledat při příští synchronizaci
        String klicUid = (uid != null && !uid.isBlank())
                ? uid
                : (summary + "@" + zacatek.cas());

        Udalost udalost = m_udalostRepository.findByIdKalendareAndExterniUid(idKalendare, klicUid);
        if (udalost == null) {
            udalost = new Udalost();
            udalost.setIdKalendare(idKalendare);
            udalost.setExterniUid(klicUid);
            udalost.setDatumZalozeni(LocalDateTime.now());
        }

        udalost.setNazev(summary);
        udalost.setPopis(description);
        udalost.setMisto(location);
        udalost.setZacatek(zacatek.cas());
        udalost.setCelyDen(zacatek.celyDen() ? "A" : "N");

        // Dopočet konce: použij DTEND, jinak +1 den (celodenní) nebo +1 hodina
        if (konec != null) {
            udalost.setKonec(konec.cas());
        } else if (zacatek.celyDen()) {
            udalost.setKonec(zacatek.cas().plusDays(1));
        } else {
            udalost.setKonec(zacatek.cas().plusHours(1));
        }
        udalost.setDatumPosledniZmeny(LocalDateTime.now());

        m_udalostRepository.save(udalost);
    }

    // -------------------------------------------------------------------------
    // Pomocné metody pro ICS parsing
    // -------------------------------------------------------------------------

    /**
     * Rozdělí ICS na řádky a sloučí tzv. "folded" pokračovací řádky
     * (řádek začínající mezerou nebo tabulátorem patří k předchozímu).
     */
    private List<String> rozbalRadky(String ics) {
        String[] surove = ics.replace("\r\n", "\n").replace("\r", "\n").split("\n");
        java.util.ArrayList<String> radky = new java.util.ArrayList<>();
        for (String r : surove) {
            if (!r.isEmpty() && (r.charAt(0) == ' ' || r.charAt(0) == '\t') && !radky.isEmpty()) {
                int posledni = radky.size() - 1;
                radky.set(posledni, radky.get(posledni) + r.substring(1));
            } else {
                radky.add(r);
            }
        }
        return radky;
    }

    /** Nahradí ICS escape sekvence (\n, \,, \;) skutečnými znaky. */
    private String odmaskuj(String text) {
        if (text == null) return null;
        return text.replace("\\n", "\n").replace("\\N", "\n")
                .replace("\\,", ",").replace("\\;", ";").replace("\\\\", "\\");
    }

    /**
     * Naparsuje ICS datum/čas. Podporuje formáty:
     * {@code 20260624} (celodenní), {@code 20260624T130000} (lokální),
     * {@code 20260624T110000Z} (UTC – převede se na lokální čas).
     */
    private IcsCas parsujCas(String hodnota) {
        if (hodnota == null || hodnota.isBlank()) {
            return null;
        }
        String h = hodnota.trim();
        try {
            if (h.length() == 8) {
                LocalDate d = LocalDate.parse(h, DateTimeFormatter.BASIC_ISO_DATE);
                return new IcsCas(d.atStartOfDay(), true);
            }

            boolean utc = h.endsWith("Z");
            String bezZony = utc ? h.substring(0, h.length() - 1) : h;
            // odřízneme případné sekundy nad 15 znaků (mikrosekundy se v ICS nevyskytují)
            DateTimeFormatter fmt = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss");
            LocalDateTime ldt = LocalDateTime.parse(bezZony.substring(0, Math.min(bezZony.length(), 15)), fmt);

            if (utc) {
                // převod z UTC do lokální časové zóny serveru
                ldt = ldt.atOffset(ZoneOffset.UTC).atZoneSameInstant(ZoneId.systemDefault()).toLocalDateTime();
            }
            return new IcsCas(ldt, false);
        } catch (Exception e) {
            return null;
        }
    }

    /** Pomocná dvojice: naparsovaný čas + příznak, zda šlo o celodenní (date-only) hodnotu. */
    private record IcsCas(LocalDateTime cas, boolean celyDen) {}
}
