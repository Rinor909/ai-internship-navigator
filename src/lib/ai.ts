import { jsonrepair } from "jsonrepair";

interface CallJsonOptions {
  system: string;
  userText: string;
  schema: Record<string, unknown>;
  pdfBase64?: string;
  maxTokens?: number;
}

type Strategy = "output_config" | "tool_auto" | "plain";

// Remember which strategy worked so later requests skip failed attempts
let cachedModel: string | null = null;
let cachedStrategy: Strategy | null = null;

/** Recursively add additionalProperties:false (required by strict JSON schema mode). */
function strictify(schema: unknown): unknown {
  if (Array.isArray(schema)) return schema.map(strictify);
  if (!schema || typeof schema !== "object") return schema;
  const obj = { ...(schema as Record<string, unknown>) };
  if (obj.type === "object") {
    obj.additionalProperties = false;
    if (obj.properties && typeof obj.properties === "object") {
      const props: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(obj.properties as Record<string, unknown>)) {
        props[k] = strictify(v);
      }
      obj.properties = props;
    }
  }
  if (obj.items) obj.items = strictify(obj.items);
  return obj;
}

/** Robust JSON extraction: strips fences/prose, then repairs broken JSON. */
export function parseJsonLoose<T>(raw: string): T {
  let text = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "");
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start !== -1) {
    text = end > start ? text.slice(start, end + 1) : text.slice(start);
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    return JSON.parse(jsonrepair(text)) as T;
  }
}

async function resolveModels(apiKey: string): Promise<string[]> {
  const list: string[] = [];
  if (process.env.ANTHROPIC_MODEL?.trim()) list.push(process.env.ANTHROPIC_MODEL.trim());
  if (cachedModel) list.push(cachedModel);
  try {
    const res = await fetch("https://api.anthropic.com/v1/models", {
      headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
      cache: "no-store",
    });
    if (res.ok) {
      const data = (await res.json()) as { data?: Array<{ id: string }> };
      const ids = (data.data ?? []).map((m) => m.id);
      const sonnet = ids.find((id) => /sonnet/i.test(id));
      const haiku = ids.find((id) => /haiku/i.test(id));
      if (sonnet) list.push(sonnet);
      if (haiku) list.push(haiku);
    }
  } catch {}
  list.push("claude-sonnet-5-5", "claude-haiku-5-5", "claude-sonnet-4-5");
  return Array.from(new Set(list));
}

function buildBody(
  model: string,
  strategy: Strategy,
  options: CallJsonOptions,
  userContent: Array<Record<string, unknown>>
): Record<string, unknown> {
  const base: Record<string, unknown> = {
    model,
    max_tokens: options.maxTokens ?? 6000,
    system: options.system,
    messages: [{ role: "user", content: userContent }],
  };

  if (strategy === "output_config") {
    base.output_config = {
      format: { type: "json_schema", schema: strictify(options.schema) },
    };
  } else if (strategy === "tool_auto") {
    base.system = `${options.system}\n\nYou MUST respond by calling the submit_structured_output tool exactly once. Do not reply with plain text.`;
    base.tools = [
      {
        name: "submit_structured_output",
        description: "Submit the final structured response following the JSON schema.",
        input_schema: options.schema,
      },
    ];
    base.tool_choice = { type: "auto" };
  } else {
    base.system = `${options.system}\n\nRespond with ONLY one valid JSON object (no markdown, no commentary) matching this JSON schema:\n${JSON.stringify(options.schema)}\nEscape any double quotes inside string values.`;
  }
  return base;
}

function extractResult<T>(body: {
  content?: Array<{ type: string; input?: unknown; text?: string }>;
}): T {
  const tool = (body.content ?? []).find(
    (c) => c.type === "tool_use" && c.input && typeof c.input === "object"
  );
  if (tool?.input) return tool.input as T;
  const text = (body.content ?? [])
    .filter((c) => c.type === "text")
    .map((c) => c.text ?? "")
    .join("\n");
  if (!text.trim()) throw new Error("Empty model response");
  return parseJsonLoose<T>(text);
}

async function callAnthropic<T>(
  apiKey: string,
  options: CallJsonOptions
): Promise<{ data: T; provider: string }> {
  const userContent: Array<Record<string, unknown>> = [];
  if (options.pdfBase64) {
    userContent.push({
      type: "document",
      source: { type: "base64", media_type: "application/pdf", data: options.pdfBase64 },
    });
  }
  userContent.push({ type: "text", text: options.userText });

  const models = await resolveModels(apiKey);
  const allStrategies: Strategy[] = ["output_config", "tool_auto", "plain"];
  const errors: string[] = [];

  for (const model of models) {
    const strategies =
      cachedStrategy && model === cachedModel
        ? [cachedStrategy, ...allStrategies.filter((s) => s !== cachedStrategy)]
        : allStrategies;

    for (const strategy of strategies) {
      let res: Response;
      try {
        res = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": apiKey,
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify(buildBody(model, strategy, options, userContent)),
        });
      } catch (e) {
        errors.push(`${model}/${strategy}: network ${String(e)}`);
        continue;
      }

      if (res.ok) {
        try {
          const body = await res.json();
          const data = extractResult<T>(body);
          cachedModel = model;
          cachedStrategy = strategy;
          return { data, provider: `Anthropic (${model})` };
        } catch (e) {
          // Parsing failed -> try next (stricter/looser) strategy
          errors.push(`${model}/${strategy}: parse ${e instanceof Error ? e.message : e}`);
          continue;
        }
      }

      const errText = (await res.text()).slice(0, 200);
      errors.push(`${model}/${strategy}: ${res.status} ${errText}`);

      // Auth / billing / rate problems won't be fixed by another strategy
      if (res.status === 401 || res.status === 403 || res.status === 429) {
        throw new Error(`Anthropic ${res.status}: ${errText}`);
      }
      // Model not found -> skip remaining strategies, try next model
      if (res.status === 404) break;
      // 400 (unsupported parameter) or 5xx -> try next strategy
    }
  }

  console.error("[ai] all Anthropic attempts failed:", errors);
  throw new Error(`AI request failed. Last error: ${errors[errors.length - 1] ?? "unknown"}`);
}

async function callGemini<T>(
  apiKey: string,
  options: CallJsonOptions
): Promise<{ data: T; provider: string }> {
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const parts: Array<Record<string, unknown>> = [];
  if (options.pdfBase64) {
    parts.push({ inline_data: { mime_type: "application/pdf", data: options.pdfBase64 } });
  }
  parts.push({
    text: `${options.system}\n\n${options.userText}\n\nReturn ONLY JSON matching this schema:\n${JSON.stringify(options.schema)}`,
  });

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: { responseMimeType: "application/json" },
      }),
    }
  );
  if (!res.ok) {
    throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
  const body = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("\n") ?? "";
  return { data: parseJsonLoose<T>(text), provider: `Gemini (${model})` };
}

export async function generateStructuredJson<T>(
  options: CallJsonOptions
): Promise<{ data: T; provider: string }> {
  const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  if (!anthropicKey && !geminiKey) {
    throw new Error(
      "Missing API key. Add ANTHROPIC_API_KEY (or GEMINI_API_KEY) in Vercel Environment Variables and redeploy."
    );
  }

  if (anthropicKey) {
    try {
      return await callAnthropic<T>(anthropicKey, options);
    } catch (err) {
      if (geminiKey) {
        try {
          return await callGemini<T>(geminiKey, options);
        } catch {
          throw err;
        }
      }
      throw err;
    }
  }
  return await callGemini<T>(geminiKey!, options);
}
