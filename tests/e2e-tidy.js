// 정돈한 화면 e2e: 휴대폰은 접힌 카드·한 줄 목록·추가+, 넓은 화면은 펼친 카드. 바닥의 회사 정보는 홈에만
// 실행: PGPASSWORD=pg python3 tests/server.py && TZ=Asia/Seoul node tests/e2e-tidy.js
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
process.env.E2E_DB = process.env.E2E_DB || "tempt_test";
const { users, handle, pool, ANON } = require("./fake");
const ROOT = path.resolve(__dirname, ".."), NM = ROOT + "/node_modules/", FILE = "https://app.test/", KEY = "crackgym.guide.v1";
const LIBS = { "react.production.min.js": NM + "react/umd/react.production.min.js", "react-dom.production.min.js": NM + "react-dom/umd/react-dom.production.min.js", "supabase.js": NM + "@supabase/supabase-js/dist/umd/supabase.js" };
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), errors = []; let passed = 0;
const ok = (c, m) => { if (!c) throw new Error("FAIL: " + m); passed++; console.log("✓", m); };
const ID = { adminA: 2, trA: 3, mem: 6 };
async function login(b, who, wide) {
  const { id, m } = (await pool.query("select id, raw_user_meta_data m from auth.users where id=$1", [`00000000-0000-0000-0000-00000000000${ID[who]}`])).rows[0]; users.set(who + "@x.kr", { id, password: "secret12", meta: m });
  const ctx = await b.newContext({ viewport: wide ? { width: 1440, height: 900 } : { width: 440, height: 956 }, isMobile: !wide, hasTouch: !wide, timezoneId: "Asia/Seoul", locale: "ko-KR" });
  await ctx.route("**/*", async (r) => {
    const q = r.request(), u = q.url(); if (u === FILE) return r.fulfill({ contentType: "text/html; charset=utf-8", body: fs.readFileSync(ROOT + "/index.html") });
    if (u.startsWith("https://test.supabase.co/")) { const f = q.postDataBuffer(), [status, body] = await handle(q.method(), u, q.headers(), f ? f.toString("utf8") : null, f); return r.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: body == null ? "" : JSON.stringify(body) }); }
    const n = u.split("/").pop(); return LIBS[n] ? r.fulfill({ contentType: "application/javascript", body: fs.readFileSync(LIBS[n]) }) : r.fulfill({ status: 200, body: "" });
  });
  await ctx.addInitScript(([k, key]) => { localStorage.setItem(key + ".server", JSON.stringify({ url: "https://test.supabase.co", key: k })); localStorage.setItem(key + ".tour", "*"); }, [ANON, KEY]);
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(FILE); await p.fill("#a-email", who + "@x.kr"); await p.fill("#a-pw", "secret12"); await p.click("button[type=submit]"); await p.waitForSelector("nav.nav"); await wait(400);
  p.tab = async (k) => { await p.click(`nav [data-tab=${k}]`); await wait(200); };
  return p;
}
(async () => {
  const b = await chromium.launch();
  const p = await login(b, "adminA"); ok(await p.isVisible("#biz-info") && await p.isVisible("#foot-legal"), "홈 아래에는 회사 정보와 약관");
  for (const k of ["schedule", "member", "products", "staff"]) { await p.tab(k); ok(!(await p.$("#biz-info")) && (await p.$$(".seg.tiles")).length === 1 && (await p.$$(".seg.tiles button svg")).length >= 2, k + ": 큰 탭, 회사 정보 없음"); }
  await p.tab("member"); ok(!(await p.$(".mbtns")) && (await p.textContent('button[aria-label="회원 추가"]')) === "추가+", "회원 목록: 줄마다 버튼 없음, 추가+");
  await p.click('.mlrow[data-member="회원"] .minfo'); await p.waitForSelector("#m-back"); ok(!(await p.isVisible("#m-name")) && (await p.textContent('[data-fold="회원 정보"] .foldh')).length > 5, "줄을 누르면 회원 화면, 회원 정보는 요약만");
  await p.click('[data-fold="회원 정보"] .foldh'); ok(await p.isVisible("#m-name"), "누르면 펼침"); await p.click('[data-fold="회원 정보"] .foldh'); ok(!(await p.isVisible("#m-name")), "다시 누르면 접힘");
  await p.click("#m-back"); await wait(150); ok(await p.isVisible("#ml-q"), "회원 목록으로 돌아감");
  await p.tab("staff"); ok(!(await p.$("#trainer-code")), "가입 코드는 처음에 안 보임"); await p.click("#st-add"); await p.waitForSelector("#trainer-code"); ok(true, "추가+를 누르면 가입 코드"); await p.click("#st-add"); ok(!(await p.$("#trainer-code")), "닫기");
  await p.click('[data-staff="trA"] .mrow'); await p.waitForSelector("#st-back"); ok((await p.$$("[data-staff]")).length === 1, "직원을 누르면 그 직원만"); await p.click("#st-back"); ok((await p.$$("[data-staff]")).length === 3, "직원 목록으로 돌아감");
  const m = await login(b, "mem"); await m.tab("member"); ok((await m.$$(".foldh")).length >= 3 && !(await m.$("#biz-info")), "회원 내 정보: 접힌 카드"); await m.tab("nutrition"); ok(await m.isVisible("text=의료적 진단을 대신하지"), "수치가 있는 화면에는 의료 안내가 남음");
  const w = await login(b, "adminA", true); await w.tab("member"); ok(!(await w.$(".foldh")) && await w.isVisible("#m-name"), "넓은 화면은 접지 않음");
  // 예전 결제 내역 (server.py가 회원 m1에 2건 넣어 둠: 100만 원, 환불 40만 원)
  const q = await login(b, "adminA"); await q.tab("member"); await q.click('.mlrow[data-member="회원"] .minfo'); await q.waitForSelector('[data-fold="예전 결제 내역"]');
  ok(/2건 · 600,000원/.test(await q.textContent('[data-fold="예전 결제 내역"] .foldh')), "예전 결제: 요약에 건수와 환불 뺀 합계"); await q.click('[data-fold="예전 결제 내역"] .foldh');
  ok(/2026\.02\.01.*현금.*-400,000원/s.test(await q.textContent("#pp-list li")) && (await q.textContent("#pp-list li .pill")) === "환불", "예전 결제: 최근 것부터, 환불 표시"); if (process.env.SHOT) await q.screenshot({ path: process.env.SHOT + "/phone.png", fullPage: true });
  await q.click("#m-back"); await q.click('.mlrow[data-member="배정없음"] .minfo'); await q.waitForSelector("#m-back"); await wait(500); ok(!(await q.$('[data-fold="예전 결제 내역"]')), "예전 결제가 없으면 카드 없음");
  const mq = await login(b, "mem"); await mq.tab("member"); await wait(500); ok(!(await mq.$('[data-fold="예전 결제 내역"]')), "회원 화면에는 없음");
  if (process.env.SHOT) { await w.click('.mlrow[data-member="회원"] .minfo').catch(() => {}); await wait(700); await w.screenshot({ path: process.env.SHOT + "/desktop.png" }); }
  ok(!errors.length, "오류 없음 " + errors.join()); console.log(`\n${passed} passed`); await b.close(); await pool.end();
})().catch((e) => { console.error(e.message, errors); process.exit(1); });
