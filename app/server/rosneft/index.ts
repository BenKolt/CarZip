import { parseStations } from "./parser.ts";

// Only the scheduled DB job gets the one-use 2-minute ticket. No client input
// can specify an upstream URL, a region, a price, or the database target.
async function update(
  filters: Record<string, string>,
  patch: Record<string, unknown>,
) {
  const keys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
  const key = keys.default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!key) throw Error("Server credential missing");
  const search = new URLSearchParams({
    region: "eq.23",
    select: "source_date",
    ...filters,
  });
  const response = await fetch(
    Deno.env.get("SUPABASE_URL") + "/rest/v1/fuel_catalog?" + search,
    {
      method: "PATCH",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
      headers: {
        apikey: key,
        ...(key.startsWith("sb_secret_")
          ? {}
          : { Authorization: "Bearer " + key }),
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify(patch),
    },
  );
  if (!response.ok) throw Error("Fuel cache HTTP " + response.status);
  return (await response.json())[0];
}

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") return new Response(null, { status: 405 });
  const ticket = request.headers.get("x-fuel-ticket") || "";
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(ticket))
    return new Response(null, { status: 403 });
  let stage = "ticket";
  try {
    const previous = await update(
      {
        ticket: "eq." + ticket,
        requested_at: "gte." + new Date(Date.now() - 120000).toISOString(),
      },
      { ticket: null },
    );
    if (!previous) return new Response(null, { status: 403 });
    stage = "source";
    const page = await fetch("https://rosneft-azs.ru/stations", {
      headers: { Accept: "text/html", "Cache-Control": "no-cache" },
      signal: AbortSignal.timeout(28000),
      redirect: "error",
    });
    if (!page.ok)
      return Response.json({ stage, http: page.status }, { status: 502 });
    const html = await page.text();
    stage = "parse";
    if (html.length > 6000000) throw Error("Too large");
    const catalog = parseStations(html);
    const { source_date, stations } = catalog;
    // A cached or broken upstream response must never replace a newer snapshot.
    stage = "date";
    if (
      source_date < previous.source_date ||
      Date.parse(source_date) > Date.now() + 3 * 3600000
    )
      throw Error("Invalid source date");
    stage = "save";
    if (
      !(await update(
        { or: "(source_date.is.null,source_date.lte." + source_date + ")" },
        { ...catalog, checked_at: new Date().toISOString() },
      ))
    )
      throw Error("Newer data");
    return Response.json({ count: stations.length, source_date });
  } catch (error) {
    console.error(
      "Rosneft sync failed",
      stage,
      error instanceof Error ? error.name : "error",
    );
    return Response.json({ stage }, { status: 502 });
  }
});
