// 회원이 보는 내 상품 · 계약서 양식 · 자필 서명 e2e
// 실행: PGPASSWORD=pg python3 tests/server.py 뒤에 createdb -T tempt_test tempt_contract, 그다음 TZ=Asia/Seoul node tests/e2e-contract.js [스크린샷 폴더]
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
process.env.E2E_DB = process.env.E2E_DB || "tempt_contract";
const { users, handle, pool, ANON } = require("./fake");
const ROOT = path.resolve(__dirname, ".."), NM = ROOT + "/node_modules/", FILE = "https://app.test/", KEY = "crackgym.guide.v1", SHOTS = process.argv[2];
const LIBS = { "react.production.min.js": NM + "react/umd/react.production.min.js", "react-dom.production.min.js": NM + "react-dom/umd/react-dom.production.min.js", "supabase.js": NM + "@supabase/supabase-js/dist/umd/supabase.js" };
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), errors = []; let passed = 0;
const ok = (c, m) => { if (!c) throw new Error("FAIL: " + m); passed++; console.log("✓", m); };
const N = { adminA: 2, trA: 3, trA2: 4, trB: 5, mem: 6 }, ID = Object.fromEntries(Object.entries(N).map(([k, i]) => [k, "00000000-0000-0000-0000-00000000000" + i]));
const q = async (s, a) => (await pool.query(s, a)).rows;
async function login(b, who, o = {}) {
  const { id, m } = (await q("select id, raw_user_meta_data m from auth.users where id=$1", [ID[who]]))[0]; users.set(who + "@x.kr", { id, password: "secret12", meta: m });
  const ctx = await b.newContext({ viewport: { width: 440, height: 956 }, deviceScaleFactor: SHOTS ? 2 : 1, isMobile: true, hasTouch: true, timezoneId: "Asia/Seoul", locale: "ko-KR", ...o });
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
const iso = (n) => { const d = new Date(Date.now() + n * 864e5); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const draw = async (p) => { await p.locator("#k-pad").scrollIntoViewIfNeeded(); const r = await p.locator("#k-pad").boundingBox(), X = (k) => r.x + r.width * k, Y = (k) => r.y + r.height * k;
  for (const L of [[[.22, .3], [.3, .62], [.4, .28], [.42, .7]], [[.5, .3], [.62, .34], [.55, .68], [.7, .6]], [[.76, .25], [.77, .75]]]) { await p.mouse.move(X(L[0][0]), Y(L[0][1])); await p.mouse.down(); for (const [a, c] of L.slice(1)) await p.mouse.move(X(a), Y(c), { steps: 8 }); await p.mouse.up(); } };
const cnt = async (s, a) => (await q(s, a))[0].n;
(async () => {
  await q("delete from contracts"); await q("delete from packages"); await q("delete from contract_forms"); await q("delete from notifications");
  await q("update members set name='김하늘', data = data || '{\"phone\":\"010-0000-0000\"}' where id='m1'");
  await q("insert into packages(id, trainer_id, member_id, total, starts_on, expires_on, price, note) values ('old',$1,'m1',10,current_date - 100,current_date - 40,600000,'직원메모비밀'),('now',$1,'m1',22,current_date - 10,current_date + 30,1400000,'스튜디오메이트 Private Lesson 33회 · 전체 33회 중 22회 남음 (12/30 기준)')", [ID.trA]);
  await q("insert into schedules(id, member_id, trainer_id, starts_at, minutes, package_id) values ('u1','m1',$1, now() - interval '3 days', 50, 'now'),('u2','m1',$1, now() + interval '3 days', 50, 'now')", [ID.trA]);
  await q("do $$ begin perform set_config('app.admin','1',true); update packages set product_name='Private Lesson 33회', first_total=33, sold_on='2026-08-28' where id='now'; end $$");
  const b = await chromium.launch(), [M, T, A] = [await login(b, "mem"), await login(b, "trA"), await login(b, "adminA")];
  const fresh = async (p) => { await p.reload(); await p.waitForSelector("nav.nav"); await wait(400); };
  // 회원: 홈 한 줄 → 내 정보 맨 위
  ok(/21회 남음/.test(await M.textContent("#home-product")) && !/서명할/.test(await M.textContent("#home-product")), "홈: 먼저 끝나는 상품 한 줄 " + await M.textContent("#home-product"));
  await M.click("#home-product"); await M.waitForSelector("#my-list"); ok((await M.locator("#sub-member .card").first().textContent()).startsWith("내 상품"), "내 정보 맨 위에 내 상품");
  const t = await M.textContent("#my-list"); ok(/처음 33회 중 옮길 때 22회 남음 · 이용 1회 · 예정 1회 · 1,400,000원/.test(t) && /21회 남음/.test(t) && !/old/.test(t), "남은 횟수·기간·결제 금액 " + t);
  ok(!(await M.$("#my-done-list")), "끝난 상품은 접혀 있음"); await M.click("#my-done"); ok(/600,000원/.test(await M.textContent("#my-done-list")) && /기한 만료/.test(await M.textContent("#my-done-list")), "누르면 끝난 상품도 보임");
  ok(!/직원메모비밀|스튜디오메이트/.test(await M.innerText("#root")) && !(await M.$("#my-list input, #my-list .x")), "회원은 보기만, 직원 메모는 안 보임"); ok(await fits(M), "가로로 안 넘침");
  await T.tab("member"); await T.click('.mlrow[data-member="김하늘"] .minfo'); await T.waitForSelector("#pkg-list"); ok(/직원메모비밀/.test(await T.textContent("#pkg-list")), "강사에게는 메모가 보임"); ok(!!(await T.$('[data-act="ask-sign"]')), "강사: 서명 요청 단추");
  await T.locator('[data-act="ask-sign"]').first().click(); await wait(300); ok((await cnt("select count(*)::int n from packages where contract_on")) === 0, "양식이 없으면 안내만");
  // 관리자: 양식
  await A.tab("products"); await A.click("#products-tab .seg >> text=상품 생성"); await A.click('[data-fold="계약서 양식"] .foldh'); await A.click("#cf-edit"); await A.fill("#cf-name", "템트 필라테스&PT"); await A.fill("#cf-tel", "010-0000-0000");
  ok(await A.isDisabled("#cf-save") && /2곳/.test(await A.textContent("#cf-blank")), "빈칸을 채워야 저장됨"); await shot(A, "form"); const dr = await A.inputValue("#cf-body"); let i = 0; await A.fill("#cf-body", dr.replace(/\[ \]/g, () => [12, 30][i++])); await A.fill("#cf-cancel", "50"); await A.fill('[data-hold="0-n"]', "20"); await A.fill('[data-hold="0-d"]', "7"); await A.click("#cf-hold-add"); await A.fill('[data-hold="1-n"]', "30"); await A.fill('[data-hold="1-d"]', "14");
  const pick = (w) => A.$eval("#cf-body", (e, w) => { const i = e.value.indexOf(w); e.focus(); e.setSelectionRange(i, i + w.length); }, w); await pick("12시간 전까지"); await A.click("#cf-mark"); ok(/==12시간 전까지==/.test(await A.inputValue("#cf-body")), "고른 글 강조"); await pick("==12시간 전까지=="); await A.click("#cf-mark"); ok(!/==/.test(await A.inputValue("#cf-body")), "한 번 더 누르면 풀림"); await pick("12시간 전까지"); await A.click("#cf-mark");
  await A.click("#cf-pre"); ok((await A.textContent("#cf-preview mark")) === "12시간 전까지", "회원 화면으로 미리 보기"); await A.click("#cf-pre"); ok(await fits(A), "양식 화면이 안 넘침"); await A.click("#cf-save"); await A.waitForSelector("#cf-active"); ok(/사용 중/.test(await A.textContent('[data-fold="계약서 양식"]')), "양식 저장");
  // 예전 상품에 서명 요청, 새 판매는 자동
  await T.locator('#pkg-list li', { hasText: "1,400,000원" }).locator('[data-act="ask-sign"]').click(); await wait(400); ok(/서명 전/.test(await T.textContent("#pkg-list")), "강사: 예전 상품에 서명 요청");
  await T.click("#pkg-new"); await T.fill("#pkg-total", "11"); await T.click("#pkg-save"); await T.waitForSelector("#sell", { state: "detached" }); await wait(300); ok((await cnt("select count(*)::int n from packages where contract_on and total=11 and price is null")) === 1, "새로 판 상품은 자동으로 계약서가 붙음");
  await T.locator('#pkg-list li', { hasText: "11회" }).locator('[data-act="contract"]').click(); await T.waitForSelector("#k-noprice"); ok(!(await T.$("#k-pad")), "직원에게는 서명 칸이 없음"); await T.keyboard.press("Escape");
  // 회원: 알림 → 계약서 → 서명
  await fresh(M); await M.tab("home"); ok(/서명할 계약서가 1개/.test(await M.textContent("#home-product")), "홈에 서명 안내 (가격 미정은 빼고)"); await shot(M, "home");
  await M.click("#bell"); await M.click('[data-kind="contract"] [data-act="go"]'); await M.waitForSelector("#k-doc"); const d = await M.textContent("#k-doc"); ok(/1,400,000원/.test(d) && /김하늘/.test(d) && /템트 필라테스&PT/.test(d) && /제5조/.test(d) && /Private Lesson 33회/.test(d) && !/메모비밀/.test(d), "알림을 누르면 계약서, 실제 조건이 들어감"); ok(/최대 16회 \(처음 등록한 33회 기준\)/.test(d) && /최대 14일/.test(d) && !/==/.test(d) && (await M.$$("#k-doc mark")).length === 3 && /강조된/.test(await M.innerText("#contract .check")), "횟수에 맞는 취소·홀딩 기준과 강조"); ok(/33회 \(옮길 때 22회 남음\)/.test(d) && /2026\.0?8\.28/.test(d), "옮긴 수강권은 처음 횟수와 실제 판매일"); await shot(M, "contract-top");
  ok(await M.isDisabled("#k-sign"), "확인·서명 전에는 못 누름"); await M.check("#k-agree"); ok(await M.isDisabled("#k-sign"), "서명 없이 못 누름"); { const r = await (await M.$("#k-pad")).boundingBox(); await M.mouse.click(r.x + 30, r.y + 30); ok(await M.isDisabled("#k-sign"), "점 하나는 서명이 아님"); await M.click("#k-clear"); }
  await draw(M); ok(!(await M.isDisabled("#k-sign")), "동의와 서명 뒤 누를 수 있음"); ok(await fits(M), "계약서가 안 넘침"); await shot(M, "sign");
  await q("update packages set price = 1300000 where id='now'"); await M.click("#k-sign"); await wait(500); ok((await cnt("select count(*)::int n from contracts")) === 0 && /1,300,000원/.test(await M.textContent("#k-doc")) && !(await M.isChecked("#k-agree")), "보는 사이 금액이 바뀌면 새 내용을 다시 보여 주고 다시 동의");
  await M.check("#k-agree"); await draw(M); await M.click("#k-sign"); await M.waitForSelector("#contract", { state: "detached" }); const k = (await q("select * from contracts"))[0]; ok(k && k.package_id === "now" && k.doc.product.price === 1300000 && k.signature.length > 1000, "서명 저장 (" + (k.signature.length / 1024 | 0) + "KB)");
  await wait(300); await M.locator('[data-my="now"] [data-act="contract"]').click(); await M.waitForSelector("#k-signed img"); ok(await M.$eval("#k-signed img", (x) => x.complete && x.naturalWidth === 900) && !(await M.$("#k-void")), "서명한 계약서를 다시 봄"); await M.locator("#k-signed").scrollIntoViewIfNeeded(); await shot(M, "signed"); await M.keyboard.press("Escape"); await wait(200); await M.evaluate(() => document.querySelector("main").scrollTo(0, 0)); await shot(M, "my-products");
  // 직원: 바뀐 것 안내, 다시 서명 받기, 상품을 지워도 남음
  await q("update packages set expires_on = current_date + 60 where id='now'"); await fresh(A); await A.tab("member"); await A.click('.mlrow[data-member="김하늘"] .minfo'); await A.waitForSelector("#pkg-list"); await shot(A, "staff"); await A.locator('#pkg-list li', { hasText: "1,300,000원" }).locator('[data-act="contract"]').click(); await A.waitForSelector("#k-signed"); ok(/종료일/.test(await A.textContent("#k-diff")), "서명 뒤 바뀐 조건을 알려 줌");
  await A.click("#k-void"); await A.click("#k-void-ok"); await A.waitForSelector("#contract", { state: "detached" }); await wait(300); ok(/지난 계약서/.test(await A.textContent("#k-old")) && (await cnt("select count(*)::int n from notifications where title='계약서 서명' and user_id=$1", [ID.mem])) === 3 - 1, "다시 서명 받기: 예전 것은 지난 계약서로");
  await fresh(M); await M.tab("member"); await M.locator('[data-my="now"] [data-act="contract"]').click(); await M.check("#k-agree"); await draw(M); await M.click("#k-sign"); await M.waitForSelector("#contract", { state: "detached" }); ok((await cnt("select count(*)::int n from contracts")) === 2, "다시 서명");
  await q("delete from packages where id='now'"); await fresh(M); await M.tab("member"); ok((await M.$$("#k-old button")).length === 2, "상품을 지워도 계약서는 남음"); await M.locator("#k-old button").first().click(); await M.waitForSelector("#k-signed"); await M.keyboard.press("Escape");
  await fresh(T); await T.click("#bell"); ok(/계약서에 서명했어요/.test(await T.textContent("#notify")), "강사에게 서명 완료 알림"); await T.click('[data-kind="contract"] [data-act="go"]'); await T.waitForSelector("#pkg-list"); ok(true, "알림에서 회원 정보로");
  // 좁은 화면·파스텔·넓은 화면
  const S = await login(b, "mem", { viewport: { width: 320, height: 640 } }); await S.tab("member"); ok(await fits(S), "320px에서도 안 넘침");
  const W = await login(b, "mem", { viewport: { width: 1280, height: 900 }, isMobile: false }); await W.evaluate(() => { document.documentElement.dataset.theme = "pastel"; }); await W.tab("member"); await W.waitForSelector("#my-list"); ok(await fits(W), "넓은 화면"); await shot(W, "wide");
  ok(!errors.length, "화면 오류 없음 " + errors.join()); console.log(passed + " passed"); await b.close(); await pool.end();
})().catch((e) => { console.error(e.message, errors); process.exit(1); });
