"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// Zpětná vazba v prohlížeči: tlačítko na každé stránce, krátké otázky ve správnou chvíli a poptávka po trase.
// Odesílá na /api/feedback; účet, roli a verzi appky doplní server. Token k GitHubu je jen na serveru.

type Kind = "bug" | "idea" | "impression" | "answer" | "route_request";
type Route = { fromCity: string; fromRadius?: number; toCity: string; toRadius?: number; date?: string; trailerType?: string };

// --- Poslední chyba z konzole (přiloží se k hlášení) ---
let lastError = "";
if (typeof window !== "undefined" && !(window as { __fbHooked?: boolean }).__fbHooked) {
  (window as { __fbHooked?: boolean }).__fbHooked = true;
  const remember = (e: unknown) => {
    lastError = (e instanceof Error ? `${e.message}\n${e.stack ?? ""}` : String(e)).slice(0, 2000);
  };
  window.addEventListener("error", (e) => remember(e.error ?? e.message));
  window.addEventListener("unhandledrejection", (e) => remember(e.reason));
  const original = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    remember(args.map((a) => (a instanceof Error ? `${a.message}\n${a.stack ?? ""}` : String(a))).join(" "));
    original(...args);
  };
}

async function sendFeedback(data: { kind: Kind; message: string; question?: string; thumbsUp?: boolean; who?: string; route?: Route }) {
  const res = await fetch("/api/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...data,
      pageUrl: window.location.href,
      userAgent: navigator.userAgent,
      viewport: `${window.innerWidth}×${window.innerHeight}`,
      lastError,
    }),
  });
  if (!res.ok) throw new Error(res.status === 429 ? ((await res.json().catch(() => null)) as { error?: string } | null)?.error : "Odeslání se nepovedlo, zkuste to prosím znovu.");
}

const WHO_KEY = "feedback-who";

