import React, { useEffect, useRef, useState } from "react";

/* --------------------------------------------------------------------------
   Application to become one of the 53: a designer tells us who they are,
   where to find them, their best work (a link or a file) and how they think
   about designing robots. All of that is required; only "how did you find
   out about Zone 53" is optional. Posts multipart form data to /api/apply; the
   backend validates again and forwards it (and the file) to Telegram.
   -------------------------------------------------------------------------- */

interface Props {
  open: boolean;
  onClose: () => void;
}

export const MAX_FILE_MB = 10;
const ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp,.zip";
const EMAIL = "tymofiigusak@zone53.eu";

type Fields = {
  name: string;
  email: string;
  social: string;
  portfolio: string;
  mindset: string;
  source: string; // how they found out about Zone 53: the one optional field
};
type Errors = Partial<Record<keyof Fields, string>>;

const EMPTY: Fields = { name: "", email: "", social: "", portfolio: "", mindset: "", source: "" };

function validate(f: Fields, file: File | null): Errors {
  const e: Errors = {};
  if (f.name.trim().length < 2) e.name = "Please enter your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = "Please enter a valid email.";
  if (f.social.trim().length < 2) e.social = "Where can we find you? A handle or a link.";
  if (!f.portfolio.trim() && !file) e.portfolio = "Add a link to your best work, or attach a file.";
  else if (file && file.size > MAX_FILE_MB * 1024 * 1024) e.portfolio = `The file is too large: up to ${MAX_FILE_MB} MB.`;
  if (f.mindset.trim().length < 30) e.mindset = "Tell us a bit more: at least 30 characters.";
  return e;
}

const formatSize = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);

