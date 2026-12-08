const STORAGE_KEY = "hsg-internpilot-access-code";

function getCode(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

/** POST JSON to a protected API route; prompts once for the access code on 401. */
export async function apiPost(url: string, body: unknown): Promise<Response> {
  const send = (code: string) =>
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-access-code": code },
      body: JSON.stringify(body),
    });

  let res = await send(getCode());
  if (res.status === 401) {
    const entered = window.prompt("Enter access code to use HSG InternPilot:");
    if (entered) {
      try {
        localStorage.setItem(STORAGE_KEY, entered.trim());
      } catch {}
      res = await send(entered.trim());
    }
  }
  return res;
}
