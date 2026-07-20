"use client";

import { useState, useRef, useEffect } from "react";

interface TerminalCommand {
  command: string;
  output: string;
  outputType?: "diff" | "log" | "blame" | "plain";
}

interface TerminalProps {
  commands: Record<string, { output: string; outputType?: "diff" | "log" | "blame" } | string>;
  onCommandExecuted?: (command: string) => void;
  usage?: string;
}

export function Terminal({ commands, onCommandExecuted, usage }: TerminalProps) {
  const [history, setHistory] = useState<TerminalCommand[]>([]);
  const [input, setInput] = useState("");
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [history]);

  function getCommandResult(key: string): { output: string; outputType?: "diff" | "log" | "blame" } {
    const value = commands[key];
    if (typeof value === "string") {
      return { output: value };
    }
    return value;
  }

  function executeCommand(cmd: string) {
    const trimmed = cmd.trim();
    if (!trimmed) return;

    let output = "";
    let outputType: "diff" | "log" | "blame" | "plain" | undefined;

    // Check for exact match
    if (commands[trimmed]) {
      const result = getCommandResult(trimmed);
      output = result.output;
      outputType = result.outputType;
    }
    // Check for partial match (e.g., "git show abc" matches "git show abc123")
    else {
      const matchingKey = Object.keys(commands).find((key) => {
        const cmdParts = trimmed.split(" ");
        const keyParts = key.split(" ");
        if (cmdParts.length !== keyParts.length) return false;
        return keyParts.every((part, i) =>
          cmdParts[i] === part || cmdParts[i].startsWith(part.slice(0, 4))
        );
      });

      if (matchingKey) {
        const result = getCommandResult(matchingKey);
        output = result.output;
        outputType = result.outputType;
      } else if (trimmed === "help") {
        output = `Available commands:
  git log          Show commit history
  git show <hash>  Show changes in a commit
  git blame <file> Show who changed each line
  clear            Clear terminal`;
      } else if (trimmed === "clear") {
        setHistory([]);
        setInput("");
        return;
      } else if (trimmed.startsWith("git ")) {
        output = `Command not available in this simulation.\nTry: git log, git show <hash>, or git blame <file>`;
      } else {
        output = `command not found: ${trimmed.split(" ")[0]}\nType 'help' for available commands.`;
      }
    }

    setHistory((prev) => [...prev, { command: trimmed, output, outputType }]);
    setCommandHistory((prev) => [...prev, trimmed]);
    setHistoryIndex(-1);
    setInput("");
    onCommandExecuted?.(trimmed);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      executeCommand(input);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (commandHistory.length > 0) {
        const newIndex = historyIndex < commandHistory.length - 1 ? historyIndex + 1 : historyIndex;
        setHistoryIndex(newIndex);
        setInput(commandHistory[commandHistory.length - 1 - newIndex] || "");
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIndex > 0) {
        const newIndex = historyIndex - 1;
        setHistoryIndex(newIndex);
        setInput(commandHistory[commandHistory.length - 1 - newIndex] || "");
      } else if (historyIndex === 0) {
        setHistoryIndex(-1);
        setInput("");
      }
    }
  }

  return (
    <div
      className="flex flex-col overflow-hidden rounded-lg border border-border-default bg-terminal-bg h-62.5"
      onClick={() => inputRef.current?.focus()}
    >
      <div className="flex items-center gap-2 border-b border-border-default bg-surface-muted px-4 py-2">
        <div className="flex gap-1.5">
          <span className="h-3 w-3 rounded-full bg-danger/60" />
          <span className="h-3 w-3 rounded-full bg-warning/60" />
          <span className="h-3 w-3 rounded-full bg-success/60" />
        </div>
        <span className="font-mono text-xs text-text-secondary">Terminal</span>
      </div>

      <div
        ref={outputRef}
        className="flex-1 overflow-y-auto p-4 font-mono text-sm leading-relaxed"
      >
        {usage && history.length === 0 && (
          <div className="mb-4 text-text-tertiary">
            <span className="text-info">Try:</span> {usage}
          </div>
        )}

        {history.map((item, i) => (
          <div key={i} className="mb-4">
            <div className="flex items-center gap-2">
              <span className="text-success">$</span>
              <span className="text-text-primary">{item.command}</span>
            </div>
            <div className="mt-2">
              <TerminalOutput output={item.output} type={item.outputType} />
            </div>
          </div>
        ))}

        <div className="flex items-center gap-2">
          <span className="text-success">$</span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1 bg-transparent text-text-primary outline-none"
            placeholder="Type a command..."
            autoFocus
          />
        </div>
      </div>
    </div>
  );
}

function TerminalOutput({
  output,
  type,
}: {
  output: string;
  type?: "diff" | "log" | "blame" | "plain";
}) {
  const lines = output.split("\n");

  return (
    <pre className="whitespace-pre-wrap text-sm leading-relaxed">
      {lines.map((line, i) => {
        // Diff output highlighting
        if (type === "diff") {
          return <DiffLine key={i} line={line} />;
        }

        // Git log output highlighting
        if (type === "log") {
          return <LogLine key={i} line={line} />;
        }

        // Git blame output highlighting
        if (type === "blame") {
          return <BlameLine key={i} line={line} />;
        }

        // Default plain output
        return (
          <div key={i} className="text-text-secondary">
            {line || " "}
          </div>
        );
      })}
    </pre>
  );
}

