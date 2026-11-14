// Smoke test: mock monday API, start server.js, load the page in Chromium, check live views render.
const http = require("http");
const { spawn } = require("child_process");
const path = require("path");

const fail = m => { console.error("FAIL: " + m); process.exit(1); };
const d = (days) => { const t = new Date(); t.setDate(t.getDate() + days); return t.toISOString().slice(0, 10); };
const item = (id, name, g, c) => ({ id: String(id), name, group: { id: g }, column_values: Object.entries(c).map(([k, v]) => ({ id: k, text: v })) });
const PAGE1 = [
  item(1, "Walter W", "duplicate_of_clubs", { status: "Booked (Deposit Paid)", event_type: "Wedding", color_mm5y9kk8: "Wedding", enter_event_date: d(21), text5: "walter@example.com", text1: "0400000001", location: "Perth", text66: "6pm", numbers: "2000" }),
  item(2, "Gary G", "new_group87023", { status: "Offer", event_type: "Birthday", color_mm5y9kk8: "General", enter_event_date: d(60), date7: d(-2), text5: "gary@example.com" }),
  item(3, "Bad Date", "gig", { status: "Enquiry", event_type: "Corporate", color_mm5y9kk8: "", enter_event_date: "2124-01-01 10:00", text5: "not-an-email" }),
  item(4, "Garbage", "gig", { status: "Enquiry", event_type: "Club", enter_event_date: "soon-ish", text5: "" }),
  item(5, "Past", "duplicate_of_clubs", { status: "Fully Paid", event_type: "Wedding", color_mm5y9kk8: "General", enter_event_date: d(-10), text5: "walter@example.com" })
];
const PAGE2 = [item(6, "Carley C", "duplicate_of_clubs", { status: "Booked (No deposit)", event_type: "Club", color_mm5y9kk8: "Festival/Club", enter_event_date: d(5), text5: "carley@example.com" })];

let mutations = 0;
const mock = http.createServer((req, res) => {
  let b = ""; req.on("data", c => b += c); req.on("end", () => {
    const q = JSON.parse(b);
    if (/mutation/i.test(q.query)) mutations++;
    const data = q.query.includes("next_items_page") ? { next_items_page: { cursor: null, items: PAGE2 } } : { boards: [{ items_page: { cursor: "c1", items: PAGE1 } }] };
    res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify({ data }));
  });
});

(async () => {
  await new Promise(r => mock.listen(0, r));
  const PORT = 3456;
  const srv = spawn(process.execPath, [path.join(__dirname, "..", "server.js")], { env: { ...process.env, PORT, MONDAY_API_TOKEN: "test-token", MONDAY_API_URL: "http://127.0.0.1:" + mock.address().port, APP_PASSWORD: "" }, stdio: "inherit" });
  const base = "http://127.0.0.1:" + PORT;
  for (let i = 0; i < 30; i++) { try { await fetch(base + "/api/health"); break; } catch (e) { await new Promise(r => setTimeout(r, 200)); } }
  const stop = (code) => { srv.kill(); mock.close(); process.exit(code); };
  try {
    const h = await (await fetch(base + "/api/health")).json(); if (!h.token) fail("health token");
    const m = await fetch(base + "/api/monday", { method: "POST", body: JSON.stringify({ query: "mutation { x }" }) }); if (m.status !== 400 || mutations) fail("mutation not blocked");
    if ((await fetch(base + "/server.js")).status !== 404) fail("server.js exposed");
    if ((await fetch(base + "/data/emails.json")).status !== 200) fail("data not served");
    if ((await fetch(base + "/versions/automation-map-v3.1.html")).status !== 200) fail("versions not served");
    const { chromium } = require("playwright");
    const br = await chromium.launch(); const pg = await br.newPage(); const errs = [];
    pg.on("pageerror", e => errs.push(String(e))); pg.on("console", m => { if (m.type() === "error") errs.push(m.text()); });
    await pg.goto(base + "/"); await pg.waitForSelector("#livebar >> text=/items read/", { timeout: 15000 });
    const up = await pg.$eval("#upcoming", e => e.innerText); const he = await pg.$eval("#health", e => e.innerText);
    if (!/6 items read/.test(await pg.$eval("#livebar", e => e.innerText))) fail("expected 6 items read");
    if (!/Carley|Walter/.test(up)) fail("Coming up missing clients");
    for (const t of ["No email", "Email looks wrong", "No Event Category", "No Event Date", "Same email"]) if (!new RegExp(t, "i").test(he)) fail("Board health missing check: " + t);
    for (const v of ["journey", "all", "fix", "ver"]) { await pg.click(`nav button[data-v="${v}"]`); if (!(await pg.$eval("#v-" + v, e => e.innerText.length > 50))) fail("tab empty: " + v); }
    if (!/v3\.2/.test(await pg.$eval("#vers", e => e.innerText))) fail("v3.2 not in versions");
    const fontErr = errs.filter(e => !/fonts\.g|cdn\.filesafe/.test(e)); if (fontErr.length) fail("console errors: " + fontErr.join(" | "));
    await br.close(); console.log("PASS: server routes, read-only guard, 6 items loaded, all tabs render, no console errors"); stop(0);
  } catch (e) { console.error(e); stop(1); }
})();
