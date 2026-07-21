import type { TechTag } from "@/types/content";

export type TechCategory = "lang" | "data" | "runtime" | "process";

const CATEGORY_MAP: Record<TechTag, TechCategory> = {
  html: "lang",
  css: "lang",
  javascript: "lang",
  typescript: "lang",
  react: "lang",
  nextjs: "lang",

  "data-fetching": "data",
  network: "data",
  caching: "data",
  "ssr-hydration": "data",
  "state-management": "data",

  performance: "runtime",
  memory: "runtime",
  rendering: "runtime",
  "browser-apis": "runtime",
  animation: "runtime",

  testing: "process",
  git: "process",
  "ci-cd": "process",
  "build-tooling": "process",
  workflows: "process",
  architecture: "process",
  "design-systems": "process",
  observability: "process",
  "error-handling": "process",
  security: "process",
  accessibility: "process",
  i18n: "process",
  forms: "process",
};

export function getTechCategory(tag: TechTag): TechCategory {
  return CATEGORY_MAP[tag] ?? "process";
}
