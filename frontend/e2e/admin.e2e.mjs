// End-to-end and accessibility checks for the staff area (/admin, D-009).
// The admin API is faked inside the browser, including CORS with credentials,
// so no backend is needed. Run after `npm run build`: npm run test:e2e
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { API_BASE, assertAccessible, startHarness } from "./harness.mjs";

const PAGE_COPY = JSON.parse(readFileSync(new URL("../lib/page-copy.json", import.meta.url), "utf8")).pages;

const { base: BASE, newPage } = startHarness(Number(process.env.E2E_PORT || 3123) + 1);
const PASSWORD = "correct horse battery staple";
// A 1×1 PNG, for uploads and for pictures served from the fake API host.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");
const BROCHURE = "c0ffee00-0000-4000-8000-000000000001";

const ADMIN = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "ada@paxofi.com",
  display_name: "Ada Admin",
  status: "active",
  role: "administrator",
  role_label: "Administrator",
  permissions: ["analytics.read", "audit.read", "content.edit", "content.publish", "enquiries.read", "enquiries.update", "users.manage"],
  last_login_at: "2026-10-02 09:00:00",
};
const BD = {
  ...ADMIN,
  id: "22222222-2222-4222-8222-222222222222",
  email: "ben@paxofi.com",
  display_name: "Ben Business",
  role: "business_development",
  role_label: "Business Development",
  permissions: ["content.edit", "enquiries.read", "enquiries.update"],
};