/** Tlačítko „Zpětná vazba“ na každé stránce (i pro nepřihlášené) + uložení ?od=jmeno do cookie. */
export function FeedbackWidget() {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<Kind>("bug");
  const [message, setMessage] = useState("");
  const [who, setWho] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    const od = new URLSearchParams(window.location.search).get("od");
    if (od) document.cookie = `od=${encodeURIComponent(od)}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  }, []);

  function openPanel() {
    if (!who) setWho(localStorage.getItem(WHO_KEY) ?? "");
    setOpen(true);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) return;
    setState("sending");
    try {
      localStorage.setItem(WHO_KEY, who);
      await sendFeedback({ kind, message, who });
      setMessage("");
      setState("sent");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Odeslání se nepovedlo, zkuste to prosím znovu.");
      setState("error");
    }
  }

  return (
    <div className="fixed right-3 bottom-3 z-50 print:hidden">
      {open && state === "sent" ? (
        // po odeslání zmizí formulář, zůstane jen malé potvrzení; další otevření ukáže prázdný formulář
        <div role="status" className="card w-64 text-center shadow-lg">
          <p className="mb-3 text-sm font-medium text-green-700">Díky, dorazilo to.</p>
          <button type="button" onClick={() => (setOpen(false), setState("idle"))} className="btn-primary px-6">
            OK
          </button>
        </div>
      ) : open ? (
        <form onSubmit={submit} className="card w-80 shadow-lg">
          <div className="mb-2 flex items-center justify-between">
            <b className="text-sm">Zpětná vazba</b>
            <button type="button" onClick={() => (setOpen(false), setState("idle"))} className="text-slate-500" aria-label="Zavřít">
              ✕
            </button>
          </div>
          <div className="mb-2 flex gap-1">
            {(
              [
                ["bug", "Chyba"],
                ["idea", "Nápad"],
                ["impression", "Dojem"],
              ] as const
            ).map(([k, l]) => (
              <button key={k} type="button" onClick={() => setKind(k)} className={kind === k ? "btn-primary" : "btn"}>
                {l}
              </button>
            ))}
          </div>
          <DictationTextarea value={message} onChange={setMessage} placeholder="Co nefunguje, co chybí, co vás napadlo…" />
          <input value={who} onChange={(e) => setWho(e.target.value)} placeholder="Kdo jste? (nepovinné)" className="input mt-2" />
          <p className="mt-1 text-xs text-slate-500">Přiloží se adresa stránky, prohlížeč a váš účet s rolí.</p>
          <button disabled={state === "sending" || !message.trim()} className="btn-primary mt-2 w-full">
            {state === "sending" ? "Odesílám…" : "Odeslat"}
          </button>
          {state === "error" && <p className="mt-1 text-xs text-red-700">{error}</p>}
        </form>
      ) : (
        <button onClick={openPanel} className="btn-primary shadow-lg">
          💬 Zpětná vazba
        </button>
      )}
    </div>
  );
}

type RecognitionCtor = new () => Recognition;
const recognitionCtor = () => {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

type Recognition = { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> & { length: number }; resultIndex: number }) => void; onend: () => void };

/** Textové pole s tlačítkem pro diktování (Web Speech API, kde ho prohlížeč umí). */
function DictationTextarea({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  // Panel se vykreslí až po kliknutí, takže zjišťovat podporu přímo při renderu je bezpečné (žádný SSR rozdíl).
  const supported = Boolean(recognitionCtor());
  const [listening, setListening] = useState(false);
  const rec = useRef<Recognition | null>(null);
  const valueRef = useRef(value);
  useEffect(() => {
    valueRef.current = value;
  });

  function toggle() {
    if (listening) return rec.current?.stop();
    const Ctor = recognitionCtor();
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = "cs-CZ";
    r.interimResults = false;
    r.continuous = true;
    r.onresult = (e) => {
      let text = "";
      for (let i = e.resultIndex; i < e.results.length; i++) text += e.results[i][0].transcript;
      const current = valueRef.current;
      onChange((current ? current.trimEnd() + " " : "") + text.trim());
    };
    r.onend = () => setListening(false);
    rec.current = r;
    r.start();
    setListening(true);
  }

  return (
    <div className="relative">
      <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={4} placeholder={placeholder} className="input pr-9" />
      {supported && (
        <button
          type="button"
          onClick={toggle}
          title={listening ? "Zastavit diktování" : "Diktovat"}
          className={`absolute top-1 right-1 rounded px-1 ${listening ? "animate-pulse bg-red-100" : "hover:bg-slate-100"}`}
        >
          🎤
        </button>
      )}
    </div>
  );
}

const shownNow = new Set<string>();
const noopSubscribe = () => () => {};

/** Jedna otázka ve správnou chvíli: palec nahoru / dolů a nepovinná věta. Nejvýš jednou za návštěvu, jde zavřít. */
export function FeedbackQuestion({ id, question }: { id: string; question: string }) {
  const key = `feedback-q-${id}`;
  // Viditelná, pokud ji tahle návštěva (sessionStorage) ještě neviděla, nebo ji ukázalo právě toto načtení stránky.
  const unseen = useSyncExternalStore(
    noopSubscribe,
    () => shownNow.has(key) || !sessionStorage.getItem(key),
    () => false,
  );
  const [closed, setClosed] = useState(false);
  const visible = unseen && !closed;
  const [thumbs, setThumbs] = useState<boolean | null>(null);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, "1");
      shownNow.add(key);
    }
  }, [key]);

  if (!visible) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (thumbs == null && !message.trim()) return;
    await sendFeedback({ kind: "answer", question, thumbsUp: thumbs ?? undefined, message }).catch(() => null);
    setSent(true);
  }

  return (
    <form onSubmit={submit} className="card mb-4 flex flex-wrap items-center gap-2 border-blue-200 bg-blue-50 text-sm">
      {sent ? (
        <span className="text-green-800">Díky za odpověď!</span>
      ) : (
        <>
          <b>{question}</b>
          <button type="button" onClick={() => setThumbs(true)} className={thumbs === true ? "btn-primary" : "btn"} aria-label="Palec nahoru">
            👍
          </button>
          <button type="button" onClick={() => setThumbs(false)} className={thumbs === false ? "btn-primary" : "btn"} aria-label="Palec dolů">
            👎
          </button>
          <input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Jedna věta (nepovinné)" className="input w-auto min-w-60 flex-1" />
          <button className="btn-primary" disabled={thumbs == null && !message.trim()}>
            Odeslat
          </button>
        </>
      )}
      <button type="button" onClick={() => setClosed(true)} className="ml-auto text-slate-500" aria-label="Zavřít">
        ✕
      </button>
    </form>
  );
}

/** Prázdný výsledek hledání → „Jakou trasu a termín hledáte?“ a uložení jako poptávka po trase. */
export function RouteRequestForm({ route }: { route: Route }) {
  const router = useRouter();
  const [r, setR] = useState(route);
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");
  const set = (k: keyof Route) => (e: React.ChangeEvent<HTMLInputElement>) => setR({ ...r, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    try {
      await sendFeedback({ kind: "route_request", question: "Jakou trasu a termín hledáte?", message: note, route: r });
      setState("sent");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Odeslání se nepovedlo, zkuste to prosím znovu.");
      setState("error");
    }
  }

  if (state === "sent")
    return (
      <p className="card mb-3 border-green-300 bg-green-50 text-sm text-green-900">
        Poptávka po trase {r.fromCity || "?"} → {r.toCity || "?"} je uložená. Díky, podle poptávek doplníme náklady na burzu.
      </p>
    );

  return (
    <form onSubmit={submit} className="card mb-3 border-blue-200 bg-blue-50">
      <h2 className="mb-1 font-semibold">Nic jsme nenašli. Jakou trasu a termín hledáte?</h2>
      <p className="mb-2 text-xs text-slate-600">Uložte si hledání jako poptávku po trase – uvidíme, kde náklady chybí.</p>
      <div className="grid grid-cols-2 items-end gap-2 sm:grid-cols-6">
        <label className="label col-span-2">
          Odkud
          <input value={r.fromCity} onChange={set("fromCity")} list="cities" className="input" />
        </label>
        <label className="label col-span-2">
          Kam
          <input value={r.toCity} onChange={set("toCity")} list="cities" className="input" />
        </label>
        <label className="label col-span-2">
          Termín
          <input type="date" value={r.date ?? ""} onChange={set("date")} className="input" />
        </label>
        <label className="label col-span-full">
          Upřesnění (nepovinné)
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="např. plachta 24 t, zpět do ČR v pátek" className="input" />
        </label>
        <button disabled={state === "sending" || (!r.fromCity && !r.toCity)} className="btn-primary col-span-full justify-self-start">
          {state === "sending" ? "Ukládám…" : "Uložit poptávku po trase"}
        </button>
        {state === "error" && <p className="col-span-full text-xs text-red-700">{error}</p>}
      </div>
    </form>
  );
}
