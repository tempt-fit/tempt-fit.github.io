// 수업할 강사 고르기 e2e: 관리자가 담당 강사 중에서 골라 잡기 · 누가 수업해도 같은 상품에서 차감 · 여러 날 잡기 · 잡아 준 사람이 고치기
// 실행: PGPASSWORD=pg python3 tests/server.py 뒤에 createdb -T tempt_test tempt_teacher, 그다음 TZ=Asia/Seoul node tests/e2e-teacher.js [스크린샷 폴더]
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
process.env.E2E_DB = process.env.E2E_DB || "tempt_teacher";
const { users, handle, pool, ANON } = require("./fake");
const ROOT = path.resolve(__dirname, ".."), NM = ROOT + "/node_modules/", FILE = "https://app.test/", KEY = "crackgym.guide.v1", SHOTS = process.argv[2];
const LIBS = { "react.production.min.js": NM + "react/umd/react.production.min.js", "react-dom.production.min.js": NM + "react-dom/umd/react-dom.production.min.js", "supabase.js": NM + "@supabase/supabase-js/dist/umd/supabase.js" };
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), errors = []; let passed = 0;
const ok = (c, m) => { if (!c) throw new Error("FAIL: " + m); passed++; console.log("✓", m); };
const N = { adminA: 2, trA: 3, trA2: 4, trB: 5, mem: 6 }, ID = Object.fromEntries(Object.entries(N).map(([k, i]) => [k, "00000000-0000-0000-0000-00000000000" + i]));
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
  await q("delete from schedules where member_id='m1'"); await q("delete from packages where member_id='m1'");
  await q("insert into member_trainers(member_id, trainer_id, center_id) values ('m1',$1,$2) on conflict do nothing", [ID.trA2, A]);
  await q("insert into packages(id, trainer_id, member_id, total, starts_on, expires_on) values ('tt',$1,'m1',10,current_date,current_date + 90)", [ID.trA2]);
  const b = await chromium.launch(), T = await login(b, "adminA"), TR = await login(b, "trA");
  // 강사는 자기 수업만
  await TR.tab("schedule"); await TR.click("#cal-add"); await TR.click('#qa-members [data-m="회원"]'); ok(!(await TR.$("#teacher")) && /남은 세션 10/.test(await TR.textContent("#pkg-line")), "강사: 고르는 칸 없이 자기 수업, 같은 센터에서 산 상품의 남은 세션이 보임");
  await TR.fill("#qa-date", day(3)); await TR.selectOption("#qa-time", "10:30"); await TR.click("#qa-go"); await TR.waitForSelector("#quick-add", { state: "detached" }); await wait(300); { const r = (await q("select trainer_id, package_id from schedules"))[0]; ok(r.trainer_id === ID.trA && r.package_id === "tt", "강사: 다른 강사가 판 상품에서 차감"); }
  // 관리자가 강사 A2 수업으로 잡기. 상품은 A2가 판 것
  await T.tab("schedule"); await T.click("#cal-add"); await T.click('#qa-members [data-m="회원"]');
  ok(await chips(T) === "trA*,trA2,adminA (나)", "관리자: 담당 강사가 먼저, 본인도 고를 수 있음 " + await chips(T));
  ok(/남은 세션 10/.test(await T.textContent("#pkg-line")), "내가 팔지 않은 상품도 같은 센터라 남은 세션이 보임"); ok(await fits(T), "가로로 안 넘침");
  await T.fill("#qa-date", day(3)); await T.selectOption("#qa-time", "10:00"); await T.click(`#teacher [data-t="${ID.trA2}"]`); await shot(T, "pick"); await T.click("#qa-go"); await T.waitForSelector("#quick-add", { state: "detached" }); await wait(300);
  const s = (await q("select * from schedules where member_id='m1' and trainer_id=$1", [ID.trA2]))[0]; ok(s && s.booked_by === ID.adminA && s.package_id === "tt", "고른 강사 수업으로 저장, 같은 상품에서 차감");
  // 겹침 안내는 고른 강사 기준
  await T.click("#cal-add"); await T.click('#qa-members [data-m="회원"]'); await T.click(`#teacher [data-t="${ID.adminA}"]`); await T.fill("#qa-date", day(3)); await T.selectOption("#qa-time", "10:30"); ok(!(await T.$("#qa-clash")), "나는 그 시각에 비어 있음"); await T.click(`#teacher [data-t="${ID.trA2}"]`); ok(!!(await T.$("#qa-clash")), "고른 강사의 일정과 겹치면 알려 줌"); await T.keyboard.press("Escape"); await wait(200);
  ok((await q("select count(*)::int n from schedules where package_id='tt'"))[0].n === 2, "두 강사 수업이 모두 한 상품에서 차감");
  // 자세히 · 여러 날도 고른 강사를 이어받음
  await T.click("#cal-add"); await T.click('#qa-members [data-m="회원"]'); await T.click(`#teacher [data-t="${ID.trA2}"]`); await T.click("#qa-more"); await T.waitForSelector("#sch-sheet"); ok(await chips(T) === "trA,trA2*,adminA (나)", "자세히 창도 고른 강사 그대로"); await T.fill("#sch-date", day(4)); await T.click("#sch-save"); await T.waitForSelector("#sch-sheet", { state: "detached" }); await wait(300);
  await T.click("#cal-add"); await T.click('#qa-members [data-m="회원"]'); await T.click(`#teacher [data-t="${ID.trA2}"]`); await T.click("#qa-bulk"); await T.waitForSelector("#bulk"); ok(await chips(T) === "trA,trA2*,adminA (나)", "여러 날 잡기도 고른 강사 그대로"); await shot(T, "bulk");
  await T.click('button[aria-label="다음 달"]'); await T.click('button[aria-label="다음 달"]'); const cells = await T.$$eval("#bulk-cal [data-date]", (L) => L.map((x) => x.dataset.date)); const dd = cells[14]; await T.click(`#bulk-cal [data-date="${dd}"]`); await T.click('#bulk-times [data-t="19:00"]'); await T.click("#bulk-go"); await T.waitForSelector("#bulk", { state: "detached" }); await wait(300);
  ok((await q("select count(*)::int n from schedules where trainer_id=$1 and booked_by=$2 and package_id='tt'", [ID.trA2, ID.adminA]))[0].n === 3, "모두 고른 강사 수업, 한 상품에서 차감");
  // 회원 정보: 상품 하나로 합계, 내가 판 것이 아니면 고치기 버튼 없음
  await TR.reload(); await TR.waitForSelector("nav.nav"); await wait(400); await TR.tab("member"); await TR.click('.mlrow[data-member="회원"] .minfo'); await TR.waitForSelector("#pkg-sum"); const kv = await TR.$$eval("#pkg-sum b", (L) => L.map((x) => x.textContent).join()); ok(kv === "10,4,6", "강사 A 화면: 남은 10 · 예정 4 · 더 잡을 수 있는 6 " + kv);
  ok(/판매 trA2 강사/.test(await TR.textContent("#pkg-list")) && !(await TR.$('[data-act="pkg-edit"]')), "다른 강사가 판 상품은 보기만");
  const A1 = await login(b, "adminA"); await A1.tab("member"); await A1.click('.mlrow[data-member="회원"] .minfo'); await A1.waitForSelector("#pkg-sum"); ok(await A1.$$eval("#pkg-sum b", (L) => L.map((x) => x.textContent).join()) === kv && (await A1.$$("#pkg-list li")).length === 1 && !!(await A1.$('[data-act="pkg-edit"]')), "관리자 화면도 같은 숫자, 고칠 수 있음");
  await A1.tab("schedule"); await A1.click("#cal-add"); await A1.click('#qa-members [data-m="배정없음"]'); ok(!(await A1.$("#teacher")), "담당 강사가 없는 회원은 고를 것 없이 나");
  const M = await login(b, "mem"); await M.tab("trainers"); const t = await M.textContent("#tr-list"); ok((t.match(/남은 세션 10회/g) || []).length === 2, "회원: 같은 센터 강사 둘 다 같은 남은 세션, 다른 센터 강사는 따로 " + t);
  // 수강권 고르기: 최근 등록이 맨 앞, 다 쓴 것·기한 지난 것은 안 나옴
  await q("insert into packages(id, trainer_id, member_id, total, starts_on, expires_on, note) values ('t2',$1,'m1',3,current_date,current_date + 60,'스튜디오메이트 Private Lesson 33회 · 전체 33회 중 3회 남음 (12/30 기준)')", [ID.trA]); await wait(20);
  await q("insert into packages(id, trainer_id, member_id, total, starts_on, expires_on) values ('told',$1,'m1',5,current_date - 60,current_date - 1)", [ID.trA]);
  const fresh = async (p) => { await p.reload(); await p.waitForSelector("nav.nav"); await wait(400); await p.tab("schedule"); await p.click("#cal-add"); await p.click('#qa-members [data-m="회원"]'); }, pks = (p) => p.$$eval("#pkg-pick .pkopt", (L) => L.map((x) => x.dataset.pkg + (x.classList.contains("on") ? "*" : "")).join());
  await fresh(TR); ok(await pks(TR) === "t2*,tt", "최근 등록한 수강권이 맨 앞, 기한 지난 것은 없음 " + await pks(TR)); ok(/^Private Lesson 33회/.test(await TR.textContent('[data-pkg="t2"]')) && /남은 세션 3/.test(await TR.textContent("#pkg-line")) && await fits(TR), "원래 이름과 고른 수강권의 남은 세션"); await shot(TR, "ticket");
  await TR.fill("#qa-date", day(70)); ok(await pks(TR) === "tt*", "그 날짜에 기한이 지나는 수강권은 빠짐"); await TR.fill("#qa-date", day(5)); await TR.selectOption("#qa-time", "09:00"); await TR.click('[data-pkg="tt"]'); ok(/남은 세션 10/.test(await TR.textContent("#pkg-line")), "고르면 숫자도 바뀜"); await TR.click('#quick-add .seg >> text=보강'); ok(!(await TR.$("#pkg-pick")), "보강은 수강권을 안 고름"); await TR.click('#quick-add .seg >> text=수업');
  await TR.click("#qa-go"); await TR.waitForSelector("#quick-add", { state: "detached" }); await wait(300); const g = (await q("select id, package_id from schedules where trainer_id=$1 order by created_at desc limit 1", [ID.trA]))[0]; ok(g.package_id === "tt", "고른 수강권에서 차감");
  await TR.click("#cal-add"); await TR.click('#qa-members [data-m="회원"]'); await TR.click('[data-pkg="tt"]'); await TR.click("#qa-more"); await TR.waitForSelector("#sch-sheet"); ok(await pks(TR) === "t2,tt*", "자세히 창도 고른 수강권 그대로"); await TR.keyboard.press("Escape"); await wait(200);
  await TR.click(".calbar .seg >> text=일간"); for (let i = 0; i < 9 && !(await TR.$(`[data-sch="${g.id}"]`)); i++) { await TR.click('button[aria-label="다음"]'); await wait(80); }
  await TR.click(`[data-sch="${g.id}"]`); await TR.waitForSelector("#sch-sheet"); ok(await pks(TR) === "t2,tt*", "잡은 일정: 지금 쓰는 수강권이 골라져 있음"); await TR.click('[data-pkg="t2"]'); await TR.click("#sch-save"); await TR.waitForSelector("#sch-sheet", { state: "detached" }); await wait(300); ok((await q("select package_id p from schedules where id=$1", [g.id]))[0].p === "t2", "잡은 뒤에도 수강권을 바꿀 수 있음");
  await TR.click(`[data-sch="${g.id}"]`); await TR.click("#sch-del"); await TR.click("#sch-del-ok"); await TR.waitForSelector("#sch-sheet", { state: "detached" }); ok(!errors.length, "열린 채 지워도 오류 없음 " + errors.join());
  await TR.click("#cal-add"); await TR.click('#qa-members [data-m="회원"]'); await TR.click("#qa-bulk"); await TR.waitForSelector("#bulk"); ok(await pks(TR) === "t2*,tt", "여러 날 잡기도 수강권 고르기"); await TR.click('button[aria-label="다음 달"]'); const dc = (await TR.$$eval("#bulk-cal [data-date]", (L) => L.map((x) => x.dataset.date))).slice(10, 14);
  for (const d of dc) { await TR.click(`#bulk-cal [data-date="${d}"]`); await TR.click('#bulk-times [data-t="06:00"]'); } ok(/1회 더 담았어요\. 넘치는 수업은 다른 수강권/.test(await TR.textContent("#bulk-over")), "넘치면 다른 수강권에서 빠진다고 안내"); await TR.click("#bulk-go"); await TR.waitForSelector("#bulk", { state: "detached" }); await wait(300);
  const bp = (await q("select package_id p, count(*)::int n from schedules where trainer_id=$1 and (starts_at at time zone 'Asia/Seoul')::time = '06:00' group by 1 order by 1", [ID.trA])).map((x) => x.p + x.n).join(); ok(bp === "t23,tt1", "고른 수강권 3회, 넘친 1회는 다른 수강권 " + bp);
  ok(!errors.length, "화면 오류 없음 " + errors.join()); console.log(passed + " passed"); await b.close(); await pool.end();
})().catch((e) => { console.error(e.message, errors); process.exit(1); });
