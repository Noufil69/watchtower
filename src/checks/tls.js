const tls = require("tls");

// How many days are left on the TLS certificate before it needs renewing.
// Opens a raw TLS connection rather than trusting a library, since that's
// the same thing a browser actually checks.
function checkTls(hostname) {
  return new Promise((resolve) => {
    const socket = tls.connect(
      { host: hostname, port: 443, servername: hostname, timeout: 8000 },
      () => {
        const cert = socket.getPeerCertificate();
        socket.end();
        if (!cert || !cert.valid_to) {
          resolve({ certDaysRemaining: null });
          return;
        }
        const msRemaining = new Date(cert.valid_to).getTime() - Date.now();
        resolve({ certDaysRemaining: Math.floor(msRemaining / (1000 * 60 * 60 * 24)) });
      }
    );
    socket.on("error", () => resolve({ certDaysRemaining: null }));
    socket.on("timeout", () => {
      socket.destroy();
      resolve({ certDaysRemaining: null });
    });
  });
}

module.exports = { checkTls };
