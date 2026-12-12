"use client";

import { useEffect, useRef, useState } from "react";
import { AddressCard, addressFromProvider } from "@/components/AddressCard";
import { RequestsProvider, useTracker } from "@/components/RequestsProvider";
import { TrackerPanel } from "@/components/TrackerPanel";
import { formatThaiAddress, lineUrl, whatsAppUrl } from "@/lib/address";
import { httpsUrl } from "@/lib/https";
import { PRESETS, providersFor, rulesFor, searchQueryFor } from "@/lib/catalog";
import { scriptFor } from "@/lib/messages";
import { followUpFor, shopReplyFrom, SHOP_REPLY } from "@/lib/thread";
import { base64ToBlob, downloadBlob, shareVoiceNote, speakThai, stopSpeaking, synthesizeDemoWav } from "@/lib/speech";
import type { CategoryId, ChatMessage, Politeness, Provider, Script, SearchResponse, ThaiAddress } from "@/lib/types";

type Step = 1 | 2 | 3;

type Services = {
  exa: boolean;
  elevenlabs: boolean;
  convex: boolean;
};

type VoiceAudio = {
  mode: "live" | "demo";
  blob: Blob;
  mimeType: string;
};

export function FixerApp() {
  return (
    <RequestsProvider>
      <Desk />
    </RequestsProvider>
  );
}

