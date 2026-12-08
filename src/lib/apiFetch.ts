const STORAGE_KEY = "hsg-internpilot-access-code";

export function getSavedAccessCode(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function setSavedAccessCode(code: string): void {
  try {
    if (code.trim()) {
      localStorage.setItem(STORAGE_KEY, code.trim());
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {}
}

/** POST JSON to a protected API route; prompts once for the access code on 401. */
export async function apiPost(url: string, body: unknown): Promise<Response> {
  const send = (code: string) =>
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-access-code": code },
      body: JSON.stringify(body),
    });

  let res = await send(getSavedAccessCode());
  if (res.status === 401) {
    const entered = window.prompt("Enter access code to unlock HSG InternPilot:");
    if (entered) {
      setSavedAccessCode(entered);
      res = await send(entered.trim());
    }
  }
  return res;
}
