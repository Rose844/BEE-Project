// The ONLY place in the React app that talks to the backend.
// Same idea as QA.api() in your old js/common.js, so the same cookie + JWT login keeps working.
export async function api(path, options = {}) {
  const settings = {
    method: options.method || "GET",
    credentials: "same-origin", // the browser sends the HTTP-only JWT cookie by itself
    headers: {},
  };

  if (options.body !== undefined) {
    settings.headers["Content-Type"] = "application/json";
    settings.body = JSON.stringify(options.body);
  }

  let response;
  try {
    response = await fetch("/api" + path, settings);
  } catch (err) {
    throw new Error("Cannot reach the server. Is it running?");
  }

  let data = {};
  try {
    data = await response.json();
  } catch (err) {
    // empty body, ignore
  }

  if (!response.ok) {
    const error = new Error(data.message || "Request failed (" + response.status + ")");
    error.status = response.status;
    throw error;
  }
  return data;
}

// 75 seconds -> "1m 15s"
export function formatTime(seconds) {
  const total = Number(seconds) || 0;
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m === 0 ? s + "s" : m + "m " + s + "s";
}
