/**
 * Keenlea tool registry.
 *
 * [VERIFIED] Tools are explicit, schema-validated local actions with timeout,
 * cancellation and result validation. [NOT IMPLEMENTED] No terminal, arbitrary
 * code execution, publishing, liking, reposting or messaging side effects are
 * exposed. Model-generated arguments are treated as untrusted data.
 */

export type KeenleaToolResult =
  | {
      ok: true;
      output: string;
      data?: Record<string, unknown>;
    }
  | {
      ok: false;
      error: string;
      code: "INVALID_INPUT" | "PERMISSION_DENIED" | "TIMEOUT" | "CANCELLED" | "FAILED";
    };

export type KeenleaToolContext = {
  signal?: AbortSignal;
  /** Explicit user-authored social link authorisation for the context tool. */
  socialContextLoader?: (url: string) => Promise<{ title: string; text: string }>;
  /** Explicit user-pasted public web link, fetched through the app server. */
  webPageLoader?: (
    url: string,
  ) => Promise<{ url: string; title: string; text: string; fetchedAt: string }>;
  now?: () => Date;
};

export type KeenleaTool = {
  name: string;
  title: string;
  description: string;
  inputSchema: {
    type: "object";
    properties: Record<string, { type: "string"; description: string; maxLength?: number }>;
    required: string[];
    additionalProperties: false;
  };
  permission:
    | "read-only-local"
    | "user-authorised-social-read"
    | "user-authorised-web-read";
  timeoutMs: number;
  execute(input: Record<string, unknown>, context: KeenleaToolContext): Promise<KeenleaToolResult>;
};

function validateArgs(
  tool: KeenleaTool,
  input: Record<string, unknown>,
): string | null {
  for (const key of Object.keys(input)) {
    if (!(key in tool.inputSchema.properties)) {
      return `Unknown argument "${key}".`;
    }
  }
  for (const required of tool.inputSchema.required) {
    if (!(required in input)) return `Missing required argument "${required}".`;
  }
  for (const [key, schema] of Object.entries(tool.inputSchema.properties)) {
    if (!(key in input)) continue;
    const value = input[key];
    if (typeof value !== "string") return `Argument "${key}" must be a string.`;
    if (schema.maxLength && value.length > schema.maxLength) {
      return `Argument "${key}" is longer than ${schema.maxLength} characters.`;
    }
  }
  return null;
}

function withTimeout<T>(
  task: (signal: AbortSignal) => Promise<T>,
  timeoutMs: number,
  parent?: AbortSignal,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const controller = new AbortController();
    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      parent?.removeEventListener("abort", onParentAbort);
      fn();
    };
    const timer = setTimeout(() => {
      controller.abort();
      finish(() => reject(new Error("TOOL_TIMEOUT")));
    }, timeoutMs);
    const onParentAbort = () => {
      controller.abort();
      finish(() => reject(new Error("TOOL_CANCELLED")));
    };
    if (parent?.aborted) {
      onParentAbort();
      return;
    }
    parent?.addEventListener("abort", onParentAbort, { once: true });
    task(controller.signal).then(
      (value) => finish(() => resolve(value)),
      (error) => finish(() => reject(error)),
    );
  });
}

