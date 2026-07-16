import { notFound } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components";
import { isDevMode, getDevEntitlements } from "@/lib/dev-auth";
import { IncidentRunner } from "./incident-runner";

interface RootCauseOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

// Tags describe the domain, never the mechanism of the fix.
interface FixChoice {
  id: string;
  label: string;
  diff: string;
  isCorrect: boolean;
}

interface CommitLog {
  hash: string;
  author: string;
  date: string;
  message: string;
  isCulprit?: boolean;
  diff?: string;
}

interface IncidentData {
  id: string;
  title: string;
  description: string;
  difficulty: "mid" | "senior" | "staff";
  estimatedMinutes: number;
  tags: string[]; // Tags describe the domain, never the mechanism of the fix.
  briefing: string;
  objectives: string[];
  commits: CommitLog[];
  gitBlame: string;
  files: IncidentFile[];
  rootCauseOptions: RootCauseOption[];
  fixChoices: FixChoice[];
  solution: {
    explanation: string;
    rootCause: string;
    buggyCode: string;
    fix: string;
    postMortemExtras?: string;
  };
}

interface IncidentFile {
  path: string;
  language: string;
  content: string;
  buggyLines?: number[];
}

const INCIDENTS_DATA: Record<string, IncidentData> = {
  "memory-leak-react": {
    id: "memory-leak-react",
    title: "The Leaking Dashboard",
    description:
      "A React dashboard's memory usage grows unbounded over time. Users report the tab crashes after a few hours.",
    difficulty: "senior",
    estimatedMinutes: 25,
    tags: ["React", "SPA", "production", "memory"],
    briefing: `## Incident Report

**Severity:** High
**Reported by:** Customer Success
**Environment:** Production
**Time of first report:** Monday 09:15 CET

---

### Summary

Multiple enterprise customers have reported that the analytics dashboard becomes unresponsive after being left open for extended periods (2-4 hours). Chrome's Task Manager shows memory usage climbing from ~150MB to over 2GB before the tab crashes.

### Customer Reports

> "The dashboard freezes every couple of hours. I have to refresh the page to get it working again." — Acme Corp

> "Chrome shows the tab using 1.8GB of memory. It started happening last week." — TechStart Inc

### What We Know

- Issue started appearing approximately one week ago
- Only affects users who keep the dashboard open for long sessions
- Memory profile shows detached DOM nodes and growing listener count

### Your Mission

1. Use the git log to identify when this was introduced
2. Review the code and find the bug
3. Identify the root cause and choose the correct fix`,

    objectives: [
      "Review commits to find when the bug was introduced",
      "Find the buggy lines in the code",
      "Identify the root cause",
      "Choose the correct fix",
    ],

    commits: [
      {
        hash: "f3d8a2b",
        author: "Sarah Chen",
        date: "7 days ago",
        message: "fix: correct chart tooltip positioning on mobile",
        diff: `diff --git a/src/components/Chart.tsx b/src/components/Chart.tsx
--- a/src/components/Chart.tsx
+++ b/src/components/Chart.tsx
@@ -45,7 +45,7 @@ export function Chart({ data }) {
   return (
     <div className="chart-container">
       <Tooltip
-        position="top"
+        position={isMobile ? "bottom" : "top"}
         content={tooltipContent}
       />
     </div>`,
      },
      {
        hash: "a4f2e1c",
        author: "Marcus Johnson",
        date: "8 days ago",
        message: "feat: add real-time updates to analytics dashboard",
        isCulprit: true,
        diff: `diff --git a/src/components/Dashboard.tsx b/src/components/Dashboard.tsx
--- a/src/components/Dashboard.tsx
+++ b/src/components/Dashboard.tsx
@@ -1,15 +1,22 @@
 import { useState, useEffect } from 'react';
+import { analyticsService } from '../services/analytics';

 export function Dashboard() {
   const [metrics, setMetrics] = useState<Metrics | null>(null);
   const [isLoading, setIsLoading] = useState(true);

   useEffect(() => {
-    fetch('/api/metrics')
-      .then(res => res.json())
-      .then(setMetrics);
+    // Subscribe to real-time updates
+    analyticsService.subscribe((data) => {
+      setMetrics(data);
+      setIsLoading(false);
+    });
+
+    // Initial fetch
+    analyticsService.fetch().then(setMetrics);
   }, []);`,
      },
      {
        hash: "91c7b3f",
        author: "Sarah Chen",
        date: "9 days ago",
        message: "refactor: extract MetricsGrid into separate component",
        diff: `diff --git a/src/components/MetricsGrid.tsx b/src/components/MetricsGrid.tsx
new file mode 100644
--- /dev/null
+++ b/src/components/MetricsGrid.tsx
@@ -0,0 +1,24 @@
+export function MetricsGrid({ metrics }) {
+  return (
+    <div className="grid grid-cols-3 gap-4">
+      {metrics.map((m) => (
+        <MetricCard key={m.id} {...m} />
+      ))}
+    </div>
+  );
+}`,
      },
      {
        hash: "2e5d9a1",
        author: "Alex Rivera",
        date: "10 days ago",
        message: "chore: update chart library to v4.2.0",
        diff: `diff --git a/package.json b/package.json
--- a/package.json
+++ b/package.json
@@ -12,7 +12,7 @@
   "dependencies": {
     "react": "^18.2.0",
     "react-dom": "^18.2.0",
-    "recharts": "^4.1.0",
+    "recharts": "^4.2.0",
   }`,
      },
      {
        hash: "b8f4c2d",
        author: "Marcus Johnson",
        date: "12 days ago",
        message: "fix: resolve timezone issue in date picker",
        diff: `diff --git a/src/components/DatePicker.tsx b/src/components/DatePicker.tsx
--- a/src/components/DatePicker.tsx
+++ b/src/components/DatePicker.tsx
@@ -8,7 +8,7 @@ export function DatePicker({ value, onChange }) {
   const handleChange = (date: Date) => {
-    onChange(date);
+    onChange(utcToLocal(date));
   };`,
      },
      {
        hash: "7a3e1f9",
        author: "Sarah Chen",
        date: "14 days ago",
        message: "feat: add export to CSV functionality",
        diff: `diff --git a/src/utils/export.ts b/src/utils/export.ts
new file mode 100644
--- /dev/null
+++ b/src/utils/export.ts
@@ -0,0 +1,15 @@
+export function exportToCSV(data: any[], filename: string) {
+  const csv = convertToCSV(data);
+  const blob = new Blob([csv], { type: 'text/csv' });
+  downloadBlob(blob, filename);
+}`,
      },
    ],

    gitBlame: `f3d8a2b (Sarah Chen    7 days ago)  1: import { useState, useEffect } from 'react';
a4f2e1c (Marcus Johnson 8 days ago)  2: import { analyticsService } from '../services/analytics';
91c7b3f (Sarah Chen    9 days ago)  3:
91c7b3f (Sarah Chen    9 days ago)  4: export function Dashboard() {
91c7b3f (Sarah Chen    9 days ago)  5:   const [metrics, setMetrics] = useState<Metrics | null>(null);
91c7b3f (Sarah Chen    9 days ago)  6:   const [isLoading, setIsLoading] = useState(true);
91c7b3f (Sarah Chen    9 days ago)  7:
a4f2e1c (Marcus Johnson 8 days ago)  8:   useEffect(() => {
a4f2e1c (Marcus Johnson 8 days ago)  9:     // Subscribe to real-time updates
a4f2e1c (Marcus Johnson 8 days ago) 10:     analyticsService.subscribe((data) => {
a4f2e1c (Marcus Johnson 8 days ago) 11:       setMetrics(data);
a4f2e1c (Marcus Johnson 8 days ago) 12:       setIsLoading(false);
a4f2e1c (Marcus Johnson 8 days ago) 13:     });
a4f2e1c (Marcus Johnson 8 days ago) 14:
a4f2e1c (Marcus Johnson 8 days ago) 15:     // Initial fetch
a4f2e1c (Marcus Johnson 8 days ago) 16:     analyticsService.fetch().then(setMetrics);
91c7b3f (Sarah Chen    9 days ago) 17:   }, []);`,

    files: [
      {
        path: "src/components/Dashboard.tsx",
        language: "typescript",
        content: `import { useState, useEffect } from 'react';
import { analyticsService } from '../services/analytics';

export function Dashboard() {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Subscribe to real-time updates
    analyticsService.subscribe((data) => {
      setMetrics(data);
      setIsLoading(false);
    });

    // Initial fetch
    analyticsService.fetch().then(setMetrics);
  }, []);

  useEffect(() => {
    // Auto-refresh every 30 seconds
    const interval = setInterval(() => {
      analyticsService.fetch().then(setMetrics);
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  if (isLoading) return <LoadingSpinner />;

  return (
    <div className="dashboard">
      <MetricsGrid metrics={metrics} />
      <RealtimeChart data={metrics?.timeSeries} />
    </div>
  );
}`,
        buggyLines: [9, 10, 11, 12, 13],
      },
      {
        path: "src/services/analytics.ts",
        language: "typescript",
        content: `type Callback = (data: Metrics) => void;

class AnalyticsService {
  private listeners: Set<Callback> = new Set();
  private ws: WebSocket | null = null;

  subscribe(callback: Callback): void {
    this.listeners.add(callback);

    if (!this.ws) {
      this.ws = new WebSocket('wss://api.example.com/realtime');
      this.ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        this.listeners.forEach(cb => cb(data));
      };
    }
  }

  unsubscribe(callback: Callback): void {
    this.listeners.delete(callback);

    if (this.listeners.size === 0 && this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  async fetch(): Promise<Metrics> {
    const response = await fetch('/api/metrics');
    return response.json();
  }
}

export const analyticsService = new AnalyticsService();`,
        buggyLines: [],
      },
    ],

    rootCauseOptions: [
      {
        id: "a",
        text: "The subscription callback is never removed, so each mount adds a listener that outlives the component.",
        isCorrect: true,
      },
      {
        id: "b",
        text: "The initial fetch resolves after unmount and calls setState on a dead component, retaining it.",
        isCorrect: false,
      },
      {
        id: "c",
        text: "The 30s interval keeps firing because the empty deps array prevents its cleanup from running.",
        isCorrect: false,
      },
      {
        id: "d",
        text: "Subscribe callbacks pile up because the effect re-runs on every render without a deps array.",
        isCorrect: false,
      },
    ],

    fixChoices: [
      {
        id: "a",
        label: "A",
        diff: ` useEffect(() => {
-  analyticsService.subscribe((data) => {
-    setMetrics(data);
-    setIsLoading(false);
-  });
+  const handleUpdate = (data: Metrics) => {
+    setMetrics(data);
+    setIsLoading(false);
+  };
+  analyticsService.subscribe(handleUpdate);
   analyticsService.fetch().then(setMetrics);
+  return () => analyticsService.unsubscribe(handleUpdate);
 }, []);`,
        isCorrect: true,
      },
      {
        id: "b",
        label: "B",
        diff: ` useEffect(() => {
+  let isMounted = true;
   analyticsService.subscribe((data) => {
-    setMetrics(data);
-    setIsLoading(false);
+    if (isMounted) {
+      setMetrics(data);
+      setIsLoading(false);
+    }
   });
   analyticsService.fetch().then(setMetrics);
+  return () => { isMounted = false; };
 }, []);`,
        isCorrect: false,
      },
      {
        id: "c",
        label: "C",
        diff: `+// Module scope: subscribe once, outside the component
+let latestMetrics: Metrics | null = null;
+analyticsService.subscribe((data) => {
+  latestMetrics = data;
+});
+
 export function Dashboard() {
-  const [metrics, setMetrics] = useState<Metrics | null>(null);
+  const [metrics, setMetrics] = useState(latestMetrics);`,
        isCorrect: false,
      },
    ],

    solution: {
      explanation: `The memory leak occurs because the component subscribes to the analytics service but never unsubscribes when unmounting.

Each time the Dashboard component mounts (e.g., during navigation), a new callback is added to the listeners Set. These callbacks capture the component's \`setMetrics\` and \`setIsLoading\` functions in their closure.

When the component unmounts, React discards the component instance, but the callback remains in the Set. The callback still holds references to the old setState functions, which in turn hold references to the old component fiber. This prevents garbage collection.

Over time, with repeated mounts/unmounts (common in SPAs with navigation), the Set accumulates stale callbacks, each holding onto a dead component tree. Memory grows unbounded.`,

      rootCause: `Missing cleanup in the first useEffect. The subscription is created but never removed on unmount. The service provides an \`unsubscribe\` method, but it's never called.

The second useEffect correctly cleans up the interval, which is why that part doesn't leak.`,

      buggyCode: `useEffect(() => {
  // Subscribe to real-time updates
  analyticsService.subscribe((data) => {
    setMetrics(data);
    setIsLoading(false);
  });

  // Initial fetch
  analyticsService.fetch().then(setMetrics);
}, []);`,

      fix: `useEffect(() => {
  const handleUpdate = (data: Metrics) => {
    setMetrics(data);
    setIsLoading(false);
  };

  analyticsService.subscribe(handleUpdate);
  analyticsService.fetch().then(setMetrics);

  // Cleanup: unsubscribe on unmount
  return () => {
    analyticsService.unsubscribe(handleUpdate);
  };
}, []);`,

      postMortemExtras: `## The Pattern

This is a **subscription without symmetric teardown**. Every API shaped like \`subscribe / addListener / on / observe\` needs its mirror in the effect cleanup: \`unsubscribe / removeListener / off / disconnect\`. You will meet the same leak with \`addEventListener\` on window, \`socket.on\`, \`store.subscribe\`, \`IntersectionObserver\`, and any event-emitter service. The test to run in your head during code review: "who undoes this, and when?"

## What you could have noticed earlier

- "What We Know" already said it: *detached DOM nodes and growing listener count*. A growing listener count with stable traffic is a subscription leak until proven otherwise — the code reading could have started from the subscribe call.
- The second useEffect has a \`return\`; the first does not. Asymmetry between sibling effects is a smell you can spot in seconds.

## Why the plausible fixes fail

- **isMounted flag (Option B):** silences the symptom (no more setState on unmounted components) but the callback stays in the service's listener Set, still holding the closure. Memory keeps growing; you've only muted the warning.
- **Module-scope subscription (Option C):** avoids per-mount accumulation but breaks the component model — no access to this instance's setState, untestable, and the single listener now lives forever regardless of whether any dashboard is mounted.
- **"The interval is the leak" (Root cause option C):** the second effect cleans up correctly; that's the proof by contrast that cleanup is the mechanism, not the enemy.`,
    },
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const incident = INCIDENTS_DATA[id];

  if (!incident) {
    return { title: "Incident Not Found — Interview Accelerator" };
  }

  return {
    title: `${incident.title} — War Room — Interview Accelerator`,
    description: incident.description,
  };
}

export default async function IncidentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const incident = INCIDENTS_DATA[id];

  if (!incident) {
    notFound();
  }

  const devEntitlements = getDevEntitlements();
  const hasAccess = devEntitlements?.hasAccelerator ?? false;

  if (!hasAccess) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-12">
        <nav className="mb-8">
          <Link
            href="/warroom"
            className="text-sm text-text-secondary hover:text-text-primary"
          >
            ← Back to War Room
          </Link>
        </nav>

        <div className="rounded-lg border border-lock-purchase bg-surface p-12 text-center">
          <h1 className="font-display text-2xl text-text-primary">
            {incident.title}
          </h1>
          <p className="mt-2 text-text-secondary">{incident.description}</p>
          <p className="mt-6 text-text-tertiary">
            This incident requires Early Access.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex h-10 items-center justify-center rounded-md bg-primary px-6 text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover"
          >
            Get Early Access
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <nav className="mb-8 flex items-center justify-between">
        <Link
          href="/warroom"
          className="text-sm text-text-secondary hover:text-text-primary"
        >
          ← Back to War Room
        </Link>
        {isDevMode() && (
          <span className="rounded-full bg-warning-soft px-2 py-0.5 font-mono text-xs text-warning">
            DEV MODE
          </span>
        )}
      </nav>

      <header className="mb-8 border-b border-border-default pb-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded bg-danger-soft font-mono text-xs text-danger">
            A
          </span>
          <Badge>{incident.difficulty}</Badge>
          <span className="text-xs text-text-tertiary">
            ~{incident.estimatedMinutes} min
          </span>
          {incident.tags.map((tag) => (
            <span
              key={tag}
              className="rounded bg-surface-muted px-1.5 py-0.5 text-xs text-text-secondary"
            >
              {tag}
            </span>
          ))}
        </div>
        <h1 className="mt-4 font-display text-3xl text-text-primary">
          {incident.title}
        </h1>
        <p className="mt-2 text-text-secondary">{incident.description}</p>
      </header>

      <IncidentRunner incident={incident} />
    </div>
  );
}
