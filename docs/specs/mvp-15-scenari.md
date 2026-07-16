# MVP — Senior Frontend Accelerator: Performance & Internals
## 15 scenari · diagnosi + giudizio + articolazione

Formati: già progettati. INCIDENT = runner War Room (briefing → indagine → post-mortem).
TRADEOFF = SCENARIO + Fix-choice (distrattori plausibili, post-mortem sulla scelta).
VERBAL = domanda a tempo, risposta scritta "come la diresti", model answer + rubrica.

Regola di qualità unica: ogni scenario deve superare il test "un LLM generico
risponderebbe male o in modo generico a questo?" Se no, non merita il pacchetto.

---

## Blocco A — Diagnosi (5 INCIDENT)

**A1 · The revert that didn't fix it**
INP degradato dopo una migrazione backend; il revert del sospetto principale non muove
la metrica. Materiali: timeline deploy, config diff, breakdown per fase (input delay /
processing / presentation). Testa: falsificazione di ipotesi, INP come metrica da main
thread, lettura delle finestre di misura. Fonte: il tuo caso reale, aperto.

**A2 · The heap that grows 4 MB a minute**
Widget SPA con memoria che cresce: detached DOM nodes trattenuti da un listener su un
oggetto a vita lunga. Materiali: heap snapshot comparativi, retention path. Testa:
lettura del profiler, GC e retention, closure che trattengono DOM.

**A3 · Typing feels broken on the search page**
Solo quella route: input controllato con onChange costoso, re-render a cascata su ogni
keystroke. Materiali: performance trace con long task, component tree. Testa: attribuzione
dei long task, derived state, quando yield/debounce/defer e quando ristrutturare.

**A4 · Users see last week's version**
Dopo il deploy, una parte degli utenti riceve bundle vecchi e la pagina esplode con
chunk mismatch. Service worker con strategia di cache sbagliata. Materiali: network
timeline, config SW, error log. Testa: caching a strati (SW/CDN/browser), invalidazione,
strategia di rollout.

**A5 · Race at checkout**
Il caso già progettato: due removeItem concorrenti, lost update, PUT che si incrociano.
Testa: read-modify-write, atomicità lato server vs serializzazione client, lettura della
network timeline. Fonte: mockup War Room, già completo di fix-step e post-mortem.

---

## Blocco B — Giudizio (5 TRADEOFF)

**B1 · Rendering strategy per una listing page**
Marketplace con SEO critico, contenuto dinamico, team piccolo: SSR, CSR, islands o
streaming? Ogni opzione è difendibile; la scelta dipende dai vincoli dati. Testa: capire
che la domanda è sui vincoli, non sulla tecnologia. Fonte: il tuo dominio quotidiano.

**B2 · Lazy-load vs prefetch**
Il bundle è pesante; splittare il checkout lo alleggerisce ma introduce un caricamento
di chunk dentro un'interazione (INP hit). Dove tagli, cosa prefetchi, cosa resta inline?
Testa: il tradeoff startup cost vs interaction cost, che quasi tutti sbagliano in un verso.

**B3 · Dove vive lo stato**
Refactor proposto: "mettiamo tutto nello store globale". Server cache, URL, stato locale,
store: assegnare ogni pezzo e difendere l'assegnazione. Testa: architettura dello stato,
il costo dell'over-centralizzazione, cache invalidation come vero problema.

**B4 · Il team vuole i micro-frontend**
Tre team sullo stesso monolite frontend, deploy che si bloccano a vicenda. MFE, modular
monolith, o processo? Testa: riconoscere quando un problema organizzativo cerca una
soluzione tecnica; costi reali dei MFE (duplicazione, drift del design system).

**B5 · Design vuole la select custom**
Il design system richiede un dropdown brandizzato: native select, combobox ARIA custom,
o libreria? Con quali costi WCAG 2.2 reali e quale piano di test AT. Testa: giudizio
a11y da senior, quando fare pushback su design. Fonte: la tua specializzazione — e il
tipo di domanda che quasi nessun competitor ha in catalogo.

---

## Blocco C — Articolazione (5 VERBAL, a tempo, con rubrica)

**C1 · Dal click al paint**
"Spiegami cosa succede tra il click dell'utente e il pixel aggiornato." Input delay,
task scheduling, processing, rAF, compositor. La domanda-anatomia di INP: chi la
padroneggia domina metà dei colloqui performance.

**C2 · Perché il tuo JavaScript è veloce (finché non lo è più)**
V8 per un collega mid: speculazione, hidden classes, inline caches, deoptimizzazione.
Rubrica premia: metafore precise, un esempio di deopt reale, onestà sui limiti.

**C3 · La rendering pipeline, e perché transform batte top**
Style → layout → paint → composite; cosa invalida cosa; layer promotion e i suoi costi.
Rubrica premia: collegare la teoria a una scelta CSS concreta.

**C4 · Raccontami un memory leak che hai trovato**
Verbale-comportamentale: la storia tecnica (retention path, GC) dentro una narrazione
da colloquio (contesto, indagine, fix, lezione). Testa: STAR senza che sembri STAR.

**C5 · Difendi una migrazione**
"Hai proposto tu la migrazione: convincimi che non era un rischio inutile." RFC a voce:
rischio, rollback, misurazione, sequenziamento. Fonte: la tua migrazione JSP→Astro con
pipeline AI — che è anche la risposta che darai tu nei colloqui staff-level.

---

## Note di produzione

- **Ordine di scrittura**: C1-C3 e B1-B2 per primi (sono anche la tua prep immediata),
  poi A2-A4, poi il resto. A1 si completa quando chiudi l'indagine vera.
- **Pipeline**: serve il content type "interview-scenario" nello schema EPIC-11 (già
  previsto da EPIC-13). Il writer agent lo produce, ma qui il reviewer decisivo sei tu:
  su 15 scenari, review umana al 100%, non a campione. Sono il prodotto.
- **Dual use esplicito**: ogni scenario completato = una tua sessione di prep + un post
  del backlog ("How would you answer this?").
- **Prezzo**: da testare col pre-sale, ordine di grandezza 39-59€ per il pacchetto
  verticale. Alto abbastanza da segnalare serietà, basso abbastanza da essere un
  acquisto d'impulso per chi ha un colloquio in agenda.