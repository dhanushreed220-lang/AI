import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

export const runtime = "nodejs";

export async function POST(req) {
  try {
    const { text, voice } = await req.json();
    if (!text || !text.trim()) {
      return Response.json({ error: "Text is required" }, { status: 400 });
    }

    const tts = new MsEdgeTTS();
    await tts.setMetadata(
      voice || "en-US-AriaNeural",
      OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
    );

    const { audioStream } = tts.toStream(text);

    const chunks = [];
    for await (const chunk of audioStream) {
      chunks.push(chunk);
    }
    const buffer = Buffer.concat(chunks);

    return Response.json({ audioBase64: buffer.toString("base64") });
  } catch (err) {
    console.error(err);
    return Response.json({ error: err.message || "Voice generation failed" }, { status: 500 });
  }
}
