import { Router, type Request } from "express";
import { Readable, Transform } from "node:stream";
import { designerSchema, MAX_FILE_BYTES, ALLOWED_FILE_EXT } from "../schemas/designer.schema.js";
import { isHoneypotTriggered } from "../schemas/lead.schema.js";
import {
  escapeHtml,
  formatDesignerMessage,
  sendTelegramDocument,
  sendTelegramText,
} from "../services/telegram.service.js";
import { leadRateLimiter } from "../middleware/rateLimiter.js";

export const applyRouter = Router();

// Text fields are small; the rest of the budget is the portfolio file.
const MAX_BODY_BYTES = MAX_FILE_BYTES + 64 * 1024;

type Parsed = { fields: Record<string, unknown>; file: File | null };

class HttpError extends Error {
  constructor(public status: number, public code: string, public detail?: string) {
    super(code);
  }
}

/** Read the application as JSON (no file) or multipart form data (with an optional file). */
async function readApplication(req: Request): Promise<Parsed> {
  const type = (req.headers["content-type"] || "").toLowerCase();

  if (type.includes("application/json")) {
    return { fields: (req.body || {}) as Record<string, unknown>, file: null };
  }

  if (type.includes("multipart/form-data")) {
    // Turn away a body that says up front it is too big. Proxies may forward
    // it chunked with no length at all, so also count the bytes as they come.
    const length = Number(req.headers["content-length"]);
    if (Number.isFinite(length) && length > MAX_BODY_BYTES) throw new HttpError(413, "payload_too_large");
    let seen = 0;
    let tooBig = false;
    const limited = new Transform({
      transform(chunk: Buffer, _enc, done) {
        seen += chunk.length;
        if (seen > MAX_BODY_BYTES) {
          tooBig = true;
          done(new Error("payload_too_large"));
        } else done(null, chunk);
      },
    });
    req.on("error", (err) => limited.destroy(err));
    req.pipe(limited);

    // Node's built-in fetch Request parses multipart bodies; no extra dependency needed.
    const webReq = new Request("http://localhost/api/apply", {
      method: "POST",
      headers: { "content-type": req.headers["content-type"] as string },
      body: Readable.toWeb(limited) as ReadableStream,
      duplex: "half",
    } as RequestInit);
    let form: FormData;
    try {
      form = await webReq.formData();
    } catch {
      if (tooBig) {
        req.unpipe(limited);
        req.resume(); // drain the rest so the reply can go out
        throw new HttpError(413, "payload_too_large");
      }
      throw new HttpError(400, "invalid_form_data");
    }

    const fields: Record<string, unknown> = {};
    let file: File | null = null;
    for (const [key, value] of form.entries()) {
      if (typeof value === "string") fields[key] = value;
      else if (key === "file" && value.size > 0) file = value as File;
    }
    return { fields, file };
  }

  throw new HttpError(415, "unsupported_media_type", "Content-Type must be application/json or multipart/form-data");
}

function fileProblem(file: File): string | null {
  if (file.size > MAX_FILE_BYTES) return `File cannot exceed ${MAX_FILE_BYTES / 1024 / 1024} MB`;
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  if (!(ALLOWED_FILE_EXT as readonly string[]).includes(ext)) return `File must be one of: ${ALLOWED_FILE_EXT.join(", ")}`;
  return null;
}

applyRouter.post("/api/apply", leadRateLimiter, async (req, res) => {
  let parsed: Parsed;
  try {
    parsed = await readApplication(req);
  } catch (error: unknown) {
    if (error instanceof HttpError) {
      return res.status(error.status).json({ ok: false, error: error.code, ...(error.detail ? { message: error.detail } : {}) });
    }
    throw error;
  }
  const { fields, file } = parsed;

  // Bots that fill the honeypot get a normal-looking success.
  if (isHoneypotTriggered(fields)) {
    return res.status(200).json({ ok: true, message: "Application received" });
  }

  const validation = designerSchema.safeParse(fields);
  const details = validation.success
    ? []
    : validation.error.issues.map((i) => ({ path: i.path.join("."), message: i.message }));
  if (file) {
    const problem = fileProblem(file);
    if (problem) details.push({ path: "file", message: problem });
  }
  if (validation.success && !validation.data.portfolio && !file) {
    details.push({ path: "portfolio", message: "Add a portfolio link or attach a file" });
  }
  if (!validation.success || details.length) {
    return res.status(400).json({ ok: false, error: "validation_error", details });
  }

  const data = validation.data;
  const userAgent = typeof req.headers["user-agent"] === "string" ? req.headers["user-agent"] : "unknown";
  const safeName = file ? file.name.replace(/[^\w.\- ]+/g, "_").slice(0, 120) : undefined;

  try {
    await sendTelegramText(
      formatDesignerMessage(
        data,
        {
          ip: req.ip || "unknown",
          userAgent,
          timestamp: new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC",
        },
        safeName
      )
    );
    if (file && safeName) {
      await sendTelegramDocument(file, safeName, `📎 Portfolio from <b>${escapeHtml(data.name)}</b> (${escapeHtml(data.email)})`);
    }
    return res.status(200).json({ ok: true, message: "Application received" });
  } catch (error: unknown) {
    if (error instanceof Error && error.message.startsWith("SERVER_MISCONFIGURED")) {
      console.error("[Apply Route Error] Server misconfigured:", error.message);
      return res.status(500).json({ ok: false, error: "server_misconfigured" });
    }
    console.error("[Apply Route Error] Telegram dispatch failure:", error);
    return res.status(502).json({ ok: false, error: "telegram_dispatch_failed" });
  }
});
