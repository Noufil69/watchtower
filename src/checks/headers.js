// A simple, transparent security-header score: each header is worth a
// fixed number of points, and the list of what's missing is shown as-is
// on the dashboard (no black-box grading).
const CHECKED_HEADERS = [
  { header: "content-security-policy", points: 25 },
  { header: "strict-transport-security", points: 20 },
  { header: "x-content-type-options", points: 15 },
  { header: "x-frame-options", points: 15 },
  { header: "referrer-policy", points: 15 },
  { header: "permissions-policy", points: 10 },
];

function scoreHeaders(headers) {
  if (!headers) return { securityScore: 0, missingHeaders: CHECKED_HEADERS.map((h) => h.header) };

  let score = 0;
  const missing = [];
  for (const { header, points } of CHECKED_HEADERS) {
    if (headers.has(header)) {
      score += points;
    } else {
      missing.push(header);
    }
  }
  return { securityScore: score, missingHeaders: missing };
}

module.exports = { scoreHeaders, CHECKED_HEADERS };
