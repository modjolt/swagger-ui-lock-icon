// Drives the built Swagger UI bundle in headless Chrome against a fixed test API (specs.mjs, offline),
// as OpenAPI 3.0 and as Swagger 2.0, and reads the padlocks a person sees.
//
//   node lock.mjs shown      secured operations and the Authorize button show a CLOSED padlock (label
//                            "authorization button locked") until authorized, an OPEN one after
//                            authorizing through the real Authorize dialog, and closed again after
//                            Logout                                                            (proof)
//   node lock.mjs unchanged  the whole page with every padlock button masked, in 10 states per spec
//                            (collapsed list, unsecured and secured operations expanded, Try it out,
//                            models, the Authorize dialog before/after, after authorizing, after
//                            logout, a padlock dialog), is DOM-identical to stock v5.36.0     (guard)
//   node lock.mjs record     writes stock-dom.json (run on stock only)
//
// Needs the bundle built into $MODJOLT_BUILD/app (the build command does that) and CHROME set to a
// Chrome or Chromium binary (no fallback).
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { oas3, swagger2, secured, unsecured, demo } from "./specs.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const mode = process.argv[2];
if (!["shown", "unchanged", "record"].includes(mode)) {
  console.error("usage: node lock.mjs shown|unchanged|record");
  process.exit(2);
}
const ROOT = path.join(process.env.MODJOLT_BUILD || process.env.APEX_BUILD || "", "app");
if (!fs.existsSync(path.join(ROOT, "swagger-ui-bundle.js"))) {
  console.error(`no built bundle at ${ROOT} (run the build first)`);
  process.exit(2);
}
if (!process.env.CHROME || !fs.existsSync(process.env.CHROME)) {
  console.error("CHROME is not set to a Chrome or Chromium binary");
  process.exit(2);
}
const BASELINE = path.join(HERE, "stock-dom.json");

// The two padlock drawings Swagger UI ships (src/core/plugins/icons/components/lock.jsx, unlock.jsx):
// the closed shackle ends in "M12 8H8V5.199...", the open one has "V6h2v-.801".
const CLOSED = "M12 8H8V5.199";
const OPEN = "V6h2v-.801";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let done = false;
const fail = (msg) => { console.error(`FAIL: ${msg}`); cleanup(); process.exit(1); };

// ---- a tiny static server: the built bundle, a test page and the two specs ----------------
const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Swagger UI</title>
<link rel="stylesheet" href="/swagger-ui.css"></head><body><div id="swagger-ui"></div>
<script src="/swagger-ui-bundle.js"></script><script>
const spec = new URLSearchParams(location.search).get("spec");
window.ui = SwaggerUIBundle({ url: "/specs/" + spec + ".json", dom_id: "#swagger-ui",
  presets: [SwaggerUIBundle.presets.apis], layout: "BaseLayout", deepLinking: false });
</script></body></html>`;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".map": "application/json" };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p === "/check.html") { res.writeHead(200, { "content-type": "text/html" }); return res.end(PAGE); }
  if (p === "/specs/oas3.json" || p === "/specs/swagger2.json") {
    res.writeHead(200, { "content-type": "application/json" });
    return res.end(JSON.stringify(p.includes("oas3") ? oas3 : swagger2));
  }
  const file = path.join(ROOT, path.normalize(p));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${server.address().port}`;

// ---- headless Chrome over the DevTools protocol ----------------------------------------
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "lock-chrome-"));
const chrome = spawn(process.env.CHROME, [
  // --no-sandbox: the check already runs inside the operating-system sandbox
  "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-crash-reporter", "--disable-breakpad",
  "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-background-networking",
  "--disable-sync", "--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=1200,900",
  `--user-data-dir=${profile}`, "--remote-debugging-port=0", "about:blank",
], { stdio: ["ignore", "ignore", "pipe"] });
let chromeErr = "";
chrome.stderr.on("data", (d) => (chromeErr += d));
function cleanup() {
  done = true;
  try { chrome.kill("SIGKILL"); } catch {}
  try { server.close(); } catch {}
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
}
process.on("exit", cleanup);
process.on("unhandledRejection", (e) => fail(String(e?.stack || e)));
process.on("uncaughtException", (e) => fail(String(e?.stack || e)));
setTimeout(() => fail("timed out"), 280_000);
chrome.on("exit", (code, sig) => { if (!done) fail(`Chrome stopped (${code ?? sig}): ${chromeErr.slice(-800)}`); });

