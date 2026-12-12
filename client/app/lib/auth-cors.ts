const ALLOWED_ORIGINS = new Set([
  "https://abayhub.com",
  "https://www.abayhub.com",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
]);

export function authCorsHeaders(request?: Request): Record<string, string> {
  const origin = request?.headers.get("origin") || "";
  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Credentials"] = "true";
  }
  return headers;
}

export function jsonWithCors(
  body: unknown,
  init: { status?: number; request?: Request } = {}
): Response {
  return Response.json(body, {
    status: init.status ?? 200,
    headers: authCorsHeaders(init.request),
  });
}

export function optionsResponse(request: Request): Response {
  return new Response(null, {
    status: 204,
    headers: authCorsHeaders(request),
  });
}
