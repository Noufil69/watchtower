// Is the site up, what status code did it answer with, and how long did
// it take? One GET request, nothing exotic.
//
// Timeout is generous (60s) because several of these are free-tier deploys
// that spin down after inactivity: a cold start can take 40-50s to answer.
// A tighter timeout would flag a slow-but-fine wake-up as "down" on every
// check that happens to land on a sleeping instance.
const TIMEOUT_MS = 60_000;

async function checkHttp(url) {
  const started = Date.now();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
    const response = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: { "User-Agent": "Watchtower/1.0 (+https://noufilnaveed.com)" },
    });
    clearTimeout(timeout);
    return {
      isUp: response.ok,
      statusCode: response.status,
      responseMs: Date.now() - started,
      headers: response.headers,
    };
  } catch (err) {
    return {
      isUp: false,
      statusCode: null,
      responseMs: Date.now() - started,
      headers: null,
      error: err.name === "AbortError" ? "Timed out after 60s" : err.message,
    };
  }
}

module.exports = { checkHttp };
