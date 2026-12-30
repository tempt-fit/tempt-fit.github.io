// 상단 메뉴(회원 찾기 · 회원 추가 · 내 메뉴)와 알림 창 e2e
// 실행: PGPASSWORD=pg python3 tests/server.py && createdb -T tempt_test tempt_top && TZ=Asia/Seoul node tests/e2e-top.js [스크린샷 폴더]
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
process.env.E2E_DB = process.env.E2E_DB || "tempt_top";
const { users, handle, pool, ANON } = require("./fake");
const ROOT = path.resolve(__dirname, "..");
const HTML = process.env.HTML || ROOT + "/index.html", FILE = "https://app.test/"; // file://은 새로고침 직후 저장소가 비어 보일 때가 있어 주소로 엶
const SHOTS = process.argv[2] || "/tmp/topshots", SCALE = +(process.env.SCALE || 1);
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

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const c = await pool.connect(); await c.query("set session_replication_role = replica");
  await c.query("update members set data = data || jsonb_build_object('phone', '010-1234-' || lpad((row_number)::text, 4, '0')) from (select id mid, row_number() over (order by id) from members) x where x.mid = members.id");
  await c.query("delete from notifications");
  const day = new Date(Date.now() + 864e5), at = (h) => { const x = new Date(day); x.setHours(h, 0, 0, 0); return x; };
  await c.query("insert into schedules(id,trainer_id,member_id,kind,starts_at) values ('top1',$1,'m1','lesson',$2), ('top2',$1,'m1','lesson',$3)", [ID.trA, at(10), at(15)]);
  await c.query("set session_replication_role = origin"); c.release();
  const as = async (who, sql, a) => { const x = await pool.connect(); try { await x.query("begin"); await x.query("set local role authenticated"); await x.query("select set_config('request.jwt.claim.sub', $1, true)", [ID[who]]); await x.query(sql, a); await x.query("commit"); } finally { x.release(); } };
  await as("trA", "insert into schedules(id,member_id,starts_at) values ('top3','m1',$1)", [at(18)]);
  await as("trA", "update schedules set starts_at=$1 where id='top1'", [at(11)]);
  await as("trA", "delete from schedules where id='top2'");
  const browser = await chromium.launch(), unread = async (who) => +(await q("select count(*) from notifications where user_id=$1 and not read", [ID[who]]))[0].count;
  const wideOk = async (p, m) => ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll(".top button, .top input, .findbar *, .notebar *")].every((e) => { const r = e.getBoundingClientRect(); return !r.width || (r.left >= -1 && r.right <= innerWidth + 1); })), "안 넘침: " + m);
  const one = (await q("select m.name, m.data->>'phone' phone from members m where id='m1'"))[0];
  for (const theme of ["dark", "pastel"]) {
    const A = await open(browser, "adminA", DESK, theme), shot = (p, n) => p.screenshot({ path: `${SHOTS}/${theme}-${n}.png` }); await A.login();
    ok((await A.textContent(".whoname")).endsWith("관리자"), "PC: 이름과 역할");
    await A.fill("#top-q", one.phone.slice(-4)); await A.waitForSelector("#find-list"); ok((await A.$$eval("[data-find]", (b) => b.map((x) => x.dataset.find))).join() === one.name, "전화번호 뒷자리로 찾기"); await shot(A, "pc-find");
    await A.press("#top-q", "Enter"); await A.waitForSelector("#m-name"); ok(await A.inputValue("#m-name") === one.name && await A.inputValue("#top-q") === "", "Enter로 회원 정보 열기, 검색어는 비움");
    ok(!(await A.$("#ml-q")) && (await A.$$('[aria-label="회원 추가"]')).length === 1, "회원 관리: 검색창·회원 추가는 위에 하나씩만");
    const n0 = (await A.$$(".mlrow")).length; await A.fill("#top-q", one.name); await A.waitForSelector("#ml-filter"); ok((await A.$$(".mlrow")).length <= n0 && !(await A.$("#find-list")), "회원 관리에서는 왼쪽 목록을 바로 거름"); await shot(A, "pc-list");
    await A.fill("#top-q", "없는이름"); ok((await A.$$(".mlrow")).length === 0, "맞는 회원 없음"); await A.press("#top-q", "Escape"); ok((await A.$$(".mlrow")).length === n0, "Esc로 검색 지우기");
    await A.click("#top-add"); ok(!!(await A.$("#new-name")), "회원 추가 버튼"); await A.click(".addbar >> text=취소");
    await A.click("#my-btn"); ok((await A.$$eval("#my-menu [role=menuitem]", (b) => b.map((x) => x.textContent))).join() === "마이페이지,로그아웃", "내 메뉴: 마이페이지·로그아웃"); await wait(150); await shot(A, "pc-menu");
    await A.keyboard.press("Escape"); await wait(100); ok(!(await A.$("#my-menu")), "Esc로 메뉴 닫기");
    if (theme === "dark") {
      ok(await unread("adminA") === 3 && (await A.getAttribute("#bell", "aria-label")) === "알림 3개", "관리자: 강사의 예약·변경·삭제 알림 3개");
      await A.click("#bell"); await A.waitForSelector("#notify"); await wait(400); ok(await unread("adminA") === 3, "열기만 하면 안 읽은 채로"); await shot(A, "pc-notify");
      ok((await A.$$eval("#note-type option", (b) => b.map((x) => x.textContent))).join() === "전체 알림,예약,일정 변경,일정 취소", "있는 종류만 고르기");
      await A.selectOption("#note-type", "change"); ok((await A.$$(".nlist li")).length === 1, "종류별로 보기"); await A.click("#note-all"); await wait(300); ok(await unread("adminA") === 2, "고른 종류만 모두 읽음");
      await A.selectOption("#note-type", ""); await A.click('[data-type="book"] [data-act="read"]'); await wait(300); ok(await unread("adminA") === 1 && !(await A.$('[data-type="book"] [data-act="read"]')), "하나만 읽음");
      await A.click('[data-type="cancel"] [data-act="go"]'); await A.waitForSelector("#sub-schedule"); await wait(300); ok(await unread("adminA") === 0 && (await A.textContent("#sub-schedule")).includes(day.getMonth() + 1 + ""), "지운 수업 알림: 읽음으로 바뀌고 그날 일정"); await shot(A, "pc-canceled-day");
      ok(!!(await A.$('[data-sch="top3"]')), "그날의 다른 수업이 보임");
      await A.click("#bell"); await A.click('[data-type="book"] [data-act="go"]'); await A.waitForSelector("#sch-sheet"); ok(true, "일정 보기: 그 수업 창"); await A.keyboard.press("Escape");
      await q("update notifications set read=false where user_id=$1", [ID.adminA]); await A.click("#bell"); await A.click("#note-refresh"); await A.waitForSelector(".nlist li.new"); ok((await A.$$(".nlist li.new")).length === 3, "새로고침으로 다시 받기"); await A.click("#note-all"); await wait(300); ok(await unread("adminA") === 0 && (await A.getAttribute("#bell", "aria-label")) === "알림", "모두 읽음"); await A.click("#notify >> text=닫기");
      await q("update notifications set read=false where user_id=$1", [ID.adminA]);
      await A.setViewportSize({ width: 1024, height: 768 }); await wideOk(A, "1024px");
    }
    await A.context().close();
    const T = await open(browser, "adminA", PHONE, theme); await T.login();
    ok(await T.$eval(".whobtn", (e) => e.getBoundingClientRect().width < 40), "휴대폰: 이름 대신 아이콘"); await T.click("#top-find"); await T.fill("#top-q", one.name.slice(0, 1)); await T.waitForSelector("#find-list"); await wait(150); await shot(T, "phone-find"); await wideOk(T, "440px 검색줄");
    await T.click(`[data-find="${one.name}"]`); await T.waitForSelector("#m-name"); ok(!(await T.$(".findbar")), "휴대폰: 고르면 회원 정보, 검색줄 닫힘");
    await T.click("nav [data-tab=member]"); await T.click("#top-find"); ok(await T.evaluate(() => document.activeElement.id === "ml-q") && !(await T.$(".findbar")), "휴대폰 회원 목록: 목록의 검색창으로");
    await T.click("#my-btn"); await wait(150); await shot(T, "phone-menu"); await T.click(".mmenu-bg"); await T.click("#bell"); await T.waitForSelector("#notify"); await wait(300); await shot(T, "phone-notify"); await T.click("#notify >> text=닫기");
    for (const w of [390, 360, 320]) { await T.setViewportSize({ width: w, height: 760 }); await T.click("nav [data-tab=home]"); if (!(await T.$(".findbar"))) await T.click("#top-find"); await wideOk(T, w + "px"); }
    await T.context().close();
  }
  const X = await open(browser, "master", PHONE); await X.login(); for (const w of [440, 360, 320]) { await X.setViewportSize({ width: w, height: 760 }); await wideOk(X, "마스터 " + w + "px"); await X.screenshot({ path: `${SHOTS}/master-${w}.png` }); } await X.context().close();
  const M = await open(browser, "mem", PHONE); await M.login(); ok(!(await M.$("#top-find")) && !(await M.$("#top-add")), "회원: 회원 찾기·추가 없음"); await M.click("#bell"); ok((await M.$$(".nlist li")).length === 3, "회원: 내 일정 알림"); await M.click("#notify >> text=닫기");
  await M.setViewportSize(DESK); await wait(200); ok(!(await M.$("#top-q")) && !(await M.$("#top-add")), "회원 PC: 회원 찾기·추가 없음"); await M.click("#my-btn"); await M.click("#menu-my"); ok(!!(await M.$("#theme-pick")), "마이페이지 열기"); await M.click(".sheet >> text=닫기"); await M.click("#my-btn"); await M.click("#acct-logout"); await M.waitForSelector("#a-email"); ok(true, "로그아웃");
  await M.click("text=로그인 없이 이 기기에서만 쓰기"); await M.waitForSelector("nav.nav"); await M.fill("#top-q", "0"); await M.fill("#top-q", ""); await M.click("#my-btn"); ok(!!(await M.$("#menu-login")), "이 기기에서만 쓸 때: 로그인"); await M.context().close();
  ok(!errors.length, "오류 없음 " + errors.join(" | ")); console.log(`\n${passed} passed`); await browser.close(); await pool.end();
})().catch((e) => { console.error(e); process.exit(1); });
