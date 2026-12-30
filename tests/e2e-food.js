// Crack GYM과 음식 공유 e2e: TEMPT PT 화면 → food-share → (진짜 코드) Crack GYM food-link → Crack GYM DB
// 실행: E2E_DB=<TEMPT DB> CRACK_DB=<Crack GYM DB> CRACK_DIR=../crack-gym TZ=Asia/Seoul node tests/e2e-food.js [스크린샷 폴더]
const { chromium } = require("playwright");
const { Pool } = require("pg");
const fs = require("fs");
const path = require("path");
const { handle, pool, ANON, food } = require("./fake");
const ROOT = path.resolve(__dirname, "..");
const CRACK_DIR = path.resolve(process.env.CRACK_DIR || path.join(ROOT, "../crack-gym"));
const crack = new Pool({ host: "localhost", user: "postgres", password: "pg", database: process.env.CRACK_DB || "crack" });
const SHOTS = process.argv[2] || "/tmp/foodshots";
fs.mkdirSync(SHOTS, { recursive: true });
const NM = ROOT + "/node_modules/";
const LIBS = {
  "react.production.min.js": NM + "react/umd/react.production.min.js",
  "react-dom.production.min.js": NM + "react-dom/umd/react-dom.production.min.js",
  "supabase.js": NM + "@supabase/supabase-js/dist/umd/supabase.js",
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let passed = 0;
const ok = (c, m) => { if (!c) throw new Error("FAIL: " + m); passed++; console.log("✓", m); };
const errors = [];
const crackAs = async (role, sub, sql, a) => {
  const c = await crack.connect();
  try { await c.query("begin"); await c.query("set local role " + role); await c.query("select set_config('request.jwt.claim.sub', $1, true)", [sub]); const r = await c.query(sql, a); await c.query("commit"); return r.rows; }
  catch (e) { await c.query("rollback"); throw e; } finally { c.release(); }
};
const crackRpc = async (fn, args) => {
  const k = Object.keys(args);
  const rows = await crackAs("service_role", "", `select * from public.${fn}(${k.map((x, i) => `${x} => $${i + 1}`).join(",")})`, k.map((x) => args[x]));
  return /find/.test(fn) ? rows : Object.values(rows[0] || {})[0];
};
async function open(browser, tag, width = 440) {
  const ctx = await browser.newContext({ viewport: { width, height: 956 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: "Asia/Seoul", locale: "ko-KR" });
  await ctx.route("**/*", async (route) => {
    const req = route.request(), url = req.url();
    if (url.startsWith("file://")) return route.continue();
    if (url.startsWith("https://test.supabase.co/")) {
      const [status, body] = await handle(req.method(), url, req.headers(), req.postData(), req.postDataBuffer());
      return route.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: body == null ? "" : JSON.stringify(body) });
    }
    const name = url.split("/").pop();
    return route.fulfill({ status: 200, contentType: LIBS[name] ? "application/javascript" : undefined, body: LIBS[name] ? fs.readFileSync(LIBS[name]) : "" });
  });
  await ctx.addInitScript((k) => { localStorage.setItem("crackgym.guide.v1.server", JSON.stringify({ url: "https://test.supabase.co", key: k })); localStorage.setItem("crackgym.guide.v1.tour", "*"); }, ANON);
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(tag + " " + e.message));
  await p.goto("file://" + ROOT + "/index.html");
  await p.waitForSelector("text=로그인 없이 이 기기에서만 쓰기");
  return p;
}
async function member(browser, name, email, width) {
  const p = await open(browser, name, width);
  await p.click(".authwrap .seg >> text=가입"); await p.click('.authwrap .seg button:has-text("회원")');
  await p.fill("#a-name", name); await p.fill("#a-email", email); await p.fill("#a-pw", "secret12"); await p.click("button[type=submit]");
  await p.waitForSelector("nav.nav"); await p.click("text=내 기록 만들기"); await wait(1200); await p.click("nav [data-tab=nutrition]"); await p.waitForSelector("#food-q");
  return p;
}
const search = async (p, q) => { await p.fill("#food-q", ""); await p.fill("#food-q", q); await wait(900); return p.textContent("#food-hits"); };
const own = async (p, name, v) => { await search(p, name); await p.click("#food-own"); await wait(300); for (const k of ["kcal", "carb", "protein", "fat"]) await p.fill("#fd-" + k, String(v[k])); };

