"use client";

import ReactMarkdown from "react-markdown";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";

interface MarkdownProps {
  children: string;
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

export function Markdown({ children, className = "" }: MarkdownProps) {
  return (
    <div
      className={`prose prose-invert max-w-none
        prose-headings:font-display prose-headings:font-medium
        prose-h1:text-2xl prose-h2:text-xl prose-h3:text-lg
        prose-p:text-text-secondary prose-p:leading-relaxed
        prose-strong:text-text-primary prose-strong:font-medium
        prose-ul:text-text-secondary prose-ol:text-text-secondary
        prose-li:marker:text-text-tertiary
        prose-a:text-primary-text prose-a:no-underline hover:prose-a:underline
        prose-code:rounded prose-code:bg-surface-muted prose-code:px-1.5 prose-code:py-0.5
        prose-code:text-sm prose-code:text-text-primary prose-code:before:content-none prose-code:after:content-none
        prose-blockquote:border-l-primary-accent prose-blockquote:text-text-secondary
        prose-hr:border-border-default
        ${className}`}
    >
      <ReactMarkdown
        components={{
          h1: ({ children }) => (
            <h1 className="mb-4 mt-8 first:mt-0">{children}</h1>
          ),
          h2: ({ children }) => (
            <h2 className="mb-3 mt-6 first:mt-0">{children}</h2>
          ),
          h3: ({ children }) => (
            <h3 className="mb-2 mt-4 first:mt-0">{children}</h3>
          ),
          p: ({ children }) => <p className="mb-4 last:mb-0">{children}</p>,
          ul: ({ children }) => <ul className="mb-4 list-disc pl-5">{children}</ul>,
          ol: ({ children }) => <ol className="mb-4 list-decimal pl-5">{children}</ol>,
          li: ({ children }) => <li className="mb-1">{children}</li>,
          pre: ({ children }) => <>{children}</>,
          code: ({ className, children, ...props }) => {
            const match = /language-(\w+)/.exec(className || "");
            const language = match ? match[1] : "";
            const codeString = String(children).replace(/\n$/, "");

            if (!className) {
              return <code {...props}>{children}</code>;
            }

            return (
              <div className="mb-4 overflow-hidden rounded-lg border border-border-default">
                <SyntaxHighlighter
                  language={language || "typescript"}
                  style={customTheme}
                  showLineNumbers
                  lineNumberStyle={{
                    minWidth: "2.5rem",
                    paddingRight: "1rem",
                    color: "var(--text-tertiary)",
                    userSelect: "none",
                  }}
                >
                  {codeString}
                </SyntaxHighlighter>
              </div>
            );
          },
          blockquote: ({ children }) => (
            <blockquote className="mb-4 border-l-4 pl-4 italic">
              {children}
            </blockquote>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
