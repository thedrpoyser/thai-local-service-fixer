export function deviceCanSpeak(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function speakThai(
  text: string,
  handlers?: { onend?: () => void; onerror?: () => void },
): void {
  if (!deviceCanSpeak()) {
    handlers?.onerror?.();
    return;
  }

  const synth = window.speechSynthesis;
  let started = false;

  const run = () => {
    if (started) return;
    started = true;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "th-TH";
    utterance.rate = 0.88;
    const voice = synth.getVoices().find((item) => item.lang.toLowerCase().startsWith("th"));
    if (voice) utterance.voice = voice;
    utterance.onend = () => handlers?.onend?.();
    utterance.onerror = () => handlers?.onerror?.();
    synth.cancel();
    synth.speak(utterance);
  };

  if (synth.getVoices().length > 0) {
    run();
    return;
  }

  synth.addEventListener("voiceschanged", run, { once: true });
  window.setTimeout(run, 400);
}

export function stopSpeaking(): void {
  if (deviceCanSpeak()) window.speechSynthesis.cancel();
}

export function synthesizeDemoWav(text: string): Blob {
  const sampleRate = 22050;
  const seconds = Math.min(7, Math.max(1.8, text.length * 0.035));
  const length = Math.floor(sampleRate * seconds);
  const samples = new Float32Array(length);
  const scale = [196, 247, 294, 330, 392, 440];
  const notes = Math.max(6, Math.round(text.length / 12));

  for (let note = 0; note < notes; note += 1) {
    const start = Math.floor((note / notes) * length * 0.92);
    const duration = Math.floor((length / notes) * 0.62);
    const freq = scale[note % scale.length];
    for (let index = 0; index < duration && start + index < length; index += 1) {
      const envelope = Math.sin((Math.PI * index) / duration) ** 1.4;
      const time = index / sampleRate;
      samples[start + index] +=
        (Math.sin(2 * Math.PI * freq * time) * 0.62 + Math.sin(2 * Math.PI * freq * 2 * time) * 0.08) *
        envelope *
        0.22;
    }
  }

  return floatToWav(samples, sampleRate);
}

export async function shareVoiceNote(options: {
  blob: Blob;
  mimeType: string;
  text: string;
}): Promise<"shared" | "downloaded"> {
  const extension = options.mimeType.includes("mpeg") ? "mp3" : "wav";
  const file = new File([options.blob], `chiang-mai-voice-note.${extension}`, {
    type: options.mimeType || "audio/wav",
  });
  const payload = { files: [file], text: options.text, title: "Thai voice note" };
  const canShareFiles =
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare(payload);
  if (canShareFiles) {
    try {
      await navigator.share(payload);
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "shared";
    }
  }
  downloadBlob(file, file.name);
  return "downloaded";
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return new Blob([bytes], { type: mimeType });
}

function floatToWav(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  writeAscii(view, 0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeAscii(view, 8, "WAVE");
  writeAscii(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(view, 36, "data");
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let index = 0; index < samples.length; index += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[index] ?? 0));
    view.setInt16(offset, clamped * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: "audio/wav" });
}

function writeAscii(view: DataView, offset: number, value: string): void {
  for (let index = 0; index < value.length; index += 1) {
    view.setUint8(offset + index, value.charCodeAt(index));
  }
}
