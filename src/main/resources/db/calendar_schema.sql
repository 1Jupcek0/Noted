-- =============================================================================
--  Noted – rozšíření databáze o KALENDÁŘ
--  Cílová DB: Oracle (12c+ kvůli IDENTITY sloupcům)
--
--  Obsah:
--    1) Tabulka KALENDARE        – kalendáře uživatele (interní i externí)
--    2) Tabulka UDALOSTI         – události v kalendářích
--    3) Rozšíření UKOLY_PROJEKTU – termín úkolu (datum + čas) pro zobrazení v kalendáři
--    4) Ukázková data pro dnešek (2026-06-24)
--
--  Spouštět v SQL Developeru / SQL*Plus. Bloky zakončené "/" jsou PL/SQL.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1) KALENDARE
--    Každý kalendář patří právě jednomu uživateli (vazba na UZIVATELE).
--    TYP = 'INTERNI'  → události spravované v aplikaci
--    TYP = 'EXTERNI'  → napojení na iPhone/iCloud, Outlook, Google přes ICS feed
-- -----------------------------------------------------------------------------
CREATE TABLE KALENDARE (
    ID_KALENDARE          NUMBER          GENERATED ALWAYS AS IDENTITY,
    NAZEV                 VARCHAR2(100)   NOT NULL,
    POPIS                 VARCHAR2(255),
    BARVA                 VARCHAR2(7)     DEFAULT '#6366f1',
    TYP                   VARCHAR2(16)    DEFAULT 'INTERNI' NOT NULL,
    VIDITELNY             CHAR(1)         DEFAULT 'A' NOT NULL,
    VYCHOZI               CHAR(1)         DEFAULT 'N' NOT NULL,
    POSKYTOVATEL          VARCHAR2(16),
    URL_ICS               VARCHAR2(1000),
    POSLEDNI_SYNC         TIMESTAMP,
    DATUM_ZALOZENI        TIMESTAMP       DEFAULT SYSTIMESTAMP NOT NULL,
    DATUM_POSLEDNI_ZMENY  TIMESTAMP       DEFAULT SYSTIMESTAMP NOT NULL,
    UZIVATEL_ID_UZIVATELE NUMBER          NOT NULL,
    CONSTRAINT PK_KALENDARE        PRIMARY KEY (ID_KALENDARE),
    CONSTRAINT FK_KALENDAR_UZIVATEL FOREIGN KEY (UZIVATEL_ID_UZIVATELE)
        REFERENCES UZIVATELE (ID_UZIVATELE),
    CONSTRAINT CK_KALENDAR_TYP      CHECK (TYP IN ('INTERNI', 'EXTERNI')),
    CONSTRAINT CK_KALENDAR_VIDIT    CHECK (VIDITELNY IN ('A', 'N')),
    CONSTRAINT CK_KALENDAR_VYCHOZI  CHECK (VYCHOZI IN ('A', 'N')),
    CONSTRAINT CK_KALENDAR_POSKYT   CHECK (POSKYTOVATEL IN ('ICLOUD', 'OUTLOOK', 'GOOGLE', 'OSTATNI'))
);

CREATE INDEX IX_KALENDAR_UZIVATEL ON KALENDARE (UZIVATEL_ID_UZIVATELE);


-- -----------------------------------------------------------------------------
-- 2) UDALOSTI
--    Událost vždy patří do jednoho kalendáře (a tím i uživateli).
--    EXTERNI_UID drží UID z ICS feedu kvůli deduplikaci při synchronizaci.
-- -----------------------------------------------------------------------------
CREATE TABLE UDALOSTI (
    ID_UDALOSTI           NUMBER          GENERATED ALWAYS AS IDENTITY,
    NAZEV                 VARCHAR2(255)   NOT NULL,
    POPIS                 VARCHAR2(1000),
    MISTO                 VARCHAR2(255),
    ZACATEK               TIMESTAMP       NOT NULL,
    KONEC                 TIMESTAMP       NOT NULL,
    CELY_DEN              CHAR(1)         DEFAULT 'N' NOT NULL,
    BARVA                 VARCHAR2(7),
    EXTERNI_UID           VARCHAR2(255),
    KALENDAR_ID_KALENDARE NUMBER          NOT NULL,
    DATUM_ZALOZENI        TIMESTAMP       DEFAULT SYSTIMESTAMP NOT NULL,
    DATUM_POSLEDNI_ZMENY  TIMESTAMP       DEFAULT SYSTIMESTAMP NOT NULL,
    CONSTRAINT PK_UDALOSTI        PRIMARY KEY (ID_UDALOSTI),
    CONSTRAINT FK_UDALOST_KALENDAR FOREIGN KEY (KALENDAR_ID_KALENDARE)
        REFERENCES KALENDARE (ID_KALENDARE),
    CONSTRAINT CK_UDALOST_CELYDEN CHECK (CELY_DEN IN ('A', 'N')),
    CONSTRAINT CK_UDALOST_CAS     CHECK (KONEC >= ZACATEK)
);

CREATE INDEX IX_UDALOST_KALENDAR ON UDALOSTI (KALENDAR_ID_KALENDARE);
CREATE INDEX IX_UDALOST_ZACATEK  ON UDALOSTI (ZACATEK);