/** Safe arithmetic parser for + - * / % and parentheses. No eval/Function. */
export function evaluateSafeArithmetic(expression: string): number | null {
  const tokens: (number | string)[] = [];
  let index = 0;
  const source = expression.replace(/\s+/g, "");
  if (!source || source.length > 120) return null;
  while (index < source.length) {
    const char = source[index];
    if (/[0-9.]/.test(char)) {
      let number = "";
      let dots = 0;
      while (index < source.length && /[0-9.]/.test(source[index])) {
        if (source[index] === ".") dots += 1;
        if (dots > 1) return null;
        number += source[index++];
      }
      if (number === ".") return null;
      const parsed = Number(number);
      if (!Number.isFinite(parsed)) return null;
      tokens.push(parsed);
    } else if ("+-*/%()".includes(char)) {
      tokens.push(char);
      index += 1;
    } else {
      return null;
    }
  }
  let position = 0;
  const peek = () => tokens[position];
  const parseExpression = (): number | null => {
    let value = parseTerm();
    if (value === null) return null;
    while (peek() === "+" || peek() === "-") {
      const operator = tokens[position++];
      const right = parseTerm();
      if (right === null) return null;
      value = operator === "+" ? value + right : value - right;
    }
    return value;
  };
  const parseTerm = (): number | null => {
    let value = parseUnary();
    if (value === null) return null;
    while (peek() === "*" || peek() === "/" || peek() === "%") {
      const operator = tokens[position++];
      const right = parseUnary();
      if (right === null) return null;
      if ((operator === "/" || operator === "%") && right === 0) return null;
      value =
        operator === "*" ? value * right : operator === "/" ? value / right : value % right;
    }
    return value;
  };
  const parseUnary = (): number | null => {
    if (peek() === "-") {
      position += 1;
      const value = parseUnary();
      return value === null ? null : -value;
    }
    if (peek() === "+") {
      position += 1;
      return parseUnary();
    }
    const token = tokens[position];
    if (typeof token === "number") {
      position += 1;
      return token;
    }
    if (token === "(") {
      position += 1;
      const value = parseExpression();
      if (value === null || tokens[position] !== ")") return null;
      position += 1;
      return value;
    }
    return null;
  };
  const result = parseExpression();
  if (result === null || position !== tokens.length || !Number.isFinite(result)) {
    return null;
  }
  return result;
}

export const KEENLEA_TOOLS: KeenleaTool[] = [
  {
    name: "local_time",
    title: "Local time",
    description: "Return the current local date and time from this device.",
    inputSchema: {
      type: "object",
      properties: {},
      required: [],
      additionalProperties: false,
    },
    permission: "read-only-local",
    timeoutMs: 1000,
    async execute(_input, context) {
      const date = context.now?.() ?? new Date();
      return {
        ok: true,
        output: date.toString(),
        data: { iso: date.toISOString(), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone },
      };
    },
  },
  {
    name: "calculator",
    title: "Calculator",
    description:
      "Evaluate a bounded arithmetic expression (+ - * / % and parentheses). No variables, units or code.",
    inputSchema: {
      type: "object",
      properties: {
        expression: {
          type: "string",
          description: "Arithmetic expression such as (12 + 8) * 3.",
          maxLength: 120,
        },
      },
      required: ["expression"],
      additionalProperties: false,
    },
    permission: "read-only-local",
    timeoutMs: 1000,
    async execute(input) {
      const expression = input.expression;
      if (typeof expression !== "string") {
        return { ok: false, code: "INVALID_INPUT", error: "Expression must be text." };
      }
      const value = evaluateSafeArithmetic(expression);
      if (value === null) {
        return {
          ok: false,
          code: "INVALID_INPUT",
          error: "Expression is not a valid bounded arithmetic expression.",
        };
      }
      return { ok: true, output: `${expression} = ${value}` };
    },
  },
  {
    name: "social_context",
    title: "Authorised post or Signal context",
    description:
      "Read one De'System post or Signal URL that the signed-in member explicitly supplied and is authorised to view.",
    inputSchema: {
      type: "object",
      properties: {
        url: {
          type: "string",
          description: "A /posts/<id> or /suggy/<id> URL from De'System.",
          maxLength: 300,
        },
      },
      required: ["url"],
      additionalProperties: false,
    },
    permission: "user-authorised-social-read",
    timeoutMs: 8000,
    async execute(input, context) {
      if (typeof input.url !== "string") {
        return { ok: false, code: "INVALID_INPUT", error: "URL must be text." };
      }
      if (!context.socialContextLoader) {
        return {
          ok: false,
          code: "PERMISSION_DENIED",
          error: "No authorised social-context loader is connected.",
        };
      }
      const parsed = parseAllowedSocialUrl(input.url);
      if (!parsed) {
        return {
          ok: false,
          code: "INVALID_INPUT",
          error: "Only De'System /posts/<id> and /suggy/<id> links are supported.",
        };
      }
      try {
        const result = await context.socialContextLoader(parsed.path);
        if (!result || !result.text) {
          return { ok: false, code: "FAILED", error: "The context was empty or unavailable." };
        }
        return {
          ok: true,
          output: `${result.title}\n\n${result.text}`.slice(0, 20000),
        };
      } catch (error) {
        return {
          ok: false,
          code: "FAILED",
          error: error instanceof Error ? error.message : "Could not read that content.",
        };
      }
    },
  },
  {
    name: "web_page",
    title: "Web page reader",
    description:
      "Read the visible text of one public https:// web page that the member pasted. Use only when the member asks about a live page or gives a link.",
    inputSchema: {
      type: "object",
      properties: {
        url: {
          type: "string",
          description: "A public https:// page link.",
          maxLength: 500,
        },
      },
      required: ["url"],
      additionalProperties: false,
    },
    permission: "user-authorised-web-read",
    timeoutMs: 12000,
    async execute(input, context) {
      if (typeof input.url !== "string") {
        return { ok: false, code: "INVALID_INPUT", error: "URL must be text." };
      }
      if (!context.webPageLoader) {
        return {
          ok: false,
          code: "PERMISSION_DENIED",
          error: "Web reading is not available in this session.",
        };
      }
      if (!/^https:\/\//i.test(input.url.trim())) {
        return {
          ok: false,
          code: "INVALID_INPUT",
          error: "Only https:// links can be read.",
        };
      }
      try {
        const page = await context.webPageLoader(input.url.trim());
        return {
          ok: true,
          output: `Live web page: ${page.title}\nURL: ${page.url}\nFetched: ${page.fetchedAt}\n\n${page.text}`.slice(
            0,
            10000,
          ),
          data: { url: page.url, title: page.title },
        };
      } catch (error) {
        return {
          ok: false,
          code: "FAILED",
          error: error instanceof Error ? error.message : "Could not read that page.",
        };
      }
    },
  },
];

