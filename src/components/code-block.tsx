"use client";

import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";

interface CodeBlockProps {
  code: string;
  language?: string;
  filename?: string;
  highlightLines?: number[];
  showLineNumbers?: boolean;
  className?: string;
}

const customTheme = {
  ...oneDark,
  'pre[class*="language-"]': {
    ...oneDark['pre[class*="language-"]'],
    background: "var(--surface-muted)",
    margin: 0,
    padding: "1rem",
    fontSize: "0.8125rem",
    lineHeight: "1.6",
  },
  'code[class*="language-"]': {
    ...oneDark['code[class*="language-"]'],
    background: "transparent",
    fontSize: "0.8125rem",
  },
};

export function CodeBlock({
  code,
  language = "typescript",
  filename,
  highlightLines = [],
  showLineNumbers = true,
  className = "",
}: CodeBlockProps) {
  return (
    <div className={`overflow-hidden rounded-lg border border-border-default ${className}`}>
      {filename && (
        <div className="flex items-center gap-2 border-b border-border-default bg-surface-muted px-4 py-2">
          <FileIcon language={language} />
          <span className="font-mono text-xs text-text-secondary">{filename}</span>
        </div>
      )}
      <SyntaxHighlighter
        language={language}
        style={customTheme}
        showLineNumbers={showLineNumbers}
        wrapLines
        lineNumberStyle={{
          minWidth: "2.5rem",
          paddingRight: "1rem",
          color: "var(--text-tertiary)",
          userSelect: "none",
        }}
        lineProps={(lineNumber) => {
          const isHighlighted = highlightLines.includes(lineNumber);
          return {
            style: {
              backgroundColor: isHighlighted ? "rgba(255, 68, 0, 0.1)" : undefined,
              borderLeft: isHighlighted ? "3px solid var(--primary-accent)" : "3px solid transparent",
              paddingLeft: "0.5rem",
              marginLeft: "-0.5rem",
              display: "block",
            },
          };
        }}
      >
        {code.trim()}
      </SyntaxHighlighter>
    </div>
  );
}

function FileIcon({ language }: { language: string }) {
  const color = {
    typescript: "text-blue-400",
    tsx: "text-blue-400",
    javascript: "text-yellow-400",
    jsx: "text-yellow-400",
    css: "text-pink-400",
    html: "text-orange-400",
    json: "text-green-400",
  }[language] || "text-text-tertiary";

  return (
    <svg
      className={`h-4 w-4 ${color}`}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5"
      />
    </svg>
  );
}