function Desk() {
  const tracker = useTracker();
  const [services, setServices] = useState<Services>({ exa: false, elevenlabs: false, convex: false });
  const [step, setStep] = useState<Step>(1);
  const [politeness, setPoliteness] = useState<Politeness>("khrap");
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [customText, setCustomText] = useState("");
  const [customError, setCustomError] = useState("");
  const [searching, setSearching] = useState(false);
  const [result, setResult] = useState<SearchResponse | null>(null);
  const [provider, setProvider] = useState<Provider | null>(null);
  const [requestId, setRequestId] = useState<string | null>(null);
  const [script, setScript] = useState<Script | null>(null);
  const [audio, setAudio] = useState<VoiceAudio | null>(null);
  const [playing, setPlaying] = useState(false);
  const [copied, setCopied] = useState("");
  const [address, setAddress] = useState<ThaiAddress | null>(null);
  const [thread, setThread] = useState<ChatMessage[]>([]);
  const [replyDraft, setReplyDraft] = useState("");
  const [followUp, setFollowUp] = useState<Script | null>(null);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<BrowserSpeech | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrl = useRef<string | null>(null);
  const updateRef = useRef(tracker.updateRequest);
  updateRef.current = tracker.updateRequest;

  useEffect(() => {
    return () => {
      stopSpeaking();
      if (audioUrl.current) URL.revokeObjectURL(audioUrl.current);
    };
  }, []);

  useEffect(() => {
    if (step !== 3 || !category || !provider) return;
    const nextScript = scriptFor(category, politeness, customText);
    const demo = synthesizeDemoWav(nextScript.thai);
    setScript(nextScript);
    setAudio({ mode: "demo", blob: demo, mimeType: "audio/wav" });

    let cancelled = false;
    void fetch("/api/voice-note", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: nextScript.thai, politeness }),
    })
      .then(async (response) => {
        if (!response.ok) return null;
        return (await response.json()) as {
          mode?: string;
          audioBase64?: string | null;
          mimeType?: string | null;
          signInForLive?: boolean;
        };
      })
      .then((payload) => {
        if (cancelled || !payload) return;
        if (payload.mode !== "live" || !payload.audioBase64) {
          if ("signInForLive" in payload && payload.signInForLive) {
            setServices((current) => ({ ...current, elevenlabs: false }));
          }
          return;
        }
        setAudio({
          mode: "live",
          blob: base64ToBlob(payload.audioBase64, payload.mimeType || "audio/mpeg"),
          mimeType: payload.mimeType || "audio/mpeg",
        });
        setServices((current) => ({ ...current, elevenlabs: true }));
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      stopSpeaking();
    };
  }, [step, category, politeness, customText, provider, requestId]);

  async function startErrand(nextCategory: CategoryId, title: string, detail: string) {
    setCategory(nextCategory);
    setProvider(null);
    setScript(null);
    setAudio(null);
    setResult(null);
    setSearching(true);
    setStep(2);
    setCustomError("");
    const id = await tracker.createRequest({ category: nextCategory, title });
    setRequestId(id);
    const query = searchQueryFor(nextCategory, detail);
    try {
      const response = await fetch("/api/search-providers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ category: nextCategory, query }),
      });
      if (!response.ok) throw new Error("search failed");
      const payload = (await response.json()) as SearchResponse;
      setResult(payload);
      if (payload.mode === "live") setServices((current) => ({ ...current, exa: true }));
    } catch {
      setResult({
        mode: "demo",
        fallback: true,
        providers: providersFor(nextCategory),
        rules: rulesFor(nextCategory),
        highlights: [],
      });
    } finally {
      setSearching(false);
    }
  }

  function chooseProvider(next: Provider) {
    setProvider(next);
    setAddress(addressFromProvider(next.address, next.addressMode));
    setStep(3);
    if (requestId) {
      void tracker.updateRequest({
        id: requestId,
        status: "Provider Matched",
        provider: next.name,
      });
    }
  }

  function reset() {
    stopSpeaking();
    setStep(1);
    setCategory(null);
    setProvider(null);
    setResult(null);
    setScript(null);
    setAudio(null);
    setRequestId(null);
    setAddress(null);
    setThread([]);
    setReplyDraft("");
    setFollowUp(null);
    setPlaying(false);
  }

  function remember(nextThread: ChatMessage[], status: "Outreach Sent" | "Provider Replied" | "Confirmed", message?: string) {
    setThread(nextThread);
    if (!requestId || !provider) return;
    void tracker.updateRequest({
      id: requestId,
      status,
      provider: provider.name,
      thaiMessage: message,
      thread: nextThread,
    });
  }

  function sendOutreach() {
    if (!script || thread.some((message) => message.role === "assistant" && message.thai === script.thai)) return;
    remember(
      [
        ...thread,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          thai: script.thai,
          english: script.english,
          phonetic: script.phonetic,
          at: Date.now(),
        },
      ],
      "Outreach Sent",
      script.thai,
    );
  }

  function logReply(raw: string) {
    const reply = shopReplyFrom(raw);
    if (!reply.thai) return;
    const nextThread = [
      ...thread,
      {
        id: crypto.randomUUID(),
        role: "provider" as const,
        thai: reply.thai,
        english: reply.english,
        phonetic: reply.phonetic,
        at: Date.now(),
      },
    ];
    setReplyDraft("");
    setFollowUp(followUpFor(politeness, reply.thai));
    remember(nextThread, "Provider Replied", script?.thai);
  }

  function sendFollowUp() {
    if (!followUp) return;
    remember(
      [
        ...thread,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          thai: followUp.thai,
          english: followUp.english,
          phonetic: followUp.phonetic,
          at: Date.now(),
        },
      ],
      "Confirmed",
      followUp.thai,
    );
    setFollowUp(null);
  }

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const area = document.createElement("textarea");
      area.value = value;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopied(label);
    window.setTimeout(() => setCopied(""), 1600);
  }

  function play() {
    if (!script || !audio) return;
    setPlaying(true);
    if (audio.mode === "live") {
      const url = URL.createObjectURL(audio.blob);
      if (audioUrl.current) URL.revokeObjectURL(audioUrl.current);
      audioUrl.current = url;
      const element = audioRef.current;
      if (!element) {
        setPlaying(false);
        return;
      }
      element.src = url;
      void element.play().catch(() => setPlaying(false));
      return;
    }
    speakThai(script.thai, {
      onend: () => setPlaying(false),
      onerror: () => {
        const element = audioRef.current;
        if (!element) {
          setPlaying(false);
          return;
        }
        const url = URL.createObjectURL(audio.blob);
        if (audioUrl.current) URL.revokeObjectURL(audioUrl.current);
        audioUrl.current = url;
        element.src = url;
        void element.play().catch(() => setPlaying(false));
      },
    });
  }

  function download() {
    if (!audio) return;
    const extension = audio.mimeType === "audio/mpeg" ? "mp3" : "wav";
    downloadBlob(audio.blob, `chiang-mai-voice-note.${extension}`);
  }

  function toggleListen() {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const Recognition = speechRecognition();
    if (!Recognition) {
      void recordErrand();
      return;
    }
    const recognition = new Recognition();
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      const said = Array.from(event.results)
        .map((result) => result[0]?.transcript ?? "")
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      if (said) setCustomText(said.slice(0, 300));
    };
    recognition.onerror = () => {
      setListening(false);
      void recordErrand();
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setListening(true);
    setCustomError("");
    recognition.start();
  }

  async function recordErrand() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCustomError("This browser cannot hear the microphone. Type the errand instead.");
      return;
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    setListening(true);
    setCustomError("");
    recorder.start();
    window.setTimeout(() => {
      if (recorder.state !== "inactive") recorder.stop();
    }, 8000);
    recorder.onstop = () => {
      stream.getTracks().forEach((track) => track.stop());
      setListening(false);
      const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
      const body = new FormData();
      body.set("audio", blob, "errand.webm");
      void fetch("/api/transcribe", { method: "POST", body })
        .then(async (response) => (response.ok ? response.json() : null))
        .then((payload: { text?: string } | null) => {
          const text = payload?.text?.trim();
          if (text) setCustomText(text.slice(0, 300));
          else setCustomError("Could not hear that. Try Speak again, or type the errand.");
        })
        .catch(() => setCustomError("Could not hear that. Try Speak again, or type the errand."));
    };
  }

  async function sendWithVoice(app: "whatsapp" | "line", text: string) {
    sendOutreach();
    const voice = audio ?? { blob: synthesizeDemoWav(text), mimeType: "audio/wav" };
    const result = await shareVoiceNote({ blob: voice.blob, mimeType: voice.mimeType, text });
    if (result === "downloaded") {
      window.open(app === "whatsapp" ? whatsAppUrl(text) : lineUrl(text), "_blank", "noopener,noreferrer");
    }
  }

  const title =
    category === "custom"
      ? customText.trim() || "Custom errand"
      : (PRESETS.find((preset) => preset.id === category)?.title ?? "Errand");

  return (
    <>
      <header className="topbar">
        <div className="brand">
          <span className="mark" aria-hidden="true">
            ก
          </span>
          <span className="brand-copy">
            <strong>Fixer</strong>
            <span>Thai Local Service · Chiang Mai</span>
          </span>
        </div>
        <div className="pills" aria-label="Service mode">
          <ServicePill name="Exa" live={services.exa} />
          <ServicePill name="Voice" live={services.elevenlabs} />
          <ServicePill name="Tracker" live={services.convex || tracker.mode === "convex"} />
        </div>
      </header>
      <div className="shell">
        <main className="stage">
          <ol className="steps">
            <StepButton index={1} current={step} enabled onClick={() => setStep(1)} label="Describe" />
            <StepButton index={2} current={step} enabled={result !== null || searching} onClick={() => setStep(2)} label="Matches" />
            <StepButton index={3} current={step} enabled={provider !== null} onClick={() => setStep(3)} label="Voice note" />
          </ol>

          {step === 1 ? (
            <section>
              <p className="kicker">Live call-up</p>
              <h1 className="display">Describe the errand.</h1>
              <p className="lead">
                Type or speak what you need in Chiang Mai. Exa looks it up live, then you get a polite Thai voice note to send.
              </p>
              <PasscodeUnlock />
              <PolitenessControl value={politeness} onChange={setPoliteness} />
              <form
                className="custom"
                onSubmit={(event) => {
                  event.preventDefault();
                  const detail = customText.trim();
                  if (detail.length < 4) {
                    setCustomError("Add a few words so the search knows what to look up.");
                    return;
                  }
                  void startErrand("custom", detail.slice(0, 80), detail);
                }}
              >
                <div className="errand-label">
                  <label htmlFor="errand">Your errand</label>
                  <button type="button" className={listening ? "mic on" : "mic"} onClick={() => void toggleListen()}>
                  {listening ? "Listening…" : "Speak"}
                </button>
              </div>
              <p className="quiet">Speaking and the Thai voice note are processed by the voice service when that key is connected.</p>
                <textarea
                  id="errand"
                  value={customText}
                  maxLength={300}
                  placeholder="Where can I find a scooter to leave Chiang Mai for 3 days at the best price?"
                  onChange={(event) => setCustomText(event.target.value)}
                />
                {customError ? <p className="form-error">{customError}</p> : null}
                <button className="primary" type="submit">
                  Search live
                </button>
              </form>
              <p className="kicker examples">Or start from an example</p>
              <div className="presets">
                {PRESETS.map((preset) => (
                  <button key={preset.id} type="button" className={`preset ${preset.id}`} onClick={() => void startErrand(preset.id, preset.request, preset.request)}>
                    <span>{preset.kicker}</span>
                    <strong>{preset.title}</strong>
                    <em>{preset.blurb}</em>
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          {step === 2 ? (
            <section>
              <p className="kicker">Step 2 · vetted Chiang Mai matches</p>
              <h1 className="display">{title}</h1>
              <ModeBanner result={result} searching={searching} />
              {searching ? <div className="skeleton" aria-hidden="true" /> : null}
              {result ? (
                <div className="match-layout">
                  <div className="matches">
                    {result.providers.map((item, index) => (
                      <article key={item.id} className="match">
                        {index === 0 ? <p className="ribbon">{result.mode === "live" ? "Top live result" : "Desk pick"}</p> : null}
                        <h2>{item.name}</h2>
                        {item.nameTh ? <p className="thai name-th" lang="th">{item.nameTh}</p> : null}
                        <ul className="tags">
                          {item.tags.map((tag) => (
                            <li key={tag}>{tag}</li>
                          ))}
                        </ul>
                        <dl>
                          <div>
                            <dt>Area</dt>
                            <dd>{item.area}</dd>
                          </div>
                          <div>
                            <dt>Hours</dt>
                            <dd>{item.hours}</dd>
                          </div>
                          <div>
                            <dt>Price</dt>
                            <dd>{item.price}</dd>
                          </div>
                        </dl>
                        <p>{item.why}</p>
                        <div className="row-actions">
                          {item.phone ? <a href={`tel:${item.phone.replace(/\s/g, "")}`}>{item.phone}</a> : null}
                          {httpsUrl(item.url) ? (
                            <a href={httpsUrl(item.url) ?? undefined} target="_blank" rel="noreferrer">
                              Listing
                            </a>
                          ) : null}
                          <button type="button" className="primary" onClick={() => chooseProvider(item)}>
                            Use this match
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                  <aside className="rules">
                    <h2>Current rules</h2>
                    <ol>
                      {result.rules.map((rule) => (
                        <li key={rule.title}>
                          <strong>{rule.title}</strong>
                          <span>{rule.detail}</span>
                        </li>
                      ))}
                    </ol>
                    {result.highlights.length > 0 ? (
                      <div className="highlights">
                        <h3>From the web</h3>
                        {result.highlights.map((item) => (
                          <p key={item.url || item.title}>
                            {httpsUrl(item.url) ? (
                              <a href={httpsUrl(item.url) ?? undefined} target="_blank" rel="noreferrer">
                                {item.title}
                              </a>
                            ) : (
                              item.title
                            )}
                            {item.text ? ` — ${item.text}` : ""}
                          </p>
                        ))}
                      </div>
                    ) : null}
                    <p className="quiet">Curated briefing for the demo. Confirm on the official site or by phone before you go.</p>
                  </aside>
                </div>
              ) : null}
            </section>
          ) : null}

          {step === 3 && script && provider && address ? (
            <section>
              <p className="kicker">Step 3 · polite Thai voice note</p>
              <h1 className="display">Ready to send.</h1>
              <p className="lead">
                {provider.name}
                {audio?.mode === "live" ? " · ElevenLabs, eleven_multilingual_v2" : " · Demo voice on this device"}
              </p>
              <PolitenessControl value={politeness} onChange={setPoliteness} />
              <blockquote className="thai-card">
                <p className="thai" lang="th">
                  {script.thai}
                </p>
                <p className="phonetic">{script.phonetic}</p>
                <p className="english">{script.english}</p>
              </blockquote>
              <div className={`player ${playing ? "on" : ""}`}>
                <button type="button" className="primary" onClick={play}>
                  {playing ? "Playing Thai…" : "Play Thai voice note"}
                </button>
                <span className="wave" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                <audio ref={audioRef} onEnded={() => setPlaying(false)} preload="none" />
              </div>
              <p className="quiet">
                {audio?.mode === "live"
                  ? "WhatsApp and LINE open with this voice note attached."
                  : "Enter the demo passcode for a live ElevenLabs voice note. This playback uses the free browser voice, and WhatsApp or LINE still attach that recording."}
              </p>
              <div className="actions">
                <button type="button" className="ghost" onClick={() => void copy(script.thai, "thai")}>
                  {copied === "thai" ? "Copied" : "Copy Thai message"}
                </button>
                <button type="button" className="ghost" onClick={() => void sendWithVoice("whatsapp", script.thai)}>
                  WhatsApp with voice
                </button>
                <button type="button" className="ghost" onClick={() => void sendWithVoice("line", script.thai)}>
                  LINE with voice
                </button>
                <button type="button" className="ghost" onClick={download}>
                  Download voice note
                </button>
                <button type="button" className="primary" onClick={sendOutreach}>
                  Send to shop
                </button>
              </div>
              <section className="thread">
                <p className="kicker">WhatsApp with the shop</p>
                <h2>Provider conversation</h2>
                <ol className="bubbles">
                  {thread.map((message) => (
                    <li key={message.id} className={message.role}>
                      <strong>{message.role === "assistant" ? "You" : provider.name}</strong>
                      <p className="thai" lang="th">
                        {message.thai}
                      </p>
                      {message.phonetic ? <p className="phonetic">{message.phonetic}</p> : null}
                      <p className="english">{message.english}</p>
                      {message.role === "assistant" ? (
                        <div className="row-actions">
                          <button type="button" className="ghost" onClick={() => void copy(message.thai, message.id)}>
                            {copied === message.id ? "Copied" : "Copy"}
                          </button>
                          <button type="button" className="ghost" onClick={() => void sendWithVoice("whatsapp", message.thai)}>
                            WhatsApp with voice
                          </button>
                          <button type="button" className="ghost" onClick={() => void sendWithVoice("line", message.thai)}>
                            LINE with voice
                          </button>
                        </div>
                      ) : null}
                    </li>
                  ))}
                </ol>
                <label htmlFor="shop-reply">Log / paste the shop’s Thai reply</label>
                <textarea
                  id="shop-reply"
                  value={replyDraft}
                  placeholder="Paste the shop’s Thai reply"
                  onChange={(event) => setReplyDraft(event.target.value)}
                />
                <div className="actions">
                  <button type="button" className="primary" disabled={!replyDraft.trim()} onClick={() => logReply(replyDraft)}>
                    Save shop reply
                  </button>
                  <button type="button" className="ghost" onClick={() => logReply(SHOP_REPLY.thai)}>
                    Simulate shop reply
                  </button>
                </div>
                {followUp ? (
                  <div className="follow-up">
                    <p className="kicker">Next reply</p>
                    <p className="thai" lang="th">
                      {followUp.thai}
                    </p>
                    <p className="phonetic">{followUp.phonetic}</p>
                    <p className="english">{followUp.english}</p>
                    <div className="actions">
                      <button type="button" className="ghost" onClick={() => speakThai(followUp.thai)}>
                        Play follow-up
                      </button>
                      <button type="button" className="ghost" onClick={() => void copy(followUp.thai, "follow")}>
                        {copied === "follow" ? "Copied" : "Copy Thai message"}
                      </button>
                      <button type="button" className="ghost" onClick={() => void sendWithVoice("whatsapp", followUp.thai)}>
                        WhatsApp with voice
                      </button>
                      <button type="button" className="ghost" onClick={() => void sendWithVoice("line", followUp.thai)}>
                        LINE with voice
                      </button>
                      <button type="button" className="primary" onClick={sendFollowUp}>
                        Send confirmation
                      </button>
                    </div>
                  </div>
                ) : null}
              </section>
              <AddressCard
                mode={provider.addressMode}
                draft={address}
                copied={copied === "address"}
                onChange={setAddress}
                onCopy={() => void copy(formatThaiAddress(address), "address")}
              />
              <button type="button" className="text-button" onClick={reset}>
                New errand
              </button>
            </section>
          ) : null}
        </main>
        <TrackerPanel
          requests={tracker.requests}
          activeId={requestId}
          mode={tracker.mode}
          ready={tracker.ready}
          error={tracker.error}
        />
      </div>
    </>
  );
}

function ServicePill({ name, live }: { name: string; live: boolean }) {
  return <span className={live ? "pill live" : "pill demo"}>{live ? `${name} live` : `${name} demo`}</span>;
}

function StepButton({
  index,
  current,
  enabled,
  label,
  onClick,
}: {
  index: Step;
  current: Step;
  enabled: boolean;
  label: string;
  onClick: () => void;
}) {
  const state = current === index ? "on" : current > index ? "done" : "";
  return (
    <li>
      <button type="button" className={`step ${state}`} disabled={!enabled && current !== index} onClick={onClick}>
        <span>{index}</span>
        {label}
      </button>
    </li>
  );
}

function PolitenessControl({ value, onChange }: { value: Politeness; onChange: (value: Politeness) => void }) {
  return (
    <div className="politeness">
      <span>Polite particle</span>
      <div className="segment" role="group" aria-label="Polite particle">
        <button type="button" aria-pressed={value === "khrap"} className={value === "khrap" ? "on" : ""} onClick={() => onChange("khrap")}>
          ครับ (khrap)
        </button>
        <button type="button" aria-pressed={value === "kha"} className={value === "kha" ? "on" : ""} onClick={() => onChange("kha")}>
          ค่ะ (kha)
        </button>
      </div>
    </div>
  );
}

type SpeechChunk = { readonly 0?: { transcript: string } };
type SpeechEvent = { readonly results: ArrayLike<SpeechChunk> };
type BrowserSpeech = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechEvent) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function speechRecognition(): (new () => BrowserSpeech) | null {
  if (typeof window === "undefined") return null;
  const host = window as Window & {
    SpeechRecognition?: new () => BrowserSpeech;
    webkitSpeechRecognition?: new () => BrowserSpeech;
  };
  return host.SpeechRecognition ?? host.webkitSpeechRecognition ?? null;
}

function PasscodeUnlock() {
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromLink = params.get("demo");
    if (!fromLink) return;
    params.delete("demo");
    const query = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
    void unlock(fromLink);
  }, []);

  async function unlock(value: string) {
    const response = await fetch("/api/demo-access", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: value }),
    });
    setNote(response.ok ? "Live search is unlocked on this browser." : "That passcode did not unlock live search.");
    setCode("");
  }

  return (
    <form
      className="passcode"
      onSubmit={(event) => {
        event.preventDefault();
        if (code.trim()) void unlock(code.trim());
      }}
    >
      <label htmlFor="demo-pass">Demo passcode</label>
      <input
        id="demo-pass"
        value={code}
        autoComplete="off"
        onChange={(event) => setCode(event.target.value)}
      />
      <button className="ghost" type="submit">
        Unlock
      </button>
      {note ? <p className="quiet">{note}</p> : null}
    </form>
  );
}

function ModeBanner({ result, searching }: { result: SearchResponse | null; searching: boolean }) {
  if (searching) return <p className="banner">Checking Chiang Mai matches…</p>;
  if (!result) return null;
  if (result.mode === "live") return <p className="banner live">Live · Exa. Confirm hours and prices on the listing.</p>;
  if (result.signInForLive) {
    return <p className="banner">Enter the demo passcode for live Exa. This is the free desk list.</p>;
  }
  if (result.fallback) return <p className="banner">Exa did not answer, so this is the curated Chiang Mai desk.</p>;
  return <p className="banner">Demo · curated Chiang Mai shortlist. Add an Exa key for a live search.</p>;
}
