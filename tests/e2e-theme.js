// 화면 모드(다크·파스텔) e2e: 고르기 · 저장(이 기기·계정) · 저장 실패 때 되돌리기 · 두 모드에서 역할별 화면의 글자 대비
// 실행: PGPASSWORD=pg python3 tests/server.py && TZ=Asia/Seoul node tests/e2e-theme.js [스크린샷 폴더]   (server.py가 만든 DB에 예시 일정을 더해 씀)
//      THEMES=dark HTML=/다른/index.html 로 한 모드·다른 빌드만 찍을 수 있음
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
process.env.E2E_DB = process.env.E2E_DB || "tempt_test";
const { users, handle, pool, ANON } = require("./fake");
const ROOT = path.resolve(__dirname, "..");
const HTML = process.env.HTML || ROOT + "/index.html", FILE = "https://app.test/"; // file://은 새로고침 직후 저장소가 비어 보일 때가 있어 주소로 엶
const SHOTS = process.argv[2] || "/tmp/themeshots", SCALE = +(process.env.SCALE || 1);
const NM = ROOT + "/node_modules/";
const LIBS = {
  "react.production.min.js": NM + "react/umd/react.production.min.js",
  "react-dom.production.min.js": NM + "react-dom/umd/react-dom.production.min.js",
  "supabase.js": NM + "@supabase/supabase-js/dist/umd/supabase.js",
};
const KEY = "crackgym.guide.v1", wait = (ms) => new Promise((r) => setTimeout(r, ms));
const q = async (sql, a) => (await pool.query(sql, a)).rows;
let passed = 0; const errors = [];
const ok = (c, m) => { if (!c) throw new Error("FAIL: " + m); passed++; console.log("✓", m); };
const ID = Object.fromEntries(["master", "adminA", "trA", "trA2", "trB", "mem", "solo", "indie", "adminB"].map((k, i) => [k, `00000000-0000-0000-0000-00000000000${i + 1}`]));
const PHONE = { width: 440, height: 956 }, DESK = { width: 1440, height: 900 };
let offline = false;

async function open(browser, who, view, theme) {
  if (!users.has(who + "@x.kr")) { const r = (await q("select id, raw_user_meta_data m from auth.users where id=$1", [ID[who]]))[0]; users.set(who + "@x.kr", { id: r.id, password: "secret12", meta: r.m }); }
  const ctx = await browser.newContext({ viewport: view, deviceScaleFactor: SCALE, isMobile: view === PHONE, hasTouch: view === PHONE, timezoneId: "Asia/Seoul", locale: "ko-KR" });
  await ctx.route("**/*", async (route) => {
    const req = route.request(), url = req.url(), cors = { "access-control-allow-origin": "*" };
    if (url === FILE) return route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: fs.readFileSync(HTML) });
    if (url.startsWith("https://test.supabase.co/")) {
      if (offline && req.method() === "PUT") return route.fulfill({ status: 500, contentType: "application/json", headers: cors, body: '{"msg":"x"}' });
      const buf = req.postDataBuffer(), [status, body] = await handle(req.method(), url, req.headers(), buf ? buf.toString("utf8") : null, buf);
      if (body && body.__raw) return route.fulfill({ status, contentType: body.mime, headers: cors, body: body.__raw });
      return route.fulfill({ status, contentType: "application/json", headers: cors, body: body == null ? "" : JSON.stringify(body) });
    }
    const name = url.split("/").pop();
    if (LIBS[name]) return route.fulfill({ status: 200, contentType: "application/javascript", body: fs.readFileSync(LIBS[name]) });
    return route.fulfill({ status: 200, body: "" });
  });
  const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(who + " " + e.message));
  await ctx.addInitScript(require("./unfold"));
  await ctx.addInitScript(([k, key, t]) => { localStorage.setItem(key + ".server", JSON.stringify({ url: "https://test.supabase.co", key: k })); localStorage.setItem(key + ".tour", "*"); if (t && !localStorage.getItem(key + ".theme")) localStorage.setItem(key + ".theme", t); }, [ANON, KEY, theme]);
  await p.goto(FILE); await p.waitForSelector("#a-email");
  p.login = async () => { await p.fill("#a-email", who + "@x.kr"); await p.fill("#a-pw", "secret12"); await p.click("button[type=submit]"); await p.waitForSelector("nav.nav"); await wait(400); };
  return p;
}
const mode = (p) => p.evaluate(() => document.documentElement.dataset.theme);
const acct = async (p) => { await p.click("#my-btn"); await p.click("#menu-my"); await p.waitForSelector("#theme-pick"); };

