-- =============================================================================
--  Noted – tabulka REPORTY (přehledy / dříve „aktivity")
--  Cílová DB: Oracle (12c+ kvůli IDENTITY sloupcům)
--
--  Obsah:
--    1) Tabulka REPORTY (vazba na UZIVATELE)
--    2) Předpřipravené reporty pro KAŽDÉHO existujícího uživatele
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1) REPORTY
--    Každý report patří jednomu uživateli. Konkrétní čísla se nepočítají
--    dopředu – počítají se dynamicky podle TYP + OBDOBI při zobrazení.
-- -----------------------------------------------------------------------------
CREATE TABLE REPORTY (
    ID_REPORTU            NUMBER          GENERATED ALWAYS AS IDENTITY,
    NAZEV                 VARCHAR2(100)   NOT NULL,
    POPIS                 VARCHAR2(255),
    TYP                   VARCHAR2(24)    NOT NULL,
    OBDOBI                VARCHAR2(16)    DEFAULT 'VSE' NOT NULL,
    IKONA                 VARCHAR2(40),
    DATUM_ZALOZENI        TIMESTAMP       DEFAULT SYSTIMESTAMP NOT NULL,
    DATUM_POSLEDNI_ZMENY  TIMESTAMP       DEFAULT SYSTIMESTAMP NOT NULL,
    UZIVATEL_ID_UZIVATELE NUMBER          NOT NULL,
    CONSTRAINT PK_REPORTY         PRIMARY KEY (ID_REPORTU),
    CONSTRAINT FK_REPORT_UZIVATEL FOREIGN KEY (UZIVATEL_ID_UZIVATELE) REFERENCES UZIVATELE (ID_UZIVATELE),
    CONSTRAINT CK_REPORT_TYP      CHECK (TYP IN ('PREHLED','STAV_UKOLU','PODLE_PROJEKTU','PODLE_PRIORITY','NADCHAZEJICI')),
    CONSTRAINT CK_REPORT_OBDOBI   CHECK (OBDOBI IN ('TYDEN','MESIC','VSE'))
);
CREATE INDEX IX_REPORT_UZIVATEL ON REPORTY (UZIVATEL_ID_UZIVATELE);


-- -----------------------------------------------------------------------------
-- 2) Předpřipravené reporty pro každého uživatele
--    (aplikace je sice umí dotvořit sama při prvním otevření, ale tímto je
--     založíme rovnou v DB i pro stávající uživatele.)
-- -----------------------------------------------------------------------------
BEGIN
    FOR u IN (SELECT ID_UZIVATELE FROM UZIVATELE) LOOP
        -- jen pokud uživatel zatím žádné reporty nemá
        FOR chk IN (SELECT COUNT(*) cnt FROM REPORTY WHERE UZIVATEL_ID_UZIVATELE = u.ID_UZIVATELE) LOOP
            IF chk.cnt = 0 THEN
                INSERT INTO REPORTY (NAZEV, POPIS, TYP, OBDOBI, IKONA, UZIVATEL_ID_UZIVATELE) VALUES
                    ('Týdenní přehled', 'Souhrn úkolů a projektů za poslední týden', 'PREHLED', 'TYDEN', 'fa-gauge-high', u.ID_UZIVATELE);
                INSERT INTO REPORTY (NAZEV, POPIS, TYP, OBDOBI, IKONA, UZIVATEL_ID_UZIVATELE) VALUES
                    ('Stav úkolů', 'Poměr dokončených a otevřených úkolů', 'STAV_UKOLU', 'VSE', 'fa-chart-pie', u.ID_UZIVATELE);
                INSERT INTO REPORTY (NAZEV, POPIS, TYP, OBDOBI, IKONA, UZIVATEL_ID_UZIVATELE) VALUES
                    ('Úkoly podle projektů', 'Rozložení úkolů mezi projekty', 'PODLE_PROJEKTU', 'VSE', 'fa-diagram-project', u.ID_UZIVATELE);
                INSERT INTO REPORTY (NAZEV, POPIS, TYP, OBDOBI, IKONA, UZIVATEL_ID_UZIVATELE) VALUES
                    ('Úkoly podle priority', 'Kolik úkolů má kterou prioritu', 'PODLE_PRIORITY', 'VSE', 'fa-flag', u.ID_UZIVATELE);
                INSERT INTO REPORTY (NAZEV, POPIS, TYP, OBDOBI, IKONA, UZIVATEL_ID_UZIVATELE) VALUES
                    ('Nadcházející termíny', 'Naplánované úkoly s blížícím se termínem', 'NADCHAZEJICI', 'VSE', 'fa-clock', u.ID_UZIVATELE);
            END IF;
        END LOOP;
    END LOOP;
    COMMIT;
END;
/
