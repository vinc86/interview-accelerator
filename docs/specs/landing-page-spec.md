# Landing page — design spec e handoff (Interview Accelerator by become.dev)

Autorità: sezione "Positioning and product identity" di CLAUDE.md. Se questa spec e
CLAUDE.md divergono, vince CLAUDE.md. Copy in inglese, tone: direct, second person,
no exclamation marks, no em dashes. Tokens da app/globals.css, mai valori inline.
Un solo bottone primary pieno per sezione/viewport; tutto il resto ghost o link.

## Struttura della pagina (ordine vincolante)

1. Nav
2. Hero (hook + product card)
3. The flow (3 step)
4. War Room showcase (flagship 1)
5. Deep-Dive Labs showcase (flagship 2)
6. What you get (grid riordinata)
7. Weekly cadence / public roadmap
8. Pricing
9. FAQ
10. Final CTA + footer

---

## 1. Nav
Logo "become.dev" + separatore + "Interview Accelerator". Destra: link "Pricing",
"Sign in" (ghost). Niente altro. Sticky, bg con leggera opacità su scroll.

## 2. Hero
Layout: 2 colonne (testo 55% / card 45%), stack su mobile (card sotto il testo).

- Eyebrow pill (amber-soft): `Early access`
- H1 (Poppins 500, ~clamp 34-46px):
  `A dashboard leaks 2 GB before the tab dies.` a capo `Find out why.`
  (seconda riga in --primary-accent)
- Subline (max 46ch): `Practice the job, not the quiz. Simulated production
  incidents and real-codebase labs that prepare you for senior frontend interviews.`
- CTA row: PRIMARY `Lock your early-access price` + GHOST `Start with the free
  assessment →` (route: /assessment)
- Microcopy sotto: `Price rises as the catalog grows. You keep your tier.`
- Colonna destra: la briefing card del leaking-dashboard RENDERIZZATA (dati veri
  dal loader, campi preview only: badge incident/senior/no-timer, titolo, 2 righe
  di sintomo, footer "briefing → investigation → post-mortem" + "Investigate →").
  È un componente reale riusato, non un'illustrazione. Click → /warroom (teaser
  flow se non autenticato).

## 3. The flow — "How it works"
Header: kicker `HOW IT WORKS`, H2 `Train the way the job works`.
3 card numerate orizzontali (stack mobile):

1. **Find your level** — `Five escalating challenges show you where your prep
   should start. Free, no account needed to begin.` (link: Start the assessment)
2. **Train in simulations** — `War Room incidents and Deep-Dive Labs put you in
   front of production problems with real materials: briefings, git history,
   profiler data.`
3. **Drill the gaps** — `Scenario drills organized by technology and seniority
   sharpen the specific skills your simulations expose.`

Nota: questa sezione È il posizionamento di ladder e questions come flow. Nessuna
lettera A/B/C, nessuna parola "framework".

## 4. War Room showcase (flagship 1)
Layout: testo a sinistra, visual a destra (screenshot reale della fase hunt con
selezione righe, oppure il componente in read-only).

- Kicker `WAR ROOM`, H2 `Production incidents, end to end`
- Body: `Read the briefing. Commit to a hypothesis. Hunt the code, flag suspect
  lines, use the git terminal. Choose the fix among three that all look
  reasonable. Then a post-mortem built on YOUR run: why your fix works or fails,
  what you could have noticed earlier, and the pattern you'll carry into the
  next codebase.`
- 3 micro-bullet (icone Tabler outline): `Real artifacts: git log, blame,
  profiler data` · `No hints, no timer. Understanding over speed` · `Every run
  ends in a personalized post-mortem`
- Link ghost: `See an incident →` (scroll alla card hero o /warroom)

## 5. Deep-Dive Labs showcase (flagship 2)
Layout speculare (visual sinistra, testo destra).

- Kicker `DEEP-DIVE LABS`, H2 `Debug real codebases with your own tools`
- Body: `Clone the repo. Run it. Load the heap snapshots in YOUR DevTools. Labs
  are seeded, realistic codebases where the bug survives a skim, exactly like
  the take-home and screen-share rounds you'll face.`
- Micro-bullet: `Runs on your machine, npm install and go` · `Real traces and
  snapshots, not toy examples` · `One new lab every month`
- Visual: terminale con `git clone ... && npm run dev` + finder di file del lab.

