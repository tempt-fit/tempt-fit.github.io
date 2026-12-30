// 둘러보기 안내글 e2e: X·시작하기로 바로 닫히고, 새로고침·다른 기기에서도 다시 안 뜨는지
// 실행: PGPASSWORD=pg python3 tests/server.py && TZ=Asia/Seoul node tests/e2e-tour.js [스크린샷 폴더]
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
process.env.E2E_DB = process.env.E2E_DB || "tempt_test";
const { users, handle, pool, ANON } = require("./fake");
const ROOT = path.resolve(__dirname, "..");
const HTML = process.env.HTML || ROOT + "/index.html", FILE = "https://app.test/"; // file://은 새로고침 직후 저장소가 비어 보일 때가 있어 주소로 엶
const SHOTS = process.argv[2] || "/tmp/tourshots", SCALE = +(process.env.SCALE || 1);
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
  await ctx.addInitScript(([k, key, t]) => { localStorage.setItem(key + ".server", JSON.stringify({ url: "https://test.supabase.co", key: k })); if (t && !localStorage.getItem(key + ".theme")) localStorage.setItem(key + ".theme", t); }, [ANON, KEY, theme]);
  await p.goto(FILE); await p.waitForSelector("#a-email");
  p.login = async () => { await p.fill("#a-email", who + "@x.kr"); await p.fill("#a-pw", "secret12"); await p.click("button[type=submit]"); await p.waitForSelector("nav.nav"); await wait(400); };
  return p;
}

const gone = async (p) => { await wait(300); return !(await p.$("#tour")); };
const again = async (p) => { await p.reload(); await p.waitForSelector("nav.nav"); await wait(600); return !(await p.$("#tour")); };
const metaOf = (who) => (users.get(who + "@x.kr").meta || {}).tour;
const replay = async (p) => { await p.click("#my-btn"); await p.click("#menu-my"); await p.click("#acct-tour"); await p.waitForSelector("#tour-yes"); };

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch();
  const shot = (p, n) => p.screenshot({ path: `${SHOTS}/${n}.png` });

  // 회원(휴대폰): 끝까지 보고 마지막 안내글을 X로 닫기
  const M = await open(browser, "mem", PHONE, "dark"); await M.login();
  await M.waitForSelector("#tour-yes"); await shot(M, "ask");
  await M.click("#tour-yes"); await M.waitForSelector("#tour-next"); await shot(M, "step");
  while (await M.$("#tour-next")) { await M.click("#tour-next"); await wait(100); }
  await M.waitForSelector("#tour-guide"); await shot(M, "last");
  const box = await (await M.$("#tour-x")).boundingBox();
  ok(box.width >= 40 && box.height >= 40, "X는 손가락으로 누를 만한 크기");
  await M.click("#tour-x"); ok(await gone(M), "마지막 안내글: X를 누르면 바로 닫힘"); await shot(M, "closed");
  ok(await again(M), "새로고침해도 다시 안 뜸");
  await wait(300); ok(metaOf("mem") === true, "닫은 것을 계정에 저장");
  const M2 = await open(browser, "mem", PHONE, "dark"); await M2.login(); ok(await gone(M2), "다른 기기에서 로그인해도 다시 안 뜸");

  // 다시 보기에서도 단계마다 X로 닫힘
  await replay(M); await M.click("#tour-x"); ok(await gone(M), "다시 보기: 첫 물음에서 X");
  await replay(M); await M.click("#tour-yes"); await M.click("#tour-next"); await M.click("#tour-x"); ok(await gone(M), "다시 보기: 설명 중에 X");

  // 강사: 시작하기 단추도 바로 닫힘 / 계정 저장이 안 돼도 이 기기에서는 닫힌 채
  const T = await open(browser, "trA", DESK, "pastel"); await T.login();
  await T.waitForSelector("#tour-no"); await T.click("#tour-no"); await T.waitForSelector("#tour-done"); await shot(T, "desk-last");
  offline = true; await T.click("#tour-done"); ok(await gone(T), "시작하기를 누르면 바로 닫힘");
  ok(await again(T), "계정 저장이 실패해도 이 기기에서는 다시 안 뜸"); offline = false;

  if (errors.length) throw new Error("화면 오류: " + errors.join(" / "));
  console.log(passed + "개 통과"); await browser.close(); await pool.end();
})().catch((e) => { console.error(e.message); process.exit(1); });
