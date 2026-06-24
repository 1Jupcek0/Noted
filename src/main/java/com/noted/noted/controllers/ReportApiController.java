package com.noted.noted.controllers;

import com.noted.noted.models.Report;
import com.noted.noted.models.Uzivatel;
import com.noted.noted.services.ReportService;
import com.noted.noted.services.UzivatelService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.Map;
import java.util.Objects;

/**
 * REST rozhraní reportů – seznam, CRUD a výpočet dat konkrétního reportu.
 * Vše je vázané na přihlášeného uživatele.
 */
@RestController
@RequestMapping("/api/reports")
public class ReportApiController {

    private final ReportService m_reportService;
    private final UzivatelService m_uzivatelService;

    @Autowired
    public ReportApiController(ReportService reportService, UzivatelService uzivatelService) {
        this.m_reportService = reportService;
        this.m_uzivatelService = uzivatelService;
    }

    @GetMapping
    public ResponseEntity<?> getReports(Principal principal) {
        Long uid = currentUserId(principal);
        return ResponseEntity.ok(m_reportService.zajistiVychoziReporty(uid));
    }

    /** Spočítá a vrátí data konkrétního reportu pro vykreslení. */
    @GetMapping("/{id}/data")
    public ResponseEntity<?> getReportData(@PathVariable Long id, Principal principal) {
        Report report = nactiVlastni(id, principal);
        if (report == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(m_reportService.spocitejData(report, currentUserId(principal)));
    }

    /** Vytvoří nový (vlastní) report. */
    @PostMapping
    public ResponseEntity<?> createReport(@RequestBody Map<String, String> payload, Principal principal) {
        Report report = new Report();
        report.setNazev(orDefault(payload.get("nazev"), "Nový report"));
        report.setPopis(payload.get("popis"));
        report.setTyp(orDefault(payload.get("typ"), "PREHLED"));
        report.setObdobi(orDefault(payload.get("obdobi"), "VSE"));
        report.setIdUzivatele(currentUserId(principal));
        m_reportService.save(report);
        return ResponseEntity.ok(Map.of("id", report.getId()));
    }

    /** Upraví existující report (název, popis, typ, období). */
    @PutMapping("/{id}")
    public ResponseEntity<?> updateReport(@PathVariable Long id, @RequestBody Map<String, String> payload, Principal principal) {
        Report report = nactiVlastni(id, principal);
        if (report == null) {
            return ResponseEntity.notFound().build();
        }
        if (payload.containsKey("nazev")) report.setNazev(payload.get("nazev"));
        if (payload.containsKey("popis")) report.setPopis(payload.get("popis"));
        if (payload.containsKey("typ")) report.setTyp(payload.get("typ"));
        if (payload.containsKey("obdobi")) report.setObdobi(payload.get("obdobi"));
        m_reportService.save(report);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteReport(@PathVariable Long id, Principal principal) {
        Report report = nactiVlastni(id, principal);
        if (report == null) {
            return ResponseEntity.notFound().build();
        }
        m_reportService.delete(id);
        return ResponseEntity.ok().build();
    }

    // -------------------------------------------------------------------------

    private Report nactiVlastni(Long id, Principal principal) {
        Report report = m_reportService.getById(id);
        if (report == null || !Objects.equals(report.getIdUzivatele(), currentUserId(principal))) {
            return null;
        }
        return report;
    }

    private Long currentUserId(Principal principal) {
        Uzivatel u = m_uzivatelService.getUserByUsername(principal.getName());
        return u != null ? u.getId() : null;
    }

    private String orDefault(String value, String fallback) {
        return (value == null || value.isBlank()) ? fallback : value;
    }
}