(async () => {
  const { handleFoodLink } = await import(path.join(CRACK_DIR, "supabase/functions/food-link/core.js"));
  const KEY = "shared-test-key", sent = [];
  const link = async (url, o) => {
    sent.push(JSON.parse(o.body));
    const [status, out] = await handleFoodLink({ body: JSON.parse(o.body), key: o.headers["x-food-key"], secret: KEY, rpc: crackRpc });
    return { ok: status === 200, status, json: async () => out };
  };
  const browser = await chromium.launch();
  try {
    // 연결 전 (비밀 값 없음): 지금 앱과 똑같이
    const A = await member(browser, "김템프", "a@test.kr");
    ok((await search(A, "현미")).includes("현미밥"), "연결 전: 기본 음식 검색은 그대로");
    await A.click("#food-own"); ok(!(await A.$("#fd-share")) && !!(await A.$("#food-add")), "연결 전: 직접 입력은 되고 공유 칸은 안 보임");
    await A.click('#food-form button:has-text("취소")');

    food.secret = KEY; food.fetchFn = link;
    const v = { kcal: 410, carb: 40, protein: 30, fat: 12 };
    await own(A, "비밀 볶음", v);
    ok(!!(await A.$("#fd-share")) && !(await A.isChecked("#fd-share")), "연결되면 공유 칸이 보이고, 기본은 꺼짐");
    await A.click("#food-add"); await wait(600);
    ok(!sent.some((x) => x.action === "add"), "공유를 안 고르면 음식 값을 보내지 않음");

    await own(A, "두부 덮밥", v); await A.check("#fd-share");
    ok(await A.isDisabled("#food-add"), "출처를 적기 전에는 올릴 수 없음");
    await A.click('#food-form .seg button:has-text("식당")'); await A.fill("#fd-source", "한솥"); await A.fill("#fd-per", "400"); await A.fill("#fd-eat", "200"); await A.fill("#fd-sodium", "870");
    await A.locator("#food-form").scrollIntoViewIfNeeded(); await A.locator("#food-form").screenshot({ path: SHOTS + "/share.png" });
    await A.click("#food-add"); await A.waitForSelector("#food-msg"); await wait(1200);
    ok((await A.textContent("#food-msg")).includes("등록했어요"), "올렸다는 안내");
    const am = (await pool.query("select * from meals where name = '두부 덮밥 (한솥)'")).rows; ok(am.length === 1 && +am[0].kcal === 205 && am[0].unit === "200g", "내 식단에는 먹은 양(반)만큼 205kcal, 출처까지 적힘");
    const s = sent.find((x) => x.action === "add");
    ok(s && Object.keys(s).sort().join() === "action,carb,fat,kcal,kind,name,protein,satfat,sodium,source,sugar,unit,who" && s.kcal === 410 && s.unit === "400g" && /^[0-9a-f]{64}$/.test(s.who), "공유: 음식 값과 익명 번호만 보냄");
    ok(sent.filter((x) => x.action === "search").every((x) => Object.keys(x).sort().join() === "action,q"), "검색은 검색어만 보냄 (익명 번호도 없음)");
    const uid = (await pool.query("select id from profiles where display_name = '김템프'")).rows[0].id;
    ok(!JSON.stringify(sent).includes(uid) && !JSON.stringify(sent).includes("김템프") && !JSON.stringify(sent).includes("a@test.kr"), "이름·이메일·회원 번호는 보내지 않음");

    // Crack GYM 회원이 같은 음식을 쓰면 양쪽에 나옴
    const cu = (await crack.query("insert into auth.users(raw_user_meta_data) values ('{\"role\":\"member\",\"display_name\":\"크랙\"}') returning id")).rows[0].id;
    const cs = await crackAs("authenticated", cu, "select * from find_shared_foods('한솥 두부')");
    ok(cs.length === 1 && cs[0].users === 1 && cs[0].source === "한솥" && +cs[0].sodium === 870, "올리자마자 Crack GYM 회원 검색에 출처·성분과 함께 나옴");
    await crackAs("authenticated", cu, "select add_shared_food('두부 샐러드', 'brand', '풀무원', '1팩 150g', 180, 9, 14, 8, 3, 1.2, 310)");
    const B = await member(browser, "이템프", "b@test.kr", 320);
    ok((await search(B, "두부 샐")).includes("두부 샐러드 풀무원"), "Crack GYM 회원이 올린 음식도 바로 나옴");
    const h = await search(B, "두부"); ok(h.includes("두부 덮밥 한솥") && h.includes("아카이브 · 1명 사용"), "다른 TEMPT PT 회원 검색에도 출처와 함께 나옴");
    await B.locator("#food-hits").screenshot({ path: SHOTS + "/search.png" });
    await B.click('.food-hit:has-text("두부 덮밥")');
    ok((await B.inputValue("#fd-kcal")) === "410" && (await B.textContent("#fd-shared")).includes("나트륨 870mg"), "고르면 성분표가 보이고 값이 채워짐");
    ok(await B.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "320px에서 옆으로 넘치지 않음");
    await B.locator("#food-form").screenshot({ path: SHOTS + "/pick.png" });
    await B.click("#fd-report"); await B.waitForSelector("#fd-reported"); ok(true, "‘값이 이상해요’ 신고");
    await B.click("#food-add"); await wait(1500);
    ok((await crackAs("authenticated", cu, "select * from find_shared_foods('두부 덮밥')"))[0].users === 2, "골라 쓰면 쓴 사람 2명");
    const meal = (await pool.query("select * from meals where name = '두부 덮밥 (한솥)' and created_by = (select id from profiles where display_name = '이템프')")).rows;
    ok(meal.length === 1 && +meal[0].kcal === 410 && meal[0].food_id === null, "식단은 TEMPT PT 서버에 값으로 저장 (Crack GYM과 상관없이 남음)");

    // 내가 올린 음식 고치기: 올리기만, 지우기
    await A.fill("#food-q", ""); await A.click("#food-new"); await wait(500); await A.fill("#fd-name", "단백질 쿠키"); await A.fill("#fd-source", "랩노쉬"); await A.fill("#fd-per", "60"); for (const [k, x] of [["kcal", 240], ["carb", 25], ["protein", 15], ["fat", 9]]) await A.fill("#fd-" + k, String(x));
    await A.check("#fd-share"); await A.click("#food-uponly"); await A.waitForSelector("#food-msg"); await wait(800);
    ok((await pool.query("select 1 from meals where name like '단백질 쿠키%'")).rowCount === 0 && (await search(A, "랩노쉬")).includes("내가 등록"), "올리기만: 식단에는 안 적고 음식만 올라감");
    await A.click('.food-hit:has-text("단백질 쿠키")'); await A.click("#fd-remove"); await wait(800);
    ok(!(await search(B, "랩노쉬")).includes("단백질 쿠키"), "내가 올린 음식 지우기 → 다른 회원 검색에서도 빠짐");
    // Crack GYM 서버가 멈춤 / 대답 없음 / 키가 다름
    const downs = [["멈춤", async () => { throw new Error("down"); }], ["대답 없음", (u, o) => new Promise((_, no) => o.signal.addEventListener("abort", () => no(new Error("timeout"))))],
      ["오류 화면", async () => ({ ok: false, status: 540, json: async () => { throw new Error("html"); } })], ["키가 다름", async () => ({ ok: false, status: 401, json: async () => ({ error: "unauthorized" }) })]];
    for (const [n, fn] of downs) {
      food.fetchFn = fn; food.timeout = 500;
      const t = await search(B, "두부");
      await wait(300);
      ok(!t.includes("아카이브 ·") && t.includes("두부") && !!(await B.$('[data-meal="두부 덮밥 (한솥)"]')), `Crack GYM 서버 ${n}: 공유 음식만 빠지고 기본 검색과 적은 식단은 그대로`);
    }
    await own(B, "혼자 먹는 죽", v); ok(!(await B.$("#fd-share")), "끊긴 동안 공유 칸 숨김");
    await B.click("#food-add"); await wait(1500);
    ok((await pool.query("select 1 from meals where name = '혼자 먹는 죽'")).rowCount === 1, "끊긴 동안에도 식단 저장");

    // 권한: 강사·로그인 안 한 사람
    food.fetchFn = link; const n0 = sent.length;
    const tr = (await pool.query("insert into auth.users(raw_user_meta_data) values ('{\"role\":\"trainer\",\"display_name\":\"강사\"}') returning id")).rows[0].id;
    ok((await food.call({ action: "search", q: "두부" }, null))[0] === 401 && sent.length === n0, "로그인 안 한 사람은 막히고 Crack GYM까지 가지 않음");
    ok((await food.call({ action: "search", q: "두부" }, tr))[0] === 200, "강사도 검색됨");
    ok((await food.call({ action: "members" }, uid))[0] === 400 && sent.length === n0 + 1, "음식 외 요청은 보내지 않음");

    // 뉴트리션 아카이브 탭: 강사가 등록 → 회원이 찾아 식단에 담기
    const P = await open(browser, "강사", 320);
    await P.click(".authwrap .seg >> text=가입"); await P.click('.authwrap .seg button:has-text("강사")');
    await P.fill("#a-name", "박강사"); await P.fill("#a-email", "t@test.kr"); await P.fill("#a-pw", "secret12"); await P.click("button[type=submit]");
    for (let i = 0; i < 40 && !(await pool.query("update profiles set sub_until = current_date + 30 where display_name = '박강사'")).rowCount; i++) await wait(300);
    await wait(1500); await P.reload();
    await P.waitForSelector("nav.nav"); await P.click("nav [data-tab=archive]"); await P.waitForSelector("#arc-hits");
    ok((await P.textContent("#arc-hits")).includes("두부 덮밥") && !(await P.textContent("#archive-tab")).includes("템프"), "강사: 아카이브 탭에서 많이 쓰는 음식이 보이고, 누구인지는 안 보임");
    ok(await P.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll("nav.nav button span")].every((e) => e.scrollWidth <= e.parentElement.clientWidth + 1)), "강사 320px: 메뉴와 화면이 넘치지 않음");
    await P.click("#arc-add"); ok(await P.isDisabled("#arc-save"), "필요한 것을 적기 전에는 등록 못 함");
    await P.fill("#fd-name", "그릭요거트"); await P.fill("#fd-source", "그릭데이"); await P.fill("#fd-kcal", "97"); await P.fill("#fd-carb", "4"); await P.fill("#fd-protein", "9"); await P.fill("#fd-fat", "5");
    await P.locator("#archive-tab").screenshot({ path: SHOTS + "/arc-form.png" });
    await P.click("#arc-save"); await P.waitForSelector("#food-msg"); await wait(900);
    ok((await P.textContent("#food-msg")).includes("등록했어요"), "강사가 음식 등록");
    await P.click('#archive-tab .seg button:has-text("내가 등록")'); await wait(700); ok((await P.textContent("#arc-hits")).includes("그릭요거트") && (await P.$$("#arc-hits .food-hit")).length === 1, "내가 등록: 내 것만");
    await P.click(".food-hit"); ok(!!(await P.waitForSelector("#fd-remove")) && !(await P.$("#arc-eat")), "강사: 지우기는 되고 식단에 담기는 없음");
    ok(!JSON.stringify(sent).includes("박강사") && sent.filter((x) => x.action === "mine").every((x) => Object.keys(x).sort().join() === "action,who"), "강사 이름은 안 보내고, 내가 등록 보기는 익명 번호만 보냄");
    await P.setViewportSize({ width: 1280, height: 800 }); await wait(400); ok((await P.textContent("nav [data-tab=archive]")).includes("뉴트리션 아카이브") && await P.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "넓은 화면: 메뉴에 온 이름, 넘치지 않음");
    await P.screenshot({ path: SHOTS + "/arc-wide.png" });
    await B.click("nav [data-tab=archive]"); await B.waitForSelector("#arc-q"); await B.fill("#arc-q", "그릭데이"); await wait(900);
    ok((await B.textContent("#arc-hits")).includes("그릭요거트 그릭데이"), "회원: 강사가 등록한 음식을 브랜드로 찾음");
    ok(await B.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll("nav.nav button span")].every((e) => e.scrollWidth <= e.parentElement.clientWidth + 1)), "회원 320px: 메뉴 8칸이 넘치지 않음");
    await B.click(".food-hit"); await B.waitForSelector("#fd-report"); await B.screenshot({ path: SHOTS + "/arc-member-320.png" });
    await B.click("#arc-eat"); await B.waitForSelector("#food-form"); ok((await B.inputValue("#fd-kcal")) === "97", "내 식단에 담기 → 영양 탭에 바로 채워짐");
    await B.click("#food-add"); await wait(1200); ok((await pool.query("select 1 from meals where name = '그릭요거트 (그릭데이)'")).rowCount === 1, "식단에 저장");
    await B.click("nav [data-tab=home]"); await B.click("nav [data-tab=nutrition]"); await wait(300); ok(!(await B.$("#food-form")), "담기는 한 번만");
    await B.click("#meal-arc"); await B.waitForSelector("#arc-q"); await B.fill("#arc-q", "없는음식이름"); await wait(900); ok(!!(await B.$("#arc-none")), "없으면 없다고 알리고 등록 버튼");
    await B.click("#arc-new"); ok((await B.inputValue("#fd-name")) === "없는음식이름", "찾던 이름으로 바로 등록 시작");
    await B.click("#arc-add"); await B.fill("#arc-q", "현미"); await wait(900); ok((await B.textContent("#arc-hits")).includes("현미밥"), "앱 기본 음식도 함께 찾음");
    food.fetchFn = async () => { throw new Error("down"); }; await B.fill("#arc-q", "두부"); await B.waitForSelector("#arc-down"); ok(true, "연결이 끊기면 안내와 다시 시도"); food.fetchFn = link;

    // 계정 삭제 → 익명 번호 정리
    const who = s.who, left = async () => +(await crack.query("select (select count(*) from shared_food_ext_uses where ext_id = $1) + (select count(*) from shared_foods where created_ext = $1) n", ["tempt:" + who])).rows[0].n;
    ok((await left()) > 0, "삭제 전: 익명 번호 있음");
    await A.click("#my-btn"); await A.click("#menu-my"); await A.click("#acct-del"); await A.waitForSelector("#acct-del-ask");
    await A.fill("#acct-del-ask input", "삭제"); await A.click("#acct-del-ok"); await wait(1500);
    ok((await pool.query("select 1 from auth.users where id = $1", [uid])).rowCount === 0 && (await left()) === 0, "TEMPT PT 계정 삭제 → Crack GYM 서버의 익명 번호도 지워짐");
    ok(errors.length === 0, "화면 오류 없음 " + errors.join(" | "));
    console.log(`\n${passed} passed`);
  } catch (e) {
    console.error(e); process.exitCode = 1;
    for (const [i, c] of browser.contexts().entries()) for (const p of c.pages()) await p.screenshot({ path: `${SHOTS}/FAIL-${i}.png` }).catch(() => {});
  } finally { await browser.close(); await pool.end(); await crack.end(); }
})();
