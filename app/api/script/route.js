export const runtime = "nodejs";

export async function POST(req) {
  try {
    const { story } = await req.json();
    if (!story || !story.trim()) {
      return Response.json({ error: "Story text is required" }, { status: 400 });
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return Response.json({ error: "GROQ_API_KEY is not configured" }, { status: 500 });
    }

    const systemPrompt = `You turn a short story into a storyboard for a 20-30 second vertical video reel.
Break it into 4 to 6 scenes. For each scene, write:
- "narration": one or two short spoken sentences (max ~18 words) continuing the story, written to be read aloud
- "imagePrompt": a vivid, concrete visual description of that scene for an image generator (style, subject, setting, mood), no text/words in the image

Respond ONLY with strict JSON, no markdown, no commentary, in this exact shape:
{"scenes":[{"narration":"...","imagePrompt":"..."}]}`;

    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        temperature: 0.8,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: story }
        ]
      })
    });

    if (!groqRes.ok) {
      const t = await groqRes.text();
      return Response.json({ error: `Groq API error: ${t}` }, { status: 502 });
    }

    const data = await groqRes.json();
    let raw = data.choices?.[0]?.message?.content || "{}";
    raw = raw.trim().replace(/^```json/i, "").replace(/^```/, "").replace(/```$/, "").trim();

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return Response.json({ error: "Model did not return valid JSON" }, { status: 502 });
    }

    const scenes = (parsed.scenes || []).slice(0, 6);
    if (!scenes.length) {
      return Response.json({ error: "No scenes generated" }, { status: 502 });
    }

    return Response.json({ scenes });
  } catch (err) {
    console.error(err);
    return Response.json({ error: err.message || "Unexpected error" }, { status: 500 });
  }
}
