"use client";

import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";

interface MarkdownEditorProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function MarkdownEditor({
  label,
  value,
  onChange,
  placeholder = "Write Markdown here…",
}: MarkdownEditorProps) {
  return (
    <section className="markdown-editor">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">{label}</h3>
          <p className="mt-1 text-xs text-slate-500">
            Markdown and fenced code blocks are supported. Preview updates as you type.
          </p>
        </div>
        <span className="rounded-md border border-white/[0.08] bg-white/[0.025] px-2 py-1 text-[10px] text-slate-500">
          Markdown
        </span>
      </div>
      <div className="markdown-editor-grid">
        <label className="markdown-editor-pane">
          <span className="markdown-pane-heading">Editor</span>
          <textarea
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholder}
            spellCheck
            aria-label={`${label} Markdown editor`}
            className="markdown-source"
          />
        </label>
        <div className="markdown-editor-pane">
          <p className="markdown-pane-heading">Live preview</p>
          <article className="markdown-preview">
            {value.trim() ? (
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeHighlight]}
              >
                {value}
              </ReactMarkdown>
            ) : (
              <p className="text-slate-600">Your rendered Markdown will appear here.</p>
            )}
          </article>
        </div>
      </div>
    </section>
  );
}
