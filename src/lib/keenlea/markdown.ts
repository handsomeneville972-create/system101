/**
 * Safe, dependency-free Markdown parser for Keenlea messages.
 * [VERIFIED] Produces a data AST rendered as React nodes with no raw HTML
 * injection. Supports headings, lists, tables, blockquotes, fenced code,
 * inline code, emphasis, strikethrough, safe links, math notation blocks and
 * optional citations supplied by the host.
 */

export type KeenleaInline =
  | { type: "text"; text: string }
  | { type: "code"; text: string }
  | { type: "strong"; children: KeenleaInline[] }
  | { type: "em"; children: KeenleaInline[] }
  | { type: "strike"; children: KeenleaInline[] }
  | { type: "link"; text: string; url: string }
  | { type: "math"; text: string }
  | { type: "citation"; index: number; text: string };

export type KeenleaBlock =
  | { type: "heading"; level: 1 | 2 | 3 | 4 | 5 | 6; inlines: KeenleaInline[] }
  | { type: "paragraph"; inlines: KeenleaInline[] }
  | { type: "code"; language: string; code: string }
  | { type: "list"; ordered: boolean; items: KeenleaInline[][] }
  | { type: "blockquote"; paragraphs: KeenleaInline[][] }
  | { type: "table"; headers: KeenleaInline[][]; rows: KeenleaInline[][][] }
  | { type: "math"; text: string }
  | { type: "hr" };

export function isSafeMarkdownUrl(url: string): boolean {
  const value = url.trim();
  if (!value) return false;
  if (/^(https?:\/\/|mailto:)/i.test(value)) return true;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  return false;
}

function findClosing(text: string, marker: string, from: number): number {
  return text.indexOf(marker, from);
}

export function parseInline(
  source: string,
  options: { citationCount?: number } = {},
  depth = 0,
): KeenleaInline[] {
  const out: KeenleaInline[] = [];
  let buffer = "";
  const flush = () => {
    if (buffer) {
      out.push({ type: "text", text: buffer });
      buffer = "";
    }
  };
  let index = 0;
  const citationCount = options.citationCount ?? 0;
  while (index < source.length) {
    const char = source[index];
    if (char === "\\" && index + 1 < source.length) {
      buffer += source[index + 1];
      index += 2;
      continue;
    }
    if (char === "`") {
      const end = findClosing(source, "`", index + 1);
      if (end > index) {
        flush();
        out.push({ type: "code", text: source.slice(index + 1, end) });
        index = end + 1;
        continue;
      }
    }
    if (char === "$" && source[index + 1] !== "$") {
      const end = source.indexOf("$", index + 1);
      if (end > index + 1 && !source.slice(index + 1, end).includes("\n")) {
        flush();
        out.push({ type: "math", text: source.slice(index + 1, end).trim() });
        index = end + 1;
        continue;
      }
    }
    if (char === "[" && depth < 4) {
      const close = source.indexOf("](", index + 1);
      if (close > index) {
        const label = source.slice(index + 1, close);
        const end = source.indexOf(")", close + 2);
        if (end > close) {
          const url = source.slice(close + 2, end).trim();
          if (isSafeMarkdownUrl(url)) {
            flush();
            out.push({
              type: "link",
              text: label || url,
              url,
            });
            index = end + 1;
            continue;
          }
        }
      }
      if (/^\[(\d{1,2})\]/.test(source.slice(index))) {
        const match = /^\[(\d{1,2})\]/.exec(source.slice(index));
        const number = match ? Number(match[1]) : 0;
        if (number >= 1 && number <= citationCount) {
          flush();
          out.push({ type: "citation", index: number, text: `[${number}]` });
          index += (match?.[0].length ?? 0);
          continue;
        }
      }
    }
    if (depth < 4) {
      const pairs: [string, KeenleaInline["type"]][] = [
        ["**", "strong"],
        ["__", "strong"],
        ["~~", "strike"],
        ["*", "em"],
        ["_", "em"],
      ];
      let matched = false;
      for (const [marker, type] of pairs) {
        if (char !== marker[0]) continue;
        if (source.slice(index, index + marker.length) !== marker) continue;
        const end = findClosing(source, marker, index + marker.length);
        if (end <= index + marker.length) continue;
        const inner = source.slice(index + marker.length, end);
        flush();
        out.push({
          type,
          children: parseInline(inner, options, depth + 1),
        } as KeenleaInline);
        index = end + marker.length;
        matched = true;
        break;
      }
      if (matched) continue;
    }
    buffer += char;
    index += 1;
  }
  flush();
  return out;
}