## 6. What you get — grid
Header: kicker `WHAT YOU GET`, H2 `Everything you need to show up prepared`.
Ordine card (vincolante): **War Room → Deep-Dive Labs → Scenario Bank →
Calibration Ladder** + 2 dashed coming-soon.

- War Room: `Production incidents to diagnose. Briefing, hypothesis,
  investigation, personalized post-mortem.`
- Deep-Dive Labs: `Hands-on debugging in realistic codebases. Memory leaks, race
  conditions, performance.`
- Scenario Bank: `Tradeoff decisions and verbal drills, organized by technology
  and seniority. Real interview patterns, not LeetCode.`
- Calibration Ladder (badge verde `Free` + badge neutro `Start here`): `Your
  starting point. Five escalating challenges that reveal where to focus.`
- Behavioral (dashed): `Coming soon. Technical behavioral questions, not "tell
  me your weakness."`
- Companies (dashed): `Coming with the simulator. JD-driven prep for your
  target role.`

## 7. Weekly cadence
Banda compatta (no card grid): kicker `ALWAYS GROWING`, H2 `Two new scenarios
every week`, body `The catalog grows on a public roadmap. Releases ship weekly,
each one announced. Early buyers keep their price as it grows.` + link
`View the roadmap →`. (Se la roadmap page non è ancora live, il link va alla
sezione pricing; non promettere una pagina che non esiste.)

## 8. Pricing
Struttura attuale MANTENUTA (tier, recesso, Get started) con due modifiche:
- Ordine bullet: `War Room incidents and Deep-Dive Labs` → `Every new scenario,
  weekly` → `Scenario Bank drills by technology and seniority` → `Calibration
  Ladder (free preview)`.
- CTA `Get started` è il primary di questa sezione (il hero primary non è più
  in viewport). Microcopy recesso invariata.

## 9. FAQ (5 voci, accordion)
- `Who is this for?` → mid-level and senior frontend engineers preparing for
  interviews. Not for beginners; the free assessment tells you honestly.
- `What exactly do I get today?` → numeri REALI dal catalogo corrente (leggerli
  da content/index.json, non hardcodare) + cadence promise.
- `Is this LeetCode-style?` → no; simulated production work: incidents, labs,
  tradeoff scenarios. The skills interviews actually probe at senior level.
- `What if it's not for me?` → 14-day withdrawal right, no questions asked.
- `Why does the price go up?` → tiered early access; catalog grows weekly,
  buyers keep their entry tier.

## 10. Final CTA + footer
Banda finale: H2 `Show up to your next interview having done the job already`,
PRIMARY `Lock your early-access price`, ghost `Start free →`.
Footer: become.dev · Impressum · Privacy · Terms · contact. (Legale obbligatorio.)

---

## Vincoli trasversali

- **Niente A/B/C user-facing** in nessuna forma: no lettere, no "framework",
  no "three skills". Grep finale su queste stringhe prima del commit.
- **Budget arancione per sezione**: hero primary, pricing primary, final CTA
  primary — mai due primary nello stesso viewport; tutti gli altri CTA ghost.
- **Onestà**: nessun testimonial inventato, nessun contatore finto, numeri del
  catalogo letti dai dati reali. Coming-soon dichiarati, mai simulati.
- Analytics: eventi `landing_view`, `hero_cta_click`, `hero_free_click`,
  `pricing_cta_click`, `faq_open` per il funnel EPIC-15.
- Responsive: hero stack sotto 900px con card DOPO il testo; grid what-you-get
  auto-fit minmax(240px, 1fr); FAQ full-width max 680px.
- Accessibilità: heading order corretto, accordion con aria-expanded, focus
  visibile, contrasto testi secondo tokens (mai testo bianco su #ff4400 in
  light; la landing è dark-only al lancio, ma i componenti restano token-based).
- Performance: la briefing card del hero è server-rendered (dati preview dal
  loader); niente JS client per la landing oltre accordion e nav scroll.

## Verifica finale (il test dei dieci secondi)
A pagina fredda, un visitatore deve capire entro il primo scroll: (a) cosa FA
dentro il prodotto (l'incidente nel hero), (b) cosa è gratis (ghost CTA +
badge Free), (c) cosa costa e perché ora (pricing tier + microcopy). Se una
delle tre risposte richiede di cercare, la sezione responsabile va rivista.