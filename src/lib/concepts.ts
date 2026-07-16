export interface TechConcept {
  id: string;
  title: string;
  category: "react" | "javascript" | "debugging" | "practices";
  summary: string;
  content: string;
  relatedIncidents: string[];
}

export const TECH_CONCEPTS: TechConcept[] = [
  {
    id: "postmortem",
    title: "What is a Post-Mortem?",
    category: "practices",
    summary: "Blameless incident documentation for learning",
    content: `A post-mortem (or incident review) is a document written after resolving a production incident. It explains what happened, why it happened, how it was fixed, and what will prevent it from happening again.

It's **blameless** — the goal is learning, not finding fault. The structure helps teams communicate clearly about incidents and build institutional memory.

## Why it matters in interviews

Senior engineers are expected to write clear post-mortems. In interviews, you may be asked to walk through an incident you handled. The ability to structure your thinking — timeline, root cause, impact, prevention — shows maturity and experience.

## Standard sections

1. **Incident Summary** — One paragraph: what happened, when, who was affected
2. **Timeline** — Chronological sequence of events with timestamps
3. **Root Cause** — Technical explanation of why the incident occurred
4. **Impact** — Users affected, duration, business impact
5. **Resolution** — What was done to fix the immediate issue
6. **Prevention** — Action items to prevent recurrence`,
    relatedIncidents: ["memory-leak-react"],
  },
  {
    id: "useeffect-cleanup",
    title: "useEffect Cleanup Functions",
    category: "react",
    summary: "Preventing memory leaks with cleanup returns",
    content: `When a useEffect subscribes to something (event listeners, WebSockets, timers, external services), it must clean up on unmount. The cleanup function is the return value of useEffect.

\`\`\`typescript
useEffect(() => {
  const handler = (data) => setMetrics(data);
  service.subscribe(handler);

  // Cleanup function
  return () => {
    service.unsubscribe(handler);
  };
}, []);
\`\`\`

## Why cleanup matters

Without cleanup, each mount adds a new subscription while old ones persist. The callbacks hold references to stale state, preventing garbage collection and causing memory leaks.

## Rule of thumb

If your effect calls any of these:
- \`subscribe\` → needs \`unsubscribe\`
- \`addEventListener\` → needs \`removeEventListener\`
- \`setInterval\` / \`setTimeout\` → needs \`clearInterval\` / \`clearTimeout\`
- Opens a connection → needs to close it

## Common mistake

Using anonymous functions makes cleanup impossible:

\`\`\`typescript
// ❌ Wrong - can't unsubscribe
useEffect(() => {
  service.subscribe((data) => setMetrics(data));
}, []);

// ✅ Correct - named function for cleanup
useEffect(() => {
  const handler = (data) => setMetrics(data);
  service.subscribe(handler);
  return () => service.unsubscribe(handler);
}, []);
\`\`\``,
    relatedIncidents: ["memory-leak-react"],
  },
  {
    id: "memory-leaks-react",
    title: "Memory Leaks in React",
    category: "debugging",
    summary: "Common causes and how to debug them",
    content: `Memory leaks in React typically happen when component state is updated after the component unmounts, or when references are held to unmounted components.

## Common causes

1. **Event listeners not removed** — Window/document listeners persist after unmount
2. **Subscriptions not cancelled** — WebSocket, observable, or service subscriptions
3. **Timers not cleared** — setInterval/setTimeout continue firing
4. **Async operations completing after unmount** — Fetch/promise resolves and calls setState
5. **Closures capturing stale references** — Callbacks holding old component instances

## How to debug

1. Open Chrome DevTools → Memory panel
2. Take a heap snapshot before navigating to the component
3. Navigate to the component, interact, navigate away
4. Take another heap snapshot
5. Compare retained objects between snapshots
6. Look for "Detached" DOM nodes and growing listener counts

## The "Memory" tab timeline

Record allocations over time while repeatedly mounting/unmounting a component. A healthy component shows flat memory. A leaking component shows a staircase pattern — each mount adds memory that's never released.

## Quick check

In development, React.StrictMode mounts components twice to help surface cleanup issues. If you see doubled effects or subscriptions, you likely have a cleanup bug.`,
    relatedIncidents: ["memory-leak-react"],
  },
  {
    id: "closure-stale-state",
    title: "Stale Closures in React",
    category: "javascript",
    summary: "Why callbacks see old state values",
    content: `A stale closure occurs when a function captures a variable's value at creation time and doesn't see later updates. This is one of the most common React bugs.

## The problem

\`\`\`typescript
function Counter() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      // This always logs 0!
      console.log(count);
    }, 1000);
    return () => clearInterval(id);
  }, []); // Empty deps = closure captures initial count
}
\`\`\`

## Why it happens

JavaScript closures capture variables by reference at function creation. With \`[]\` deps, the effect runs once on mount, and the callback forever sees the \`count\` value from that moment (0).

## Solutions

**1. Add to dependencies** (re-creates interval on every count change):
\`\`\`typescript
useEffect(() => {
  const id = setInterval(() => console.log(count), 1000);
  return () => clearInterval(id);
}, [count]);
\`\`\`

**2. Use functional updates** (doesn't need the value, just transforms it):
\`\`\`typescript
setCount(prev => prev + 1);
\`\`\`

**3. Use a ref for latest value** (when you need to read without re-running effect):
\`\`\`typescript
const countRef = useRef(count);
countRef.current = count;

useEffect(() => {
  const id = setInterval(() => console.log(countRef.current), 1000);
  return () => clearInterval(id);
}, []);
\`\`\``,
    relatedIncidents: ["memory-leak-react"],
  },
];

export const CONCEPT_CATEGORIES = {
  react: { label: "React", color: "info" },
  javascript: { label: "JavaScript", color: "warning" },
  debugging: { label: "Debugging", color: "danger" },
  practices: { label: "Practices", color: "success" },
} as const;

export function getConceptsForIncident(incidentId: string): TechConcept[] {
  return TECH_CONCEPTS.filter((c) => c.relatedIncidents.includes(incidentId));
}

export function getConceptById(id: string): TechConcept | undefined {
  return TECH_CONCEPTS.find((c) => c.id === id);
}