-- -----------------------------------------------------------------------------
-- 3) Rozšíření UKOLY_PROJEKTU o termín (datum + čas)
--    Úkol s vyplněným DATUM_TERMINU se promítne do kalendáře jako naplánovaná
--    položka. DATUM_TERMINU_DO je volitelný konec (jinak se bere pevná délka).
-- -----------------------------------------------------------------------------
ALTER TABLE UKOLY_PROJEKTU ADD (
    DATUM_TERMINU     TIMESTAMP,
    DATUM_TERMINU_DO  TIMESTAMP
);


-- =============================================================================
-- 4) UKÁZKOVÁ DATA PRO DNEŠEK (2026-06-24)
--    Naváže se na prvního existujícího uživatele (lze upravit dle potřeby).
-- =============================================================================
DECLARE
    v_uziv  NUMBER;
    v_prio  NUMBER;
    v_proj  NUMBER;
    v_kal   NUMBER;
BEGIN
    -- Ukázkový vlastník = první uživatel v DB
    SELECT MIN(ID_UZIVATELE) INTO v_uziv FROM UZIVATELE;

    -- Výchozí priorita (pro ukázkový naplánovaný úkol)
    SELECT MIN(ID_PRIORITY) INTO v_prio FROM PRIORITY;

    -- Schránka uživatele (fallback: jakýkoli jeho projekt)
    BEGIN
        SELECT ID_PROJEKTU INTO v_proj
          FROM PROJEKTY
         WHERE UZIVATEL_ID_UZIVATELE = v_uziv AND NAZEV = 'Schránka' AND ROWNUM = 1;
    EXCEPTION WHEN NO_DATA_FOUND THEN
        SELECT MIN(ID_PROJEKTU) INTO v_proj FROM PROJEKTY WHERE UZIVATEL_ID_UZIVATELE = v_uziv;
    END;

    -- 4a) Interní kalendář ------------------------------------------------------
    INSERT INTO KALENDARE
        (NAZEV, POPIS, BARVA, TYP, VIDITELNY, VYCHOZI, UZIVATEL_ID_UZIVATELE)
    VALUES
        ('Můj kalendář', 'Osobní interní kalendář', '#6366f1', 'INTERNI', 'A', 'A', v_uziv)
    RETURNING ID_KALENDARE INTO v_kal;

    -- 4b) Události pro dnešek ----------------------------------------------------
    INSERT INTO UDALOSTI (NAZEV, POPIS, MISTO, ZACATEK, KONEC, CELY_DEN, KALENDAR_ID_KALENDARE)
    VALUES ('Ranní stand-up', 'Denní porada týmu', 'MS Teams',
            TIMESTAMP '2026-06-24 09:00:00', TIMESTAMP '2026-06-24 09:30:00', 'N', v_kal);

    INSERT INTO UDALOSTI (NAZEV, POPIS, MISTO, ZACATEK, KONEC, CELY_DEN, BARVA, KALENDAR_ID_KALENDARE)
    VALUES ('Oběd s kolegou', NULL, 'Bistro u parku',
            TIMESTAMP '2026-06-24 12:00:00', TIMESTAMP '2026-06-24 13:00:00', 'N', '#f59e0b', v_kal);

    INSERT INTO UDALOSTI (NAZEV, POPIS, MISTO, ZACATEK, KONEC, CELY_DEN, BARVA, KALENDAR_ID_KALENDARE)
    VALUES ('Konzultace projektu', 'Dotazy k semestrální práci', 'Kancelář EA-123',
            TIMESTAMP '2026-06-24 14:30:00', TIMESTAMP '2026-06-24 15:30:00', 'N', '#ef4444', v_kal);

    INSERT INTO UDALOSTI (NAZEV, POPIS, ZACATEK, KONEC, CELY_DEN, BARVA, KALENDAR_ID_KALENDARE)
    VALUES ('Den otevřených dveří', 'Celodenní akce na fakultě',
            TIMESTAMP '2026-06-24 00:00:00', TIMESTAMP '2026-06-25 00:00:00', 'A', '#8b5cf6', v_kal);

    -- 4c) Ukázka napojení externího kalendáře (iPhone / iCloud) ------------------
    --     URL je jen ukázková – reálnou adresu ICS feedu vloží uživatel v UI.
    INSERT INTO KALENDARE
        (NAZEV, POPIS, BARVA, TYP, VIDITELNY, VYCHOZI, POSKYTOVATEL, URL_ICS, UZIVATEL_ID_UZIVATELE)
    VALUES
        ('iPhone (iCloud)', 'Napojený kalendář z iCloudu', '#0ea5e9', 'EXTERNI', 'A', 'N',
         'ICLOUD', 'webcal://p1-caldav.icloud.com/published/2/UKAZKOVA-ADRESA', v_uziv);

    -- 4d) Naplánovaný úkol s termínem dnes (promítne se do kalendáře) ------------
    INSERT INTO UKOLY_PROJEKTU
        (NAZEV, POPIS, SPLNENO, TYP_UKOLU, DATUM_ZALOZENI, DATUM_POSLEDNI_ZMENY,
         PROJEKT_ID_PROJEKTU, PRIORITA_ID_PRIORITY, DATUM_TERMINU, DATUM_TERMINU_DO)
    VALUES
        ('Odevzdat semestrální projekt', 'Nahrát do systému před deadlinem', 'N', 'JEDNORAZOVY_UKOL',
         SYSDATE, SYSDATE, v_proj, v_prio,
         TIMESTAMP '2026-06-24 16:00:00', TIMESTAMP '2026-06-24 17:00:00');

    COMMIT;
END;
/