function enquiries() {
  return [
    { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", name: "Grace Hopper", email: "grace@example.com", company: "Navy Labs", message: "We need a payments partner.\nCan we talk next week?", status: "new", source_ip: "203.0.113.7", user_agent: "Mozilla/5.0", request_id: "req-123", created_at: "2026-10-03 08:15:00" },
    { id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", name: "Alan Turing", email: "alan@example.com", company: null, message: "Question about Paxofi Core.", status: "replied", source_ip: null, user_agent: null, request_id: "req-456", created_at: "2026-10-01 14:00:00" },
  ];
}

/** A stateful fake of /api/v1/admin/* answering inside the browser. */
async function fakeAdminApi(page, { user = ADMIN, signedIn = false, setupAvailable = false, twoFactor = "off", setupStatus } = {}) {
  // twoFactor: "off", "on" (code asked after the password) or "enrol" (administrator must set it up first).
  const PAY = "7b0f3a0e-5c1d-4f6a-9b8e-1a2c3d4e5f01";
  const payContent = { name: "Paxofi Pay", label: "Paxofi Product", icon: "shield-check", summary: "Digital payments infrastructure designed around reliability.", points: ["Transaction certainty"], sort_order: 10 };
  const media = [
    { id: BROCHURE, kind: "document", filename: "Paxofi-Pay-brochure.pdf", media_type: "application/pdf", format: "PDF", size_bytes: 1258291, width: null, height: null, alt_text: null, title: "Paxofi Pay brochure", path: `/api/v1/media/${BROCHURE}/Paxofi-Pay-brochure.pdf`, uploaded_by: "Ada Admin", created_at: "2026-10-03 09:00:00", used_by: ["Paxofi Pay (product)"] },
  ];
  const state = {
    signedIn, user, rows: enquiries(), calls: [], pending: false, twoFactor, media, uploads: 0,
    pages: {},
    mailSaves: [],
    mail: {
      configured: true,
      problem: null,
      can_store_password: true,
      checked_at: "2026-10-12T09:00:00+00:00",
      fields: {
        transport: { value: "smtp", set: true, source: "server" }, host: { value: "mail.paxofi.com", set: true, source: "server" }, port: { value: "465", set: true, source: "server" },
        encryption: { value: "ssl", set: true, source: "server" }, username: { value: "no-reply@paxofi.com", set: true, source: "server" }, password: { value: null, set: true, source: "server" },
        from_address: { value: "no-reply@paxofi.com", set: true, source: "server" }, from_name: { value: "", set: false, source: "none" },
      },
      queue: { pending: 3, failed: 0, sent_last_day: 0, oldest_pending_at: "2026-10-09 06:39:30", last_error: null, last_error_kind: null, last_sent_at: null },
    },
    catalog: { [PAY]: { kind: "products", item: { id: PAY, slug: "paxofi-pay", name: "Paxofi Pay", visible: true, has_draft: false, sort_order: 10, updated_at: "2026-10-03 09:00:00", content: payContent }, draft: null, revisions: [] } },
  };
  const detail = (id) => {
    const entry = state.catalog[id];
    return { item: { ...entry.item, has_draft: entry.draft !== null }, draft: entry.draft, revisions: entry.revisions };
  };
  const cors = {
    "Access-Control-Allow-Origin": BASE,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept",
    Vary: "Origin",
  };
  const reply = (route, status, body, meta = {}) =>
    route.fulfill({
      status,
      headers: cors,
      contentType: "application/json",
      body: JSON.stringify(status < 400 ? { success: true, data: body, meta } : { success: false, error: body }),
    });
  const unauthenticated = { code: "UNAUTHENTICATED", message: "Please sign in." };

  // Files from the media library, as the API host serves them.
  await page.route(`${API_BASE}/media/**`, (route) => route.fulfill({ status: 200, contentType: "image/png", headers: { "Cross-Origin-Resource-Policy": "cross-origin" }, body: PNG }));

  await page.route(`${API_BASE}/admin/**`, async (route) => {
    const request = route.request();
    const method = request.method();
    if (method === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const url = new URL(request.url());
    const path = url.pathname.replace("/api/v1/admin", "");
    const json = (request.headers()["content-type"] ?? "").includes("json");
    const body = json && request.postData() ? request.postDataJSON() : null;
    state.calls.push({ method, path, body });

    if (path === "/setup" && method === "GET") {
      if (setupStatus === "down") return route.abort("connectionrefused");
      return reply(route, 200, { available: setupAvailable });
    }
    if (path === "/setup" && method === "POST") {
      if (body.setup_token !== "s".repeat(32)) return reply(route, 403, { code: "FORBIDDEN", message: "The setup code is incorrect." });
      state.signedIn = true;
      return reply(route, 201, state.user);
    }
    if (path === "/session" && method === "POST") {
      if (body.email !== state.user.email || body.password !== PASSWORD) {
        return reply(route, 401, { code: "UNAUTHENTICATED", message: "The email or password is incorrect." });
      }
      if (state.twoFactor === "on") {
        state.pending = true;
        return reply(route, 200, { mfa_required: true });
      }
      state.signedIn = true;
      return reply(route, 200, state.user);
    }
    if (path === "/session/mfa") {
      if (!state.pending) return reply(route, 401, unauthenticated);
      if (body.code !== "123456" && body.code !== "abcde-fghjk") {
        return reply(route, 422, { code: "VALIDATION_ERROR", message: "Please correct the highlighted fields.", details: { fields: { code: "That code is not valid." } } });
      }
      state.pending = false;
      state.signedIn = true;
      return reply(route, 200, { ...state.user, two_factor_enabled: true, mfa_required: false });
    }
    if (path === "/password-reset" && method === "POST") {
      if (!/@/.test(body.email ?? "")) return reply(route, 422, { code: "VALIDATION_ERROR", message: "Please correct the highlighted fields.", details: { fields: { email: "Enter the email address you sign in with." } } });
      return reply(route, 202, { requested: true, available: true });
    }
    if (path === "/password-reset/complete" && method === "POST") {
      if (body.token !== "a".repeat(43)) return reply(route, 422, { code: "VALIDATION_ERROR", message: "This reset link has expired or was already used. Ask for a new one.", details: { fields: { token: "This reset link has expired or was already used. Ask for a new one." } } });
      if ((body.password ?? "").length < 12) return reply(route, 422, { code: "VALIDATION_ERROR", message: "Please correct the highlighted fields.", details: { fields: { password: "Use at least 12 characters." } } });
      return reply(route, 200, { changed: true });
    }
    if (state.pending) return reply(route, 401, { code: "MFA_REQUIRED", message: "Enter the code from your authenticator app to finish signing in." });
    if (!state.signedIn) return reply(route, 401, unauthenticated);

    if (path === "/session" && method === "GET") {
      return reply(route, 200, { ...state.user, two_factor_enabled: state.twoFactor === "on", two_factor_enrollment_required: state.twoFactor === "enrol" });
    }
    if (path === "/account/two-factor" && method === "GET") {
      return reply(route, 200, { configured: true, enabled: state.twoFactor === "on", required: state.user.role === "administrator", recovery_codes_left: state.twoFactor === "on" ? 10 : 0 });
    }
    if (path === "/account/two-factor/setup") {
      return reply(route, 200, { secret: "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP", otpauth_uri: "otpauth://totp/Paxofi:ada%40paxofi.com?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=Paxofi" });
    }
    if (path === "/account/two-factor/enable") {
      if (body.code !== "654321") {
        return reply(route, 422, { code: "VALIDATION_ERROR", message: "Please correct the highlighted fields.", details: { fields: { code: "That code does not match." } } });
      }
      state.twoFactor = "on";
      return reply(route, 200, { enabled: true, recovery_codes: ["abcde-fghjk", "mnpqr-stuvw", "xyz23-45678", "aaaaa-bbbbb", "ccccc-ddddd", "eeeee-fffff", "ggggg-hhhhh", "jjjjj-kkkkk", "mmmmm-nnnnn", "ppppp-qqqqq"] });
    }
    if (/^\/users\/[0-9a-f-]+\/two-factor\/reset$/.test(path)) return reply(route, 200, { ...BD, two_factor_enabled: false });
    if (state.twoFactor === "enrol") return reply(route, 403, { code: "MFA_ENROLLMENT_REQUIRED", message: "Set up two-factor sign-in to continue." });
    if (path === "/session" && method === "DELETE") {
      state.signedIn = false;
      return reply(route, 200, { signed_out: true });
    }
    if (path === "/session/password") {
      if (body.current_password !== PASSWORD) {
        return reply(route, 422, { code: "VALIDATION_ERROR", message: "Please correct the highlighted fields.", details: { fields: { current_password: "Your current password is incorrect." } } });
      }
      return reply(route, 200, { changed: true });
    }
    // Email page (D-031).
    if (path === "/mail" && method === "GET") return reply(route, 200, state.mail);
    if (path === "/mail" && method === "PATCH") {
      state.mailSaves.push(body);
      if (body.host && !/^[a-z0-9.-]+$/i.test(body.host)) return reply(route, 422, { code: "VALIDATION_ERROR", message: "Please correct the highlighted fields.", details: { fields: { host: "Enter the outgoing mail server, for example mail.paxofi.com." } } });
      if (body.host) state.mail.fields.host = { value: body.host, set: true, source: "staff" };
      if (body.password) state.mail.fields.password = { value: null, set: true, source: "staff" };
      return reply(route, 200, state.mail);
    }
    if (path === "/mail/test") return reply(route, 200, { ok: false, error: "Mail server replied 535 to AUTH: Incorrect authentication data", seconds: 1.2, to: state.user.email, status: state.mail });
    if (path === "/mail/send-queued") return reply(route, 200, { ok: true, error: null, seconds: 2.1, sent: 3, failed: 0, status: { ...state.mail, queue: { ...state.mail.queue, pending: 0, sent_last_day: 3 } } });
    if (path === "/enquiries" && method === "GET") {
      const status = url.searchParams.get("status");
      const items = state.rows.filter((row) => !status || row.status === status).map(({ message, ...row }) => ({ ...row, excerpt: message.slice(0, 160) }));
      const counts = {};
      for (const row of state.rows) counts[row.status] = (counts[row.status] ?? 0) + 1;
      return reply(route, 200, items, { page: 1, per_page: 25, total: items.length, total_pages: 1, counts });
    }
    const match = path.match(/^\/enquiries\/([0-9a-f-]+)$/);
    if (match) {
      const row = state.rows.find((r) => r.id === match[1]);
      if (!row) return reply(route, 404, { code: "NOT_FOUND", message: "Enquiry not found." });
      if (method === "PATCH") row.status = body.status;
      return reply(route, 200, row);
    }
    const catalogList = path.match(/^\/catalog\/(products|services)$/);
    if (catalogList && method === "GET") {
      const items = Object.values(state.catalog).filter((e) => e.kind === catalogList[1]).map((e) => ({ ...e.item, has_draft: e.draft !== null }));
      return reply(route, 200, items, { icons: ["shield-check", "cog", "code", "layers", "database"] });
    }
    if (catalogList && method === "POST") {
      const id = "9b0f3a0e-5c1d-4f6a-9b8e-1a2c3d4e5f99";
      state.catalog[id] = { kind: catalogList[1], item: { id, slug: "new-item", name: body.name, visible: false, has_draft: false, sort_order: 100, updated_at: null, content: { ...body, label: body.label || null } }, draft: null, revisions: [] };
      return reply(route, 201, detail(id));
    }
    const catalogItem = path.match(/^\/catalog\/(products|services)\/([0-9a-f-]+)(\/.*)?$/);
    if (catalogItem) {
      const [, , id, action = ""] = catalogItem;
      const entry = state.catalog[id];
      if (!entry) return reply(route, 404, { code: "NOT_FOUND", message: "Item not found." });
      const publisher = state.user.permissions.includes("content.publish");
      if (action === "/draft" && method === "POST") {
        if (!body.summary || body.summary.length < 10) {
          return reply(route, 422, { code: "VALIDATION_ERROR", message: "Please correct the highlighted fields.", details: { fields: { summary: "Enter 10 to 300 characters." } } });
        }
        entry.draft = { content: { ...body, label: body.label || null, sort_order: Number(body.sort_order) }, saved_at: "2026-10-03 10:00:00", author_name: state.user.display_name };
      } else if (action === "/draft" && method === "DELETE") {
        entry.draft = null;
      } else if (action === "/publish") {
        if (!publisher) return reply(route, 403, { code: "FORBIDDEN", message: "An administrator publishes changes." });
        entry.item.content = entry.draft.content;
        entry.item.name = entry.draft.content.name;
        entry.revisions.unshift({ id: "r" + entry.revisions.length, state: "published", created_at: "2026-10-03 10:01:00", author_name: state.user.display_name, content: entry.draft.content });
        entry.draft = null;
      } else if (action === "/visibility") {
        if (!publisher) return reply(route, 403, { code: "FORBIDDEN", message: "An administrator decides what is shown." });
        entry.item.visible = body.visible;
      }
      return reply(route, 200, detail(id));
    }
    if (path === "/pages" && method === "GET") {
      return reply(route, 200, Object.entries(PAGE_COPY).map(([key, p]) => ({ page: key, label: p.label, path: p.path, published_at: state.pages[key]?.live?.published_at ?? null, has_draft: Boolean(state.pages[key]?.draft) })));
    }
    const pageText = path.match(/^\/pages\/([a-z]+)(\/.*)?$/);
    if (pageText) {
      const [, key, action = ""] = pageText;
      if (!PAGE_COPY[key]) return reply(route, 404, { code: "NOT_FOUND", message: "Page not found." });
      const entry = (state.pages[key] ??= { live: null, draft: null, revisions: [] });
      if (action === "/draft" && method === "POST") {
        const errors = {};
        for (const f of PAGE_COPY[key].fields) {
          const value = (body.fields?.[f.key] ?? "").trim();
          if (!value && !f.optional) errors[f.key] = "Enter some text.";
          else if (value.length > f.max) errors[f.key] = `Use at most ${f.max} characters.`;
        }
        if (Object.keys(errors).length) return reply(route, 422, { code: "VALIDATION_ERROR", message: "Please correct the highlighted fields.", details: { fields: errors } });
        entry.draft = { fields: body.fields, saved_at: "2026-10-03 10:00:00", author_name: state.user.display_name };
      } else if (action === "/draft" && method === "DELETE") {
        entry.draft = null;
      } else if (action === "/publish") {
        if (!state.user.permissions.includes("content.publish")) return reply(route, 403, { code: "FORBIDDEN", message: "An administrator publishes changes." });
        entry.live = { fields: entry.draft.fields, published_at: "2026-10-03 10:01:00" };
        entry.revisions.unshift({ id: "p" + entry.revisions.length, created_at: "2026-10-03 10:01:00", author_name: state.user.display_name });
        entry.draft = null;
      }
      return reply(route, 200, { page: key, label: PAGE_COPY[key].label, path: PAGE_COPY[key].path, fields: PAGE_COPY[key].fields, ...entry });
    }
    if (path === "/analytics" && method === "GET") {
      const days = Number(url.searchParams.get("days") ?? 30);
      const daily = Array.from({ length: days }, (_, i) => ({ day: new Date(Date.UTC(2026, 9, 3 - (days - 1 - i))).toISOString().slice(0, 10), views: (i * 7) % 23, visitors: (i * 3) % 11, enquiries: i % 5 === 0 ? 1 : 0 }));
      return reply(route, 200, {
        days, from: daily[0].day, to: daily[days - 1].day,
        totals: { views: daily.reduce((a, d) => a + d.views, 0), visitors: daily.reduce((a, d) => a + d.visitors, 0), enquiries: daily.reduce((a, d) => a + d.enquiries, 0) },
        daily,
        pages: [{ path: "/", views: 120, visitors: 80 }, { path: "/products", views: 64, visitors: 40 }, { path: "(other)", views: 3, visitors: 3 }],
        sources: [{ source: "(direct)", views: 70 }, { source: "google.com", views: 41 }],
        devices: [{ device: "phone", views: 110 }, { device: "desktop", views: 77 }],
      });
    }
    if (path === "/media" && method === "GET") {
      return reply(route, 200, state.media, { uploads: true, images: true, image_max_bytes: 5242880, document_max_bytes: 10485760, server_max_bytes: 8388608 });
    }
    if (path === "/media" && method === "POST") {
      const filename = url.searchParams.get("filename") ?? "";
      const image = /\.(png|jpe?g|webp)$/i.test(filename);
      if (!/\.(png|jpe?g|webp|pdf|docx|xlsx|pptx|txt|csv)$/i.test(filename)) {
        const message = "This type of file is not accepted. Use a JPEG, PNG or WebP image, or a PDF, Word (.docx), Excel (.xlsx), PowerPoint (.pptx), text or CSV document.";
        return reply(route, 422, { code: "VALIDATION_ERROR", message, details: { fields: { file: message } } });
      }
      const id = `c0ffee00-0000-4000-8000-00000000010${state.uploads++}`;
      const safe = filename.replace(/[^A-Za-z0-9._-]+/g, "-");
      const item = image
        ? { id, kind: "image", filename: safe, media_type: "image/png", format: "PNG", size_bytes: request.postDataBuffer()?.length ?? 0, width: 1200, height: 800, alt_text: url.searchParams.get("alt_text"), title: null }
        : { id, kind: "document", filename: safe, media_type: "application/pdf", format: "PDF", size_bytes: 2048, width: null, height: null, alt_text: null, title: url.searchParams.get("title") || safe.replace(/\.[a-z]+$/, "") };
      Object.assign(item, { path: `/api/v1/media/${id}/${safe}`, uploaded_by: state.user.display_name, created_at: "2026-10-03 11:00:00", used_by: [] });
      state.media.unshift(item);
      return reply(route, 201, item);
    }
    const mediaItem = path.match(/^\/media\/([0-9a-f-]+)$/);
    if (mediaItem) {
      const item = state.media.find((m) => m.id === mediaItem[1]);
      if (!item) return reply(route, 404, { code: "NOT_FOUND", message: "File not found." });
      if (method === "PATCH") {
        if (item.kind === "image") item.alt_text = body.alt_text;
        else item.title = body.title;
        return reply(route, 200, item);
      }
      if (!state.user.permissions.includes("content.publish")) return reply(route, 403, { code: "FORBIDDEN", message: "You do not have permission." });
      if (item.used_by.length > 0) return reply(route, 409, { code: "CONFLICT", message: `This file is used by ${item.used_by.join(", ")}.` });
      state.media = state.media.filter((m) => m !== item);
      return reply(route, 200, { deleted: true });
    }
    if (!state.user.permissions.includes("users.manage") && path.startsWith("/users")) {
      return reply(route, 403, { code: "FORBIDDEN", message: "You do not have permission." });
    }
    if (path === "/users" && method === "POST") {
      return reply(route, 201, { ...BD, id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", email: body.email, display_name: body.display_name, welcome_email_sent: !body.password });
    }
    if (path === "/users" && method === "GET") {
      return reply(route, 200, [ADMIN, { ...BD, two_factor_enabled: true }], { roles: [{ value: "administrator", label: "Administrator" }, { value: "business_development", label: "Business Development" }] });
    }
    if (path === "/audit") {
      return reply(route, 200, [
        { id: "e1", action: "enquiry.status.replied", outcome: "success", target_type: "enquiry", target_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", request_id: "r1", created_at: "2026-10-02 10:00:00", actor_name: "Ada Admin", actor_email: "ada@paxofi.com" },
        { id: "e2", action: "staff.sign_in", outcome: "failure", target_type: null, target_id: null, request_id: "r2", created_at: "2026-10-02 09:00:00", actor_name: null, actor_email: null },
      ], { page: 1, per_page: 50, total: 2, total_pages: 1 });
    }
    return reply(route, 404, { code: "NOT_FOUND", message: "Not found." });
  });
  return state;
}

async function signIn(page, next = "/admin/enquiries") {
  await page.goto(`${BASE}/admin/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Email").fill(ADMIN.email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(BASE + next);
}

describe("staff area", () => {
  test("is not indexed and is kept out of robots.txt and the sitemap", async () => {
    const page = await newPage();
    await fakeAdminApi(page);
    await page.goto(`${BASE}/admin/login`);
    assert.match(await page.locator('meta[name="robots"]').getAttribute("content"), /noindex/);
    assert.match(await (await fetch(`${BASE}/robots.txt`)).text(), /Disallow: \/admin/);
    assert.doesNotMatch(await (await fetch(`${BASE}/sitemap.xml`)).text(), /\/admin/);
    await page.context().close();
  });

  test("/admin redirects to the overview with a tiny, typed body", async () => {
    const response = await fetch(`${BASE}/admin`, { redirect: "manual" });
    assert.equal(response.status, 307);
    assert.match(response.headers.get("location"), /\/admin\/overview$/);
    assert.equal(response.headers.get("x-frame-options"), "DENY");
    // A tiny, typed body: no "Big Redirect" (ZAP 10044), no untyped content (ZAP 10019).
    assert.match(response.headers.get("content-type") ?? "", /^text\/plain/);
    assert.ok((await response.text()).length < 100, "redirect body stays tiny");
  });

  test("a signed-out visitor is sent to sign in, then back to the page they asked for", async () => {
    const page = await newPage();
    const api = await fakeAdminApi(page);
    await page.goto(`${BASE}/admin/audit`);
    await page.waitForURL(/\/admin\/login\?next=%2Fadmin%2Faudit/);
    assert.equal(await page.locator("h1").textContent(), "Welcome back");
    await assertAccessible(page, "on sign in");

    await page.getByLabel("Email").fill(ADMIN.email);
    await page.getByLabel("Password").fill("wrong password!!");
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.getByRole("alert").filter({ hasText: "The email or password is incorrect." }).waitFor();

    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL(`${BASE}/admin/audit`);
    await page.getByRole("heading", { name: "Audit log" }).waitFor();
    assert.ok(api.calls.some((c) => c.method === "POST" && c.path === "/session"));
    await page.context().close();
  });

  test("the sign-in page never sends staff to another site after signing in", async () => {
    const page = await newPage();
    await fakeAdminApi(page);
    await page.goto(`${BASE}/admin/login?next=${encodeURIComponent("https://evil.example/")}`);
    await page.getByLabel("Email").fill(ADMIN.email);
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL(`${BASE}/admin/overview`);
    await page.context().close();
  });

  test("the overview shows what is waiting and one failing area does not empty it", async () => {
    const page = await newPage();
    await fakeAdminApi(page, { signedIn: true });
    const violations = [];
    await page.exposeFunction("reportCsp", (v) => violations.push(v));
    await page.addInitScript(() => document.addEventListener("securitypolicyviolation", (e) => window.reportCsp(`${e.violatedDirective} ${e.blockedURI}`)));
    await page.goto(`${BASE}/admin/overview`);
    await page.getByRole("heading", { level: 1, name: /^Good (morning|afternoon|evening), Ada$/ }).waitFor();
    await page.getByRole("link", { name: "1 new enquiry to answer" }).waitFor();
    await page.getByRole("region", { name: "Latest enquiries" }).getByRole("link", { name: "Grace Hopper" }).waitFor();
    await page.getByRole("img", { name: /Page views per day, 30 days/ }).waitFor();
    // This API has no /reviews: the panel says so and the rest of the page stays.
    await page.getByRole("region", { name: "Website content" }).getByText("Not found.").waitFor();
    assert.equal(await page.getByRole("region", { name: "Applications by stage" }).count(), 0, "this administrator has no recruitment.read");
    await assertAccessible(page, "on the overview");
    assert.deepEqual(violations, [], "no Content-Security-Policy violations");
    await page.context().close();
  });

  test("Ctrl K opens a search of the pages the role may use", async () => {
    const page = await newPage();
    await fakeAdminApi(page, { user: BD, signedIn: true });
    await page.goto(`${BASE}/admin/overview`);
    await page.getByRole("button", { name: "Go to a page or action" }).waitFor();
    await page.keyboard.press("Control+k");
    const search = page.getByRole("combobox", { name: "Page or action" });
    await search.waitFor();
    assert.equal(await page.getByRole("option", { name: "Users" }).count(), 0, "only permitted pages are offered");
    await assertAccessible(page, "with the quick search open");
    await search.fill("medi");
    await page.keyboard.press("Enter");
    await page.waitForURL(`${BASE}/admin/media`);
    await page.context().close();
  });

  test("on a phone the menu opens over the page, and Escape closes it", async () => {
    const page = await newPage({ viewport: { width: 360, height: 740 } });
    await fakeAdminApi(page, { signedIn: true });
    await page.goto(`${BASE}/admin/overview`);
    const users = page.getByRole("link", { name: "Users" });
    await page.getByRole("heading", { level: 1, name: /Ada/ }).waitFor();
    assert.equal(await users.count(), 0, "closed: out of reach of the keyboard and screen readers");
    await page.getByRole("button", { name: "Open menu" }).click();
    await users.waitFor();
    await page.keyboard.press("Escape");
    await users.waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "Open menu" }).click();
    await users.click();
    await page.waitForURL(`${BASE}/admin/users`);
    await users.waitFor({ state: "hidden" });
    await page.context().close();
  });

  test("the inbox lists new enquiries, filters by status and opens one", async () => {
    const page = await newPage();
    await fakeAdminApi(page, { signedIn: true });
    const violations = [];
    await page.exposeFunction("reportCsp", (v) => violations.push(v));
    await page.addInitScript(() => document.addEventListener("securitypolicyviolation", (e) => window.reportCsp(`${e.violatedDirective} ${e.blockedURI}`)));

    await page.goto(`${BASE}/admin/enquiries`);
    await page.getByRole("link", { name: "Grace Hopper" }).waitFor();
    assert.equal(await page.getByRole("link", { name: "Alan Turing" }).count(), 0, "the default view shows new enquiries only");
    assert.equal(await page.getByRole("link", { name: "Enquiries" }).getAttribute("aria-current"), "page");
    await assertAccessible(page, "on the inbox");

    await page.getByRole("button", { name: /^All/ }).click();
    await page.getByRole("link", { name: "Alan Turing" }).waitFor();

    await page.getByRole("link", { name: "Grace Hopper" }).click();
    await page.waitForURL(/\/admin\/enquiries\/aaaaaaaa/);
    await page.getByRole("heading", { name: "Enquiry from Grace Hopper" }).waitFor();
    assert.match(await page.locator(".admin-message").textContent(), /Can we talk next week\?/);
    assert.match(await page.getByRole("link", { name: "Reply by email" }).getAttribute("href"), /^mailto:grace@example\.com\?subject=/);
    await assertAccessible(page, "on an enquiry");
    assert.deepEqual(violations, [], "no Content-Security-Policy violations");
    await page.context().close();
  });

  test("changing an enquiry's status saves it and confirms", async () => {
    const page = await newPage();
    const api = await fakeAdminApi(page, { signedIn: true });
    await page.goto(`${BASE}/admin/enquiries/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa`);
    await page.getByRole("group", { name: "Status", exact: true }).getByRole("button", { name: "Replied" }).click();
    await page.getByRole("status").filter({ hasText: "Status changed to “Replied”." }).waitFor();
    const patch = api.calls.find((c) => c.method === "PATCH");
    assert.deepEqual(patch.body, { status: "replied" });
    assert.equal(api.rows[0].status, "replied");
    await page.getByRole("button", { name: "Close", exact: true }).click();
    await page.waitForURL(`${BASE}/admin/enquiries`);
    await page.getByRole("button", { name: /^Replied/ }).waitFor();
    assert.equal(await page.getByRole("link", { name: "Grace Hopper" }).count(), 0, "it has left the list of new enquiries");
    await page.context().close();
  });

  test("Business Development sees enquiries only, not users or the audit log", async () => {
    const page = await newPage();
    await fakeAdminApi(page, { user: BD, signedIn: true });
    await page.goto(`${BASE}/admin/enquiries`);
    await page.getByRole("link", { name: "Grace Hopper" }).waitFor();
    const nav = page.getByRole("navigation", { name: "Staff area" });
    assert.equal(await nav.getByRole("link", { name: "Users" }).count(), 0);
    assert.equal(await nav.getByRole("link", { name: "Audit log" }).count(), 0);

    await page.goto(`${BASE}/admin/users`);
    await page.getByText("Your role does not include access to this page.").waitFor();
    await page.context().close();
  });

  test("administrators can see users and the audit log", async () => {
    const page = await newPage();
    await fakeAdminApi(page, { signedIn: true });
    await page.goto(`${BASE}/admin/users`);
    await page.getByRole("heading", { name: "Ben Business" }).waitFor();
    assert.match(await page.getByText("This is you.").textContent(), /My account/);
    await page.getByText("Edit Ben Business").click();
    await page.getByText("Add a user").click();
    await assertAccessible(page, "on users");
    const add = page.locator("form").filter({ has: page.getByRole("button", { name: "Add user" }) });
    await add.getByLabel("Name").fill("Opeyemi Ogunshina");
    await add.getByLabel("Email").fill("opeyemi@paxofi.com");
    await add.getByLabel("Role").selectOption("business_development");
    await add.getByRole("button", { name: "Add user" }).click();
    await page.getByText("A welcome email with a link to choose their password is on its way to opeyemi@paxofi.com").waitFor();

    await page.goto(`${BASE}/admin/audit`);
    await page.getByRole("cell", { name: "enquiry.status.replied" }).waitFor();
    await assertAccessible(page, "on the audit log");
    await page.context().close();
  });

  test("administrators check email, see the real error, and save SMTP settings without seeing the password", async () => {
    const page = await newPage();
    const state = await fakeAdminApi(page, { signedIn: true });
    await page.goto(`${BASE}/admin/email`);
    await page.getByRole("heading", { name: "Email", exact: true }).waitFor();
    await page.getByText("Sending is on").waitFor();
    assert.ok(await page.getByText(/3 \(oldest from/).isVisible(), "the waiting emails are counted");
    await assertAccessible(page, "on the email page");

    await page.getByRole("button", { name: "Send me a test email" }).click();
    await page.getByText("Not sent: Mail server replied 535 to AUTH: Incorrect authentication data").waitFor();
    await page.getByRole("button", { name: "Send queued emails now" }).click();
    await page.getByText("Sent 3, failed 0.").waitFor();

    assert.equal(await page.getByLabel("Mailbox password").inputValue(), "", "the password is never filled in");
    await page.getByLabel("Outgoing mail server (host)").fill("bad host!");
    await page.getByRole("button", { name: "Save settings" }).click();
    await page.getByText("Enter the outgoing mail server, for example mail.paxofi.com.").waitFor();
    await page.getByLabel("Outgoing mail server (host)").fill("mail.paxofi.com");
    await page.getByLabel("Mailbox password").fill("New mailbox pass 1");
    await page.getByRole("button", { name: "Save settings" }).click();
    await page.getByText(/^Saved\./).waitFor();
    const last = state.mailSaves.at(-1);
    assert.equal(last.host, "mail.paxofi.com");
    assert.equal(last.password, "New mailbox pass 1");
    assert.equal(last.transport, "", "fields left on the .env setting are sent empty");
    await page.context().close();
  });

  test("changing your password checks the confirmation and shows API errors by the field", async () => {
    const page = await newPage();
    await fakeAdminApi(page, { signedIn: true });
    await page.goto(`${BASE}/admin/account`);
    await page.getByRole("heading", { name: "Change password" }).waitFor();
    await assertAccessible(page, "on my account");

    await page.getByLabel("Current password").fill("not my password");
    await page.getByLabel("New password", { exact: true }).fill("a brand new passphrase");
    await page.getByLabel("Confirm new password").fill("a different passphrase");
    await page.getByRole("button", { name: "Change password" }).click();
    await page.getByText("The new passwords do not match.").waitFor();

    await page.getByLabel("Confirm new password").fill("a brand new passphrase");
    await page.getByRole("button", { name: "Change password" }).click();
    await page.getByText("Your current password is incorrect.").waitFor();
    assert.equal(await page.getByLabel("Current password").getAttribute("aria-invalid"), "true");

    await page.getByLabel("Current password").fill(PASSWORD);
    await page.getByRole("button", { name: "Change password" }).click();
    await page.getByText("Your password has been changed.").waitFor();
    await page.context().close();
  });

  test("signing out ends the session and returns to sign in", async () => {
    const page = await newPage();
    const api = await fakeAdminApi(page);
    await signIn(page);
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.waitForURL(/\/admin\/login\?signed_out=1/);
    await page.getByText("You have signed out.").waitFor();
    assert.ok(api.calls.some((c) => c.method === "DELETE" && c.path === "/session"));
    assert.equal(api.signedIn, false);
    await page.context().close();
  });

  test("first-time setup creates the administrator with the setup code", async () => {
    const page = await newPage();
    const api = await fakeAdminApi(page, { setupAvailable: true });
    await page.goto(`${BASE}/admin/login`);
    await page.getByRole("link", { name: "Set up the first administrator" }).click();
    await page.waitForURL(`${BASE}/admin/setup`);
    await page.getByLabel("Setup code").waitFor();
    await assertAccessible(page, "on setup");

    await page.getByLabel("Setup code").fill("s".repeat(32));
    await page.getByLabel("Your name").fill(ADMIN.display_name);
    await page.getByLabel("Email").fill(ADMIN.email);
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("button", { name: "Create administrator" }).click();
    await page.waitForURL(`${BASE}/admin/overview`);
    assert.ok(api.calls.some((c) => c.method === "POST" && c.path === "/setup"));
    await page.context().close();
  });

  test("with two-factor on, sign-in asks for the authenticator code", async () => {
    const page = await newPage();
    const api = await fakeAdminApi(page, { twoFactor: "on" });
    await page.goto(`${BASE}/admin/login?next=${encodeURIComponent("/admin/audit")}`);
    await page.getByLabel("Email").fill(ADMIN.email);
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();

    await page.getByRole("heading", { name: "Enter your code" }).waitFor();
    assert.equal(await page.getByLabel("Authenticator code").getAttribute("autocomplete"), "one-time-code");
    await page.getByText("Lost your phone? Enter one of your recovery codes instead.").waitFor();
    await assertAccessible(page, "on the code step");

    await page.getByLabel("Authenticator code").fill("000000");
    await page.getByRole("button", { name: "Verify and sign in" }).click();
    await page.getByText("That code is not valid.").waitFor();
    assert.equal(await page.getByLabel("Authenticator code").getAttribute("aria-invalid"), "true");

    await page.getByLabel("Authenticator code").fill("123456");
    await page.getByRole("button", { name: "Verify and sign in" }).click();
    await page.waitForURL(`${BASE}/admin/audit`);
    assert.ok(api.calls.some((c) => c.path === "/session/mfa" && c.body.code === "123456"));
    await page.context().close();
  });

  test("a session still waiting for its code is sent back to the code step", async () => {
    const page = await newPage();
    const api = await fakeAdminApi(page, { twoFactor: "on" });
    api.pending = true;
    await page.goto(`${BASE}/admin/enquiries`);
    await page.waitForURL(/\/admin\/login\?next=%2Fadmin%2Fenquiries&mfa=1/);
    await page.getByLabel("Authenticator code").fill("abcde-fghjk");
    await page.getByRole("button", { name: "Verify and sign in" }).click();
    await page.waitForURL(`${BASE}/admin/enquiries`);
    await page.context().close();
  });

  test("an administrator without two-factor sets it up before anything else", async () => {
    const page = await newPage();
    await fakeAdminApi(page, { signedIn: true, twoFactor: "enrol" });
    await page.goto(`${BASE}/admin/enquiries`);
    await page.waitForURL(`${BASE}/admin/account/two-factor`);
    await page.getByText("Administrators must use two-factor sign-in.").waitFor();
    const nav = page.getByRole("navigation", { name: "Staff area" });
    assert.equal(await nav.getByRole("link", { name: "Enquiries" }).count(), 0, "only My account while enrolling");

    await page.getByRole("button", { name: "Set up two-factor sign-in" }).click();
    const qr = page.getByRole("img", { name: "QR code to add Paxofi to your authenticator app" });
    await qr.waitFor();
    assert.match(await qr.getAttribute("src"), /^data:image\/svg\+xml;utf8,/);
    await page.getByText("JBSW Y3DP EHPK 3PXP").waitFor();
    await assertAccessible(page, "on two-factor set-up");

    await page.getByLabel("6-digit code").fill("111111");
    await page.getByRole("button", { name: "Turn on two-factor sign-in" }).click();
    await page.getByText("That code does not match.").waitFor();
    await page.getByLabel("6-digit code").fill("654321");
    await page.getByRole("button", { name: "Turn on two-factor sign-in" }).click();

    await page.getByRole("heading", { name: "Save your recovery codes" }).waitFor();
    assert.equal(await page.locator(".admin-codes li").count(), 10);
    const done = page.getByRole("button", { name: "Done" });
    assert.equal(await done.isDisabled(), true, "Done waits for the saved checkbox");
    await assertAccessible(page, "on recovery codes");
    await page.getByLabel("I have saved my recovery codes").check();
    await done.click();
    await page.getByText("Recovery codes left:").waitFor();
    await nav.getByRole("link", { name: "Enquiries" }).waitFor();
    await page.context().close();
  });

  test("administrators can reset another person's two-factor", async () => {
    const page = await newPage();
    const api = await fakeAdminApi(page, { signedIn: true });
    await page.goto(`${BASE}/admin/users`);
    await page.getByText("Two-factor on").first().waitFor();
    await page.getByText("Edit Ben Business").click();
    await page.getByRole("button", { name: "Reset two-factor for Ben Business" }).click();
    await page.getByText("Two-factor sign-in was reset for Ben Business.").waitFor();
    assert.ok(api.calls.some((c) => c.method === "POST" && c.path === `/users/${BD.id}/two-factor/reset`));
    await page.context().close();
  });

  test("first-time setup says when the staff service cannot be reached", async () => {
    const page = await newPage();
    await fakeAdminApi(page, { setupStatus: "down" });
    await page.goto(`${BASE}/admin/setup`);
    await page.getByText("The staff service could not be reached").waitFor();
    assert.equal(await page.getByText("Setup is not available").count(), 0);
    await page.context().close();
  });

  test("administrators edit a product with a live preview, then publish it", async () => {
    const page = await newPage();
    const api = await fakeAdminApi(page, { signedIn: true });
    await page.goto(`${BASE}/admin/content`);
    await page.getByRole("link", { name: "Paxofi Pay" }).click();
    await page.getByRole("heading", { name: "Paxofi Pay", level: 1 }).waitFor();
    await page.getByText("Shown on the website").waitFor();
    await assertAccessible(page, "on the content editor");

    await page.getByLabel("Summary").fill("Payments you can rely on, with recovery built in.");
    await page.locator(".admin-preview").getByText("Payments you can rely on, with recovery built in.").waitFor();

    await page.getByRole("button", { name: "Publish" }).click();
    await page.getByText("Published. The website shows the new version now.").waitFor();
    const order = api.calls.filter((c) => c.path.startsWith("/catalog/products/") && c.method === "POST").map((c) => c.path.split("/").pop());
    assert.deepEqual(order, ["draft", "publish"], "saves the form, then publishes it");
    await page.getByText("Restore as draft").waitFor();

    await page.getByRole("button", { name: "Hide from website" }).click();
    await page.getByText("Hidden from the website.").waitFor();
    await page.context().close();
  });

  test("Business Development saves drafts but cannot publish", async () => {
    const page = await newPage();
    await fakeAdminApi(page, { user: BD, signedIn: true });
    await page.goto(`${BASE}/admin/content`);
    await page.getByRole("link", { name: "Paxofi Pay" }).click();
    await page.getByLabel("Summary").waitFor();
    assert.equal(await page.getByRole("button", { name: "Publish" }).count(), 0);
    assert.equal(await page.getByRole("button", { name: /from website|on website/ }).count(), 0);

    await page.getByLabel("Summary").fill("short");
    await page.getByRole("button", { name: "Save draft" }).click();
    await page.getByText("Enter 10 to 300 characters.").waitFor();
    await page.getByLabel("Summary").fill("Wording proposed by business development.");
    await page.getByRole("button", { name: "Save draft" }).click();
    await page.getByText("Draft saved. An administrator will publish it.").waitFor();
    await page.getByText(/Unpublished changes saved .* by Ben Business/).waitFor();
    await page.context().close();
  });

  test("a new service is added hidden and opens in the editor", async () => {
    const page = await newPage();
    await fakeAdminApi(page, { signedIn: true });
    await page.goto(`${BASE}/admin/content`);
    await page.getByRole("button", { name: "Services" }).click();
    await page.getByRole("link", { name: "Add a service" }).click();
    await page.waitForURL(`${BASE}/admin/content/services/new`);
    assert.equal(await page.getByLabel("Label (optional)").count(), 0, "services have no label");
    await page.getByLabel("Name").fill("Data & AI Engineering");
    await page.getByLabel("Icon").selectOption("database");
    await page.getByLabel("Summary").fill("Data platforms and practical AI features.");
    await assertAccessible(page, "on add content");
    await page.getByRole("button", { name: "Add service (hidden)" }).click();
    await page.waitForURL(/\/admin\/content\/services\/9b0f3a0e/);
    await page.getByText("Hidden from the website").first().waitFor();
    await page.context().close();
  });

  test("staff upload pictures and documents to the media library", async () => {
    const page = await newPage();
    const api = await fakeAdminApi(page, { signedIn: true });
    await page.goto(`${BASE}/admin/media`);
    await page.getByRole("heading", { name: "Media", level: 1 }).waitFor();
    assert.equal(await page.getByRole("link", { name: "Media" }).getAttribute("aria-current"), "page");
    await page.getByText("Used by Paxofi Pay (product)").waitFor();
    await page.getByText("The server currently accepts files up to 8 MB.").waitFor();
    await assertAccessible(page, "on the media library");

    const file = page.getByLabel("File", { exact: true });
    await file.setInputFiles({ name: "setup.exe", mimeType: "application/octet-stream", buffer: Buffer.from("MZ") });
    await page.getByRole("button", { name: "Upload" }).click();
    await page.getByText("This type of file is not accepted.", { exact: false }).first().waitFor();

    await file.setInputFiles({ name: "Pay on a phone.png", mimeType: "image/png", buffer: PNG });
    await page.getByRole("button", { name: "Upload" }).click();
    await page.getByText("Describe the picture in a few words.").waitFor();
    assert.equal(api.calls.filter((c) => c.path === "/media" && c.method === "POST").length, 1, "no request without a description");
    await page.getByLabel("Description of the picture").fill("Paxofi Pay on a phone");
    await page.getByRole("button", { name: "Upload" }).click();
    await page.getByText("Pay-on-a-phone.png uploaded.").waitFor();
    const thumb = page.locator(".media-card").first().locator("img");
    await thumb.scrollIntoViewIfNeeded();
    // Wait for the image to finish loading (WebKit may still be fetching it), then check it decoded.
    const loaded = await thumb.evaluate((img) =>
      img.complete ? img.naturalWidth > 0 : new Promise((resolve) => {
        img.addEventListener("load", () => resolve(img.naturalWidth > 0), { once: true });
        img.addEventListener("error", () => resolve(false), { once: true });
      }),
    );
    assert.ok(loaded, "the picture loads from the API host (CSP img-src)");

    await file.setInputFiles({ name: "Price list.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") });
    assert.equal(await page.getByLabel("Title (optional)").count(), 1, "documents ask for a title, not a description");
    await page.getByRole("button", { name: "Upload" }).click();
    await page.getByText("Price-list.pdf uploaded.").waitFor();
    const upload = api.calls.find((c) => c.method === "POST" && c.path === "/media");
    assert.ok(upload, "uploaded as the request body");

    await page.getByRole("button", { name: "Documents" }).click();
    assert.equal(await page.locator(".media-card").count(), 2);
    const priceList = page.locator(".media-card", { hasText: "Price-list.pdf" });
    await priceList.getByLabel("Title").fill("Price list 2026");
    await priceList.getByRole("button", { name: "Save title" }).click();
    await page.getByText("Saved.").waitFor();

    const brochure = page.locator(".media-card", { hasText: "Paxofi-Pay-brochure.pdf" });
    assert.ok(await brochure.getByRole("button", { name: /^Delete/ }).isDisabled(), "a file in use cannot be deleted");
    await priceList.getByRole("button", { name: /^Delete/ }).click();
    await priceList.getByRole("button", { name: "Yes, delete" }).click();
    await page.getByText("Price-list.pdf deleted.").waitFor();
    assert.equal(await page.locator(".media-card").count(), 1);
    await page.context().close();
  });

  test("a product gets a picture and a brochure from the library, shown in the preview", async () => {
    const page = await newPage();
    const api = await fakeAdminApi(page, { signedIn: true });
    api.media.unshift({ id: "c0ffee00-0000-4000-8000-000000000002", kind: "image", filename: "pay.png", media_type: "image/png", format: "PNG", size_bytes: 68, width: 1200, height: 800, alt_text: "Paxofi Pay on a phone", title: null, path: "/api/v1/media/c0ffee00-0000-4000-8000-000000000002/pay.png", uploaded_by: "Ada Admin", created_at: null, used_by: [] });
    await page.goto(`${BASE}/admin/content/products/7b0f3a0e-5c1d-4f6a-9b8e-1a2c3d4e5f01`);
    await page.getByLabel("Picture (optional)").selectOption({ label: "Paxofi Pay on a phone (pay.png)" });
    await page.getByLabel("Document to download (optional)").selectOption({ label: "Paxofi Pay brochure (PDF, 1.2 MB)" });
    const preview = page.locator(".admin-preview");
    await preview.getByRole("img", { name: "Paxofi Pay on a phone" }).waitFor();
    await preview.getByRole("link", { name: "Paxofi Pay brochure (PDF, 1.2 MB)" }).waitFor();
    await assertAccessible(page, "on the editor with media");

    await page.getByRole("button", { name: "Save draft" }).click();
    await page.getByText("Draft saved.", { exact: false }).waitFor();
    const draft = api.calls.findLast((c) => c.method === "POST" && c.path.endsWith("/draft"));
    assert.equal(draft.body.image_id, "c0ffee00-0000-4000-8000-000000000002");
    assert.equal(draft.body.document_id, BROCHURE);
    await page.context().close();
  });

  test("Business Development uploads but does not delete files", async () => {
    const page = await newPage();
    await fakeAdminApi(page, { user: BD, signedIn: true });
    await page.goto(`${BASE}/admin/media`);
    await page.getByRole("heading", { name: "Paxofi-Pay-brochure.pdf" }).waitFor();
    await page.getByRole("button", { name: "Upload" }).waitFor();
    assert.equal(await page.getByRole("button", { name: /^Delete/ }).count(), 0);
    await page.context().close();
  });

  test("a forgotten password is reset with the emailed link (D-016)", async () => {
    const page = await newPage();
    const api = await fakeAdminApi(page);
    await page.goto(`${BASE}/admin/login`);
    await page.getByRole("link", { name: "Forgot your password?" }).click();
    await page.getByRole("heading", { name: "Forgot your password?" }).waitFor();
    await page.getByLabel("Email").fill("ada@paxofi.com");
    await page.getByRole("button", { name: "Email me a link" }).click();
    await page.getByText("If that address belongs to a staff account", { exact: false }).waitFor();
    await assertAccessible(page, "on forgot password");
    assert.equal(api.calls.findLast((c) => c.path === "/password-reset").body.email, "ada@paxofi.com");

    await page.goto(`${BASE}/admin/reset-password#${"a".repeat(43)}`);
    await page.getByRole("heading", { name: "Choose a new password" }).waitFor();
    assert.equal(new URL(page.url()).hash, "", "the token is removed from the address bar");
    await page.getByLabel("New password", { exact: true }).fill("A brand new phrase 7");
    await page.getByLabel("Confirm new password").fill("Something else 77");
    await page.getByRole("button", { name: "Set new password" }).click();
    await page.getByText("The two passwords do not match.").waitFor();
    await page.getByLabel("Confirm new password").fill("A brand new phrase 7");
    await page.getByRole("button", { name: "Set new password" }).click();
    await page.getByRole("heading", { name: "Password changed" }).waitFor();
    await assertAccessible(page, "after the reset");

    await page.goto("about:blank");
    await page.goto(`${BASE}/admin/reset-password#${"b".repeat(43)}`);
    await page.getByLabel("New password", { exact: true }).fill("A brand new phrase 7");
    await page.getByLabel("Confirm new password").fill("A brand new phrase 7");
    await page.getByRole("button", { name: "Set new password" }).click();
    await page.getByText("expired or was already used", { exact: false }).first().waitFor();
    await page.getByRole("link", { name: "Ask for a new link" }).waitFor();

    await page.goto("about:blank");
    await page.goto(`${BASE}/admin/reset-password`);
    await page.getByRole("heading", { name: "This link does not work" }).waitFor();
    await page.context().close();
  });

  test("staff edit a page's wording, with limits, and publish it", async () => {
    const page = await newPage();
    const api = await fakeAdminApi(page, { signedIn: true });
    await page.goto(`${BASE}/admin/content`);
    await page.getByRole("button", { name: "Page text" }).click();
    await page.getByRole("list", { name: "Pages with editable text" }).getByRole("link", { name: "Home", exact: true }).click();
    await page.getByRole("heading", { name: "Home page text" }).waitFor();
    await page.getByRole("group", { name: "Top of the page" }).waitFor();
    await assertAccessible(page, "on the page text editor");

    const lead = page.getByRole("group", { name: "Top of the page" }).getByLabel("Introduction", { exact: true });
    const field = PAGE_COPY.home.fields.find((f) => f.key === "hero_lead");
    await lead.fill("x".repeat(field.max + 5));
    await page.getByText(`Keep this to ${field.max} characters.`).waitFor();
    await lead.fill("A shorter, edited introduction.");
    await page.getByText(`31 of ${field.max} characters`).waitFor();
    await page.getByRole("button", { name: "Use original wording" }).click();
    assert.equal(await lead.inputValue(), field.default);
    await lead.fill("A shorter, edited introduction.");

    await page.getByRole("button", { name: "Publish" }).click();
    await page.getByText("Published.", { exact: false }).waitFor();
    const draft = api.calls.findLast((c) => c.method === "POST" && c.path === "/pages/home/draft");
    assert.equal(draft.body.fields.hero_lead, "A shorter, edited introduction.");
    assert.equal(Object.keys(draft.body.fields).length, PAGE_COPY.home.fields.length, "every field is sent");
    await page.getByRole("button", { name: "Restore as draft" }).waitFor();

    await page.getByRole("link", { name: "← Content" }).click();
    await page.getByRole("listitem").filter({ hasText: /Edited.*Published/s }).first().waitFor();
    await page.context().close();
  });

  test("staff edit the menu: hide a link, add one, and see link rules", async () => {
    const page = await newPage();
    const api = await fakeAdminApi(page, { signedIn: true });
    await page.goto(`${BASE}/admin/content?tab=pages`);
    await page.getByRole("list", { name: "Pages with editable text" }).getByRole("link", { name: "Menu and footer" }).click();
    await page.getByRole("heading", { name: "Menu and footer page text" }).waitFor();
    await assertAccessible(page, "on the menu and footer editor");
    const menu = page.getByRole("group", { name: "Main menu" });
    await menu.getByLabel("Menu item 4: name").fill("");
    await menu.getByLabel("Menu item 4: link").fill("");
    await menu.getByLabel("Menu item 5: name").fill("Blog");
    await menu.getByLabel("Menu item 5: link").fill("https://blog.paxofi.com/");
    await menu.getByLabel("Menu item 5: link").and(page.locator('[aria-describedby]')).waitFor();
    await page.getByText("A page on this site such as /about", { exact: false }).first().waitFor();
    await page.getByRole("button", { name: "Save draft" }).click();
    await page.getByText("Draft saved.", { exact: false }).waitFor();
    const draft = api.calls.findLast((c) => c.method === "POST" && c.path === "/pages/site/draft");
    assert.deepEqual([draft.body.fields.menu_4_label, draft.body.fields.menu_5_label, draft.body.fields.menu_5_link], ["", "Blog", "https://blog.paxofi.com/"]);
    await page.context().close();
  });

  test("Business Development saves page text but cannot publish it", async () => {
    const page = await newPage();
    await fakeAdminApi(page, { user: BD, signedIn: true });
    await page.goto(`${BASE}/admin/content/pages/contact`);
    await page.getByRole("heading", { name: "Contact page text" }).waitFor();
    assert.equal(await page.getByRole("button", { name: "Publish" }).count(), 0);
    await page.getByRole("button", { name: "Save draft" }).click();
    await page.getByText("Draft saved. An administrator will publish it.").waitFor();
    await page.context().close();
  });

  test("staff see visitor analytics with a chart, tables and a period switch", async () => {
    const page = await newPage();
    const api = await fakeAdminApi(page, { signedIn: true });
    await page.goto(`${BASE}/admin/analytics`);
    await page.getByRole("heading", { name: "Analytics", level: 1 }).waitFor();
    assert.equal(await page.getByRole("link", { name: "Analytics" }).getAttribute("aria-current"), "page");
    await page.getByRole("img", { name: /Page views per day, 30 days/ }).waitFor();
    await page.getByRole("cell", { name: "Home" }).or(page.getByRole("rowheader", { name: "Home" })).first().waitFor();
    await page.getByText("google.com").waitFor();
    await assertAccessible(page, "on analytics");

    await page.getByRole("img", { name: /Page views per day/ }).hover();
    await page.locator(".chart-tooltip").getByText(/page views/).waitFor();

    await page.getByRole("button", { name: "Last 7 days" }).click();
    await page.getByRole("img", { name: /Page views per day, 7 days/ }).waitFor();
    assert.ok(api.calls.some((c) => c.path === "/analytics"), "report loaded from the API");
    await page.getByText("Show as a table").click();
    assert.equal(await page.locator(".chart-table tbody tr").count(), 7);
    await page.context().close();
  });

  test("Business Development without analytics.read does not see Analytics", async () => {
    const page = await newPage();
    await fakeAdminApi(page, { user: { ...BD, permissions: ["content.edit", "enquiries.read"] }, signedIn: true });
    await page.goto(`${BASE}/admin/enquiries`);
    await page.locator("h1").waitFor();
    assert.equal(await page.getByRole("link", { name: "Analytics" }).count(), 0);
    await page.context().close();
  });

  test("on a phone the staff area fits the screen", async () => {
    const page = await newPage({ viewport: { width: 360, height: 740 } });
    await fakeAdminApi(page, { signedIn: true });
    for (const path of ["/admin/overview", "/admin/enquiries", "/admin/enquiries/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", "/admin/users", "/admin/account", "/admin/content", "/admin/content/products/7b0f3a0e-5c1d-4f6a-9b8e-1a2c3d4e5f01", "/admin/media", "/admin/analytics", "/admin/content/pages/home"]) {
      await page.goto(BASE + path);
      await page.locator("h1").waitFor();
      await page.waitForLoadState("networkidle");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(overflow <= 0, `${path} scrolls sideways by ${overflow}px`);
    }
    await page.context().close();
  });
});
