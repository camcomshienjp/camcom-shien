
const GOOGLE_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbwVZCEXCB5DGwaMj2T5j5BXQLaruQVTQiYkj6GB0yAJr17K2xduyhEJ2iGA0lWQpRiB/exec";

const ALLOWED_ACTIONS = new Set([
  "getJobs",
  "getMintokuDetail",
  "getResumeHeaders",
  "saveRegistration",
  "getCamcomLogo"
]);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // API chỉ hoạt động tại /api
    if (url.pathname !== "/api") {
      return json({
        ok: false,
        message: "CAMCOM SHIEN API is running."
      }, 200);
    }

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders()
      });
    }

    if (request.method !== "POST") {
      return json({
        ok: false,
        message: "Method not allowed."
      }, 405);
    }

    try {
      if (!env.API_SECRET) {
        return json({
          ok: false,
          message: "API_SECRET chưa được cấu hình."
        }, 500);
      }

      const input = await request.json();

      if (!input || !ALLOWED_ACTIONS.has(input.action)) {
        return json({
          ok: false,
          message: "API action không hợp lệ."
        }, 400);
      }

      const payload = {
        ...input,
        secret: env.API_SECRET
      };

      const response = await fetch(GOOGLE_SCRIPT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify(payload),
        redirect: "follow"
      });

      const text = await response.text();

      let result;

      try {
        result = JSON.parse(text);
      } catch {
        return json({
          ok: false,
          message: "Google Apps Script không trả về JSON hợp lệ.",
          detail: text.slice(0, 300)
        }, 502);
      }

      return json(result, response.ok ? 200 : 502);

    } catch (error) {
      return json({
        ok: false,
        message: error.message || "Lỗi hệ thống."
      }, 500);
    }
  }
};

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json; charset=utf-8"
  };
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders(),
      "Cache-Control": "no-store"
    }
  });
}
