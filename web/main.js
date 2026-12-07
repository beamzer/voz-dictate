import { Voz } from "@desert-ant-labs/voz";

const $ = (id) => document.getElementById(id);
const textEl = $("text"), statusEl = $("status"), progressEl = $("progress");
const recordBtn = $("record"), fileInput = $("file");

let voz;
let recording = null; // { stream, context, chunks }

function status(message, { error = false, progress = null } = {}) {
  statusEl.textContent = message;
  statusEl.classList.toggle("error", error);
  progressEl.hidden = progress === null;
  if (progress !== null) progressEl.value = progress;
}

function setBusy(busy) {
  recordBtn.disabled = busy;
  fileInput.disabled = busy;
}

async function load() {
  status("Downloading model (~409 MB, first time only)…", { progress: 0 });
  try {
    voz = await Voz.load({
      onProgress: (f) => f < 1
        ? status("Downloading model (~409 MB, first time only)…", { progress: f })
        : status("Preparing model…"),
    });
    status("Tap to dictate. Audio stays on this device.");
    setBusy(false);
  } catch (e) {
    console.error(e);
    status(`Could not load the model: ${e.message ?? e}`, { error: true });
  }
}

async function transcribe(input, options = {}) {
  setBusy(true);
  status("Transcribing…", { progress: 0 });
  try {
    const result = await voz.transcribe(input, {
      ...options,
      onProgress: (f) => status("Transcribing…", { progress: f }),
    });
    textEl.textContent = result.text;
    status(`${result.duration.toFixed(1)} s of audio in ${result.processingTime.toFixed(1)} s ` +
           `(${result.realtimeFactor.toFixed(1)}× realtime)`);
  } catch (e) {
    console.error(e);
    status(`Transcription failed: ${e.message ?? e}`, { error: true });
  }
  setBusy(false);
}

// Captures raw mono PCM so no audio codec is involved.
const captureWorklet = `
registerProcessor("capture", class extends AudioWorkletProcessor {
  process([input]) {
    if (input[0]) this.port.postMessage(input[0].slice());
    return true;
  }
});`;

async function startRecording() {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: true },
  });
  const context = new AudioContext();
  const url = URL.createObjectURL(new Blob([captureWorklet], { type: "text/javascript" }));
  await context.audioWorklet.addModule(url);
  URL.revokeObjectURL(url);
  const node = new AudioWorkletNode(context, "capture");
  const chunks = [];
  node.port.onmessage = (e) => chunks.push(e.data);
  context.createMediaStreamSource(stream).connect(node);
  recording = { stream, context, chunks };
  recordBtn.classList.add("on");
  recordBtn.textContent = "■";
  status("Listening… tap to stop.");
}

async function stopRecording() {
  const { stream, context, chunks } = recording;
  recording = null;
  stream.getTracks().forEach((t) => t.stop());
  const sampleRate = context.sampleRate;
  await context.close();
  recordBtn.classList.remove("on");
  recordBtn.textContent = "●";

  const samples = new Float32Array(chunks.reduce((n, c) => n + c.length, 0));
  let offset = 0;
  for (const c of chunks) { samples.set(c, offset); offset += c.length; }
  await transcribe({ samples, sampleRate });
}

recordBtn.addEventListener("click", async () => {
  try {
    if (recording) await stopRecording();
    else await startRecording();
  } catch (e) {
    console.error(e);
    status(`Microphone error: ${e.message ?? e}`, { error: true });
  }
});

fileInput.addEventListener("change", async () => {
  const file = fileInput.files[0];
  fileInput.value = "";
  if (file) await transcribe(file);
});

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch((e) => console.error("Service worker:", e));
}

load();