export function ApplyModal({ open, onClose }: Props) {
  const [f, setF] = useState<Fields>(EMPTY);
  const [file, setFile] = useState<File | null>(null);
  const [hp, setHp] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const dialogRef = useRef<HTMLDivElement>(null);
  const firstRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => firstRef.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && dialogRef.current) {
        const els = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input:not([type="file"]), textarea, select, [tabindex]:not([tabindex="-1"])'
        );
        const list = Array.from(els).filter((el) => !el.hasAttribute("disabled") && el.offsetParent !== null);
        if (!list.length) return;
        const first = list[0];
        const last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);

  useEffect(() => {
    if (open && status === "done") {
      // Fresh form the next time it opens after a sent application.
      return () => {
        setF(EMPTY);
        setFile(null);
        setStatus("idle");
      };
    }
  }, [open, status]);

  if (!open) return null;

  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setF((p) => ({ ...p, [k]: e.target.value }));
    if (errors[k]) setErrors((p) => ({ ...p, [k]: undefined }));
  };

  const pickFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.files?.[0] ?? null;
    setFile(next);
    setErrors((p) => ({
      ...p,
      portfolio: next && next.size > MAX_FILE_MB * 1024 * 1024 ? `The file is too large: up to ${MAX_FILE_MB} MB.` : undefined,
    }));
  };

  const clearFile = () => {
    setFile(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const v = validate(f, file);
    setErrors(v);
    if (Object.keys(v).length) {
      const firstKey = Object.keys(v)[0];
      dialogRef.current?.querySelector<HTMLElement>(`[name="${firstKey}"]`)?.focus();
      return;
    }
    setStatus("sending");
    try {
      const body = new FormData();
      for (const [k, val] of Object.entries(f)) body.append(k, val.trim());
      body.append("hp_field", hp);
      if (file) body.append("file", file, file.name);
      const res = await fetch("/api/apply", { method: "POST", body });
      if (!res.ok) throw new Error(String(res.status));
      setStatus("done");
    } catch {
      setStatus("error");
    }
  };

  const field = "w-full bg-transparent border-0 border-b border-white/20 focus:border-[#FFCC00] outline-none py-2.5 font-sans text-base text-white placeholder:text-white/30 transition-colors";
  const label = "block font-mono text-[10px] tracking-[0.2em] uppercase text-white/50 mb-1";
  const hint = "normal-case tracking-normal text-white/30";
  const err = (k: keyof Fields) =>
    errors[k] ? (
      <p id={`apply-${k}-err`} className="mt-1.5 mb-0 font-sans text-xs text-[#FF6B6B]">
        {errors[k]}
      </p>
    ) : null;
  const aria = (k: keyof Fields) => ({ "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `apply-${k}-err` : undefined });

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm apply-fade" onClick={onClose} aria-hidden="true" />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="apply-title"
        className="apply-rise relative w-full sm:max-w-xl max-h-[92svh] overflow-y-auto bg-[#0A0A0A] border border-white/10 sm:rounded-none px-6 py-7 sm:p-10"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 h-9 w-9 flex items-center justify-center text-white/50 hover:text-white cursor-pointer"
          aria-label="Close"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
            <path d="M1 1L13 13M13 1L1 13" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </button>

        {status === "done" ? (
          <div className="py-6" aria-live="polite">
            <h2 id="apply-title" className="font-sans text-3xl font-light text-white m-0 tracking-tight">
              Thank you, {f.name.trim().split(" ")[0]}.
            </h2>
            <p className="font-sans text-base text-white/60 mt-4 mb-8 leading-relaxed">
              We have your application. We'll look through your work and reply to {f.email.trim()}.
            </p>
            <button type="button" onClick={onClose} className="btn-line">
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <h2 id="apply-title" className="font-sans text-3xl font-light text-white m-0 tracking-tight pr-8 [text-wrap:balance]">
              Apply to become one of 53
            </h2>
            <p className="font-sans text-sm sm:text-base text-white/55 mt-3 mb-8 leading-relaxed">
              Tell us more about yourself.
            </p>

            <div className="grid gap-6">
              <div className="grid sm:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="apply-name" className={label}>Name</label>
                  <input ref={firstRef} id="apply-name" name="name" autoComplete="name" required aria-required="true" value={f.name} onChange={set("name")} className={field} {...aria("name")} />
                  {err("name")}
                </div>
                <div>
                  <label htmlFor="apply-email" className={label}>Email</label>
                  <input id="apply-email" name="email" type="email" autoComplete="email" required aria-required="true" value={f.email} onChange={set("email")} className={field} {...aria("email")} />
                  {err("email")}
                </div>
              </div>

              <div>
                <label htmlFor="apply-social" className={label}>
                  Social media <span className={hint}>(handle or link)</span>
                </label>
                <input id="apply-social" name="social" required aria-required="true" placeholder="@you, or instagram / linkedin / x link" value={f.social} onChange={set("social")} className={field} {...aria("social")} />
                {err("social")}
              </div>

              <div>
                <label htmlFor="apply-portfolio" className={label}>
                  Portfolio or best project <span className={hint}>(link or file)</span>
                </label>
                <input
                  id="apply-portfolio"
                  name="portfolio"
                  type="url"
                  inputMode="url"
                  aria-required="true"
                  placeholder="https://"
                  value={f.portfolio}
                  onChange={set("portfolio")}
                  className={field}
                  {...aria("portfolio")}
                />
                <div className="mt-3 flex items-center gap-3 flex-wrap">
                  <input ref={fileRef} id="apply-file" type="file" accept={ACCEPT} onChange={pickFile} className="sr-only" />
                  {file ? (
                    <span className="inline-flex items-center gap-3 font-sans text-sm text-white/80">
                      <span className="truncate max-w-[16rem]">{file.name}</span>
                      <span className="font-mono text-[10px] tracking-[0.12em] text-white/40">{formatSize(file.size)}</span>
                      <button type="button" onClick={clearFile} className="font-sans text-xs text-white/50 hover:text-[#FFCC00] underline underline-offset-4 cursor-pointer" aria-label={`Remove ${file.name}`}>
                        Remove
                      </button>
                    </span>
                  ) : (
                    <label htmlFor="apply-file" className="file-pick">
                      <span aria-hidden="true">+</span> Attach a file
                    </label>
                  )}
                  <span className="font-mono text-[10px] tracking-[0.12em] text-white/30">PDF, image or zip · up to {MAX_FILE_MB} MB</span>
                </div>
                {err("portfolio")}
              </div>

              <div>
                <label htmlFor="apply-mindset" className={label}>Your mindset</label>
                <textarea
                  id="apply-mindset"
                  name="mindset"
                  rows={4}
                  maxLength={1500}
                  required
                  aria-required="true"
                  placeholder="What is your approach to designing robots?"
                  value={f.mindset}
                  onChange={set("mindset")}
                  className={`${field} resize-none`}
                  {...aria("mindset")}
                />
                {err("mindset")}
              </div>

              <div>
                <label htmlFor="apply-source" className={label}>
                  How did you find out about Zone 53? <span className={hint}>(optional)</span>
                </label>
                <input id="apply-source" name="source" maxLength={300} value={f.source} onChange={set("source")} className={field} />
              </div>

              {/* Honeypot: hidden from people, filled by bots. */}
              <div className="absolute -left-[9999px] w-px h-px overflow-hidden" aria-hidden="true">
                <label htmlFor="apply-hp">Leave empty</label>
                <input id="apply-hp" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} />
              </div>
            </div>

            {status === "error" && (
              <p className="mt-6 mb-0 font-sans text-sm text-[#FF6B6B]" role="alert">
                Something went wrong. Please try again, or write to us at {EMAIL}.
              </p>
            )}

            <button type="submit" disabled={status === "sending"} className="btn-solid mt-8 w-full sm:w-auto">
              {status === "sending" ? "Sending…" : "Send application"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