function DiffLine({ line }: { line: string }) {
  // Added lines
  if (line.startsWith("+") && !line.startsWith("+++")) {
    return (
      <div className="bg-success/10">
        <span className="text-success">{line}</span>
      </div>
    );
  }
  // Removed lines
  if (line.startsWith("-") && !line.startsWith("---")) {
    return (
      <div className="bg-danger/10">
        <span className="text-danger">{line}</span>
      </div>
    );
  }
  // Hunk header
  if (line.startsWith("@@")) {
    return (
      <div className="text-info font-medium">{line}</div>
    );
  }
  // File header (diff --git, +++, ---)
  if (line.startsWith("diff ") || line.startsWith("+++") || line.startsWith("---")) {
    return (
      <div className="text-text-tertiary">{line}</div>
    );
  }
  // Commit metadata
  if (line.startsWith("commit ")) {
    return (
      <div>
        <span className="text-warning font-medium">commit </span>
        <span className="text-warning">{line.slice(7)}</span>
      </div>
    );
  }
  if (line.startsWith("Author:")) {
    return (
      <div>
        <span className="text-text-tertiary">Author: </span>
        <span className="text-text-secondary">{line.slice(8)}</span>
      </div>
    );
  }
  if (line.startsWith("Date:")) {
    return (
      <div>
        <span className="text-text-tertiary">Date:   </span>
        <span className="text-text-secondary">{line.slice(8)}</span>
      </div>
    );
  }
  // Commit message (indented)
  if (line.startsWith("    ")) {
    return <div className="text-text-primary">{line}</div>;
  }
  // Context lines
  return <div className="text-text-secondary">{line || " "}</div>;
}

function LogLine({ line }: { line: string }) {
  // Format: "hash message (author, date)"
  const hashMatch = line.match(/^([a-f0-9]{7})\s+(.+?)\s+\(([^,]+),\s*([^)]+)\)$/);
  if (hashMatch) {
    return (
      <div>
        <span className="text-warning font-medium">{hashMatch[1]}</span>
        <span className="text-text-primary"> {hashMatch[2]} </span>
        <span className="text-text-tertiary">(</span>
        <span className="text-info">{hashMatch[3]}</span>
        <span className="text-text-tertiary">, </span>
        <span className="text-text-tertiary">{hashMatch[4]}</span>
        <span className="text-text-tertiary">)</span>
      </div>
    );
  }
  // Simple format: "hash message"
  const simpleMatch = line.match(/^([a-f0-9]{7})\s+(.+)$/);
  if (simpleMatch) {
    return (
      <div>
        <span className="text-warning font-medium">{simpleMatch[1]}</span>
        <span className="text-text-primary"> {simpleMatch[2]}</span>
      </div>
    );
  }
  return <div className="text-text-secondary">{line || " "}</div>;
}

function BlameLine({ line }: { line: string }) {
  // File header (e.g., "src/components/Dashboard.tsx")
  if (line.match(/^src\//) || line.match(/^[a-zA-Z].*\.(tsx?|jsx?|ts|js)$/)) {
    return (
      <div className="text-info font-medium mt-2 first:mt-0">{line}</div>
    );
  }
  // Separator line
  if (line.match(/^[─]+$/)) {
    return <div className="text-text-tertiary/30">{line}</div>;
  }
  // Blame line format: "hash  author  date  line│ code"
  // New format: "f3d8a2b  S. Chen     7 days ago    1│ import..."
  const blameMatch = line.match(/^([a-f0-9]{7})\s+(\S+\.?\s?\S*)\s+(\d+\s*\w+\s*ago)\s+(\d+)│(.*)$/);
  if (blameMatch) {
    const [, hash, author, date, lineNum, code] = blameMatch;
    const isRecent = date.match(/^[1-9]\s*d/) || date.match(/^[1-9]\s*days?\s*ago$/);
    return (
      <div className="flex">
        <span className={`w-16 shrink-0 ${isRecent ? "text-warning font-medium" : "text-text-tertiary"}`}>
          {hash}
        </span>
        <span className={`w-24 shrink-0 truncate ${isRecent ? "text-warning/80" : "text-text-tertiary"}`}>
          {author}
        </span>
        <span className={`w-24 shrink-0 ${isRecent ? "text-warning/80" : "text-text-tertiary"}`}>
          {date}
        </span>
        <span className="w-8 shrink-0 text-right text-text-tertiary">{lineNum}</span>
        <span className="text-text-tertiary mx-1">│</span>
        <CodeHighlight code={code} />
      </div>
    );
  }
  // Fallback for other formats
  return <div className="text-text-secondary">{line || " "}</div>;
}

function CodeHighlight({ code }: { code: string }) {
  // Simple syntax highlighting for common patterns
  const highlighted = code
    // Keywords
    .replace(
      /\b(import|export|from|const|let|var|function|return|if|else|for|while|class|interface|type|extends|implements|new|this|async|await|try|catch|throw|typeof|instanceof)\b/g,
      '<span class="text-purple-400">$1</span>'
    )
    // Strings
    .replace(
      /(["'`])(?:(?!\1)[^\\]|\\.)*?\1/g,
      '<span class="text-green-400">$&</span>'
    )
    // Numbers
    .replace(
      /\b(\d+)\b/g,
      '<span class="text-orange-400">$1</span>'
    )
    // Comments
    .replace(
      /(\/\/.*$)/g,
      '<span class="text-text-tertiary italic">$1</span>'
    )
    // JSX/HTML tags
    .replace(
      /(&lt;\/?[a-zA-Z][a-zA-Z0-9]*)/g,
      '<span class="text-red-400">$1</span>'
    )
    // Function calls
    .replace(
      /\b([a-zA-Z_][a-zA-Z0-9_]*)\s*\(/g,
      '<span class="text-blue-400">$1</span>('
    )
    // React hooks
    .replace(
      /\b(use[A-Z][a-zA-Z]*)\b/g,
      '<span class="text-cyan-400">$1</span>'
    );

  return (
    <span
      className="text-text-primary"
      dangerouslySetInnerHTML={{ __html: highlighted || " " }}
    />
  );
}
