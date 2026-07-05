import { assembleReel } from "../../../lib/video";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req) {
  try {
    const { scenes } = await req.json();
    if (!Array.isArray(scenes) || scenes.length === 0) {
      return Response.json({ error: "At least one scene is required" }, { status: 400 });
    }
    if (scenes.length > 6) {
      return Response.json({ error: "Too many scenes — keep it to 6 or fewer to stay inside the render time limit" }, { status: 400 });
    }

    const videoBuffer = await assembleReel(scenes);

    return new Response(videoBuffer, {
      status: 200,
      headers: {
        "Content-Type": "video/mp4",
        "Content-Length": String(videoBuffer.length)
      }
    });
  } catch (err) {
    console.error(err);
    return Response.json({ error: err.message || "Render failed" }, { status: 500 });
  }
}
