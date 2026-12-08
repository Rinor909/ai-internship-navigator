interface CallJsonOptions {
  system: string;
  userText: string;
  schema: Record<string, unknown>;
  pdfBase64?: string;
  maxTokens?: number;
}

let cachedAnthropicModel: string | null = null;

async function resolveAnthropicModel(apiKey: string): Promise<string> {
  if (process.env.ANTHROPIC_MODEL?.trim()) {
    return process.env.ANTHROPIC_MODEL.trim();
  }
  if (cachedAnthropicModel) {
    return cachedAnthropicModel;
  }

  try {
    const res = await fetch("https://api.anthropic.com/v1/models", {
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      cache: "no-store",
    });
    if (res.ok) {
      const data = (await res.json()) as { data?: Array<{ id: string }> };
      const ids = (data.data ?? []).map((m) => m.id);
      const preferred =
        ids.find((id) => /sonnet/i.test(id)) ||
        ids.find((id) => /haiku/i.test(id)) ||
        ids[0];
      if (preferred) {
        cachedAnthropicModel = preferred;
        return preferred;
      }
    }
  } catch {
    // Fall back to known model IDs below
  }

  return "claude-sonnet-4-5";
}

function extractJsonObject<T>(raw: string): T {
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Model did not return valid JSON.");
  }
  const slice = cleaned.slice(start, end + 1);
  try {
    return JSON.parse(slice) as T;
  } catch {
    // Strip trailing commas before ] or } as a fallback repair
    const repaired = slice.replace(/,\s*([}\]])/g, "$1");
    return JSON.parse(repaired) as T;
  }
}

async function callAnthropic<T>(
  apiKey: string,
  options: CallJsonOptions
): Promise<{ data: T; provider: string }> {
  const resolved = await resolveAnthropicModel(apiKey);
  const candidates = Array.from(
    new Set([
      resolved,
      "claude-sonnet-5-5",
      "claude-sonnet-4-5",
      "claude-sonnet-4-20250514",
      "claude-3-5-sonnet-latest",
      "claude-3-5-haiku-latest",
    ])
  );

  const userContent: Array<Record<string, unknown>> = [];
  if (options.pdfBase64) {
    userContent.push({
      type: "document",
      source: {
        type: "base64",
        media_type: "application/pdf",
        data: options.pdfBase64,
      },
    });
  }
  userContent.push({
    type: "text",
    text: options.userText,
  });

  let lastError = "Anthropic request failed";
  for (const model of candidates) {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: options.maxTokens ?? 6000,
        system: options.system,
        tools: [
          {
            name: "submit_structured_output",
            description:
              "Submit the final structured response strictly following the JSON schema.",
            input_schema: options.schema,
          },
        ],
        tool_choice: { type: "tool", name: "submit_structured_output" },
        messages: [{ role: "user", content: userContent }],
      }),
    });

    if (res.ok) {
      cachedAnthropicModel = model;
      const body = (await res.json()) as {
        stop_reason?: string;
        content?: Array<{
          type: string;
          name?: string;
          input?: unknown;
          text?: string;
        }>;
      };

      const toolBlock = (body.content ?? []).find(
        (c) => c.type === "tool_use" && c.input && typeof c.input === "object"
      );
      if (toolBlock?.input) {
        return {
          data: toolBlock.input as T,
          provider: `Anthropic (${model})`,
        };
      }

      const text = (body.content ?? [])
        .filter((c) => c.type === "text")
        .map((c) => c.text ?? "")
        .join("\n");
      return {
        data: extractJsonObject<T>(text),
        provider: `Anthropic (${model})`,
      };
    }

    const errText = await res.text();
    lastError = `${model}: ${res.status} ${errText.slice(0, 220)}`;
    if (res.status !== 404) {
      break;
    }
  }

  throw new Error(lastError);
}

async function callGemini<T>(
  apiKey: string,
  options: CallJsonOptions
): Promise<{ data: T; provider: string }> {
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const parts: Array<Record<string, unknown>> = [];
  if (options.pdfBase64) {
    parts.push({
      inline_data: {
        mime_type: "application/pdf",
        data: options.pdfBase64,
      },
    });
  }
  parts.push({
    text: `${options.system}\n\n${options.userText}`,
  });

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: {
          responseMimeType: "application/json",
        },
      }),
    }
  );

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Gemini ${res.status}: ${err.slice(0, 200)}`);
  }

  const body = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text =
    body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("\n") ??
    "";
  return { data: extractJsonObject<T>(text), provider: `Gemini (${model})` };
}

export async function generateStructuredJson<T>(
  options: CallJsonOptions
): Promise<{ data: T; provider: string }> {
  const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  if (!anthropicKey && !geminiKey) {
    throw new Error(
      "Missing API key. Add ANTHROPIC_API_KEY (or GEMINI_API_KEY) in .env.local or Vercel Environment Variables."
    );
  }

  if (anthropicKey) {
    try {
      return await callAnthropic<T>(anthropicKey, options);
    } catch (anthropicErr) {
      if (geminiKey) {
        return await callGemini<T>(geminiKey, options);
      }
      throw anthropicErr;
    }
  }

  return await callGemini<T>(geminiKey!, options);
}
