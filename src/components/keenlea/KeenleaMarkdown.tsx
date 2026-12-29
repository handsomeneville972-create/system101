"use client";

import { useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import {
  parseMarkdown,
  type KeenleaBlock,
  type KeenleaInline,
} from "@/lib/keenlea/markdown";
import type { KeenleaCitation } from "@/lib/keenlea/db";

function renderInline(
  nodes: KeenleaInline[],
  citations: KeenleaCitation[],
  keyPrefix = "i",
): ReactNode[] {
  return nodes.map((node, index) => {
    const key = `${keyPrefix}-${index}`;
    switch (node.type) {
      case "text":
        return <span key={key}>{node.text}</span>;
      case "code":
        return (
          <code key={key} className="kn-inline-code">
            {node.text}
          </code>
        );
      case "strong":
        return (
          <strong key={key}>{renderInline(node.children, citations, key)}</strong>
        );
      case "em":
        return <em key={key}>{renderInline(node.children, citations, key)}</em>;
      case "strike":
        return <del key={key}>{renderInline(node.children, citations, key)}</del>;
      case "link":
        return (
          <a
            key={key}
            href={node.url}
            target="_blank"
            rel="noopener noreferrer"
            className="kn-link"
          >
            {node.text}
          </a>
        );
      case "math":
        return (
          <span key={key} className="kn-math-inline" aria-label={node.text}>
            {node.text}
          </span>
        );
      case "citation": {
        const citation = citations[node.index - 1];
        return (
          <sup key={key} className="kn-citation">
            <a
              href={`#kn-citation-${node.index}`}
              title={citation ? citation.title : `Citation ${node.index}`}
            >
              [{node.index}]
            </a>
          </sup>
        );
      }
    }
  });
}

function CodeBlock({ block }: { block: Extract<KeenleaBlock, { type: "code" }> }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(block.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }
  return (
    <div className="kn-code-block">
      <div className="kn-code-head">
        <span>{block.language || "code"}</span>
        <button
          type="button"
          className="kn-code-copy"
          onClick={() => void copy()}
          aria-label={copied ? "Code copied" : "Copy code"}
        >
          {copied ? (
            <Check size={13} strokeWidth={2.2} aria-hidden="true" />
          ) : (
            <Copy size={13} strokeWidth={2} aria-hidden="true" />
          )}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre>
        <code>{block.code}</code>
      </pre>
    </div>
  );
}

function Block({
  block,
  citations,
  index,
}: {
  block: KeenleaBlock;
  citations: KeenleaCitation[];
  index: number;
}) {
  const key = `b-${index}`;
  switch (block.type) {
    case "heading": {
      const Tag = (`h${Math.min(4, Math.max(1, block.level))}` as unknown) as "h1";
      return (
        <Tag key={key} className={`kn-md-heading is-${block.level}`}>
          {renderInline(block.inlines, citations, key)}
        </Tag>
      );
    }
    case "paragraph":
      return (
        <p key={key} className="kn-md-paragraph">
          {renderInline(block.inlines, citations, key)}
        </p>
      );
    case "code":
      return <CodeBlock key={key} block={block} />;
    case "list": {
      const Tag = block.ordered ? "ol" : "ul";
      return (
        <Tag key={key} className="kn-md-list">
          {block.items.map((item, itemIndex) => (
            <li key={`${key}-${itemIndex}`}>
              {renderInline(item, citations, `${key}-${itemIndex}`)}
            </li>
          ))}
        </Tag>
      );
    }
    case "blockquote":
      return (
        <blockquote key={key} className="kn-md-quote">
          {block.paragraphs.map((paragraph, pIndex) => (
            <p key={`${key}-${pIndex}`}>
              {renderInline(paragraph, citations, `${key}-${pIndex}`)}
            </p>
          ))}
        </blockquote>
      );
    case "table":
      return (
        <div key={key} className="kn-table-wrap">
          <table className="kn-md-table">
            <thead>
              <tr>
                {block.headers.map((cell, cellIndex) => (
                  <th key={`${key}-h-${cellIndex}`} scope="col">
                    {renderInline(cell, citations, `${key}-h-${cellIndex}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rowIndex) => (
                <tr key={`${key}-r-${rowIndex}`}>
                  {row.map((cell, cellIndex) => (
                    <td key={`${key}-r-${rowIndex}-${cellIndex}`}>
                      {renderInline(cell, citations, `${key}-r-${rowIndex}-${cellIndex}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "math":
      return (
        <div key={key} className="kn-math-block" role="math" aria-label={block.text}>
          <code>{block.text}</code>
        </div>
      );
    case "hr":
      return <hr key={key} className="kn-md-hr" />;
  }
}

export function KeenleaMarkdown({
  text,
  citations = [],
}: {
  text: string;
  citations?: KeenleaCitation[];
}) {
  const blocks = parseMarkdown(text, { citationCount: citations.length });
  return (
    <div className="kn-markdown">
      {blocks.map((block, index) => (
        <Block key={index} block={block} citations={citations} index={index} />
      ))}
    </div>
  );
}
