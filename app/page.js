"use client";

import { useState } from "react";

const STEPS = [
  { key: "script", label: "Writing scenes from your story" },
  { key: "voice", label: "Recording narration" },
  { key: "image", label: "Painting each scene" },
  { key: "render", label: "Cutting the final reel" }
];

export default function Home() {
  const [story, setStory] = useState("");
  const [voice, setVoice] = useState("en-US-AriaNeural");
  const [status, setStatus] = useState("idle"); // idle | working | done | error
  const [activeStep, setActiveStep] = useState(null);
  const [error, setError] = useState("");
  const [videoUrl, setVideoUrl] = useState(null);
  const [scenes, setScenes] = useState([]);

  async function handleGenerate() {
    if (!story.trim()) return;
    setStatus("working");
    setError("");
    setVideoUrl(null);
    setScenes([]);

    try {
      // 1. Story -> scenes + narration lines
      setActiveStep("script");
      const scriptRes = await fetch("/api/script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ story })
      });
      if (!scriptRes.ok) throw new Error((await scriptRes.json()).error || "Script generation failed");
      const { scenes: scriptScenes } = await scriptRes.json();

      // 2. Each scene -> voice (mp3 base64) + image (url)
      setActiveStep("voice");
      const withVoice = await Promise.all(
        scriptScenes.map(async (scene) => {
          const r = await fetch("/api/voice", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: scene.narration, voice })
          });
          if (!r.ok) throw new Error("Voice generation failed");
          const { audioBase64 } = await r.json();
          return { ...scene, audioBase64 };
        })
      );

      setActiveStep("image");
      const withImages = await Promise.all(
        withVoice.map(async (scene) => {
          const r = await fetch("/api/image", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ prompt: scene.imagePrompt })
          });
          if (!r.ok) throw new Error("Image generation failed");
          const { imageBase64 } = await r.json();
          return { ...scene, imageBase64 };
        })
      );

      setScenes(withImages);

      // 3. Assemble final video server-side
      setActiveStep("render");
      const renderRes = await fetch("/api/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenes: withImages.map((s) => ({
            imageBase64: s.imageBase64,
            audioBase64: s.audioBase64,
            caption: s.narration
          }))
        })
      });
      if (!renderRes.ok) throw new Error((await renderRes.json()).error || "Render failed");
      const videoBlob = await renderRes.blob();
      setVideoUrl(URL.createObjectURL(videoBlob));
      setStatus("done");
      setActiveStep(null);
    } catch (e) {
      console.error(e);
      setError(e.message || "Something went wrong");
      setStatus("error");
      setActiveStep(null);
    }
  }

  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: "48px 24px 96px" }}>
      <header style={{ marginBottom: 40 }}>
        <div style={{ fontSize: 13, letterSpacing: "0.14em", color: "#E8825A", fontWeight: 600, textTransform: "uppercase" }}>
          Reelforge
        </div>
        <h1 style={{ fontSize: 34, lineHeight: 1.15, margin: "8px 0 12px", fontWeight: 700 }}>
          Turn a story into a narrated reel.
        </h1>
        <p style={{ color: "#9A9690", fontSize: 15, lineHeight: 1.5, margin: 0 }}>
          Write or paste a short story. Reelforge splits it into scenes, voices each line,
          paints a matching image, and cuts it all into a vertical video ready for Instagram.
        </p>
      </header>

      <textarea
        value={story}
        onChange={(e) => setStory(e.target.value)}
        placeholder="A lonely lighthouse keeper finds a message in a bottle that changes everything..."
        rows={7}
        disabled={status === "working"}
        style={{
          width: "100%",
          background: "#15181D",
          border: "1px solid #2A2E35",
          borderRadius: 10,
          padding: 16,
          color: "#F2F0EA",
          fontSize: 15,
          lineHeight: 1.5,
          resize: "vertical",
          boxSizing: "border-box"
        }}
      />

      <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 14 }}>
        <label style={{ fontSize: 13, color: "#9A9690" }}>Narrator voice</label>
        <select
          value={voice}
          onChange={(e) => setVoice(e.target.value)}
          disabled={status === "working"}
          style={{ background: "#15181D", color: "#F2F0EA", border: "1px solid #2A2E35", borderRadius: 6, padding: "6px 10px" }}
        >
          <option value="en-US-AriaNeural">Aria (US, warm)</option>
          <option value="en-US-GuyNeural">Guy (US, calm)</option>
          <option value="en-GB-SoniaNeural">Sonia (UK)</option>
          <option value="en-IN-NeerjaNeural">Neerja (India)</option>
        </select>
      </div>

      <button
        onClick={handleGenerate}
        disabled={status === "working" || !story.trim()}
        style={{
          marginTop: 20,
          width: "100%",
          padding: "14px 0",
          borderRadius: 10,
          border: "none",
          background: status === "working" ? "#3A3D42" : "#E8825A",
          color: "#0B0D10",
          fontWeight: 700,
          fontSize: 15,
          cursor: status === "working" ? "default" : "pointer"
        }}
      >
        {status === "working" ? "Making your reel…" : "Make the reel"}
      </button>

      {status === "working" && (
        <ol style={{ listStyle: "none", padding: 0, marginTop: 28 }}>
          {STEPS.map((s, i) => {
            const currentIndex = STEPS.findIndex((x) => x.key === activeStep);
            const state = i < currentIndex ? "done" : i === currentIndex ? "active" : "pending";
            return (
              <li key={s.key} style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 0", fontSize: 14 }}>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: state === "pending" ? "#3A3D42" : "#E8825A",
                    opacity: state === "active" ? 1 : state === "done" ? 0.6 : 0.3
                  }}
                />
                <span style={{ color: state === "pending" ? "#6B6862" : "#F2F0EA" }}>{s.label}</span>
              </li>
            );
          })}
        </ol>
      )}

      {error && (
        <p style={{ marginTop: 20, color: "#E85A5A", fontSize: 14 }}>
          {error}
        </p>
      )}

      {scenes.length > 0 && (
        <div style={{ marginTop: 32 }}>
          <div style={{ fontSize: 13, color: "#9A9690", marginBottom: 10 }}>Scenes</div>
          <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 8 }}>
            {scenes.map((s, i) => (
              <img
                key={i}
                src={`data:image/jpeg;base64,${s.imageBase64}`}
                alt={s.narration}
                style={{ width: 90, height: 160, objectFit: "cover", borderRadius: 8, flexShrink: 0 }}
              />
            ))}
          </div>
        </div>
      )}

      {videoUrl && (
        <div style={{ marginTop: 32 }}>
          <div style={{ fontSize: 13, color: "#9A9690", marginBottom: 10 }}>Your reel</div>
          <video src={videoUrl} controls style={{ width: "100%", maxWidth: 320, borderRadius: 12, display: "block" }} />
          <a
            href={videoUrl}
            download="reel.mp4"
            style={{
              display: "inline-block",
              marginTop: 14,
              padding: "10px 18px",
              borderRadius: 8,
              background: "#1B1E24",
              border: "1px solid #2A2E35",
              color: "#F2F0EA",
              textDecoration: "none",
              fontSize: 14
            }}
          >
            Download MP4
          </a>
        </div>
      )}
    </main>
  );
}
