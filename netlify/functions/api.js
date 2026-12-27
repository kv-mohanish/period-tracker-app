// Health data must not be exposed through an unauthenticated shared endpoint.
export default async () => new Response(
  JSON.stringify({ error: "Remote health-data storage is disabled; use the local browser demo." }),
  { status: 410, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }
);
export const config = { path: ["/api/:resource", "/api/:resource/:id"] };
