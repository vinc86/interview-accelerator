# become.dev — ROADMAP (fonte unica delle priorità)

> Questo file è l'UNICA autorità su cosa si costruisce e in che ordine.
> Il backlog PDF (docs/archive/) resta come riferimento di dettaglio per gli EPIC;
> se questo file e il PDF divergono, vince questo file.
> Regola di modifica: le priorità cambiano solo qui, con un commit dedicato.

## North star

Prodotto di lancio: **Interview Accelerator** — interview prep per frontend
mid/senior. Diagnosi (A), giudizio (B), articolazione (C). Early access a prezzo
a scaglioni. **Standalone "by become.dev", per ora**: app propria, senza Module
Engine, senza cookies, senza logica di tracce. I moduli di studio esistono solo
dopo il segnale di ricavo, e a quel punto l'Accelerator si fonde nella piattaforma.

**Fondamenta condivise obbligatorie (assicurazione sul merge — non negoziabili):**
stesso progetto Supabase (gli account di oggi sono gli account della piattaforma di
domani), stessi design token, stesso schema contenuti (types/content.ts) + validatore,
stesso repo. Landing dedicata su sottodominio o /interview: un solo brand.

Metrica di ogni fase, una sola:
- **NOW** → primi 10 acquisti early access
- **NEXT** → retention settimanale dei paganti (tornano per i nuovi scenari?)
- **LATER** → si decide coi dati delle prime due

---

## NOW — Launch slice (4-6 settimane)

Definition of done del lancio: *una persona sconosciuta può pagare, accedere alle
quattro sezioni piene (assessment, questions, warroom, labs), giocare la scala
gratis, e ricevere ricevuta e accesso senza il mio intervento.*

**Sezioni al lancio e riempimento (i "8-10 revisionati" ridistribuiti):**
| Sezione | Al lancio | Note |
|---------|-----------|------|
| assessment/ | Scala di calibrazione (5 pioli) | Gratis: è l'ingresso e l'onboarding |
| questions/ | 5-6 scenari B+C, di cui 2 teaser gratis | Tradeoff + verbali con rubrica |
| warroom/ | 2-3 incident in modalità contenuto | Briefing → indagine → post-mortem, senza timer |
| labs/ | 1 (A2, il memory leak) — fatto benissimo | Costo unitario alto: uno eccellente > tre mediocri |
| behavioral/ | Coming soon con data sulla roadmap | Apre in NEXT: contenuto economico, perfetto per la cadenza |
| companies/ | Teaser di una pagina: "prep sulla TUA JD, arriva col simulatore" | Mai guide statiche per azienda |

Ordine di build (le mattine si dividono: PRIMA contenuto, POI codice — la review
dei contenuti è il critical path, il codice lo accelera Claude Code):

| # | Cosa | Note di scope |
|---|------|---------------|
| 1 | **Contenuto: 2 scenari/settimana da subito** (mix da mvp-15-scenari.md, distribuiti per sezione come da tabella sopra) | Review umana 100%. Parte OGGI, in parallelo a tutto |
| 2 | Landing dedicata Accelerator (+ re-copy pre-sale, fix card 04 su become.dev) | "Lock the early-access price". Un solo brand |
| 3 | Tokens + componenti della slice: Button/Card/Tabs/badge/verbal-timer | Da globals.css; niente lock a tre stati, basta locked/aperto |
| 4 | Auth (Supabase condiviso) + ?next= | Niente OAuth, niente reset password |
| 5 | Scenario page standalone: briefing → esercizio → reveal | App propria: NIENTE Module Engine, niente tab anatomy |
| 5b | Migrare src/data/ allo schema condiviso: types/content.ts + loader + validate-content.ts | PRIMA che il contenuto si accumuli: è una delle 4 fondamenta del merge |
| 6 | Componenti B/C: SCENARIO choice, fix-choice (diff), verbal a tempo con rubrica | NIENTE cookies, niente hint. Blocco A = contenuto (briefing + repo lab + post-mortem) |
| 7 | Pagamenti: MoR + entitlement singolo `has_accelerator` + tier + consenso recesso | Ricevute le manda il MoR. Track-level torna coi moduli |
| 8 | Legale: Impressum, privacy, terms | Obbligatorio dal giorno uno in DE |
| 9 | Eventi base: visit→signup→ladder→purchase | Solo il funnel, niente dashboard |
| 10 | Scala di calibrazione gratuita + 2 teaser | La superficie di acquisizione E l'onboarding (niente fork) |
| 11 | "Riprendi" (lista scenari + continua) | Un link, non una dashboard |

