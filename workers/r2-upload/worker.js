export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405, headers: corsHeaders });
    }

    try {
      const formData = await request.formData();
      const file = formData.get("file");
      const key = formData.get("key");

      if (!file || !key) {
        return Response.json(
          { error: "Missing file or key" },
          { status: 400, headers: corsHeaders }
        );
      }

      await env.TECHSPRINT_BUCKET.put(key, await file.arrayBuffer(), {
        httpMetadata: {
          contentType: file.type || "application/octet-stream",
        },
      });

      const publicUrl = env.R2_PUBLIC_URL || "https://pub-43648d99e7f84fa3ac40aed086ce9d23.r2.dev";
      return Response.json(
        { url: `${publicUrl}/${key}` },
        { headers: corsHeaders }
      );
    } catch (error) {
      return Response.json(
        { error: "Upload failed" },
        { status: 500, headers: corsHeaders }
      );
    }
  },
};
