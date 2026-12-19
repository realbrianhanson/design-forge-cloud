// Keep existing callers safe while no verified, licensed incident feed is configured.
// Never manufacture incident records or aggregate them into neighborhood statistics.
Deno.serve((request) => {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-pipeline-secret",
  };
  if (request.method === "OPTIONS") return new Response(null, { headers });

  const secret = Deno.env.get("PIPELINE_SECRET");
  if (secret && request.headers.get("x-pipeline-secret") !== secret) {
    return Response.json({ error: "Unauthorized" }, { status: 401, headers });
  }

  return Response.json({
    success: false,
    inserted: 0,
    error: "No incident feed is connected. Visit the Jacksonville Sheriff’s Office transparency portal for current reports.",
    source_url: "https://transparency.jaxsheriff.org/",
  }, { status: 503, headers });
});