**→ LAUNCH quando il DoD sopra è vero. Non quando "manca solo una cosa".**

## NEXT — La cadenza è il prodotto (mese 1-2 post-lancio)

- +2 scenari/settimana su roadmap pubblica; ogni release = un post
- Apertura sezione behavioral/ (behavioral TECNICO: 'difendi la migrazione', mai 'tell me about a weakness')
- Nuovo take-home ogni 2-3 settimane
- Email di benvenuto + analytics complete (resto di EPIC-15)
- EPIC-09: quiz engine consolidato (draft persistence, retake)
- **Mese 2, primo major update: War Room timed runner** (EPIC-16)
- Prezzo: scatto di tier alla soglia di catalogo dichiarata sulla roadmap

## LATER — Solo dopo il segnale (post primi 10 acquisti + retention)

- **EPIC-17 Loop Simulator** (premium AI runtime) — quando i ricavi coprono i
  costi API per sessione. Prompt server-side, evaluator separato, budget/sessione,
  gap-coach → moduli remediation personali
- Moduli di studio: Foundations GRATIS come acquisizione, poi Professional/Advanced
- **Merge dell'Accelerator nella piattaforma** — trigger: il ritorno dei moduli, non prima.
  Stessa auth/token/schema per costruzione → il merge è un cambio di navigazione,
  non una migrazione. L'entitlement `has_accelerator` diventa una traccia
- EPIC-05/06 completi (onboarding con fork, dashboard piena), EPIC-04 Catalog,
  EPIC-10 Field Notes, EPIC-12 editor in-browser
- IP-02 (senior/staff tier) dopo l'Advanced track

## NOT DOING — deciso, non riaprire senza nuovi dati

- ❌ Moduli di studio prima del segnale di ricavo (nemmeno "in parallelo coi subagent":
  il collo di bottiglia è la review umana, non la scrittura)
- ❌ Big-bang release; drip artificiale di contenuto già pronto
- ❌ Simulatore AI come feature di lancio
- ❌ Cookie che gateano progressione o comprano sessioni AI
- ❌ Stripe raw; take-home generati on-demand dagli utenti; voice interviewer
- ❌ Cookies/gamification nell'Accelerator standalone (tornano con la piattaforma di studio)
- ❌ Dominio o brand separato per l'Accelerator: è "by become.dev", l'audience compone
- ❌ Contenuti in italiano al lancio (UI bilingue ok, scenari SOLO EN: la review è il collo di bottiglia e il mercato fa i colloqui in inglese)
- ❌ Guide statiche per azienda in companies/: la forma giusta è la prep JD-driven, col simulatore
- ❌ Nuovi documenti di pianificazione: le priorità vivono QUI e basta

## Ritmo operativo settimanale

- Mattine: prima ora contenuto (scrittura/review scenari), poi build
- 1 post tecnico/settimana (content-backlog personale), sempre — alimenta prodotto,
  ricerca lavoro e contracting insieme
- Venerdì: 15 min — questo file è ancora vero? Un commit se no

## Mappa dei documenti (autorità)

| File | Classe | Autorità su |
|------|--------|-------------|
| **docs/ROADMAP.md (questo)** | ATTIVO | Priorità, ordine, scope. Vince su tutto |
| CLAUDE.md | ATTIVO | Regole di prodotto e convenzioni per Claude Code |
| docs/specs/mvp-15-scenari.md | ATTIVO | Spec dei contenuti Accelerator |
| app/globals.css · types/content.ts · validate-content.ts | ATTIVO | Token, schema, gate |
| prompts/ | ATTIVO | Toolchain di authoring, futuro runtime |
| docs/archive/platform-plan.md | ARCHIVIO | Il "perché" della piattaforma Phase 3 (economia cookie, Option B, moduli). Non governa lo standalone |
| docs/archive/epic-backlog-v1.5.pdf | ARCHIVIO | Dettaglio storico EPIC. Idem |