// 마스터 계정 e2e: 홈 오늘 일정·재등록 예정·소진률은 보고 있는 센터 전체, 수업할 강사에 마스터 본인은 없음 · 회복 %는 다 되기 전에 100%로 안 보임
// 실행: PGPASSWORD=pg python3 tests/server.py 뒤에 createdb -T tempt_test tempt_master, 그다음 TZ=Asia/Seoul node tests/e2e-master.js [스크린샷 폴더]
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
process.env.E2E_DB = process.env.E2E_DB || "tempt_master";
const { users, handle, pool, ANON } = require("./fake");
const ROOT = path.resolve(__dirname, ".."), NM = ROOT + "/node_modules/", FILE = "https://app.test/", KEY = "crackgym.guide.v1", SHOTS = process.argv[2];
const LIBS = { "react.production.min.js": NM + "react/umd/react.production.min.js", "react-dom.production.min.js": NM + "react-dom/umd/react-dom.production.min.js", "supabase.js": NM + "@supabase/supabase-js/dist/umd/supabase.js" };
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), errors = []; let passed = 0;
const ok = (c, m) => { if (!c) throw new Error("FAIL: " + m); passed++; console.log("✓", m); };
const N = { master: 1, adminA: 2, trA: 3, trA2: 4, trB: 5, mem: 6 }, ID = Object.fromEntries(Object.entries(N).map(([k, i]) => [k, "00000000-0000-0000-0000-00000000000" + i]));
const q = async (s, a) => (await pool.query(s, a)).rows;
async function login(b, who) {
  const { id, m } = (await q("select id, raw_user_meta_data m from auth.users where id=$1", [ID[who]]))[0]; users.set(who + "@x.kr", { id, password: "secret12", meta: m });
  const ctx = await b.newContext({ viewport: { width: 440, height: 956 }, isMobile: true, hasTouch: true, timezoneId: "Asia/Seoul", locale: "ko-KR" });
  await ctx.route("**/*", async (r) => {
    const rq = r.request(), u = rq.url(); if (u === FILE) return r.fulfill({ contentType: "text/html; charset=utf-8", body: fs.readFileSync(ROOT + "/index.html") });
    if (u.startsWith("https://test.supabase.co/")) { const f = rq.postDataBuffer(), [status, body] = await handle(rq.method(), u, rq.headers(), f ? f.toString("utf8") : null, f); return r.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: body == null ? "" : JSON.stringify(body) }); }
    const n = u.split("/").pop(); return LIBS[n] ? r.fulfill({ contentType: "application/javascript", body: fs.readFileSync(LIBS[n]) }) : r.fulfill({ status: 200, body: "" });
  });
  await ctx.addInitScript(([k, key]) => { localStorage.setItem(key + ".server", JSON.stringify({ url: "https://test.supabase.co", key: k })); localStorage.setItem(key + ".tour", "*"); }, [ANON, KEY]);
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(FILE); await p.fill("#a-email", who + "@x.kr"); await p.fill("#a-pw", "secret12"); await p.click("button[type=submit]"); await p.waitForSelector("nav.nav"); await wait(400);
  p.tab = async (k) => { await p.click(`nav [data-tab=${k}]`); await wait(250); };
  return p;
}
const fits = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
const shot = async (p, n) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: `${SHOTS}/${n}.png` }); } };
const day = (n) => { const d = new Date(Date.now() + n * 864e5); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const chips = (p, r = "#teacher") => p.$$eval(r + " .chip", (L) => L.map((x) => x.textContent + (x.classList.contains("on") ? "*" : "")).join());
(async () => {
  const A = (await q("select center_id c from center_staff where user_id=$1", [ID.trA]))[0].c;
  await q("delete from schedules"); await q("delete from packages");
  await q("insert into member_trainers(member_id, trainer_id, center_id) values ('m1',$1,$2) on conflict do nothing", [ID.trA2, A]);
  await q("insert into packages(id, trainer_id, member_id, total, starts_on, expires_on, center_id) values ('mm',$1,'m1',10,current_date,current_date + 90,$2)", [ID.trA2, A]);
  for (const [id, t, h] of [["s1", ID.trA, "00:00"], ["s2", ID.trA2, "23:00"]]) await q("insert into schedules(id, trainer_id, member_id, kind, starts_at, minutes, status, package_id) values ($1,$2,'m1','lesson',$3,50,'planned','mm')", [id, t, `${day(0)}T${h}:00+09:00`]);
  const b = await chromium.launch(), M = await login(b, "master");
  await M.waitForSelector("#act-chip"); const card = () => M.textContent(".card:has(#today-list), .card:has-text('오늘 일정')");
  await wait(500); let t = await card(); ok(/센터 오늘 일정 · 2개/.test(t) && /23:00 회원 .*trA2/.test(t) && !/00:00 회원/.test(t) && /끝난 일정 1개/.test(t), "마스터 홈: 센터 강사들의 남은 오늘 일정과 강사 이름, 끝난 일정은 개수만 " + t); await shot(M, "home");
  ok(!!(await M.$("#renew-home")), "마스터 홈: 재등록 예정 요약"); ok(await fits(M), "홈: 가로로 안 넘침");
  await M.tab("member"); await M.click('[role=tab]:has-text("소진률")'); await M.waitForSelector("#usage-list li"); ok(/남은 세션 \d+회/.test(await M.textContent('#usage-list [data-member="회원"]')), "소진률: 센터 회원의 남은 세션"); await shot(M, "usage");
  await M.tab("schedule"); await M.click("#cal-add"); await M.click('#qa-members [data-m="회원"]'); ok(await chips(M) === "trA*,trA2", "수업할 강사: 담당 강사만, 마스터 본인은 없음 " + await chips(M)); await shot(M, "pick");
  const T = await login(b, "trA"); t = await T.textContent(".card:has(#today-list)"); ok(/^오늘 일정 · 1개/.test(t), "강사 홈은 본인 일정만 " + t);
  ok(await M.evaluate(() => typeof pct100 === "function" && [pct100(0.996), pct100(0.62), pct100(1)].join()) === "99,62,100", "회복 %: 99.6%는 99%, 다 되면 100%");
  if (errors.length) throw new Error("page errors: " + errors.join("; ")); await b.close(); await pool.end(); console.log(passed + " passed");
})().catch((e) => { console.error(e); process.exit(1); });