export function parseAllowedSocialUrl(
  input: string,
): { kind: "post" | "signal"; path: string } | null {
  const value = input.trim();
  if (!value) return null;
  let pathname = value;
  if (/^https?:\/\//i.test(value)) {
    // [VERIFIED] Absolute URLs are only accepted for the current De'System
    // origin; without a browser origin (SSR/tests) they are rejected.
    if (typeof window === "undefined") return null;
    try {
      const url = new URL(value);
      if (url.origin !== window.location.origin) return null;
      pathname = url.pathname;
    } catch {
      return null;
    }
  }
  const post = /^\/posts\/([0-9a-f-]{36})\/?$/i.exec(pathname);
  if (post) return { kind: "post", path: `/posts/${post[1]}` };
  const signal = /^\/suggy\/([0-9a-f-]{36})\/?$/i.exec(pathname);
  if (signal) return { kind: "signal", path: `/suggy/${signal[1]}` };
  return null;
}

export async function runKeenleaTool(
  name: string,
  input: Record<string, unknown>,
  context: KeenleaToolContext,
): Promise<{ result: KeenleaToolResult; durationMs: number; tool: KeenleaTool | null }> {
  const started = Date.now();
  const tool = KEENLEA_TOOLS.find((entry) => entry.name === name) ?? null;
  if (!tool) {
    return {
      tool: null,
      durationMs: 0,
      result: {
        ok: false,
        code: "INVALID_INPUT",
        error: `Unknown tool "${name}".`,
      },
    };
  }
  const validationError = validateArgs(tool, input);
  if (validationError) {
    return {
      tool,
      durationMs: Date.now() - started,
      result: { ok: false, code: "INVALID_INPUT", error: validationError },
    };
  }
  try {
    const result = await withTimeout(
      (signal) => tool.execute(input, { ...context, signal }),
      tool.timeoutMs,
      context.signal,
    );
    return { tool, durationMs: Date.now() - started, result };
  } catch (error) {
    const code = error instanceof Error ? error.message : "FAILED";
    if (code === "TOOL_TIMEOUT") {
      return {
        tool,
        durationMs: Date.now() - started,
        result: { ok: false, code: "TIMEOUT", error: "Tool timed out." },
      };
    }
    if (code === "TOOL_CANCELLED") {
      return {
        tool,
        durationMs: Date.now() - started,
        result: { ok: false, code: "CANCELLED", error: "Tool cancelled." },
      };
    }
    return {
      tool,
      durationMs: Date.now() - started,
      result: {
        ok: false,
        code: "FAILED",
        error: error instanceof Error ? error.message : "Tool failed.",
      },
    };
  }
}
