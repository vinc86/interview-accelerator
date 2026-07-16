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
        let className = "text-text-secondary";

        if (type === "diff") {
          if (line.startsWith("+") && !line.startsWith("+++")) {
            className = "text-success";
          } else if (line.startsWith("-") && !line.startsWith("---")) {
            className = "text-danger";
          } else if (line.startsWith("@@")) {
            className = "text-info";
          } else if (line.startsWith("diff ") || line.startsWith("commit ") || line.startsWith("Author:") || line.startsWith("Date:")) {
            className = "text-warning";
          } else if (line.startsWith("    ")) {
            className = "text-text-primary";
          }
        } else if (type === "log") {
          const hashMatch = line.match(/^([a-f0-9]{7})\s/);
          if (hashMatch) {
            return (
              <div key={i}>
                <span className="text-warning">{hashMatch[1]}</span>
                <span className="text-text-primary">{line.slice(7)}</span>
              </div>
            );
          }
        } else if (type === "blame") {
          const blameMatch = line.match(/^([a-f0-9]{7})\s+\(([^)]+)\)\s*(\d+):\s*(.*)/);
          if (blameMatch) {
            return (
              <div key={i} className="flex">
                <span className="text-warning">{blameMatch[1]}</span>
                <span className="text-text-tertiary mx-1">({blameMatch[2]})</span>
                <span className="text-text-tertiary w-10 text-right">{blameMatch[3]}:</span>
                <span className="text-text-primary ml-2">{blameMatch[4]}</span>
              </div>
            );
          }
        }

        return (
          <div key={i} className={className}>
            {line || " "}
          </div>
        );
      })}
    </pre>
  );
}