let port;
for (let i = 0; i < 300 && !port; i++) {
  const f = path.join(profile, "DevToolsActivePort");
  if (fs.existsSync(f)) port = fs.readFileSync(f, "utf8").split("\n")[0].trim() || undefined;
  if (!port) await sleep(100);
}
if (!port) fail(`Chrome did not start: ${chromeErr.slice(-500)}`);
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const page = targets.find((t) => t.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let nextId = 1;
const pending = new Map();
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
  }
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = nextId++;
  const timer = setTimeout(() => { pending.delete(id); reject(new Error(`no answer from Chrome to ${method}`)); }, 20_000);
  pending.set(id, { resolve: (v) => { clearTimeout(timer); resolve(v); }, reject: (e) => { clearTimeout(timer); reject(e); } });
  ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
const waitFor = async (expr, what, ms = 60_000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { if (await evaluate(`!!(${expr})`)) return; } catch {}
    await sleep(200);
  }
  let state = "";
  try { state = await evaluate(`location.href + " | " + document.querySelectorAll(".opblock").length + " operations | " + (document.body.innerText || "").replace(/\\s+/g, " ").slice(0, 300)`); } catch (e) { state = String(e); }
  fail(`waited ${ms / 1000}s for ${what} (page: ${state})`);
};
const click = async (x, y) => {
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  await sleep(350);
};
const clickEl = async (elExpr, what) => {
  const box = await evaluate(`(() => { const el = (${elExpr}); if (!el) return null;
    el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  if (!box) fail(`could not find ${what}`);
  await click(box.x, box.y);
};
const typeInto = async (elExpr, text, what) => {
  await clickEl(elExpr, what);
  await send("Input.insertText", { text });
  await sleep(150);
};
await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 900, deviceScaleFactor: 1, mobile: false });

// helpers that run in the page
const H = `
  const norm = (s) => (s || "").replace(/[\\s,\\u200b]+/g, " ").trim();
  const ops = () => [...document.querySelectorAll(".opblock")];
  const label = (op) => norm(op.querySelector(".opblock-summary-method")?.textContent) + " " +
    norm(op.querySelector(".opblock-summary-path")?.textContent).replace(/ /g, "");
  const findOp = (k) => ops().find((op) => label(op) === k);
  const authBox = (scheme) => [...document.querySelectorAll(".dialog-ux .auth-container")]
    .find((c) => scheme === "basic_auth" ? /basic_auth|Basic authorization/.test(c.textContent) : /api_key/.test(c.textContent));
`;
const nOps = Object.keys(secured).length + unsecured.length;
const load = async (spec) => {
  await send("Page.navigate", { url: `${origin}/check.html?spec=${spec}` });
  await waitFor(`(() => { ${H} return ops().length === ${nOps} && !!document.querySelector(".btn.authorize"); })()`, `the ${spec} operations`);
  await sleep(500);
};

// What a padlock shows: which drawing, its label, its class, and whether it can be seen.
const readLock = (k) => evaluate(`(() => { ${H}
  const btn = ${k === "top" ? `document.querySelector(".btn.authorize")` : `findOp(${JSON.stringify(k)})?.querySelector(".authorization__btn")`};
  if (!btn) return null;
  const svg = btn.querySelector("svg"); const d = svg?.querySelector("path")?.getAttribute("d") || "";
  const r = svg ? svg.getBoundingClientRect() : { width: 0, height: 0 };
  const cs = svg ? getComputedStyle(svg) : null;
  return { shape: d.includes(${JSON.stringify(CLOSED)}) ? "closed" : d.includes(${JSON.stringify(OPEN)}) ? "open" : "unknown",
    label: btn.getAttribute("aria-label"), cls: (svg?.getAttribute("class") || "") + " | " + btn.className,
    visible: !!cs && r.width > 0 && r.height > 0 && cs.visibility === "visible" && cs.display !== "none" && Number(cs.opacity) > 0 };
})()`);

const openAuthorize = async () => {
  await clickEl(`document.querySelector(".btn.authorize")`, "the Authorize button");
  await waitFor(`document.querySelector(".dialog-ux .modal-ux") && document.querySelectorAll(".dialog-ux .auth-container").length >= 2`, "the Authorize dialog", 15_000);
  await sleep(300);
};
const closeDialog = async () => {
  await clickEl(`document.querySelector(".dialog-ux .close-modal")`, "the dialog's close button");
  await waitFor(`!document.querySelector(".dialog-ux")`, "the dialog to close", 15_000);
  await sleep(200);
};
const authorizeScheme = async (scheme) => {
  if (scheme === "api_key") {
    await typeInto(`(() => { ${H} return authBox("api_key").querySelector("input"); })()`, demo.apiKey, "the api_key field");
  } else {
    await typeInto(`(() => { ${H} return authBox("basic_auth").querySelector("input:not([type=password])"); })()`, demo.user, "the username field");
    await typeInto(`(() => { ${H} return authBox("basic_auth").querySelector("input[type=password]"); })()`, demo.password, "the password field");
  }
  await clickEl(`(() => { ${H} return authBox(${JSON.stringify(scheme)}).querySelector("button.authorize"); })()`, `the ${scheme} Authorize button`);
  await waitFor(`(() => { ${H} const b = authBox(${JSON.stringify(scheme)}); return b && [...b.querySelectorAll("button")].some((x) => x.textContent.trim() === "Logout"); })()`, `${scheme} to be authorized`, 15_000);
  await sleep(200);
};
const logoutScheme = async (scheme) => {
  await clickEl(`(() => { ${H} return [...authBox(${JSON.stringify(scheme)}).querySelectorAll("button")].find((x) => x.textContent.trim() === "Logout"); })()`, `the ${scheme} Logout button`);
  await waitFor(`(() => { ${H} const b = authBox(${JSON.stringify(scheme)}); return b && !!b.querySelector("button.authorize"); })()`, `${scheme} to be logged out`, 15_000);
  await sleep(200);
};

if (mode === "shown") {
  const expectAll = async (spec, when, authorized) => {
    // a secured operation is authorized once every scheme it needs is authorized
    const rows = Object.entries(secured).map(([k, need]) => [k, need.every((s) => authorized.includes(s))]);
    rows.push(["top", authorized.length > 0]);
    for (const [k, isAuth] of rows) {
      const what = k === "top" ? "the top Authorize button" : `secured ${k}`;
      const want = isAuth ? { shape: "open", label: "authorization button unlocked" } : { shape: "closed", label: "authorization button locked" };
      const got = await readLock(k);
      if (!got) fail(`${spec} ${when}: ${what} has no padlock`);
      const state = isAuth ? "authorized" : "not authorized";
      if (got.shape !== want.shape) fail(`${spec} ${when}: ${what} (${state}) shows the ${got.shape} padlock${k === "top" ? "" : ` (label "${got.label}")`}, expected the ${want.shape} padlock`);
      if (k !== "top" && got.label !== want.label) fail(`${spec} ${when}: ${what} (${state}) is labelled "${got.label}", expected "${want.label}"`);
      if (!got.visible) fail(`${spec} ${when}: the padlock of ${what} is not visible`);
    }
    for (const k of unsecured) {
      if (await readLock(k)) fail(`${spec} ${when}: unsecured ${k} shows a padlock`);
    }
  };
  for (const spec of ["oas3", "swagger2"]) {
    await load(spec);
    await expectAll(spec, "before authorizing", []);
    await openAuthorize();
    await authorizeScheme("api_key");
    await closeDialog();
    await expectAll(spec, "after authorizing api_key", ["api_key"]);
    await openAuthorize();
    await authorizeScheme("basic_auth");
    await closeDialog();
    await expectAll(spec, "after authorizing api_key and basic_auth", ["api_key", "basic_auth"]);
    await openAuthorize();
    await logoutScheme("api_key");
    await closeDialog();
    await expectAll(spec, "after logging out of api_key", ["basic_auth"]);
    await openAuthorize();
    await logoutScheme("basic_auth");
    await closeDialog();
    await expectAll(spec, "after logging out of both", []);
    console.log(`ok ${spec}: secured operations and the Authorize button show the closed padlock ("locked") until authorized, the open one ("unlocked") once every scheme they need is authorized, closed again after logout; partial authorization keeps DELETE closed; unsecured operations have no padlock`);
  }
  cleanup();
  process.exit(0);
}

// ---- unchanged / record: the whole page, padlock buttons masked ----------------------------
// Swagger UI gives the example/schema tabs random ids (7 base64 chars + "="); they are numbered in order
// of appearance. Typed values (a property, not an attribute) are copied into data-live-value.
const normIds = (html) => {
  const seen = new Map();
  return html.replace(/="([A-Za-z0-9+\/]{7}=)"/g, (_, v) => {
    if (!seen.has(v)) seen.set(v, `rid-${seen.size + 1}`);
    return `="${seen.get(v)}"`;
  });
};
const pageHtml = async () => normIds(await evaluate(`(() => {
  const live = document.querySelector("#swagger-ui");
  const root = live.cloneNode(true);
  const fields = "input, select, textarea";
  const a = [...live.querySelectorAll(fields)], b = [...root.querySelectorAll(fields)];
  a.forEach((el, i) => b[i].setAttribute("data-live-value", el.type === "checkbox" ? String(el.checked) : el.value));
  for (const b of root.querySelectorAll(".authorization__btn")) b.replaceWith(document.createComment("padlock"));
  for (const b of root.querySelectorAll(".btn.authorize")) {
    if (b.closest(".dialog-ux")) continue; // the dialog's own Authorize buttons are compared as they are
    b.replaceWith(document.createComment("authorize-button"));
  }
  const dlg = document.querySelector(".dialog-ux");
  return root.outerHTML + (dlg && !root.querySelector(".dialog-ux") ? dlg.outerHTML : "");
})()`));
const expand = async (k) => {
  await clickEl(`(() => { ${H} return findOp(${JSON.stringify(k)}).querySelector(".opblock-summary-control"); })()`, `the summary of ${k}`);
  await waitFor(`(() => { ${H} const op = findOp(${JSON.stringify(k)}); return op.classList.contains("is-open") && !!op.querySelector(".opblock-body"); })()`, `${k} to expand`);
  await sleep(300);
};
const collapse = async (k) => {
  await clickEl(`(() => { ${H} return findOp(${JSON.stringify(k)}).querySelector(".opblock-summary-control"); })()`, `the summary of ${k}`);
  await waitFor(`(() => { ${H} return !findOp(${JSON.stringify(k)}).classList.contains("is-open"); })()`, `${k} to collapse`);
  await sleep(200);
};
const snapshot = async () => {
  const out = {};
  for (const spec of ["oas3", "swagger2"]) {
    await load(spec);
    out[`${spec} 01 page, all collapsed`] = await pageHtml();
    // unsecured operation with query parameters: expanded, then Try it out with a value typed
    await expand("GET /pets");
    out[`${spec} 02 GET /pets expanded (parameters, responses)`] = await pageHtml();
    await clickEl(`(() => { ${H} return findOp("GET /pets").querySelector(".try-out__btn"); })()`, "Try it out on GET /pets");
    await waitFor(`(() => { ${H} return !!findOp("GET /pets").querySelector(".execute"); })()`, "Try it out to open");
    await typeInto(`(() => { ${H} return findOp("GET /pets").querySelector(".parameters input[type=text], .parameters input:not([type])"); })()`, "5", "the limit field");
    out[`${spec} 03 GET /pets Try it out`] = await pageHtml();
    await clickEl(`(() => { ${H} return findOp("GET /pets").querySelector(".try-out__btn"); })()`, "Cancel on GET /pets");
    await collapse("GET /pets");
    // a secured operation expanded (its padlock is masked)
    await expand("POST /pets");
    out[`${spec} 04 POST /pets expanded`] = await pageHtml();
    await collapse("POST /pets");
    // models / schemas: open the Pet model
    await clickEl(`(() => { const m = [...document.querySelectorAll("section.models .model-container")].find((c) => /Pet/.test(c.textContent) && !/Health/.test(c.textContent)); return m && (m.querySelector(".model-box-control") || m.querySelector("button") || m); })()`, "the Pet model");
    await sleep(500);
    out[`${spec} 05 Pet model opened`] = await pageHtml();
    // Authorize dialog before, during and after
    await openAuthorize();
    out[`${spec} 06 Authorize dialog`] = await pageHtml();
    await authorizeScheme("api_key");
    out[`${spec} 07 Authorize dialog, api_key authorized`] = await pageHtml();
    await closeDialog();
    out[`${spec} 08 page, api_key authorized`] = await pageHtml();
    await openAuthorize();
    await logoutScheme("api_key");
    await closeDialog();
    out[`${spec} 09 page after logout`] = await pageHtml();
    // a padlock dialog
    await clickEl(`(() => { ${H} return findOp("DELETE /pets/{petId}").querySelector(".authorization__btn"); })()`, "the DELETE padlock");
    await waitFor(`document.querySelector(".dialog-ux .modal-ux")`, "the padlock dialog", 15_000);
    await sleep(300);
    out[`${spec} 10 DELETE padlock dialog`] = await pageHtml();
    await closeDialog();
  }
  return out;
};

const got = await snapshot();
if (mode === "record") {
  fs.writeFileSync(BASELINE, JSON.stringify(got, null, 1) + "\n");
  console.log(`recorded ${Object.keys(got).length} stock DOM snapshots in ${BASELINE}`);
  cleanup(); process.exit(0);
}
const base = JSON.parse(fs.readFileSync(BASELINE, "utf8"));
const bad = [];
for (const [k, html] of Object.entries(base)) {
  if (got[k] !== html) {
    const a = got[k] || ""; let i = 0;
    while (i < a.length && a[i] === html[i]) i++;
    bad.push(`${k}: differs from stock at char ${i}: stock "${html.slice(Math.max(0, i - 60), i + 80)}" vs now "${a.slice(Math.max(0, i - 60), i + 80)}"`);
  }
}
if (Object.keys(got).length !== Object.keys(base).length) bad.push(`took ${Object.keys(got).length} snapshots, stock has ${Object.keys(base).length}`);
if (bad.length) fail(bad.join("\n"));
console.log(`ok: ${Object.keys(base).length} whole-page DOM snapshots (padlock buttons masked) equal stock v5.36.0: collapsed list, GET /pets expanded and in Try it out, POST /pets expanded, Pet model, Authorize dialog before and after authorizing, page authorized and after logout, padlock dialog; OpenAPI 3.0 and Swagger 2.0`);
cleanup();
process.exit(0);
