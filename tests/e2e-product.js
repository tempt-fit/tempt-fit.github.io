// 회원권(횟수제·기간제)·대여권 만들기, 대여권 연결, 매출 인정, 판매 e2e
// 실행: PGPASSWORD=pg python3 tests/server.py 뒤에 createdb -T tempt_test tempt_product, 그다음 TZ=Asia/Seoul node tests/e2e-product.js [스크린샷 폴더]
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
process.env.E2E_DB = process.env.E2E_DB || "tempt_product";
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
  await q("delete from contracts"); await q("delete from packages"); await q("delete from products"); await q("delete from product_categories"); await q("delete from contract_forms"); await q("select seed_rental_cats(id) from centers");
  await q("update members set name='김하늘' where id='m1'"); await q("insert into product_categories(id, center_id, name) select 'kpt', id, '개인 레슨' from centers where name='센터A'");
  await q("insert into products(id, center_id, category_id, name, total, valid_days, price) select 'old', id, 'kpt', '예전 11회', 11, 55, 880000 from centers where name='센터A'");
  await q("insert into contract_biz(center_id, info) select id, '{\"name\":\"템트\"}' from centers where name='센터A' on conflict do nothing"); await q("insert into contract_forms(center_id, name, kind, body, rules) select id, v.n, v.k, '제1조 계약', v.r::jsonb from centers, (values ('횟수 계약서', 'count', '{\"cancelPct\": 50}'), ('기간 계약서', 'period', '{\"holdDays\": [[90, 7]]}')) v(n, k, r) where name='센터A'");
  const b = await chromium.launch(), [M, T, A] = [await login(b, "mem"), await login(b, "trA"), await login(b, "adminA")];
  const fresh = async (p) => { await p.reload(); await p.waitForSelector("nav.nav"); await wait(400); };
  const seg = async (p, root, t) => { await p.click(`${root} button:text-is("${t}")`); await wait(150); };
  const save = async (p) => { await p.click("#prod-save"); await p.waitForSelector("#prod-form", { state: "detached" }); };
  // ── 상품 생성: 대여권
  await A.tab("products"); await seg(A, "#products-tab > .seg", "상품 생성"); ok((await A.$$eval("#prod-view button", (x) => x.map((y) => y.textContent).join())) === "회원권,대여권" && /예전 11회/.test(await A.textContent("#products-tab")), "맨 위에서 회원권·대여권을 나눔, 예전 상품은 회원권");
  await A.click("#prod-new"); ok(/먼저 만들어 주세요/.test(await A.textContent("#prod-rent-none")), "대여권이 없으면 안내"); ok(await A.isChecked("#prod-sales"), "회원권은 매출 인정이 켜져서 시작"); await A.click("#prod-form >> text=취소");
  await seg(A, "#prod-view", "대여권"); ok((await A.$$eval("#cat-list button", (x) => x.map((y) => y.dataset.cat).join())) === "운동복,락커,대여 용품", "대여 종류 세 가지 " + await A.$$eval("#cat-list button", (x) => x.map((y) => y.dataset.cat).join())); ok(!/예전 11회/.test(await A.textContent("#products-tab")), "대여권 목록에 회원권 없음");
  const rental = async (cat, n, m, price) => { await A.click("#prod-new"); await A.selectOption("#prod-cat", { label: cat }); await A.fill("#prod-name", n); await A.click(`#prod-months >> text="${m}개월"`); await A.fill("#prod-price", price); };
  await rental("락커", "개인 락커", 1, "10000"); ok(!(await A.$("#prod-total, #prod-share, #prod-rent, #prod-book, #prod-kind")) && await A.inputValue("#prod-days") === "30" && !(await A.isChecked("#prod-sales")), "대여권: 수업 수·공유 칸 없음, 매출 인정은 꺼져서 시작"); ok(await fits(A), "안 넘침"); await shot(A, "1-rental-form"); await save(A);
  await rental("운동복", "운동복", 3, "30000"); await save(A); ok(/매출 제외/.test(await A.textContent('[data-product="운동복"]')), "목록에 매출 제외 표시"); await shot(A, "2-rental-list");
  // ── 회원권: 횟수제에 대여권 연결, 기간제
  await seg(A, "#prod-view", "회원권"); await A.click("#prod-new"); await A.fill("#prod-name", "PT 20회"); await A.fill("#prod-total", "20"); await A.fill("#prod-price", "1500000"); await A.check('#prod-rent [data-rent="개인 락커"]'); await A.check('#prod-rent [data-rent="운동복"]'); await A.locator(".rentpick", { hasText: "운동복" }).locator("button", { hasText: "3개월" }).click(); ok(await A.isDisabled("#prod-save") && (await A.$$eval("#prod-form-id option", (o) => o.map((x) => x.textContent).join())) === "계약서를 골라 주세요,횟수 계약서,계약서 없음", "계약서를 골라야 저장됨, 횟수제에는 횟수제 계약서만"); await A.selectOption("#prod-form-id", { label: "횟수 계약서" }); ok(await fits(A), "안 넘침"); await shot(A, "3-count-form"); await save(A);
  ok(JSON.stringify((await q("select r.name, x.v->>'own' own from products p, jsonb_array_elements(p.rentals) x(v) join products r on r.id = x.v->>'id' where p.name='PT 20회' order by 1"))) === '[{"name":"개인 락커","own":"false"},{"name":"운동복","own":"true"}]', "연결과 기간 방식 저장");
  await A.click("#prod-new"); await seg(A, "#prod-kind", "기간제"); ok(!(await A.$("#prod-total")) && (await A.$$eval("#prod-share option", (o) => o.map((x) => x.value).join())) === ",lesson" && !(await A.isChecked("#prod-book")), "기간제: 수업 수 없음, 세션 공유 없음, 수업 예약은 꺼져서 시작");
  await A.fill("#prod-name", "3개월 회원권"); await A.click('#prod-months >> text="3개월"'); await A.fill("#prod-price", "300000"); await A.uncheck("#prod-sales"); await A.check("#prod-book"); await A.selectOption("#prod-form-id", { label: "기간 계약서" }); ok(await fits(A), "안 넘침"); await shot(A, "4-period-form"); await save(A); await shot(A, "5-pass-list");
  const g = (await q("select kind, total, valid_days, bookable, counts_sales from products where name='3개월 회원권'"))[0]; ok(JSON.stringify(g) === '{"kind":"period","total":null,"valid_days":90,"bookable":true,"counts_sales":false}', "기간제 저장 " + JSON.stringify(g));
  await A.click('[data-product="예전 11회"] .prow'); await A.click('[data-product="예전 11회"] >> text=수정'); ok(await A.inputValue("#prod-total") === "11" && !!(await A.$('#prod-kind button.on:text-is("횟수제")')) && await A.isChecked("#prod-sales"), "예전 상품은 횟수제·매출 인정 그대로"); await A.click("#prod-form >> text=취소");
  // ── 강사가 판매
  await fresh(T); await T.tab("member"); await seg(T, "#sub-member > .seg", "상품 판매"); ok(/대여 포함: 개인 락커, 운동복/.test(await T.textContent('[data-lesson="PT 20회"]')) && !(await T.$('[data-lesson="운동복"]')), "판매 화면: 회원권 먼저, 포함된 대여권 표시"); await shot(T, "6-sell-list");
  const buyer = async () => { await T.fill("#sell-q", "김하늘"); await T.click('#sell-hits [data-member="김하늘"]'); };
  await T.click('[data-lesson="PT 20회"]'); await buyer(); ok((await T.$$("#sell-rent input:checked")).length === 2, "함께 들어가는 대여권"); ok(await fits(T), "안 넘침"); await shot(T, "7-sell"); await T.click("#pkg-save"); await T.waitForSelector("#sell-done"); ok(/개인 락커, 운동복/.test(await T.textContent("#sell-done-rent")), "판매 완료에 대여권"); await T.click("#sell >> text=닫기");
  const rows = await q("select product_name n, kind, total, price, counts_sales s, expires_on - starts_on d, bundle_id is not null b from packages order by kind, product_name"); ok(rows.map((r) => [r.n, r.kind, r.total, r.price, r.s, r.d, r.b].join("/")).join() === "PT 20회/count/20/1500000/true/100/false,개인 락커/rental//0/false/100/true,운동복/rental//0/false/90/true", "한 번에 세 줄 저장 " + JSON.stringify(rows));
  await T.click('[data-lesson="3개월 회원권"]'); ok(!(await T.$("#pkg-total")) && !(await T.$("#sell-rent")), "기간제 판매: 수업 수 칸 없음"); await buyer(); await T.click("#pkg-save"); await T.waitForSelector("#sell-done"); await T.click("#sell >> text=닫기");
  await seg(T, "#lesson-kind", "대여권"); await T.click('[data-lesson="개인 락커"]'); await buyer(); await T.click("#pkg-save"); await T.waitForSelector("#sell-done"); await T.click("#sell-open"); await T.waitForSelector("#rent-list");
  // ── 보유 상품
  ok((await T.$$("#pkg-list li")).length === 2 && (await T.$$("#rent-list li")).length === 3 && /PT 20회에 포함/.test(await T.textContent("#rent-list")) && /기간제/.test(await T.textContent("#pkg-list")), "보유 상품: 회원권과 대여권이 따로"); ok((await T.textContent("#pkg-sum")).startsWith("20남은 세션") && /제한 없음/.test(await T.textContent("#pkg-sum")), "남은 세션은 횟수제만 " + await T.textContent("#pkg-sum")); ok(await fits(T), "안 넘침"); await shot(T, "8-member");
  ok((await T.$$('#rent-list [data-act="pkg-edit"]')).length === 2, "회원권과 같은 기간 대여권은 따로 못 고침"); await T.locator('#pkg-list [data-name="PT 20회"] [data-act="pkg-edit"]').click(); await T.fill("#pe-exp", iso(150)); await T.click("#pe-save"); await T.waitForSelector("#pkg-edit", { state: "detached" }); ok((await cnt("select count(*)::int n from packages where expires_on = $1", [iso(150)])) === 2, "회원권 기간을 고치면 대여권도");
  await T.locator('#pkg-list [data-name="3개월 회원권"] [data-act="pkg-edit"]').click(); ok(!(await T.$("#pe-total")), "기간제 수정에 수업 수 없음"); await T.fill("#pe-price", "280000"); await T.click("#pe-save"); await T.waitForSelector("#pkg-edit", { state: "detached" }); ok((await cnt("select price n from packages where kind='period'")) === 280000, "기간제 가격 수정");
  // ── 수업 잡기: 횟수제가 먼저, 기간제도 고를 수 있음
  await T.tab("schedule"); await T.click("#cal-add"); await T.waitForSelector("#quick-add"); if (await T.$('#qa-members [data-m="김하늘"][aria-pressed=false]')) await T.click('#qa-members [data-m="김하늘"]'); await T.fill("#qa-date", iso(1)); const op = await T.$$eval("#pkg-pick .pkopt", (x) => x.map((y) => y.textContent + (y.className.includes(" on") ? "*" : ""))); ok(op.length === 2 && /^PT 20회.*\*$/.test(op[0]) && /3개월 회원권기간제 · 횟수 차감 없음/.test(op[1]), "수강권 고르기 " + op); await shot(T, "9-book");
  await T.click("#pkg-pick .pkopt >> nth=1"); ok(/횟수 차감 없음/.test(await T.textContent("#pkg-line")), "기간제 안내"); await T.click("#qa-go"); await T.waitForSelector("#quick-add", { state: "detached" }); ok((await cnt("select count(*)::int n from schedules s join packages p on p.id = s.package_id where p.kind='period'")) === 1, "기간제로 수업 잡힘");
  await T.tab("member"); await seg(T, "#sub-member > .seg", "소진률"); ok(/소진 0\/20회/.test(await T.textContent('#usage-list [data-member="김하늘"]')), "소진률은 횟수제로");
  // ── 회원 화면과 계약서
  await fresh(M); await M.tab("home"); ok(/서명할 계약서가 2개/.test(await M.textContent("#home-product")), "서명할 계약서는 회원권만 " + await M.textContent("#home-product")); await M.tab("member"); ok((await M.$$("#my-list li")).length === 2 && (await M.$$("#my-rents li")).length === 3 && !(await M.$('#my-rents [data-act="contract"]')), "회원 내 상품: 회원권과 대여권"); ok(await fits(M), "안 넘침"); await shot(M, "10-my");
  await M.locator("#my-list li", { hasText: "PT 20회" }).locator('[data-act="contract"]').click(); await M.waitForSelector("#k-doc"); const d = await M.textContent("#k-doc"); ok(/포함된 대여권개인 락커/.test(d) && /운동복 · /.test(d) && /최대 10회/.test(d), "계약서에 포함된 대여권 " + d); await shot(M, "11-contract"); await M.keyboard.press("Escape"); await wait(200);
  await M.locator("#my-list li", { hasText: "3개월 회원권" }).locator('[data-act="contract"]').click(); await M.waitForSelector("#k-doc"); const d2 = await M.textContent("#k-doc"); ok(/이용 방식기간제/.test(d2) && /홀딩최대 7일/.test(d2) && !/수업 수|null|취소·변경/.test(d2), "기간제 계약서"); await M.keyboard.press("Escape");
  // ── 기간제만 남은 회원, 회원권 삭제
  await T.tab("member"); await seg(T, "#sub-member > .seg", "회원"); await T.click('.mlrow[data-member="김하늘"] .minfo'); await T.waitForSelector("#pkg-list"); await T.locator('#pkg-list [data-name="PT 20회"] [aria-label="삭제"]').click(); ok(/포함된 대여권 2개도 같이/.test(await T.textContent("#pkg-list")), "지우기 전 안내"); await T.click('#pkg-list >> text="삭제"'); await wait(500); ok((await cnt("select count(*)::int n from packages")) === 2, "회원권과 포함된 대여권이 함께 지워짐");
  await T.tab("member"); if (await T.$("#m-back")) await T.click("#m-back"); ok(/3개월 회원권90일 남음/.test(await T.textContent('.mlrow[data-member="김하늘"] .mhold')), "회원 목록: 기간제는 남은 날"); await seg(T, "#sub-member > .seg", "소진률"); ok(/90일 남음/.test(await T.textContent('#usage-list [data-member="김하늘"]')), "소진률: 기간제는 종료일로"); await shot(T, "12-usage");
  await A.tab("home"); await fresh(A); await A.tab("products"); await seg(A, "#products-tab > .seg", "상품 생성"); await A.click('[data-product="3개월 회원권"] .prow'); await A.click('[data-product="3개월 회원권"] >> text=수정'); ok(/바꿀 수 없어요/.test(await A.textContent("#prod-kind")), "판매한 상품은 이용 방식을 못 바꿈");
  ok(!errors.length, "화면 오류 없음 " + errors.join("|")); await b.close(); await pool.end(); console.log(`\n${passed}개 통과`);
})().catch((e) => { console.error(e.message, errors); process.exit(1); });
