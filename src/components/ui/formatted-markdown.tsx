'use client';

import React, { useState } from 'react';
import Markdown from 'react-markdown';
import { Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface FormattedMarkdownProps {
  content: string;
  className?: string;
}

export function FormattedMarkdown({ content, className = '' }: FormattedMarkdownProps) {
  const [copiedCodeIndex, setCopiedCodeIndex] = useState<number | null>(null);

  const handleCopyCode = (codeText: string, index: number) => {
    navigator.clipboard.writeText(codeText);
    setCopiedCodeIndex(index);
    setTimeout(() => setCopiedCodeIndex(null), 2000);
  };

  let codeBlockCounter = 0;

  return (
    <div className={`formatted-markdown space-y-3 ${className}`}>
      <Markdown
        components={{
          h1: ({ children }) => (
            <h1 className="text-lg md:text-xl font-extrabold text-foreground border-b border-emerald-500/20 pb-1.5 mt-3 mb-2 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 inline-block" />
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-base md:text-lg font-bold text-foreground mt-3 mb-1.5 flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-400 inline-block" />
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-sm md:text-base font-semibold text-emerald-400 mt-2 mb-1">
              {children}
            </h3>
          ),
          p: ({ children }) => (
            <p className="text-xs md:text-sm text-foreground/90 leading-relaxed my-1.5">
              {children}
            </p>
          ),
          ul: ({ children }) => (
            <ul className="space-y-1.5 my-2 pl-1">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal list-inside space-y-1.5 my-2 pl-1 text-xs md:text-sm text-foreground/90">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="text-xs md:text-sm text-foreground/90 flex items-start gap-2 leading-relaxed">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0 mt-2" />
              <span className="flex-1">{children}</span>
            </li>
          ),
          strong: ({ children }) => (
            <strong className="font-extrabold text-foreground bg-emerald-500/10 px-1 py-0.5 rounded border border-emerald-500/15">
              {children}
            </strong>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-emerald-500 bg-emerald-500/5 p-3 rounded-r-xl my-2 text-xs md:text-sm text-muted-foreground italic">
              {children}
            </blockquote>
          ),
          table: ({ children }) => (
            <div className="overflow-x-auto my-3 rounded-xl border border-emerald-500/20 shadow-sm">
              <table className="min-w-full divide-y divide-emerald-500/10 text-xs md:text-sm text-left">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-emerald-500/10 text-foreground font-bold border-b border-emerald-500/20">
              {children}
            </thead>
          ),
          tbody: ({ children }) => (
            <tbody className="divide-y divide-emerald-500/10 bg-card/40">
              {children}
            </tbody>
          ),
          tr: ({ children }) => (
            <tr className="hover:bg-emerald-500/5 transition-colors">
              {children}
            </tr>
          ),
          th: ({ children }) => (
            <th className="px-3 py-2 font-bold text-foreground">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-3 py-2 text-muted-foreground">
              {children}
            </td>
          ),
          code({ className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || '');
            const isInline = !match && !String(children).includes('\n');
            const codeIndex = codeBlockCounter++;
            const codeString = String(children).replace(/\n$/, '');

            if (isInline) {
              return (
                <code className="bg-emerald-500/15 text-emerald-300 font-mono text-[11px] md:text-xs px-1.5 py-0.5 rounded border border-emerald-500/20">
                  {children}
                </code>
              );
            }

            return (
              <div className="relative my-3 rounded-xl overflow-hidden border border-emerald-500/20 bg-slate-950 text-slate-100 shadow-md">
                <div className="flex items-center justify-between px-4 py-1.5 bg-slate-900 border-b border-slate-800 text-[11px] text-slate-400 font-mono">
                  <span>{match ? match[1] : 'code'}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleCopyCode(codeString, codeIndex)}
                    className="h-6 w-6 text-slate-400 hover:text-white hover:bg-slate-800 rounded"
                  >
                    {copiedCodeIndex === codeIndex ? (
                      <Check className="h-3 w-3 text-emerald-400" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </Button>
                </div>
                <pre className="p-4 overflow-x-auto text-xs font-mono leading-relaxed">
                  <code>{children}</code>
                </pre>
              </div>
            );
          },
        }}
      >
        {content}
      </Markdown>
    </div>
  );
}
