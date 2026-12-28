const ALLOWED_COUNTRY = "ES";

type CloudflareRequest = Request & {
  cf?: {
    country?: string;
  };
};

export function isGeoExemptPath(pathname: string): boolean {
  return pathname === "/api/public/hooks" || pathname.startsWith("/api/public/hooks/");
}

export function getRequestCountry(request: Request): string | null {
  const headerCountry = request.headers.get("cf-ipcountry")?.trim();
  if (headerCountry) return headerCountry.toUpperCase();

  const cfCountry = (request as CloudflareRequest).cf?.country?.trim();
  if (cfCountry) return cfCountry.toUpperCase();

  return null;
}

export function isCountryBlocked(request: Request): boolean {
  let pathname = "/";
  try {
    pathname = new URL(request.url).pathname;
  } catch {
    pathname = "/";
  }
  if (isGeoExemptPath(pathname)) return false;

  const country = getRequestCountry(request);
  if (!country) return false;

  return country !== ALLOWED_COUNTRY;
}

export function renderGeoBlockedPage(): string {
  return `<!doctype html>
<html lang="eu">
  <head>
    <meta charset="utf-8" />
    <title>Sarbidea mugatuta · Acceso restringido — BZG Fantasy</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex, nofollow" />
    <style>
      body { font: 15px/1.55 system-ui, -apple-system, sans-serif; background: #f8faf9; color: #111827; display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.5rem; }
      .card { max-width: 30rem; width: 100%; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 0.75rem; padding: 2rem; text-align: center; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06); }
      .brand { font-size: 0.85rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #15803d; margin: 0 0 0.75rem; }
      h1 { font-size: 1.25rem; margin: 0 0 0.5rem; }
      p { color: #4b5563; margin: 0 0 1rem; }
      .divider { border: 0; border-top: 1px solid #e5e7eb; margin: 1.25rem 0; }
      .es { font-size: 0.95rem; margin-bottom: 0; }
    </style>
  </head>
  <body>
    <main class="card">
      <p class="brand" translate="no">BZG Fantasy</p>
      <h1>Sarbidea mugatuta</h1>
      <p>Webgune hau Espainiatik bakarrik dago eskuragarri.</p>
      <hr class="divider" />
      <p class="es"><strong>Acceso restringido:</strong> esta web solo está disponible desde España.</p>
    </main>
  </body>
</html>`;
}

export function createGeoBlockedResponse(request: Request): Response {
  let pathname = "/";
  try {
    pathname = new URL(request.url).pathname;
  } catch {
    pathname = "/";
  }
  const accept = request.headers.get("accept") ?? "";
  const wantsJson =
    pathname.startsWith("/_serverFn") ||
    pathname.startsWith("/api/") ||
    (accept.includes("application/json") && !accept.includes("text/html"));

  if (wantsJson) {
    return new Response(
      JSON.stringify({
        error: "Sarbidea mugatuta / Acceso restringido",
      }),
      {
        status: 403,
        headers: {
          "content-type": "application/json; charset=utf-8",
          "cache-control": "no-store",
          vary: "cf-ipcountry",
        },
      },
    );
  }

  return new Response(renderGeoBlockedPage(), {
    status: 403,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      vary: "cf-ipcountry",
    },
  });
}