// 화면에 보이는 글자의 바탕 대비 계산. 흐리게 둔 것(opacity)·잠긴 단추는 뺌
const lowContrast = (p) => p.evaluate(() => {
  const cv = document.createElement("canvas").getContext("2d", { willReadFrequently: true }), memo = {};
  const rgba = (c) => memo[c] || (cv.clearRect(0, 0, 1, 1), cv.fillStyle = c, cv.fillRect(0, 0, 1, 1), memo[c] = [...cv.getImageData(0, 0, 1, 1).data].map((v, i) => (i === 3 ? v / 255 : v)));
  const over = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const cols = (s) => s.match(/(?:rgba?|color|oklab)\([^()]*\)/g) || [];
  const bgOf = (el) => { const st = []; for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.backgroundImage !== "none" && s.backgroundClip !== "text" && !/repeating|url/.test(s.backgroundImage)) { const c = cols(s.backgroundImage); if (c.length) st.push(rgba(c[c.length - 1])); } st.push(rgba(s.backgroundColor)); if (st.some((x) => x[3] === 1)) break; }
    return st.reverse().reduce((b, c) => over(c, b), [255, 255, 255, 1]); };
  const out = {}, w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) {
    const el = n.parentElement, t = n.nodeValue.trim(); if (!t || /SCRIPT|STYLE|OPTION/.test(el.tagName)) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height || r.top > innerHeight || r.bottom < 0) continue;
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (top && !el.contains(top) && !top.contains(el)) continue;
    let dim = false; for (let e = el; e; e = e.parentElement) if (+getComputedStyle(e).opacity < 1 || e.disabled) dim = true; if (dim) continue;
    const s = getComputedStyle(el), clip = s.backgroundClip === "text" ? cols(s.backgroundImage) : null, bg = bgOf(el), f = over(rgba(clip ? clip[0] : s.webkitTextFillColor), bg);
    const a = lum(f), b = lum(bg), k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05), need = parseFloat(s.fontSize) >= 24 || el.closest(".wm") ? 3 : 4.5;
    if (k < need - .05) out[(el.className || el.tagName) + "|" + s.color] = `${k.toFixed(1)} ${el.tagName}.${el.className} "${t.slice(0, 16)}"`;
  }
  return Object.values(out);
});

async function walk(browser, who, view, theme) {
  const p = await open(browser, who, view, theme), dir = `${SHOTS}/${theme}`, tag = `${who}-${view === PHONE ? "phone" : "pc"}`; fs.mkdirSync(dir, { recursive: true });
  const bad = [], miss = [];
  const shot = async (n) => { await wait(350); await p.screenshot({ path: `${dir}/${tag}-${n}.png` }); if (await mode(p) === "pastel") (await lowContrast(p)).forEach((b) => bad.push(n + ": " + b)); };
  const go = async (n, f) => { try { await f(); await shot(n); } catch (e) { miss.push(n + " " + e.message.split("\n")[0]); } };
  const click = (s) => p.click(s, { timeout: 3000 }), esc = async () => { await p.keyboard.press("Escape"); await wait(150); };
  await shot("login"); await p.login(); await shot("home");
  const nav = await p.$$eval("nav button", (b) => b.map((x) => x.dataset.tab));
  await click("nav [data-tab=schedule]");
  for (const [n, l] of [["day", "일간"], ["week", "주간"], ["month", "월간"]]) await go("cal-" + n, () => click(`.calbar .seg >> text=${l}`));
  await go("cal-datepop", () => click(".caldrop")); await click(".caldrop").catch(() => {});
  await go("cal-gear", () => click("#cal-gear")); await click("#cal-gear");
  if (who !== "mem") { await go("cal-add", () => click("#cal-add")); await esc(); }
  await click(".calbar .seg >> text=주간"); await go("cal-event", () => click(".tg-ev")); await esc();
  await go("assign", () => click('#sub-schedule > .seg >> text=과제'));
  for (const k of nav.filter((x) => x !== "home" && x !== "schedule")) {
    await go("tab-" + k, () => click(`nav [data-tab=${k}]`));
    if (k === "member" || k === "products") for (const l of (await p.$$eval(`#sub-member > .seg button, #products-tab > .seg button`, (b) => b.map((x) => x.textContent))).slice(1)) {
      await go(`tab-${k}-${l}`, () => click(`#sub-member > .seg button:has-text("${l}"), #products-tab > .seg button:has-text("${l}")`));
      if (l === "분석") await go("tab-recovery", () => click('.seg button:has-text("회복")'));
    }
    if (k === "stats") await go("tab-recovery", () => click('.seg button:has-text("회복")'));
    if (k === "member" && view === PHONE && who !== "mem") { await click("nav [data-tab=member]"); await go("member-info", () => click('.mlrow[data-member="회원"] [data-act="edit"]')); }
    if (k === "staff" && who === "adminA") await go("staff-open", () => click('[data-staff="trA"] .mrow'));
    if (k === "workout") for (const l of ["기록하기", "운동 복기", "1RM"]) await go("workout-" + l, () => click(`.seg button:has-text("${l}")`));
  }
  await go("bell", () => click("#bell")); await click(".sheet >> text=닫기").catch(() => {});
  await go("account", () => click("#my-btn").then(() => click("#menu-my")));
  await p.context().close(); return { tag: tag + " " + theme, bad, miss };
}

