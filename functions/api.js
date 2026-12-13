
const GOOGLE_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbwVZCEXCB5DGwaMj2T5j5BXQLaruQVTQiYkj6GB0yAJr17K2xduyhEJ2iGA0lWQpRiB/exec";

const ALLOWED_ACTIONS = new Set([
  "getJobs",
  "getMintokuDetail",
  "getResumeHeaders",
  "saveRegistration",
  "getCamcomLogo"
]);

export async function onRequestPost({ request, env }) {
  try {
    if (!env.API_SECRET) {
      return json({
        ok: false,
        message: "Thiếu cấu hình API_SECRET trên Cloudflare."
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

    const responseText = await response.text();

    let result;
    try {
      result = JSON.parse(responseText);
    } catch {
      return json({
        ok: false,
        message: "Google Apps Script không trả về JSON hợp lệ.",
        detail: responseText.slice(0, 500)
      }, 502);
    }

    return json(result, response.ok ? 200 : response.status);

  } catch (error) {
    return json({
      ok: false,
      message: error.message || "Lỗi kết nối backend."
    }, 500);
  }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}
