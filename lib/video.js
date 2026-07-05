import ffmpeg from "fluent-ffmpeg";
import ffmpegPath from "ffmpeg-static";
import ffprobeStatic from "ffprobe-static";
import fs from "fs";
import path from "path";
import os from "os";
import { randomUUID } from "crypto";

ffmpeg.setFfmpegPath(ffmpegPath);
ffmpeg.setFfprobePath(ffprobeStatic.path);

function getDuration(filePath) {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(filePath, (err, data) => {
      if (err) return reject(err);
      resolve(data.format.duration || 3);
    });
  });
}

function runFfmpeg(command) {
  return new Promise((resolve, reject) => {
    command
      .on("error", (err, stdout, stderr) => reject(new Error(`${err.message}\n${stderr || ""}`)))
      .on("end", resolve)
      .run();
  });
}

// Builds one Ken-Burns style clip (image + narration audio) for a scene.
async function buildSceneClip({ imagePath, audioPath, outPath }) {
  const duration = await getDuration(audioPath);
  const fps = 24;
  const totalFrames = Math.max(1, Math.round(duration * fps));

  const zoompan = `scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,zoompan=z='min(zoom+0.0012,1.35)':d=${totalFrames}:s=1080x1920:fps=${fps},format=yuv420p`;

  const command = ffmpeg()
    .input(imagePath)
    .inputOptions(["-loop 1"])
    .input(audioPath)
    .videoFilters(zoompan)
    .outputOptions([
      "-c:v libx264",
      "-preset veryfast",
      "-profile:v main",
      "-c:a aac",
      "-b:a 128k",
      "-pix_fmt yuv420p",
      "-shortest",
      `-t ${duration.toFixed(2)}`
    ])
    .output(outPath);

  await runFfmpeg(command);
}

function concatClips({ clipPaths, listPath, outPath }) {
  const listContent = clipPaths.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join("\n");
  fs.writeFileSync(listPath, listContent);

  const command = ffmpeg()
    .input(listPath)
    .inputOptions(["-f concat", "-safe 0"])
    .outputOptions(["-c copy"])
    .output(outPath);

  return runFfmpeg(command);
}

// scenes: [{ imageBase64, audioBase64 }]
// returns: Buffer of final mp4
export async function assembleReel(scenes) {
  const workDir = path.join(os.tmpdir(), `reel-${randomUUID()}`);
  fs.mkdirSync(workDir, { recursive: true });

  try {
    const clipPaths = [];

    for (let i = 0; i < scenes.length; i++) {
      const scene = scenes[i];
      const imagePath = path.join(workDir, `scene_${i}.jpg`);
      const audioPath = path.join(workDir, `scene_${i}.mp3`);
      const clipPath = path.join(workDir, `clip_${i}.mp4`);

      fs.writeFileSync(imagePath, Buffer.from(scene.imageBase64, "base64"));
      fs.writeFileSync(audioPath, Buffer.from(scene.audioBase64, "base64"));

      await buildSceneClip({ imagePath, audioPath, outPath: clipPath });
      clipPaths.push(clipPath);
    }

    const listPath = path.join(workDir, "list.txt");
    const finalPath = path.join(workDir, "final.mp4");
    await concatClips({ clipPaths, listPath, outPath: finalPath });

    return fs.readFileSync(finalPath);
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}
