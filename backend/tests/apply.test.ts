import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import request from "supertest";
import http from "node:http";
import { app } from "../src/app.js";

describe("POST /api/apply", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetAllMocks();
    process.env = { ...originalEnv, TELEGRAM_BOT_TOKEN: "mock_bot_token_123", TELEGRAM_CHAT_ID: "mock_chat_id_456" };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  const valid = {
    name: "Ada Designer",
    email: "ada@example.com",
    social: "@ada.builds",
    portfolio: "https://example.com/rover",
    mindset: "I start from how a robot should feel to live with, then work back to the mechanics.",
  };

  const okFetch = () => vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ ok: true }) });

  it("includes the optional 'how did you find out' answer, and works without it", async () => {
    const fetchMock = okFetch();
    vi.stubGlobal("fetch", fetchMock);

    const withIt = await request(app).post("/api/apply").set("X-Forwarded-For", "198.51.100.40").send({ ...valid, source: "A friend at <b>Epikor</b>" });
    expect(withIt.status).toBe(200);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).text).toContain("Found Zone 53 via:</b> A friend at &lt;b&gt;Epikor&lt;/b&gt;");

    const without = await request(app).post("/api/apply").set("X-Forwarded-For", "198.51.100.41").send(valid);
    expect(without.status).toBe(200);
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).text).toContain("Found Zone 53 via:</b> Not answered");
  });

  it("accepts a JSON application with a portfolio link and sends it to Telegram", async () => {
    const fetchMock = okFetch();
    vi.stubGlobal("fetch", fetchMock);

    const res = await request(app).post("/api/apply").set("X-Forwarded-For", "198.51.100.21").send(valid);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, message: "Application received" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.text).toContain("NEW DESIGNER APPLICATION");
    expect(body.text).toContain("@ada.builds");
    expect(body.text).toContain("https://example.com/rover");
  });

  it("accepts a multipart application with a file and forwards the file as a document", async () => {
    const fetchMock = okFetch();
    vi.stubGlobal("fetch", fetchMock);

    const res = await request(app)
      .post("/api/apply")
      .set("X-Forwarded-For", "198.51.100.24")
      .field("name", valid.name)
      .field("email", valid.email)
      .field("social", valid.social)
      .field("portfolio", "")
      .field("mindset", valid.mindset)
      .attach("file", Buffer.from("%PDF-1.4 portfolio"), { filename: "best-project.pdf", contentType: "application/pdf" });

    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toContain("/sendMessage");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).text).toContain("best-project.pdf");
    expect(fetchMock.mock.calls[1][0]).toContain("/sendDocument");
    const form = fetchMock.mock.calls[1][1].body as FormData;
    const doc = form.get("document") as File;
    expect(doc.name).toBe("best-project.pdf");
    expect(doc.size).toBeGreaterThan(0);
  });

  it("requires a portfolio link or a file, and a long enough mindset", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const res = await request(app)
      .post("/api/apply")
      .set("X-Forwarded-For", "198.51.100.22")
      .send({ ...valid, portfolio: "", mindset: "short" });

    expect(res.status).toBe(400);
    const paths = res.body.details.map((d: { path: string }) => d.path);
    expect(paths).toEqual(expect.arrayContaining(["mindset"]));
    expect(fetchMock).not.toHaveBeenCalled();

    const res2 = await request(app)
      .post("/api/apply")
      .set("X-Forwarded-For", "198.51.100.25")
      .send({ ...valid, portfolio: "" });
    expect(res2.status).toBe(400);
    expect(res2.body.details.map((d: { path: string }) => d.path)).toEqual(["portfolio"]);
  });

  it("rejects a file type we do not accept", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const res = await request(app)
      .post("/api/apply")
      .set("X-Forwarded-For", "198.51.100.26")
      .field("name", valid.name)
      .field("email", valid.email)
      .field("social", valid.social)
      .field("mindset", valid.mindset)
      .attach("file", Buffer.from("MZ"), { filename: "setup.exe", contentType: "application/octet-stream" });

    expect(res.status).toBe(400);
    expect(res.body.details.map((d: { path: string }) => d.path)).toContain("file");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects other content types", async () => {
    const res = await request(app)
      .post("/api/apply")
      .set("X-Forwarded-For", "198.51.100.27")
      .set("Content-Type", "text/plain")
      .send("hello");
    expect(res.status).toBe(415);
  });

  it("silently succeeds without calling Telegram when the honeypot is filled", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const res = await request(app)
      .post("/api/apply")
      .set("X-Forwarded-For", "198.51.100.23")
      .send({ ...valid, hp_field: "bot" });

    expect(res.status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  // Proxies may forward uploads chunked, with no Content-Length.
  const postChunked = (parts: string[], boundary: string) =>
    new Promise<{ status: number; body: any }>((resolve, reject) => {
      const server = app.listen(0, () => {
        const { port } = server.address() as import("node:net").AddressInfo;
        const r = http.request(
          {
            port,
            method: "POST",
            path: "/api/apply",
            headers: { "content-type": `multipart/form-data; boundary=${boundary}`, "transfer-encoding": "chunked" },
          },
          (res) => {
            let data = "";
            res.on("data", (c) => (data += c));
            res.on("end", () => {
              server.close();
              resolve({ status: res.statusCode || 0, body: JSON.parse(data) });
            });
          }
        );
        r.on("error", (e) => {
          server.close();
          reject(e);
        });
        for (const p of parts) r.write(p);
        r.end();
      });
    });

  it("accepts a multipart application sent chunked, with no Content-Length", async () => {
    const fetchMock = okFetch();
    vi.stubGlobal("fetch", fetchMock);
    const b = "----zone53test";
    const field = (k: string, v: string) => `--${b}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`;
    const parts = Object.entries(valid).map(([k, v]) => field(k, v)).concat(`--${b}--\r\n`);

    const res = await postChunked(parts, b);

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("rejects a chunked upload that grows past the size limit", async () => {
    const fetchMock = okFetch();
    vi.stubGlobal("fetch", fetchMock);
    const b = "----zone53big";
    const head = `--${b}\r\nContent-Disposition: form-data; name="file"; filename="big.pdf"\r\nContent-Type: application/pdf\r\n\r\n`;
    const chunk = "x".repeat(1024 * 1024);
    const parts = [head, ...Array.from({ length: 11 }, () => chunk), `\r\n--${b}--\r\n`];

    const res = await postChunked(parts, b);

    expect(res.status).toBe(413);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