(async () => {
  const day = (n) => { const x = new Date(); x.setDate(x.getDate() + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
  const mon = -((new Date().getDay() + 6) % 7);
  if (!(await q("select 1 from schedules where id='th0'")).length) {
    await q("select set_config('session_replication_role','replica',false)").catch(() => {});
    const c = await pool.connect(); await c.query("set session_replication_role = replica");
    const S = [[0, 9, "lesson", "planned", "m1"], [0, 11, "bonus", "planned", "m2"], [1, 10, "lesson", "noshow", "m2"], [2, 9, "lesson", "planned", "m1"], [3, 13, "lesson", "planned", "m2"], [4, 10, "bonus", "planned", "m1"], [5, 9, "lesson", "planned", "m1"], [6, 12, "lesson", "planned", "m2"]];
    for (const who of ["trA", "adminA"]) for (const [i, [d, h, k, s, m]] of S.entries()) await c.query("insert into schedules(id,trainer_id,member_id,kind,starts_at,status) values ($1,$2,$3,$4,$5,$6)", [(who === "trA" ? "th" : "tha") + i, ID[who], m, k, new Date(`${day(mon + d)}T${String(h + (who === "trA" ? 0 : 1)).padStart(2, "0")}:00:00+09:00`), s]);
    for (const [i, d] of [0, 2, 9].entries()) await c.query("insert into assignments(id,trainer_id,member_id,title,due_on,done_at) values ($1,$2,'m1',$3,$4,$5)", ["tha" + i, ID.trA, ["스쿼트 복습", "플랭크 3세트", "유산소 30분"][i], day(mon + d), i ? null : new Date()]);
    await c.query("insert into packages(id,trainer_id,member_id,total,starts_on,expires_on) values ('thp',$1,'m1',20,$2,$3)", [ID.trA, day(-20), day(60)]);
    await c.query("insert into notifications(user_id,kind,title,body) select x::uuid,'schedule','수업 일정이 잡혔어요','내일 오전 9시' from unnest($1::text[]) x", [[ID.trA, ID.adminA, ID.mem]]);
    await c.query("set session_replication_role = origin"); c.release();
  }
  const browser = await chromium.launch(), themes = (process.env.THEMES || "dark,pastel").split(",");
  if (!process.env.HTML && !process.env.THEMES) {
    const p = await open(browser, "trB", PHONE); ok(await mode(p) === "dark", "처음에는 다크 모드"); await p.login(); await acct(p);
    ok(await p.getAttribute('[data-mode="dark"]', "aria-checked") === "true", "개인 설정: 지금 모드에 표시");
    await p.click('[data-mode="pastel"]'); ok(await mode(p) === "pastel" && await p.evaluate(() => getComputedStyle(document.body).backgroundColor === "rgb(255, 255, 255)" && getComputedStyle(document.documentElement).colorScheme === "light" && document.querySelector("meta[name=theme-color]").content === "#FFFFFF"), "파스텔을 누르면 바로 흰 바탕");
    await wait(400); ok(users.get("trB@x.kr").meta.theme === "pastel", "계정에 저장");
    await p.reload(); ok(await mode(p) === "pastel", "새로고침해도 그대로");
    const o = await open(browser, "trB", DESK); ok(await mode(o) === "dark", "다른 기기: 로그인 전에는 기본"); await o.login(); ok(await mode(o) === "pastel", "다른 기기에서 로그인하면 고른 모드"); await o.context().close();
    await p.waitForSelector("nav.nav"); await acct(p); await p.click('[data-mode="dark"]'); await p.click('[data-mode="pastel"]'); await p.click('[data-mode="dark"]'); await wait(700); ok(await mode(p) === "dark" && users.get("trB@x.kr").meta.theme === "dark", "빠르게 여러 번 눌러도 마지막에 고른 모드");
    offline = true; await p.click('[data-mode="pastel"]'); await p.waitForSelector("#theme-pick ~ .errtxt"); ok(await mode(p) === "dark", "저장 실패: 되돌리고 안내"); offline = false; await p.context().close();
    const l = await open(browser, "trB", PHONE); await l.click("text=로그인 없이 이 기기에서만 쓰기"); await l.waitForSelector("nav.nav"); await acct(l); await l.click('[data-mode="pastel"]'); await l.reload(); ok(await mode(l) === "pastel", "로그인 없이 쓸 때도 이 기기에 저장"); await l.context().close();
  }
  const jobs = themes.flatMap((t) => [["adminA", DESK], ["adminA", PHONE], ["trA", PHONE], ["mem", PHONE], ["master", PHONE]].map(([w, v]) => [w, v, t])), res = [];
  await Promise.all([0, 1, 2].map(async () => { let j; while ((j = jobs.shift())) res.push(await walk(browser, ...j)); }));
  for (const r of res) if (r.miss.length) console.log("  (못 연 화면)", r.tag, r.miss.join(" / "));
  const bad = res.flatMap((r) => r.bad.map((b) => r.tag + " " + b)); if (bad.length) console.log([...new Set(bad)].slice(0, 80).join("\n"));
  ok(!bad.length, "파스텔: 역할별 화면 글자 대비"); ok(!errors.length, "오류 없음 " + errors.join(" | "));
  console.log(`\n${passed} passed`); await browser.close(); await pool.end();
})().catch((e) => { console.error(e.message); process.exit(1); });
