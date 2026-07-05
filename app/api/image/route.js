export const runtime = "nodejs";

export async function POST(req) {
  try {
    const { prompt } = await req.json();
    if (!prompt || !prompt.trim()) {
      return Response.json({ error: "Prompt is required" }, { status: 400 });
    }

    const seed = Math.floor(Math.random() * 1_000_000);
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(
      prompt
    )}?width=1080&height=1920&seed=${seed}&nologo=true`;

    const imgRes = await fetch(url);
    if (!imgRes.ok) {
      return Response.json({ error: "Image generation failed" }, { status: 502 });
    }

    const arrayBuffer = await imgRes.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString("base64");

    return Response.json({ imageBase64: base64 });
  } catch (err) {
    console.error(err);
    return Response.json({ error: err.message || "Image generation failed" }, { status: 500 });
  }
}
