/**
 * [VERIFIED] Focused unit tests for Keenlea's pure local contracts: manifest
 * validation, export/import validation, safe Markdown, context construction,
 * tool validation/cancellation, status labels and the unavailable Strata
 * adapter. Browser-only IndexedDB, model download and inference paths are
 * verified separately through the live CDP harness (docs/keenlea/testing.md).
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { parseManifest } from "../../src/lib/keenlea/manifest";
import {
  buildSystemPrompt,
  effectiveContextWindow,
  selectActiveHistory,
  toChatMessages,
  trimMessagesToBudget,
} from "../../src/lib/keenlea/context";
import {
  evaluateSafeArithmetic,
  parseAllowedSocialUrl,
  runKeenleaTool,
} from "../../src/lib/keenlea/tools";
import { isSafeMarkdownUrl, parseInline, parseMarkdown } from "../../src/lib/keenlea/markdown";
import { validateKeenleaExport } from "../../src/lib/keenlea/db";
import { dateGroupKey, formatKeenleaBytes, statusLabel, statusTone } from "../../src/lib/keenlea/format";
import { StrataBridgeProvider } from "../../src/lib/keenlea/strata-provider";
import {
  isBlockedKeenleaAddress,
  isBlockedKeenleaHost,
  resolveKeenleaRedirect,
} from "../../src/lib/keenlea/web-safety";
import type { KeenleaConversation, KeenleaMessage } from "../../src/lib/keenlea/db";
import type { KeenleaModel, KeenleaStatus } from "../../src/lib/keenlea/types";

function realManifestRaw(): Record<string, unknown> {
  const file = path.join(process.cwd(), "public", "keenlea", "models.json");
  return JSON.parse(fs.readFileSync(file, "utf8")) as Record<string, unknown>;
}

function sampleModel(): KeenleaModel {
  return parseManifest(realManifestRaw()).models[0];
}

function sampleConversation(overrides: Partial<KeenleaConversation> = {}): KeenleaConversation {
  return {
    id: "c1",
    title: "Local conversation",
    createdAt: "2026-12-29T10:00:00.000Z",
    updatedAt: "2026-12-29T10:05:00.000Z",
    modelId: "smollm2-135m-q8",
    contextStartAt: null,
    contextSummary: null,
    contextSummaryThrough: null,
    preview: "Hello",
    ...overrides,
  };
}

function sampleMessage(overrides: Partial<KeenleaMessage> = {}): KeenleaMessage {
  return {
    id: "m1",
    conversationId: "c1",
    role: "user",
    content: "Hello",
    createdAt: "2026-12-29T10:00:01.000Z",
    modelId: null,
    status: "complete",
    ...overrides,
  };
}

function validExport(): Record<string, unknown> {
  return {
    format: "keenlea-export",
    version: 1,
    exportedAt: "2026-12-29T10:06:00.000Z",
    conversations: [sampleConversation()],
    messages: [sampleMessage()],
    memories: [
      {
        id: "mem1",
        text: "Prefers short answers.",
        createdAt: "2026-12-29T10:00:00.000Z",
        updatedAt: "2026-12-29T10:00:00.000Z",
      },
    ],
    settings: [
      { key: "memoryEnabled", value: true },
      { key: "notAllowed", value: "drop me" },
    ],
  };
}

test("approved manifest parses and pins every verified Hugging Face model", () => {
  const manifest = parseManifest(realManifestRaw());
  const ids = manifest.models.map((model) => model.id);
  assert.ok(ids.includes("qwen3.5-0.8b-text-q4f16"));
  assert.ok(ids.includes("qwen3.5-4b-q4"));
  assert.ok(ids.includes("smollm2-135m-q8"));
  for (const model of manifest.models) {
    assert.equal(model.runtime.provider, "browser-transformers");
    assert.equal(model.runtime.task, "text-generation");
    assert.equal(model.runtime.device, "wasm");
    assert.equal(model.modalities[0], "text");
    assert.ok(model.memoryEstimateBytes >= model.downloadBytes);
    assert.equal(
      model.files.reduce((total, file) => total + file.bytes, 0),
      model.downloadBytes,
    );
    for (const file of model.files) {
      assert.match(file.sha256, /^[0-9a-f]{64}$/);
      assert.ok(file.url.startsWith("https://huggingface.co/"));
      assert.ok(!file.path.includes(".."));
      assert.ok(file.url.includes(model.revision));
    }
  }
});

test("manifest validation rejects unsafe or inconsistent entries", () => {
  const cases: Array<(raw: Record<string, unknown>) => void> = [
    (raw) => {
      const model = (raw.models as Array<Record<string, unknown>>)[0];
      const files = model.files as Array<Record<string, unknown>>;
      files[0].url = "http://example.test/model.onnx";
    },
    (raw) => {
      const model = (raw.models as Array<Record<string, unknown>>)[0];
      const files = model.files as Array<Record<string, unknown>>;
      files[0].url = "https://huggingface.co/../evil";
      files[0].path = "../escape.json";
    },
    (raw) => {
      const model = (raw.models as Array<Record<string, unknown>>)[0];
      const files = model.files as Array<Record<string, unknown>>;
      files[0].sha256 = "not-a-sha256";
    },
    (raw) => {
      const model = (raw.models as Array<Record<string, unknown>>)[0];
      model.downloadBytes = Number(model.downloadBytes) + 1;
    },
    (raw) => {
      const model = (raw.models as Array<Record<string, unknown>>)[0];
      model.recommendedContextWindow = Number(model.contextWindow) + 1;
    },
    (raw) => {
      const model = (raw.models as Array<Record<string, unknown>>)[0];
      (model.runtime as Record<string, unknown>).device = "cuda";
    },
  ];
  for (const mutate of cases) {
    const raw = realManifestRaw();
    mutate(raw);
    assert.throws(() => parseManifest(raw));
  }
  assert.throws(() => parseManifest(null));
  assert.throws(() => parseManifest({ version: 1, models: "nope" }));
});

test("status labels and tones cover every contract status", () => {
  const expected: Record<KeenleaStatus, string> = {
    READY: "Ready",
    INSTALLED: "Installed \u00b7 not loaded",
    MODEL_LOADING: "Loading model",
    MODEL_DOWNLOADING: "Downloading model",
    NOT_INSTALLED: "No model installed",
    DISCONNECTED: "Runtime unavailable",
    INSUFFICIENT_RESOURCES: "Insufficient resources",
    PROCESSING: "Processing locally",
    ERROR: "Error",
    PAUSED: "Download paused",
  };
  for (const [status, label] of Object.entries(expected) as [KeenleaStatus, string][]) {
    assert.equal(statusLabel(status), label);
  }
  assert.equal(statusTone("READY"), "ready");
  assert.equal(statusTone("PROCESSING"), "busy");
  assert.equal(statusTone("ERROR"), "error");
  assert.equal(statusTone("INSTALLED"), "idle");
});

test("byte formatting and date groups are deterministic for a fixed locale", () => {
  assert.equal(formatKeenleaBytes(139_257_949, "en-US"), "133 MB");
  assert.equal(formatKeenleaBytes(0, "en-US"), "0 B");
  const now = new Date("2026-12-29T12:00:00.000Z");
  assert.equal(dateGroupKey("2026-12-29T09:00:00.000Z", now), "Today");
  assert.equal(dateGroupKey("2026-12-28T09:00:00.000Z", now), "Yesterday");
  assert.equal(dateGroupKey("2026-12-25T09:00:00.000Z", now), "Previous 7 days");
  assert.equal(dateGroupKey("2026-12-20T09:00:00.000Z", now), "Previous 30 days");
  assert.equal(dateGroupKey("2025-01-01T09:00:00.000Z", now), "Earlier");
});

test("Markdown parser renders structure without unsafe links", () => {
  assert.equal(isSafeMarkdownUrl("https://example.com/a"), true);
  assert.equal(isSafeMarkdownUrl("mailto:test@example.com"), true);
  assert.equal(isSafeMarkdownUrl("/posts/123"), true);
  assert.equal(isSafeMarkdownUrl("javascript:alert(1)"), false);
  assert.equal(isSafeMarkdownUrl("data:text/html,hi"), false);
  assert.equal(isSafeMarkdownUrl("//evil.example"), false);

  const blocks = parseMarkdown(
    "# Title\n\n- one\n- two\n\n```ts\nconst x = 1;\n```\n\n| a | b |\n| --- | --- |\n| 1 | 2 |",
  );
  assert.deepEqual(
    blocks.map((block) => block.type),
    ["heading", "list", "code", "table"],
  );
  const code = blocks[2];
  assert.equal(code.type, "code");
  if (code.type === "code") {
    assert.equal(code.language, "ts");
    assert.equal(code.code, "const x = 1;");
  }

  const safe = parseInline("see [docs](https://example.com)");
  assert.ok(safe.some((node) => node.type === "link" && node.url === "https://example.com"));
  const unsafe = parseInline("see [bad](javascript:alert(1))");
  assert.ok(!unsafe.some((node) => node.type === "link"));
  assert.equal(
    unsafe.map((node) => (node.type === "text" ? node.text : "")).join(""),
    "see [bad](javascript:alert(1))",
  );
});

test("system prompt includes memory only when opted in", () => {
  const memories = [
    {
      id: "m1",
      text: "  Favourite   editor\n is Helix. ",
      createdAt: "2026-12-29T10:00:00.000Z",
      updatedAt: "2026-12-29T10:00:00.000Z",
    },
  ];
  const off = buildSystemPrompt({ memories, memoryEnabled: false, modelName: "Local" });
  assert.ok(off.includes("Active local model: Local."));
  assert.ok(!off.includes("Favourite editor"));
  const on = buildSystemPrompt({ memories, memoryEnabled: true, modelName: "Local" });
  assert.ok(on.includes("- Favourite editor is Helix."));
  assert.ok(on.includes("You are Keenlea"));
});

test("active history respects clear-context markers and excludes empty failures", () => {
  const conversation = sampleConversation({
    contextStartAt: "2026-12-29T10:02:00.000Z",
    contextSummaryThrough: "2026-12-29T10:03:00.000Z",
    contextSummary: "Earlier summary",
  });
  const messages: KeenleaMessage[] = [
    sampleMessage({ id: "a", createdAt: "2026-12-29T10:01:00.000Z", content: "before clear" }),
    sampleMessage({ id: "b", createdAt: "2026-12-29T10:02:30.000Z", content: "in window" }),
    sampleMessage({ id: "c", createdAt: "2026-12-29T10:03:00.000Z", content: "summarised" }),
    sampleMessage({ id: "d", createdAt: "2026-12-29T10:04:00.000Z", role: "assistant", content: "after summary" }),
    sampleMessage({ id: "e", createdAt: "2026-12-29T10:04:10.000Z", role: "assistant", content: "", status: "error" }),
    sampleMessage({ id: "f", createdAt: "2026-12-29T10:04:20.000Z", content: "", role: "tool" }),
  ];
  const active = selectActiveHistory(messages, conversation);
  assert.deepEqual(active.map((message) => message.id), ["d"]);

  const chat = toChatMessages("system", active, conversation.contextSummary);
  assert.equal(chat[0].role, "system");
  assert.ok(chat[1].content.includes("Earlier summary"));
  assert.ok(!chat.some((message) => message.content.includes("summarised")));
  assert.ok(!chat.some((message) => message.content.includes("in window")));
  assert.deepEqual(chat.slice(2).map((message) => message.role), ["assistant"]);
  assert.ok(chat[2].content.includes("after summary"));

  const toolHistory: KeenleaMessage[] = [
    sampleMessage({
      id: "t1",
      createdAt: "2026-12-29T10:05:00.000Z",
      role: "tool",
      content: "",
      tool: { name: "calculator", status: "completed", output: "84" },
    }),
    sampleMessage({
      id: "t2",
      createdAt: "2026-12-29T10:05:10.000Z",
      role: "tool",
      content: "",
      tool: { name: "local_time", status: "error", error: "timed out" },
    }),
  ];
  const toolActive = selectActiveHistory(toolHistory, sampleConversation());
  assert.deepEqual(toolActive.map((message) => message.id), ["t1", "t2"]);
  const withTools = toChatMessages("system", toolActive, null);
  assert.equal(withTools.length, 2);
  assert.ok(withTools[1].content.includes('Local tool "calculator" result'));
  assert.ok(withTools[1].content.includes("84"));
});

test("context trimming and budget stay within limits", () => {
  const chat = [
    { role: "system" as const, content: "system prompt" },
    { role: "user" as const, content: "first question ".repeat(40) },
    { role: "assistant" as const, content: "first answer ".repeat(40) },
    { role: "user" as const, content: "latest question" },
  ];
  const trimmed = trimMessagesToBudget(chat, 180);
  assert.ok(trimmed.dropped > 0);
  assert.equal(trimmed.messages[0].role, "system");
  assert.ok(trimmed.messages.some((message) => message.content === "latest question"));
  assert.ok(trimmed.messages.length < chat.length + 1);
  const model = sampleModel();
  assert.equal(effectiveContextWindow(model), model.recommendedContextWindow - 256);
});

test("calculator and tool registry validate input and never execute code", async () => {
  assert.equal(evaluateSafeArithmetic("(12 + 8) * 3"), 60);
  assert.equal(evaluateSafeArithmetic("7 / 2"), 3.5);
  assert.equal(evaluateSafeArithmetic("7 % 4"), 3);
  assert.equal(evaluateSafeArithmetic("-3 + 5"), 2);
  assert.equal(evaluateSafeArithmetic("1 / 0"), null);
  assert.equal(evaluateSafeArithmetic("process.exit(1)"), null);
  assert.equal(evaluateSafeArithmetic("2 + 2; console.log(1)"), null);
  assert.equal(evaluateSafeArithmetic("1".repeat(130)), null);

  const ok = await runKeenleaTool("calculator", { expression: "(12 + 8) * 3" }, {});
  assert.equal(ok.result.ok, true);
  if (ok.result.ok) assert.match(ok.result.output, /60/);

  const bad = await runKeenleaTool("calculator", { expression: "process.exit(1)" }, {});
  assert.equal(bad.result.ok, false);
  if (!bad.result.ok) assert.equal(bad.result.code, "INVALID_INPUT");

  const extra = await runKeenleaTool("local_time", { shell: "rm -rf /" }, {});
  assert.equal(extra.result.ok, false);
  if (!extra.result.ok) assert.equal(extra.result.code, "INVALID_INPUT");

  const missing = await runKeenleaTool("calculator", {}, {});
  assert.equal(missing.result.ok, false);

  const unknown = await runKeenleaTool("terminal", {}, {});
  assert.equal(unknown.tool, null);
  assert.equal(unknown.result.ok, false);
});

test("social context only accepts De'System post/Signal paths and permission-checked loaders", async () => {
  const id = "00000000-0000-4000-8000-000000000000";
  assert.deepEqual(parseAllowedSocialUrl(`/posts/${id}`), { kind: "post", path: `/posts/${id}` });
  assert.deepEqual(parseAllowedSocialUrl(`/suggy/${id}?x=1`), null);
  assert.deepEqual(parseAllowedSocialUrl("https://evil.example/posts/" + id), null);
  assert.deepEqual(parseAllowedSocialUrl("/admin"), null);

  let calls = 0;
  const external = await runKeenleaTool(
    "social_context",
    { url: "https://evil.example/posts/" + id },
    {
      socialContextLoader: async () => {
        calls += 1;
        return { title: "t", text: "unexpected" };
      },
    },
  );
  assert.equal(external.result.ok, false);
  assert.equal(calls, 0);

  const blocked = await runKeenleaTool("social_context", { url: `/posts/${id}` }, {});
  assert.equal(blocked.result.ok, false);
  if (!blocked.result.ok) assert.equal(blocked.result.code, "PERMISSION_DENIED");

  const loaded = await runKeenleaTool(
    "social_context",
    { url: `/suggy/${id}` },
    {
      socialContextLoader: async (requestedPath) => {
        calls += 1;
        assert.equal(requestedPath, `/suggy/${id}`);
        return { title: "Signal title", text: "Signal body" };
      },
    },
  );
  assert.equal(calls, 1);
  assert.equal(loaded.result.ok, true);
  if (loaded.result.ok) assert.match(loaded.result.output, /Signal body/);
});

test("running a tool honours an already-aborted cancellation signal", async () => {
  const controller = new AbortController();
  controller.abort();
  const result = await runKeenleaTool(
    "social_context",
    { url: "/posts/00000000-0000-4000-8000-000000000000" },
    {
      signal: controller.signal,
      socialContextLoader: () => new Promise(() => {}),
    },
  );
  assert.equal(result.result.ok, false);
  if (!result.result.ok) assert.equal(result.result.code, "CANCELLED");
});

test("export validation normalises safe data and rejects malformed imports", () => {
  const clean = validateKeenleaExport(validExport());
  assert.equal(clean.format, "keenlea-export");
  assert.equal(clean.conversations.length, 1);
  assert.equal(clean.messages.length, 1);
  assert.equal(clean.memories.length, 1);
  assert.deepEqual(clean.settings, [{ key: "memoryEnabled", value: true }]);

  const wrongFormat = validExport();
  wrongFormat.format = "something-else";
  assert.throws(() => validateKeenleaExport(wrongFormat), /not a Keenlea version 1 export/);

  const missing = validExport();
  delete missing.messages;
  assert.throws(() => validateKeenleaExport(missing), /missing conversation or memory/);

  const dangling = validExport();
  (dangling.messages as Array<Record<string, unknown>>)[0].conversationId = "unknown";
  assert.throws(() => validateKeenleaExport(dangling), /Invalid message fields/);

  const duplicate = validExport();
  (duplicate.conversations as Array<Record<string, unknown>>).push({
    ...(duplicate.conversations as Array<Record<string, unknown>>)[0],
  });
  assert.throws(() => validateKeenleaExport(duplicate), /Duplicate conversation/);

  const badRole = validExport();
  (badRole.messages as Array<Record<string, unknown>>)[0].role = "system";
  assert.throws(() => validateKeenleaExport(badRole), /Invalid message fields/);

  const longTitle = validExport();
  (longTitle.conversations as Array<Record<string, unknown>>)[0].title = "x".repeat(201);
  assert.throws(() => validateKeenleaExport(longTitle), /Invalid conversation fields/);
});

test("web reader safety helpers block private hosts and unsafe redirects", () => {
  for (const host of [
    "localhost",
    "app.localhost",
    "intranet.local",
    "service.internal",
    "127.0.0.1",
    "10.0.0.5",
    "[::1]",
    "singlelabel",
    "",
  ]) {
    assert.equal(isBlockedKeenleaHost(host), true, host);
  }
  for (const host of ["example.com", "docs.python.org", "sub.domain.co.uk"]) {
    assert.equal(isBlockedKeenleaHost(host), false, host);
  }
  for (const address of [
    "127.0.0.1",
    "10.1.2.3",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.1.1",
    "169.254.169.254",
    "100.64.0.1",
    "0.0.0.0",
    "224.0.0.1",
    "::1",
    "::",
    "fc00::1",
    "fd12:3456::1",
    "fe80::1",
    "ff02::1",
    "::ffff:127.0.0.1",
  ]) {
    assert.equal(isBlockedKeenleaAddress(address), true, address);
  }
  for (const address of ["93.184.216.34", "8.8.8.8", "2606:4700:4700::1111"]) {
    assert.equal(isBlockedKeenleaAddress(address), false, address);
  }
  const base = new URL("https://example.com/article");
  assert.deepEqual(resolveKeenleaRedirect(base, "/next"), {
    url: new URL("https://example.com/next"),
  });
  assert.equal(
    "error" in resolveKeenleaRedirect(base, "http://127.0.0.1/admin"),
    true,
  );
  assert.equal(
    "error" in resolveKeenleaRedirect(base, "https://localhost/admin"),
    true,
  );
  assert.equal("error" in resolveKeenleaRedirect(base, null), true);
});

test("Strata adapter reports DISCONNECTED honestly without a bridge", async () => {
  const provider = new StrataBridgeProvider();
  assert.equal(provider.id, "strata");
  const status = provider.getStatus();
  assert.equal(status.status, "DISCONNECTED");
  assert.equal(status.error?.code, "STRATA_DISCONNECTED");
  assert.equal(status.error?.dataPreserved, true);
  const capabilities = await provider.getCapabilities();
  assert.equal(capabilities.tier, 0);
  assert.equal(capabilities.installable, false);
  assert.equal(capabilities.modalities.text.available, false);
  assert.deepEqual(await provider.listModels(), []);
  await provider.loadModel("any-model");
  assert.equal(provider.getStatus().status, "DISCONNECTED");
  await assert.rejects(() => provider.chatStream({
    requestId: "r1",
    messages: [],
    maxNewTokens: 8,
  }));
});
