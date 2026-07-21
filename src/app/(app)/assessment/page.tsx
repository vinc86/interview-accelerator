import Link from "next/link";
import { CalibrationLadder } from "./calibration-ladder";
import { getCalibrationLadder } from "@/lib/content";

export const metadata = {
  title: "Calibration Ladder — Interview Accelerator",
  description: "Find your starting point with 5 escalating challenges",
};

export default async function AssessmentPage() {
  const ladder = await getCalibrationLadder();

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <header className="mb-12 text-center">
        <span className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-success-soft px-3 py-1 font-mono text-xs tracking-wide text-success">
          Free
        </span>
        <h1 className="font-display text-3xl text-text-primary">
          Calibration Ladder
        </h1>
        <p className="mx-auto mt-4 max-w-lg text-text-secondary">
          Five escalating challenges that reveal where to focus your interview prep.
          The ladder stops after two stumbles — your breaking point is where your
          deep-dive begins.
        </p>
      </header>

      <CalibrationLadder rungs={ladder.rungs} />

      <footer className="mt-16 rounded-lg border border-border-default bg-surface p-8 text-center">
        <h2 className="font-display text-xl text-text-primary">
          Ready for the full experience?
        </h2>
        <p className="mt-2 text-text-secondary">
          Unlock all scenarios, War Room incidents, and deep-dive labs.
        </p>
        <Link
          href="/signup"
          className="mt-6 inline-flex h-10 items-center justify-center rounded-md bg-primary px-6 text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover"
        >
          Get Early Access
        </Link>
      </footer>
    </div>
  );
}