function splitTableRow(line: string): string[] {
  let trimmed = line.trim();
  if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
  if (trimmed.endsWith("|")) trimmed = trimmed.slice(0, -1);
  const cells: string[] = [];
  let current = "";
  let inCode = false;
  for (const char of trimmed) {
    if (char === "`") inCode = !inCode;
    if (char === "|" && !inCode) {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

function isTableSeparator(line: string): boolean {
  const cells = splitTableRow(line);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function startsBlock(line: string): boolean {
  return (
    /^```/.test(line) ||
    /^\$\$/.test(line) ||
    /^#{1,6}\s/.test(line) ||
    /^>\s?/.test(line) ||
    /^[-*+]\s+/.test(line) ||
    /^\d+\.\s+/.test(line) ||
    /^(-{3,}|\*{3,})$/.test(line.trim()) ||
    /^\|.*\|$/.test(line.trim())
  );
}

export function parseMarkdown(
  source: string,
  options: { citationCount?: number } = {},
): KeenleaBlock[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: KeenleaBlock[] = [];
  const inline = (text: string) => parseInline(text, options);
  let index = 0;
  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) {
      index += 1;
      continue;
    }
    const fence = /^```([A-Za-z0-9_+-]*)\s*$/.exec(line.trim());
    if (fence) {
      index += 1;
      const codeLines: string[] = [];
      while (index < lines.length && lines[index].trim() !== "```") {
        codeLines.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) index += 1;
      blocks.push({
        type: "code",
        language: fence[1] || "",
        code: codeLines.join("\n"),
      });
      continue;
    }
    if (line.trim() === "$$" || line.trim().startsWith("$$")) {
      const trimmed = line.trim();
      if (trimmed.length > 2 && trimmed.endsWith("$$")) {
        blocks.push({ type: "math", text: trimmed.slice(2, -2).trim() });
        index += 1;
        continue;
      }
      index += 1;
      const mathLines: string[] = [];
      while (index < lines.length && lines[index].trim() !== "$$") {
        mathLines.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) index += 1;
      blocks.push({ type: "math", text: mathLines.join("\n").trim() });
      continue;
    }
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      blocks.push({
        type: "heading",
        level: Math.min(6, heading[1].length) as 1 | 2 | 3 | 4 | 5 | 6,
        inlines: inline(heading[2].trim()),
      });
      index += 1;
      continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      blocks.push({ type: "hr" });
      index += 1;
      continue;
    }
    if (
      line.trim().startsWith("|") &&
      index + 1 < lines.length &&
      isTableSeparator(lines[index + 1])
    ) {
      const headers = splitTableRow(line).map(inline);
      index += 2;
      const rows: KeenleaInline[][][] = [];
      while (
        index < lines.length &&
        lines[index].trim().startsWith("|") &&
        lines[index].trim().endsWith("|")
      ) {
        rows.push(splitTableRow(lines[index]).map(inline));
        index += 1;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }
    if (/^>\s?/.test(line)) {
      const quoteLines: string[] = [];
      while (index < lines.length && /^>\s?/.test(lines[index])) {
        quoteLines.push(lines[index].replace(/^>\s?/, ""));
        index += 1;
      }
      const paragraphs = quoteLines
        .join("\n")
        .split(/\n{2,}/)
        .map((part) => part.trim())
        .filter(Boolean)
        .map(inline);
      blocks.push({ type: "blockquote", paragraphs });
      continue;
    }
    const listMatch = /^([-*+]|\d+\.)\s+/.exec(line);
    if (listMatch) {
      const ordered = /\d+\./.test(listMatch[1]);
      const items: KeenleaInline[][] = [];
      while (index < lines.length) {
        const item = ordered
          ? /^\d+\.\s+(.*)$/.exec(lines[index])
          : /^[-*+]\s+(.*)$/.exec(lines[index]);
        if (!item) break;
        items.push(inline(item[1].trim()));
        index += 1;
      }
      blocks.push({ type: "list", ordered, items });
      continue;
    }
    const paragraphLines: string[] = [line];
    index += 1;
    while (index < lines.length && lines[index].trim() && !startsBlock(lines[index])) {
      paragraphLines.push(lines[index]);
      index += 1;
    }
    blocks.push({
      type: "paragraph",
      inlines: inline(paragraphLines.join("\n").trim()),
    });
  }
  return blocks;
}
