// 센터·관리자 e2e: 옛 서버를 올린 뒤(upgrade.sql) 센터 관리자 · 센터 강사 · 다른 센터 강사 · 여러 센터 회원 · 마스터 · 새 가입
// 실행: PGPASSWORD=pg python3 tests/server.py && TZ=Asia/Seoul node tests/e2e-center.js [스크린샷 폴더]   (server.py가 만든 DB를 그대로 씀)
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
process.env.E2E_DB = process.env.E2E_DB || "tempt_test";
const { users, handle, pool, ANON } = require("./fake");
const ROOT = path.resolve(__dirname, "..");
const FILE = "file://" + ROOT + "/index.html";
const SHOTS = process.argv[2] || "/tmp/centershots";
fs.mkdirSync(SHOTS, { recursive: true });
const NM = ROOT + "/node_modules/";
const LIBS = {
  "react.production.min.js": NM + "react/umd/react.production.min.js",
  "react-dom.production.min.js": NM + "react-dom/umd/react-dom.production.min.js",
  "supabase.js": NM + "@supabase/supabase-js/dist/umd/supabase.js",
};
async function setup(ctx) {
  await ctx.route("**/*", async (route) => {
    const req = route.request(); const url = req.url();
    if (url.startsWith("file://")) return route.continue();
    if (url.startsWith("https://test.supabase.co/")) {
      const buf = req.postDataBuffer();
      const [status, body] = await handle(req.method(), url, req.headers(), buf ? buf.toString("utf8") : null, buf);
      if (body && body.__raw) return route.fulfill({ status, contentType: body.mime, headers: { "access-control-allow-origin": "*" }, body: body.__raw });
      return route.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: body == null ? "" : JSON.stringify(body) });
    }
    const name = url.split("/").pop();
    if (LIBS[name]) return route.fulfill({ status: 200, contentType: "application/javascript", body: fs.readFileSync(LIBS[name]) });
    return route.fulfill({ status: 200, body: "" });
  });
}
const q1 = async (sql, a) => (await pool.query(sql, a)).rows;
const asRole = async (sub, sql, a) => { const c = await pool.connect(); try { await c.query("begin"); await c.query("set local role authenticated"); await c.query("select set_config('request.jwt.claim.sub', $1, true)", [sub]); const r = await c.query(sql, a); await c.query("rollback"); return r; } catch (e) { await c.query("rollback").catch(() => {}); return { error: e.message }; } finally { c.release(); } };
const count = async (t) => +(await q1(`select count(*) from ${t}`))[0].count;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let passed = 0;
const ok = (c, m) => { if (!c) throw new Error("FAIL: " + m); passed++; console.log("✓", m); };
const errors = [];
const PAGES = [];
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP4z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==", "base64");
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addD = (n) => { const x = new Date(); x.setDate(x.getDate() + n); return iso(x); };
const at = (date, t) => new Date(`${date}T${t}:00`).toISOString();
const PHONE = { viewport: { width: 440, height: 956 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, timezoneId: "Asia/Seoul", locale: "ko-KR" };

async function open(browser, tag, opts = PHONE) {
  const ctx = await browser.newContext(opts); await setup(ctx);
  const p = await ctx.newPage(); PAGES.push([tag, p]); p.on("pageerror", (e) => errors.push(tag + " " + e.message));
  p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(tag + " console " + m.text()); });
  await ctx.addInitScript(require("./unfold"));
  await ctx.addInitScript((k) => { localStorage.setItem("crackgym.guide.v1.server", JSON.stringify({ url: "https://test.supabase.co", key: k })); if (!sessionStorage.getItem("cg-tour")) localStorage.setItem("crackgym.guide.v1.tour", "*"); }, ANON);
  await p.goto(FILE);
  await p.waitForSelector("text=로그인 없이 이 기기에서만 쓰기");
  return p;
}
const asRoleCommit = async (sub, sql, a) => { const c = await pool.connect(); try { await c.query("begin"); await c.query("set local role authenticated"); await c.query("select set_config('request.jwt.claim.sub', $1, true)", [sub]); const r = await c.query(sql, a); await c.query("commit"); return r; } finally { c.release(); } };
async function refresh(p) {
  while (await p.$(".modal-bg")) { await p.keyboard.press("Escape"); await wait(150); }
  await p.click("#my-btn"); await p.click("#menu-my");
  await p.click("text=서버에서 새로고침"); await wait(700); await p.click(".sheet >> text=닫기"); await wait(300);
}
const SUB = { assign: ["schedule", "과제"], usage: ["member", "소진률"], lesson: ["member", "상품 판매"], workout: ["member", "운동"], nutrition: ["member", "영양"], stats: ["member", "분석"] };
const tab = async (p, k) => {
  if ((k === "lesson" || k === "products") && await p.$("nav [data-tab=products]")) { // 관리자: 상품 관리 안의 상품 판매 · 상품 생성
    await p.click("nav [data-tab=products]"); await wait(250); await p.click(`#products-tab > .seg button:has-text("${k === "lesson" ? "상품 판매" : "상품 생성"}")`); }
  else if (SUB[k] && !(await p.$(`nav [data-tab=${k}]`))) { // 회원은 운동·영양·분석이 메뉴에 따로 있음
    await p.click(`nav [data-tab=${SUB[k][0]}]`); await wait(250); await p.click(`#sub-${SUB[k][0]} > .seg button:has-text("${SUB[k][1]}")`); }
  else await p.click(`nav [data-tab=${k}]`);
  await wait(250);
};
const shot = (p, n) => p.screenshot({ path: `${SHOTS}/${n}.png` });
// 화면 넘침 검사: 가로 스크롤, 글자가 상자 밖으로 나감
async function overflowCheck(p, tag) {
  const bad = await p.evaluate(() => {
    const out = [];
    if (document.documentElement.scrollWidth > window.innerWidth + 1) out.push("page-x " + document.documentElement.scrollWidth);
    document.querySelectorAll(".app button, .app .pill, .app .cnt, .app .tag, .app .chip, .app .mev, .app .tg-ev b, .app .tg-ev span, .app .slot, .app .stamp, .app h3, .app .kv3 b, .app .kv3 span, .modal button, .modal h3").forEach((el) => {
      const r = el.getBoundingClientRect(); if (!r.width || !r.height || el.classList.contains("icon")) return; // 알림 숫자 배지는 일부러 밖으로
      if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== "auto") out.push((el.id || el.className) + ": " + (el.textContent || "").trim().slice(0, 30) + " " + el.scrollWidth + ">" + el.clientWidth);
    });
    // 한 줄 라벨이 두 줄로 쪼개졌는지 (버튼·칩·알약·숫자)
    document.querySelectorAll(".app .btn, .app .pill, .app .cnt, .app .chip, .app .seg button, .nav button span, .modal .btn").forEach((el) => {
      const r = el.getBoundingClientRect(); if (!r.width) return;
      const lh = parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.5;
      const pad = parseFloat(getComputedStyle(el).paddingTop) + parseFloat(getComputedStyle(el).paddingBottom) + parseFloat(getComputedStyle(el).borderTopWidth) * 2;
      if (!el.closest(".tiles") && r.height - pad > lh * 1.6) out.push("wrap " + (el.id || el.className) + ": " + el.textContent.trim().slice(0, 30));
    });
    return out;
  });
  ok(bad.length === 0, `${tag}: 넘침·줄바꿈 없음` + (bad.length ? " → " + bad.slice(0, 6).join(" | ") : ""));
}


const ID = Object.fromEntries(["master", "adminA", "trA", "trA2", "trB", "mem", "solo", "indie", "adminB"].map((k, i) => [k, `00000000-0000-0000-0000-00000000000${i + 1}`]));
async function login(browser, k) {
  if (!users.has(k + "@x.kr")) { const r = (await q1("select id, raw_user_meta_data m from auth.users where id=$1", [ID[k]]))[0]; users.set(k + "@x.kr", { id: r.id, password: "secret12", meta: r.m }); }
  const p = await open(browser, k);
  await p.fill("#a-email", k + "@x.kr"); await p.fill("#a-pw", "secret12"); await p.click("button[type=submit]"); await p.waitForSelector("nav.nav, #trainer-lock"); await wait(400);
  return p;
}
async function signup(browser, tag, role, name, code) {
  const p = await open(browser, tag);
  await p.click(".authwrap .seg >> text=가입"); await p.click(`.authwrap .seg button:has-text("${role}")`);
  await p.fill("#a-name", name); await p.fill("#a-email", tag + "@x.kr"); await p.fill("#a-pw", "secret12"); if (code) await p.fill("#a-code", code);
  await p.click("button[type=submit]"); return p;
}
const names = (p) => p.$$eval(".mlist .mlrow", (L) => L.map((x) => x.dataset.member).sort().join());
const whs = (p) => p.$eval("#st-hours", (e) => [...e.querySelectorAll("[data-wd]:checked")].map((x) => x.dataset.wd).join("") + " " + [...e.querySelectorAll("#wh-all select")].map((x) => x.value).join("~"));
const navOn = (p) => p.$eval("nav button.on", (b) => b.dataset.tab);
const navs = (p) => p.$$eval("nav button span", (s) => s.map((x) => x.textContent).join());
const both = async (p, tag) => { await overflowCheck(p, "440px " + tag); await shot(p, tag.replace(/[ ·]/g, "-")); await p.setViewportSize({ width: 320, height: 640 }); await wait(200); await overflowCheck(p, "320px " + tag); await shot(p, tag.replace(/[ ·]/g, "-") + "-320"); await p.setViewportSize({ width: 440, height: 956 }); await wait(150); };
const calTo = async (p, date) => { await tab(p, "workout"); await p.waitForSelector(".cal"); for (let i = 0; i < 24 && !(await p.$(`[data-date="${date}"]`)); i++) { await p.click('button[aria-label="이전 달"]'); await wait(60); } await p.click(`[data-date="${date}"]`); await wait(150); };

(async () => {
  const browser = await chromium.launch();
  // ── 센터 관리자
  const A = await login(browser, "adminA");
  ok(await navs(A) === "홈,일정,회원 관리,상품 관리,직원 관리,권한 관리", "관리자 메뉴: 회원 관리·상품 관리·직원 관리·권한 관리, 겹치던 관리 탭 없음");
  await tab(A, "member"); ok(await names(A) === "A2담당,배정없음,회원", "관리자: 센터 회원 전부"); await both(A, "관리자 회원");
  await tab(A, "staff"); await A.waitForSelector("#staff-tab"); ok((await A.$$eval("[data-staff]", (L) => L.map((x) => x.dataset.staff).sort().join())) === "adminA,trA,trA2", "강사 탭: 우리 센터 강사만"); await both(A, "강사 탭");
  await A.click('[data-staff="trA"] .mrow'); await A.waitForSelector("#st-phone"); ok(!(await A.$('#st-role option[value="admin"]')), "관리자는 강사를 관리자로 못 올림");
  await A.fill("#st-phone", "010-1234-5678"); await A.fill("#st-memo", "저녁 근무"); await A.selectOption("#st-work", "정규직"); await A.fill("#st-joined", "2026-03-02"); await A.click('#st-cats >> text=필라테스'); await A.click('#st-cats >> text=헬스'); ok(await A.isDisabled('#wh-all select'), "근무 시간: 요일을 먼저 체크"); for (const d of "금월수") await A.click(`#st-hours [data-wd="${d}"]`); await A.selectOption('#wh-all [aria-label="시작 시간"]', "14:00"); ok(await A.isDisabled("#st-save") && !!(await A.$("#wh-warn")), "종료 시간을 안 고르면 저장 잠김"); ok((await A.$$eval('#wh-all [aria-label="종료 시간"] option', (o) => o[1].value)) === "14:30", "종료 시간은 시작 뒤부터"); await A.selectOption('#wh-all [aria-label="종료 시간"]', "22:00");
  await A.click("#st-save"); await A.waitForSelector("#st-msg"); await both(A, "강사 정보");
  const si = (await q1("select n.phone, n.memo, i.info from staff_notes n join staff_info i using (trainer_id) where trainer_id=$1", [ID.trA]))[0];
  ok(si.phone === "010-1234-5678" && si.memo === "저녁 근무" && si.info.work === "정규직" && si.info.joined === "2026-03-02" && si.info.cats.join() === "gym,pilates", "강사 정보 저장 " + JSON.stringify(si));
  await refresh(A); await tab(A, "home"); await tab(A, "staff"); ok((await A.textContent('[data-staff="trA"]')).includes("헬스 · 필라테스 · 정규직 · 010-1234-5678"), "강사 목록에 종목·근무 형태·연락처");
  await A.click('[data-staff="trA"] .mrow'); ok(await whs(A) === "월수금 14:00~22:00" && await A.isDisabled("#st-save"), "다시 열어도 그대로, 바꾼 게 없으면 저장 잠김");
  const hr = async () => (await q1("select info->>'hours' h from staff_info where trainer_id=$1", [ID.trA]))[0].h; ok(await hr() === "월·수·금 14:00~22:00", "근무 요일은 순서대로 저장");
  await A.click('#st-hours [data-wd="토"]'); await A.click("#wh-each"); await A.selectOption('#wh-5 [aria-label="토요일 시작 시간"]', "09:00"); await A.selectOption('#wh-5 [aria-label="토요일 종료 시간"]', "14:00"); await both(A, "근무 시간 요일마다"); await A.click("#st-save"); await A.waitForSelector("#st-msg"); ok(await hr() === "월·수·금 14:00~22:00, 토 09:00~14:00" && !!(await A.$("#wh-5")), "요일마다 다른 시간 저장");
  await A.click("#wh-each"); ok(!(await A.$("#wh-5")) && await whs(A) === "월수금토 14:00~22:00", "다르게를 끄면 같은 시간으로"); await A.click('#st-hours [data-wd="토"]'); await A.click("#st-save"); await A.waitForSelector("#st-msg"); ok(await hr() === "월·수·금 14:00~22:00", "요일 체크 풀기");
  await q1("update staff_info set info = info || '{\"hours\":\"오후\"}' where trainer_id=$1", [ID.trA]); await refresh(A); await tab(A, "home"); await tab(A, "staff"); await A.click('[data-staff="trA"] .mrow'); ok((await A.textContent("#wh-old")).includes("오후"), "예전에 글로 적은 근무 시간은 그대로 보여 줌"); await both(A, "근무 시간 예전 글"); await q1("update staff_info set info = info || '{\"hours\":\"월·수·금 14:00~22:00\"}' where trainer_id=$1", [ID.trA]); await refresh(A); await tab(A, "home"); await tab(A, "staff"); await A.click('[data-staff="trA"] .mrow'); await A.waitForSelector("#st-memo");
  await A.fill("#st-memo", ""); await A.click("#st-save"); await A.waitForSelector("#st-msg"); ok((await q1("select n.memo||(i.info->>'work') v from staff_notes n join staff_info i using (trainer_id) where trainer_id=$1", [ID.trA]))[0].v === "정규직", "메모만 고쳐도 근무 정보는 그대로");
  await A.context().route("**/rest/v1/staff_info*", (r) => r.fulfill({ status: 500, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: '{"message":"x"}' })); await tab(A, "home"); await tab(A, "staff"); await A.click('[data-staff="trA"] .mrow'); await A.waitForSelector("#st-bad"); ok(!(await A.$("#st-save")), "불러오지 못하면 저장 칸을 열지 않음"); await A.context().unroute("**/rest/v1/staff_info*"); await A.click("#st-bad button"); await A.waitForSelector("#st-save");
  await q1("update staff_info set info = info || '{\"certs\":\"옛 기록\"}' where trainer_id=$1", [ID.trA]); await tab(A, "home"); await tab(A, "staff"); await A.click('[data-staff="trA"] .mrow'); await A.waitForSelector("#st-certs"); ok(await A.inputValue("#st-certs") === "옛 기록", "먼저 적어 둔 관리자 자격·경력은 그대로 보임");
  await A.click("#st-part >> text=회원용 프로필"); await A.waitForSelector("#tp-career-in"); ok(!(await A.$("#tp-find")), "관리자: 강사 프로필 수정 칸 (찾기 설정은 본인만)"); await A.fill("#tp-career-in", "센터 경력 5년"); await A.click("#tp-save"); await A.waitForSelector("#tp-msg"); await both(A, "관리자 프로필 수정");
  ok((await q1("select tprofile->>'career' c from profiles where id=$1", [ID.trA]))[0].c === "센터 경력 5년", "관리자가 고친 강사 프로필 저장");
  if (await A.$("#st-back")) await A.click("#st-back"); await A.click("#st-add"); await A.waitForSelector("#trainer-code"); ok(await A.textContent("#trainer-code") === "CODEAAAAAA", "직원 관리에서 가입 코드 보임");
  // ── 상품 관리: 종목 카테고리 → 상품
  const cat = async (n) => { if (!(await A.$("#cat-new"))) await A.click("#cat-open"); await A.fill("#cat-new", n); await A.click("#cat-add"); await A.waitForSelector(`#cat-list [data-cat="${n}"]`); await wait(300); };
  await tab(A, "products"); await A.waitForSelector("#products-tab"); await both(A, "상품 관리 비어 있음"); await cat("1:1 PT"); await cat("필라테스"); await cat("잠깐");
  await A.click("#cat-open"); await A.fill("#cat-new", "필라테스"); await A.click("#cat-add"); await A.waitForSelector("text=같은 이름의 종목이 이미 있어요."); ok(true, "같은 이름 종목은 막고 안내"); await A.fill("#cat-new", "");
  await A.click('#cat-list [data-cat="필라테스"]'); await A.fill("#cat-name", "그룹 필라테스"); await A.click("#cat-save"); await A.waitForSelector('#cat-list [data-cat="그룹 필라테스"]'); ok(true, "종목 이름 고치기");
  await A.click('#cat-list [data-cat="잠깐"]'); await A.click("#cat-del"); await A.click("#cat-del-ok"); await A.waitForSelector('#cat-list [data-cat="잠깐"]', { state: "detached" }); ok(true, "종목 지우기");
  const prod = async (c, n, total, days, price) => { await A.click("#prod-new"); await A.selectOption("#prod-cat", { label: c }); await A.fill("#prod-name", n); await A.fill("#prod-total", total); if (await A.inputValue("#prod-days") !== String(total * 5)) throw new Error("기한이 1회당 5일로 안 채워짐"); await A.fill("#prod-days", days); await A.fill("#prod-total", total); await A.fill("#prod-price", price); await A.selectOption("#prod-form-id", "none"); };
  await A.click("#prod-new"); ok(await A.isDisabled("#prod-save"), "상품: 이름 없으면 저장 잠김"); await A.click("#prod-form >> text=취소");
  await prod("1:1 PT", "1:1 PT 20회", "20", "100", "1100000"); await both(A, "상품 추가"); await A.click("#prod-save"); await A.waitForSelector('.lesson-g[data-cat="1:1 PT"] [data-product="1:1 PT 20회"]');
  const pt = await A.textContent('[data-product="1:1 PT 20회"]'); ok(pt.includes("20회 · 기한 100일") && pt.includes("1,100,000원"), "상품에 수업 수·수업 기한·가격, 종목 아래에 보임");
  await prod("그룹 필라테스", "필라테스 10회", "10", "60", ""); await A.click("#prod-save"); await A.waitForSelector('[data-product="필라테스 10회"]'); ok((await A.textContent('[data-product="필라테스 10회"]')).includes("가격 미정"), "가격을 비우면 가격 미정");
  // 공유: 세션 공유·레슨 공유, 가격 쉼표, 총 결제 금액
  await A.click("#prod-new"); ok((await A.$$eval("#prod-share option", (o) => o.map((x) => x.textContent).join())) === "공유 안 함,세션 공유,레슨 공유" && !(await A.$("#prod-share-n")) && !(await A.$("#share-sum")), "공유: 처음엔 공유 안 함");
  ok(await A.$eval("#prod-form", (e) => { const y = (s) => e.querySelector(s).getBoundingClientRect().top; return y("#prod-cat") < y("#prod-share") && y("#prod-share") < y("#prod-name"); }), "공유 칸은 종목 바로 아래");
  await A.selectOption("#prod-share", "lesson"); await A.fill("#prod-name", "듀엣 15회"); ok(await A.inputValue("#prod-share-n") === "2" && (await A.textContent("#share-sum")).includes("적으면 계산"), "레슨 공유: 인원 칸, 가격 적기 전 안내");
  await A.click("#prod-price"); await A.keyboard.type("693000"); ok(await A.inputValue("#prod-price") === "693,000" && (await A.textContent("#share-sum")).includes("1,386,000원"), "가격에 쉼표 자동, 총 결제 금액 = 가격 × 인원");
  await A.keyboard.press("Home"); await A.keyboard.press("ArrowRight"); await A.keyboard.type("5"); ok(await A.inputValue("#prod-price") === "6,593,000" && await A.$eval("#prod-price", (e) => e.selectionStart) === 3, "가운데를 고쳐도 커서는 제자리"); await A.keyboard.press("Backspace"); ok(await A.inputValue("#prod-price") === "693,000", "지워도 쉼표가 다시 맞음");
  await A.fill("#prod-share-n", "3"); ok((await A.textContent("#share-sum")).includes("2,079,000원"), "인원을 바꾸면 다시 계산"); await A.fill("#prod-share-n", "1"); ok(await A.isDisabled("#prod-save"), "공유 인원은 2명부터"); await A.fill("#prod-share-n", "2"); await both(A, "레슨 공유 상품");
  await A.selectOption("#prod-share", "session"); ok(!(await A.$("#share-sum")) && !!(await A.$("#prod-share-n")), "세션 공유: 인원만 적고 가격은 그대로"); await A.selectOption("#prod-share", "lesson"); await A.selectOption("#prod-form-id", "none"); await A.click("#prod-save"); await A.waitForSelector('[data-product="듀엣 15회"]');
  await A.click('[data-product="듀엣 15회"] .prow'); const du = (await q1("select price, share, share_count from products where name='듀엣 15회'"))[0]; ok(du.price === 693000 && du.share === "lesson" && du.share_count === 2 && (await A.textContent('[data-product="듀엣 15회"]')).includes("레슨 공유 2명 · 1인 693,000원 · 총 1,386,000원"), "공유 상품 저장과 목록 표시 " + JSON.stringify(du));
  await tab(A, "lesson"); ok((await A.textContent('[data-lesson="듀엣 15회"]')).includes("총 1,386,000원"), "상품 판매에도 총 결제 금액"); await A.click('[data-lesson="듀엣 15회"]'); await A.waitForSelector("#sell-q"); ok(await A.inputValue("#pkg-price") === "693,000" && (await A.textContent("#share-sum")).includes("1,386,000원"), "판매 창: 1인 가격과 총 결제 금액"); await both(A, "레슨 공유 판매 창"); await A.keyboard.press("Escape");
  await tab(A, "products"); await A.click('[data-product="듀엣 15회"] .prow'); await A.click('[data-product="듀엣 15회"] >> text=수정'); ok(await A.inputValue("#prod-share") === "lesson" && await A.inputValue("#prod-share-n") === "2", "수정 창에 공유 값 그대로"); await A.selectOption("#prod-share", ""); await A.click("#prod-save"); await A.waitForSelector("#prod-form", { state: "detached" }); ok((await q1("select share || coalesce(share_count, 0) v from products where name='듀엣 15회'"))[0].v === "0", "공유 안 함으로 되돌리기"); await q1("delete from products where name='듀엣 15회'"); await refresh(A); await tab(A, "products");
  await prod("그룹 필라테스", "안 파는 상품", "5", "30", "1000"); await A.click("#prod-save"); await A.click('[data-product="안 파는 상품"] .prow'); await A.click('[data-product="안 파는 상품"] >> text=판매 중지'); await A.waitForSelector('[data-product="안 파는 상품"].used'); await both(A, "상품 관리");
  // ── 회원 등록 → 회원 정보에서 담당 강사 배정
  await tab(A, "member"); await A.click('button[aria-label="회원 추가"]'); await A.fill("#new-name", "새회원"); await A.click(".addbar >> text=추가"); await A.waitForSelector("#invite-code"); await wait(900);
  const nm = (await q1("select m.id, m.invite_code, (select count(*) from center_members c where c.member_id=m.id) c, (select count(*) from member_trainers t where t.member_id=m.id) t from members m where name='새회원'"))[0];
  ok(+nm.c === 1 && +nm.t === 0, "관리자가 등록: 센터 회원, 담당은 비어 있음"); await both(A, "관리자 회원 정보");
  const info = async (n) => { await tab(A, "home"); await tab(A, "member"); await A.click(`[data-member="${n}"] [data-act="edit"]`); await A.waitForSelector("#m-trainers"); };
  await info("배정없음"); await A.selectOption("#m-assign-t", { label: "trA" }); await A.waitForSelector("#m-trainers .chip.t"); ok((await q1("select center_id is not null c from member_trainers where member_id='m2'"))[0].c, "회원 정보에서 강사 배정 (센터 배정)");
  await A.click("#m-trainers .chip.t .linkbtn"); await A.waitForSelector('[data-staff="trA"].open #st-members'); ok((await A.textContent("#st-members")).includes("배정없음"), "강사 이름 → 직원 관리, 새 담당 회원 보임");
  // ── 상품 관리 › 상품 판매에서 판매
  await A.click("nav [data-tab=products]"); await wait(250); ok((await A.$$eval("#products-tab > .seg button", (b) => b.map((x) => x.textContent + (x.className.includes("on") ? "*" : "")).join())) === "상품 판매*,상품 생성,계약 관리" && await navOn(A) === "products", "상품 관리: 상품 판매·상품 생성으로 나뉘고 상품 판매이 먼저");
  await tab(A, "member"); ok((await A.$$eval("#sub-member > .seg button", (b) => b.map((x) => x.textContent).join())) === "회원,운동,영양,분석,소진률", "관리자 회원 관리에는 상품 판매이 겹치지 않음");
  await tab(A, "lesson"); await A.waitForSelector(".lesson-grid"); ok((await A.$$eval(".lesson-g", (g) => g.map((x) => x.dataset.cat + ":" + [...x.querySelectorAll(".lesson")].map((l) => l.dataset.lesson).join("/")).join())) === "1:1 PT:1:1 PT 20회,그룹 필라테스:필라테스 10회", "상품 판매: 종목별, 판매 중인 상품만"); await both(A, "상품 판매");
  await A.click('#lesson-cats >> text="그룹 필라테스"'); ok((await A.$$(".lesson")).length === 1, "종목을 누르면 그 종목만"); await A.click('#lesson-cats >> text="전체"');
  await A.click('[data-lesson="1:1 PT 20회"]'); await A.waitForSelector("#sell-q"); ok(await A.isDisabled("#pkg-save"), "회원을 고르기 전에는 판매 잠김"); await A.fill("#sell-q", "없는사람"); await A.waitForSelector("#sell-none"); await A.fill("#sell-q", "배정"); await A.click('#sell-hits [data-member="배정없음"]');
  ok(await A.inputValue("#pkg-total") === "20" && await A.inputValue("#pkg-days") === "100" && await A.inputValue("#pkg-price") === "1,100,000" && await A.inputValue("#pkg-exp") === addD(100) && (await A.$eval("#sell-owner", (x) => x.selectedOptions[0].textContent)) === "trA", "판매 창: 상품 값과 담당 강사가 채워짐"); await both(A, "상품 판매 창");
  await A.click("#pkg-save"); await A.waitForSelector("#sell-done"); await both(A, "판매 완료"); await A.click("#sell-open"); await A.waitForSelector("#pkg-list"); ok((await A.textContent("#pkg-list")).includes("1:1 PT 20회") && (await A.textContent("#pkg-list")).includes("trA 강사"), "회원 정보에 판매한 상품"); await both(A, "판매한 회원 정보");
  const sold = (await q1("select id, trainer_id, price, per_days from packages where member_id='m2'"))[0]; ok(sold.trainer_id === ID.trA && sold.price === 1100000 && sold.per_days === 5, "서버: 담당 강사 이름·가격 저장");
  await A.click('[data-act="pkg-edit"]'); await A.fill("#pe-start", addD(7)); await A.fill("#pe-exp", addD(127)); await both(A, "상품 날짜 수정"); await A.click("#pe-save"); await A.waitForSelector("#pkg-edit", { state: "detached" });
  const sd = (await q1("select starts_on::text s, expires_on::text e from packages where id=$1", [sold.id]))[0]; ok(sd.s === addD(7) && sd.e === addD(127), "관리자가 강사 상품의 시작일·종료일 수정");
  await info("새회원"); await A.click("#pkg-new"); ok((await A.$$eval("#pkg-product option", (o) => o.map((x) => x.textContent).join())) === "직접 입력,1:1 PT 20회,필라테스 10회", "회원 정보의 상품 판매: 같은 창, 판매 중인 상품만"); await A.selectOption("#pkg-product", { label: "1:1 PT 20회" }); await A.click("#pkg-save"); await A.waitForSelector("#pkg-list");
  ok((await q1("select trainer_id from packages where member_id=$1", [nm.id]))[0].trainer_id === ID.adminA, "담당 강사가 없으면 관리자 본인 수업으로");
  // 보유 상품 대시보드
  await tab(A, "member"); await A.waitForSelector("#hold-dash"); const hd = () => A.$$eval("#hold-dash .utile", (b) => b.map((x) => x.textContent).join()), nAll = (await names(A)).split(",").length;
  ok(await hd() === `3명보유 중,0명곧 끝남,${nAll - 3}명상품 없음`, "보유 상품 대시보드 개수 " + await hd()); ok((await A.textContent('.mlrow[data-member="새회원"] .mhold')).includes("1:1 PT 20회20/20회 남음") && (await A.textContent('.mlrow[data-member="회원"] .mhold')).includes("상품 없음"), "회원 목록에 보유 상품과 남은 회차"); await both(A, "보유 상품 대시보드");
  await A.click('#hold-dash [data-h="none"]'); ok(await names(A) === "회원", "상품 없음을 누르면 그 회원만"); ok(!(await A.$('.mlrow [data-act="hold-add"]')) && !(await A.textContent(".mlist")).includes("+ 상품"), "회원 목록에는 상품 추가 버튼 없음");
  await info("회원"); await A.click("#pkg-new"); await A.waitForSelector("#sell-member"); ok((await A.textContent("#sell-member")).includes("회원"), "회원 정보에서 상품 추가: 회원이 골라져 있음");
  await A.fill("#pkg-total", "2"); await A.click("#pkg-save"); await A.waitForSelector("#sell", { state: "detached" }); await wait(300); await tab(A, "member"); await A.waitForSelector("#hold-dash"); await A.click('#hold-dash [data-h="soon"]'); ok(await names(A) === "회원" && (await hd()).startsWith("4명보유 중,1명곧 끝남"), "남은 2회는 곧 끝남으로 바로 반영 " + await hd()); await both(A, "보유 상품 곧 끝남"); await A.click("#hold-filter .linkbtn");
  await A.fill("#ml-q", "새회"); ok(await names(A) === "새회원", "대시보드에서도 회원 검색"); await A.fill("#ml-q", ""); await q1("delete from packages where member_id=(select id from members where name='회원')"); await refresh(A);
  // 목록마다 검색창
  await tab(A, "schedule"); await A.click("#cal-add"); await A.waitForSelector("#quick-add #qa-date"); await A.fill("#qa-q", "새회"); ok((await A.$$eval("#qa-members [data-m]", (b) => b.map((x) => x.dataset.m).join())) === "새회원" && await A.isDisabled("#qa-bulk"), "+ 버튼 › 일정 추가: 날짜·시각과 회원 검색"); await A.fill("#qa-q", "없는이름"); ok(!!(await A.$('[data-none="qa-q"]')), "검색 결과가 없으면 안내"); await both(A, "일정 회원 검색"); await A.fill("#qa-q", ""); await A.click('#qa-members [data-m="새회원"]'); await A.click("#qa-bulk"); await A.waitForSelector("#bulk"); ok((await A.textContent("#bulk")).includes("새회원"), "+ 버튼 › 여러 날 한꺼번에 잡기"); await A.click("text=‹ 일정으로");
  await A.click(".calbar .seg >> text=일간"); await A.click('button[aria-label="다음"]'); await A.click('.tg-slot[data-slot$=" 07:00"]'); await A.fill("#qa-q", "새회"); ok((await A.$$("#qa-members [data-m]")).length === 1, "일정 잡기: 회원 검색"); await both(A, "일정 잡기 회원 검색"); await A.keyboard.press("Escape");
  await tab(A, "assign"); await A.click("#as-new"); await A.fill("#as-mq", "새회"); ok((await A.$$("#as-members [data-m]")).length === 1, "과제 주기: 회원 검색"); await both(A, "과제 회원 검색");
  await tab(A, "usage"); ok(!!(await A.$('#usage-list [data-member="새회원"]')) && !(await A.$('#usage-list [data-member="A2담당"]')), "소진률: 내가 상품을 판매한 회원만");
  await tab(A, "products"); ok((await A.textContent('[data-product="1:1 PT 20회"]')).includes("판매 2건"), "상품 관리에 판매 건수");
  await A.click('[data-product="1:1 PT 20회"] .prow'); await A.click('[data-product="1:1 PT 20회"] >> text=수정'); await A.fill("#prod-name", "PT 20"); await A.fill("#prod-days", "90"); await A.click("#prod-save"); await A.waitForSelector('[data-product="PT 20"]'); ok((await A.textContent('[data-product="PT 20"]')).includes("기한 90일"), "상품 수정"); await A.click('[data-product="PT 20"] [aria-label="상품 삭제"]'); await A.click('[data-product="PT 20"] >> text="삭제"'); await A.waitForSelector('[data-product="PT 20"]', { state: "detached" });
  ok((await q1("select product_id, product_name, total from packages where member_id=$1", [nm.id]).then((r) => JSON.stringify(r[0]))) === '{"product_id":null,"product_name":"1:1 PT 20회","total":20}', "상품을 고치고 지워도 판매한 상품은 그대로");
  // ── 센터 강사
  const T = await login(browser, "trA");
  ok(await navs(T) === "홈,일정,회원 관리,강사", "센터 강사: 상품 관리·직원 관리 없음, 구독 없이 열림"); await tab(T, "lesson"); ok(!!(await T.$('[data-lesson="필라테스 10회"]')), "강사도 상품 판매에서 판매, 상품 관리 버튼은 없음"); await T.click('[data-lesson="필라테스 10회"]'); await T.fill("#sell-q", "담당"); await T.waitForSelector("#sell-none"); ok(!(await T.$("#sell-owner")), "강사: 내 담당 회원만 고르고, 수업 강사는 본인"); await T.keyboard.press("Escape"); await wait(200); if (await T.$("#sell-q")) await T.click('.modal [aria-label="닫기"]');
  await tab(T, "member"); ok(await names(T) === "배정없음,회원", "센터 강사: 배정받은 회원만");
  await T.click('.mlrow[data-member="배정없음"] [data-act="edit"]').catch(() => {}); await T.click("#sub-member > .seg >> text=영양"); await wait(200);
  ok((await T.textContent("#cur-member")).includes("배정없음") && await navOn(T) === "member", "휴대폰: 회원 관리 안에서 고른 회원의 영양");
  await T.click("#cur-member >> text=회원 바꾸기"); await wait(200); ok(await names(T) === "배정없음,회원", "휴대폰: 회원 바꾸기 → 목록");
  await tab(T, "home"); await T.click(".card >> text=최근 운동"); await wait(200); ok(await navOn(T) === "member" && !!(await T.$("#sub-member .seg >> text=기록하기")), "홈 최근 운동 → 회원 관리 › 운동"); await tab(T, "member");
  await T.click("#my-btn"); await T.click("#menu-my"); ok((await T.textContent("#tplan-state")) === "센터 소속" && (await T.textContent(".sheet")).includes("센터A") && !(await T.$("#join-code")), "계정: 센터 소속 표시, 구독 권유 없음"); await shot(T, "trainer-account"); await T.click(".sheet >> text=닫기");
  await T.click('.mlrow[data-member="회원"] [data-act="edit"]'); await T.waitForSelector("#m-away"); ok((await T.textContent("#m-leave")) === "내 담당에서 빼기", "강사 연결 카드: 담당에서 빼기 · 다른 센터 안내");
  await calTo(T, "2026-11-01"); ok((await T.textContent('[data-session="s_priv"]')).includes("3일이 지난"), "강사: 3일 지난 기록은 보기만"); ok((await T.textContent('[data-session="s_priv"]')).includes("벤치프레스"), "옮긴 뒤에도 지난 기록의 운동 이름");
  await calTo(T, "2026-11-04"); ok((await T.textContent(".main")).includes("비공개 기록"), "강사: 회원이 비공개로 둔 기록은 날짜만"); await both(T, "비공개 기록");
  const B = await login(browser, "trB");
  await calTo(B, "2026-11-01"); ok(!(await B.$('[data-session="s_priv"]')) && (await B.textContent(".main")).includes("비공개 기록 · 센터A"), "다른 센터 강사: 비공개 기록은 센터 이름과 날짜만");
  await calTo(B, "2026-11-02"); ok((await B.textContent('[data-session="s_pub"]')).includes("다른 센터에서 쓴") && (await B.textContent('[data-session="s_pub"]')).includes("A센터 운동"), "다른 센터 강사: 공개 기록은 보기만, 운동 이름 보임");
  // ── 강사 탭: 내 프로필 (사진 포함), 회원 강사 탭에서 보기
  await tab(T, "staff"); await T.waitForSelector("#my-profile"); ok(await T.inputValue("#tp-career-in") === "센터 경력 5년" && !(await T.$("#st-memo")) && !(await T.textContent(".main")).includes("옛 기록"), "강사 탭: 관리자가 고친 내용이 보이고, 관리자 전용 정보는 없음");
  await T.setInputFiles("#tp-photo", { name: "me.png", mimeType: "image/png", buffer: PNG }); await T.waitForSelector("#tp-form .tphoto img"); await T.fill("#tp-philo-in", "바른 자세부터"); ok((await T.textContent("#tp-preview")).includes("바른 자세부터"), "강사: 회원에게 보이는 모습 미리보기"); await T.click("#tp-save"); await T.waitForSelector("#tp-msg"); await both(T, "강사 내 프로필");
  const ph = (await q1("select tprofile t from profiles where id=$1", [ID.trA]))[0].t; ok(ph.photo.startsWith(ID.trA + "/") && ph.career === "센터 경력 5년" && ph.philosophy === "바른 자세부터", "강사: 사진과 프로필 저장");
  await T.setInputFiles("#tp-photo", { name: "me2.png", mimeType: "image/png", buffer: PNG }); await T.waitForSelector("#tp-save:not([disabled])"); await T.click("#tp-save"); await T.waitForSelector("#tp-msg"); for (let i = 0; i < 20 && await count("storage.objects where bucket_id='trainer-photo'") > 1; i++) await wait(150); ok(await count("storage.objects where bucket_id='trainer-photo'") === 1, "사진을 바꾸면 예전 파일은 지워짐");
  await T.setViewportSize({ width: 1440, height: 900 }); await wait(200); await overflowCheck(T, "1440px 강사 내 프로필"); await shot(T, "desktop-my-profile"); await T.setViewportSize({ width: 440, height: 956 });
  // ── 회원
  const M = await login(browser, "mem");
  ok(await navs(M) === "홈,일정,강사,운동,영양,분석,내 정보", "회원: 강사 탭"); await tab(M, "trainers"); await M.waitForSelector("#my-centers"); await M.waitForSelector("#tr-list .tphoto img"); ok((await M.$$eval("#my-centers > li", (L) => L.map((x) => x.dataset.center).join())) === "센터A,센터B", "회원: 내 센터 목록"); await both(M, "회원 내 센터"); await M.click('#tr-list [data-trainer="trA"] .minfo'); await M.waitForSelector("#tr-profile .tphoto img"); ok((await M.textContent("#tr-profile")).includes("센터 경력 5년") && (await M.textContent("#tr-profile")).includes("바른 자세부터") && !(await M.$("#tp-form")) && !(await M.textContent(".main")).includes("옛 기록"), "회원: 담당 강사 프로필 보기만"); await both(M, "회원 강사 프로필");
  await calTo(M, "2026-11-02"); await M.click('[data-session="s_pub"] .pubtog'); await wait(500); ok(!(await q1("select is_public from sessions where id='s_pub'"))[0].is_public && (await M.textContent('[data-session="s_pub"] .pubtog')) === "비공개", "회원: 기록 비공개로 바꾸기"); await both(M, "회원 공개 버튼");
  await refresh(B); await calTo(B, "2026-11-02"); ok(!(await B.$('[data-session="s_pub"]')), "다른 센터 강사에게 바로 가려짐");
  await refresh(T); await calTo(T, "2026-11-02"); ok(!!(await T.$('[data-session="s_pub"] [data-edit-session]')), "기록을 쓴 센터 강사에게는 그대로 보이고 고칠 수 있음");
  await tab(M, "member"); await M.waitForSelector('[data-meas="b1"]'); ok((await M.textContent('[data-meas="b1"] .pubtog')) === "비공개" && !!(await M.$("#m-memo-ro")), "회원: 인바디 공개 버튼, 강사 메모는 보기만");
  await tab(M, "trainers"); await M.click('#my-centers [data-center="센터B"] >> text=연결 해제'); await M.click('#my-centers [data-center="센터B"] >> text="해제"'); await wait(900);
  ok((await q1("select count(*) from center_members where member_id='m1'"))[0].count === "1" && !(await M.$('#my-centers [data-center="센터B"]')), "회원: 센터 연결 해제"); await refresh(B); await tab(B, "member"); ok(!(await B.$('.mlrow[data-member="회원"]')), "해제한 센터 강사에게서 사라짐"); await tab(M, "trainers"); ok(!!(await M.$("#tr-profile")) && !(await M.$("#tr-profile .back")), "담당 강사가 한 명이면 바로 프로필");
  // ── 혼자 쓰던 회원이 센터 코드로 연결
  const S = await login(browser, "solo"); await tab(S, "trainers"); await S.fill("#claim-code", nm.invite_code); await S.click("#claim-go"); await S.waitForSelector("#my-centers");
  ok((await q1("select member_id from packages where trainer_id=$1", [ID.adminA]))[0].member_id === "solo", "초대 코드 연결: 관리자가 만든 수업까지 내 기록으로 합쳐짐");
  // ── 마스터
  const MS = await login(browser, "master"); await MS.click("#act-chip"); await MS.waitForSelector("#master-menu"); ok((await MS.$$eval("#master-menu .mitem", (L) => L.map((x) => x.dataset.center).join())) === "센터A,센터B,새 센터", "마스터: 개인 회원 센터는 목록에 없음"); await both(MS, "마스터 센터 고르기"); await MS.click('#master-menu [data-center="센터A"]'); await wait(900);
  ok((await MS.textContent("#act-chip")).includes("센터A"), "마스터: 센터 고르기"); await tab(MS, "member"); ok(await names(MS) === "A2담당,배정없음,혼자,회원", "마스터: 고른 센터 회원");
  await both(MS, "마스터 회원"); await tab(MS, "staff"); await MS.click('[data-staff="trA"] .mrow'); await MS.waitForSelector("#st-hours"); ok(await whs(MS) === "월수금 14:00~22:00", "마스터: 고른 센터 강사 정보"); await tab(MS, "admin"); await MS.waitForSelector("#adm-centers"); await both(MS, "마스터 모든 센터");
  await MS.click('#perm-role [data-role="admin"]'); await MS.click("#perm-add"); await MS.click("#inv-issue"); await MS.waitForSelector("#inv-list li:not(.used)"); const code = await MS.$eval("#inv-list li:not(.used)", (x) => x.dataset.code);
  ok(await navs(MS) === "홈,일정,회원 관리,상품 관리,직원 관리,권한 관리" && !(await MS.$("#adm-top, #trainer-code, #prod-new")), "마스터 권한 관리 탭: 모든 센터만"); await tab(MS, "products"); await MS.waitForSelector('[data-product="필라테스 10회"]'); await both(MS, "마스터 상품 관리");
  await calTo(MS, "2026-11-04"); ok(!(await MS.textContent(".main")).includes("비공개 기록 ·"), "마스터: 비공개 기록도 모두 보임");
  await q1("insert into members(id, name) values ('own1', '직속회원')"); await q1("insert into center_members(center_id, member_id) select id, 'own1' from centers where name='TEMPT PT'"); await refresh(MS); await MS.click("#act-chip"); await MS.click('#master-menu [data-center="센터 없음"]'); await wait(900); await tab(MS, "member"); ok(await names(MS) === "직속회원", "숨긴 센터에 남은 회원은 ‘센터 없음’에서 보임"); for (const k of ["products", "staff", "lesson"]) { await tab(MS, k); await both(MS, "마스터 센터 없음 " + k); }
  await q1("delete from members where id='own1'"); await refresh(MS); await MS.click("#act-chip"); await MS.click('#master-menu [data-center="센터A"]').catch(() => {}); await wait(900);
  // ── 새 관리자
  const N = await signup(browser, "newadmin", "관리자", "김원장"); await N.waitForSelector("#act-code"); ok(!(await N.$("nav.nav")), "관리자 가입: 코드 넣기 전에는 활성화 화면만"); await both(N, "관리자 활성화");
  await N.fill("#act-code", "NOPE"); await N.fill("#act-center", "새센터"); await N.click("#act-go"); await N.waitForSelector("#act-err"); await N.fill("#act-code", code); await N.click("#act-go"); await N.waitForSelector("nav.nav");
  ok(await navs(N) === "홈,일정,회원 관리,상품 관리,직원 관리,권한 관리", "코드로 센터 열림"); await tab(N, "staff"); ok((await N.textContent("#staff-tab")).includes("새센터"), "새 센터 직원 관리");
  // ── 새 강사: 틀린 코드 / 센터 코드 / 개인 강사 → 나중에 센터로
  const W = await signup(browser, "wrong", "강사", "틀림", "XXXX"); await W.waitForSelector("#a-msg"); ok((await W.textContent("#a-msg")).includes("코드가 맞지") && !(await q1("select 1 from profiles where display_name='틀림'")).length, "틀린 강사 코드는 가입 안 됨"); await both(W, "강사 가입");
  const C = await signup(browser, "newtr", "강사", "새강사", "codebbbbbb"); await C.waitForSelector("nav.nav"); ok(!(await C.$("#trainer-lock")), "센터 코드로 가입한 강사: 바로 열림");
  const I = await signup(browser, "solotr", "강사", "개인강사"); await I.waitForSelector("#trainer-lock"); ok(!!(await I.$("#join-code")), "개인 강사: 구독 잠금 + 센터 코드 칸"); await both(I, "개인 강사 잠금");
  await I.fill("#join-code", "codebbbbbb"); await I.click("#join-go"); await I.waitForSelector("nav.nav"); ok(true, "개인 강사가 센터 코드로 들어가면 바로 열림");
  // ── 일정 첫 화면 · 일간/주간/월간 순서 (계정에 저장)
  const segs = (p) => p.$$eval(".calbar .seg button", (b) => b.map((x) => x.textContent).join());
  for (const [p, who, first] of [[T, "강사", "month"], [M, "회원", "week"], [N, "관리자", "week"], [MS, "마스터", "month"]]) {
    await tab(p, "schedule"); ok(await segs(p) === "월간,주간,일간", who + ": 기본 순서"); await p.click("#cal-gear"); await p.waitForSelector("#cal-set");
    await p.click(`#cal-first [data-v="${first}"]`); await p.click(`#cal-order [data-v="day"] >> button[aria-label="일간 앞으로"]`); await wait(400);
    ok(await segs(p) === "월간,일간,주간" && !(await p.$("#cal-set-err")), who + ": 순서가 위쪽 버튼에 바로 적용"); await both(p, who + " 일정 화면 설정"); await p.click("#cal-gear");
    await p.setViewportSize({ width: 375, height: 812 }); ok(await p.$eval(".calnav", (b) => b.getBoundingClientRect().bottom > b.nextElementSibling.getBoundingClientRect().top), who + ": 375px에서도 위쪽 버튼이 한 줄"); await p.setViewportSize({ width: 440, height: 956 });
    await p.click(".calbar .seg >> text=일간"); await tab(p, "home"); await tab(p, "schedule"); ok(!!(await p.$("#cal-" + first)), who + ": 다른 화면을 보다 나가도 고른 첫 화면으로 열림");
  }
  const T2 = await login(browser, "trA"); await tab(T2, "schedule"); ok(!!(await T2.$("#cal-month")) && await segs(T2) === "월간,일간,주간", "다른 기기에서 로그인해도 첫 화면과 순서가 같음");
  await T2.click("#cal-gear"); await T2.click('#cal-first [data-v="last"]'); await wait(400); await T2.click(".calbar .seg >> text=주간"); await tab(T2, "home"); await tab(T2, "schedule"); ok(!!(await T2.$("#cal-week")), "마지막에 본 화면으로 되돌리기");
  await T2.context().route("**/auth/v1/user*", (r) => r.fulfill({ status: 500, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: '{"msg":"x"}' })); await T2.click("#cal-gear"); await T2.click('#cal-first [data-v="day"]'); await T2.waitForSelector("#cal-set-err"); ok((await T2.getAttribute('#cal-first [data-v="last"]', "aria-checked")) === "true", "저장 실패: 안내가 뜨고 고르기 전으로 돌아감");
  // ── 과제·직원·강사 목록 검색
  await q1("insert into assignments(id, trainer_id, member_id, title, due_on) values ('sq1',$1,'m1','가',$2),('sq2',$1,'m2','나',$2)", [ID.trA, addD(3)]); await refresh(T); await tab(T, "assign"); await T.fill("#as-q", "배정"); ok((await T.$$eval("#as-list [data-as]", (l) => l.map((x) => x.dataset.as).join())) === "나", "보낸 과제: 회원 이름으로 검색"); await both(T, "과제 목록 검색"); await q1("delete from assignments where id like 'sq%'");
  await refresh(A); await tab(A, "staff"); await A.click('[data-staff="trA"] .mrow'); await A.waitForSelector("#st-members"); const sm = await A.$$eval("#st-members .chip", (l) => l.length); ok(sm < 2 ? !(await A.$("#st-mq")) : !!(await A.$("#st-mq")), "직원 정보: 담당 회원 검색 " + sm);
  await tab(M, "trainers"); if (await M.$("#tr-q")) { await M.fill("#tr-q", "trA2"); ok((await M.$$("#tr-list > li")).length <= 1, "회원의 강사 목록 검색"); await M.fill("#tr-q", ""); await both(M, "강사 목록 검색"); }
  // ── 캘린더 필터: 수업(전체·수업·보강·과제), 담당(전체·등록된 강사)
  const fd = addD(1), mAll = (await q1("select id from members where name='A2담당'"))[0].id;
  for (const [id, tr, m, kind, t] of [["cf1", "trA", "m1", "lesson", "10:00"], ["cf2", "trA2", mAll, "bonus", "10:20"], ["cf3", "adminA", "m1", "lesson", "14:00"], ["cf4", "trA2", mAll, "lesson", "17:00"], ["cf5", "trB", "m1", "lesson", "19:00"]])
    await q1("insert into schedules(id, trainer_id, member_id, kind, starts_at, minutes) values ($1,$2,$3,$4,$5,50)", [id, ID[tr], m, kind, at(fd, t)]);
  await q1("insert into assignments(id, trainer_id, member_id, title, due_on) values ('ca1',$1,'m1','스쿼트',$2)", [ID.trA, fd]);
  const evs = (p) => p.$$eval("[data-sch]", (L) => L.map((x) => x.dataset.sch).filter((x) => x.startsWith("cf")).sort().join()), by = async (p) => { if (!(await p.$("#cal-f-trainer"))) await p.click("#cal-by"); }, cb = async (p, v) => { await by(p); await p.click(`#cal-f-trainer [data-f="${v}"]`); }, chk = async (p) => { await by(p); return p.$$eval("#cal-f-trainer input", (L) => L.map((x) => +x.checked).join("")); };
  const kind = (p, v) => p.click(`#cal-tabs [data-k="${v}"]`), kinds = async (p) => (await p.textContent("#cal-tabs")).replace(/\s/g, ""), kOn = (p) => p.$eval("#cal-tabs .on", (e) => e.dataset.k);
  const toDay = async (p) => { await refresh(p); await tab(p, "schedule"); await p.click(".calbar .seg >> text=일간"); await p.click("#cal-now"); await p.click('button[aria-label="다음"]'); await wait(150); };
  await toDay(A);
  await by(A); ok((await kinds(A)) === "전체수업3보강1과제1" && (await A.$$eval("#cal-f-trainer label", (L) => L.map((x) => x.textContent))).length === 4 && (await A.textContent("#cal-f-trainer")).includes("(나)"), "관리자 캘린더: 종류 탭(개수 포함)과 강사별보기(전체보기 + 등록된 강사)");
  ok(await evs(A) === "cf1,cf2,cf3,cf4" && await kOn(A) === "all" && await chk(A) === "1111", "처음엔 전체보기: 우리 센터 강사 일정만 모두 보임 " + await evs(A));
  const bx = (id) => A.$eval(`[data-sch="${id}"]`, (e) => { const r = e.getBoundingClientRect(); return [r.left, r.right]; }); const [b1, b2] = [await bx("cf1"), await bx("cf2")]; ok(b1[1] <= b2[0] || b2[1] <= b1[0], "같은 시간의 다른 강사 수업은 나란히");
  ok((await A.textContent('[data-sch="cf4"]')).includes("trA2") && (await A.textContent(`[data-day="${fd}"] .tg-cnt`)).replace(/\s/g, "") === "수업3보강1과제1", "다른 강사 일정에 담당 강사 이름, 날짜 머리에 개수"); await both(A, "캘린더 필터 관리자");
  await A.click('[data-sch="cf4"]'); await A.waitForSelector("#sch-owner"); ok(!(await A.$("#sch-save")), "관리자: 다른 강사 일정은 보기만"); await A.keyboard.press("Escape"); await wait(150);
  await A.click(`[data-slot="${fd} 17:00"]`, { position: { x: await A.$eval(`[data-slot="${fd} 17:00"]`, (e) => e.offsetWidth - 12), y: 8 } }); await A.waitForSelector("#quick-add"); ok(true, "다른 강사 수업이 있는 시간에도 내 일정을 잡을 수 있음"); await A.keyboard.press("Escape"); await wait(150);
  await kind(A, "bonus"); ok(await evs(A) === "cf2" && await kinds(A) === "전체수업3보강1과제1", "보강 탭: 보강만 보이고 개수는 그대로"); await kind(A, "lesson"); ok(await evs(A) === "cf1,cf3,cf4", "수업 탭: 수업만");
  await kind(A, "all"); ok(await evs(A) === "cf1,cf2,cf3,cf4", "전체 탭을 누르면 모두 보임");
  await kind(A, "task"); ok(await evs(A) === "" && (await A.textContent('[data-task="ca1"]')).includes("스쿼트"), "과제 탭: 기한 날짜에 과제"); await both(A, "캘린더 과제 탭"); await A.click('[data-task="ca1"]'); await A.waitForSelector("#as-new"); ok(true, "과제를 누르면 과제 화면으로"); await toDay(A); ok(await kOn(A) === "task", "고른 탭이 유지됨"); await kind(A, "all");
  await cb(A, "all"); ok(await chk(A) === "0000" && await evs(A) === "" && (await A.textContent("#cal-f-none")).includes("강사"), "담당 전체보기를 끄면 모두 꺼지고 안내가 나옴");
  await cb(A, ID.trA2); ok(await evs(A) === "cf2,cf4", "강사 한 명만 보기"); await A.click(".calbar .seg >> text=주간"); ok(!(await A.$('[data-sch="cf1"]')), "주간에도 같은 필터");
  await A.click(".calbar .seg >> text=월간"); ok(!!(await A.$("#cal-month")) && !!(await A.$("#cal-tabs")), "월간에도 종류 탭 유지"); await both(A, "캘린더 필터 월간");
  await toDay(A); ok(await evs(A) === "cf2,cf4" && await chk(A) !== "1111", "다시 열어도 고른 필터 그대로"); await cb(A, "all"); ok(await evs(A) === "cf1,cf2,cf3,cf4", "담당 전체보기로 되돌리기");
  await toDay(T); ok(!(await T.$("#cal-by")) && await evs(T) === "cf1", "강사: 내 일정만 보이므로 강사별보기 없음"); await kind(T, "bonus"); ok(await evs(T) === "" && await T.isDisabled(`[data-slot="${fd} 10:00"]`), "강사: 가려 둔 내 수업 시간에는 겹쳐 잡히지 않음"); await kind(T, "all");
  await toDay(M); await by(M); ok(await evs(M) === "cf1,cf3,cf5" && (await M.$$("#cal-f-trainer label")).length === 4, "회원: 내 수업을 맡은 강사들로 담당 필터 " + await evs(M)); await cb(M, ID.trA); ok(await evs(M) === "cf3,cf5", "회원: 강사별로 보기"); await cb(M, "all"); await both(M, "캘린더 필터 회원");
  await toDay(MS); await by(MS); ok((await evs(MS)).includes("cf1,cf2,cf3,cf4") && (await MS.$$("#cal-f-trainer label")).length >= 4, "마스터: 고른 센터 강사로 담당 필터 " + await evs(MS));
  await A.setViewportSize({ width: 1440, height: 900 }); await wait(200); for (const v of ["일간", "주간", "월간"]) { await A.click(`.calbar .seg >> text=${v}`); await wait(100); await overflowCheck(A, "1440px 캘린더 필터 " + v); await shot(A, "desktop-calfilter-" + v); } await A.setViewportSize({ width: 440, height: 956 });
  // ── 날짜 바로 가기 창: 날짜 · 월 · 연도
  const title = (p) => p.textContent("#cal-title"), pop = (p) => p.$("#date-pop");
  await A.click(".calbar .seg >> text=주간"); await A.click("#cal-jump"); await A.waitForSelector("#date-pop"); ok((await A.$$("#date-pop .in")).length === 7 && (await A.$$("#date-pop .edge")).length === 2 && (await A.$$("#date-pop [data-d]")).length === 42, "날짜 창: 보고 있는 주 전체 표시"); await both(A, "날짜 창 주간");
  await A.click("#dp-month"); await both(A, "날짜 창 월"); await A.click("#dp-year"); await both(A, "날짜 창 연도"); await A.click('[data-nav="y-"]'); ok(!!(await A.$('[data-y="2019"]')), "연도 창: 10년씩 이동"); await A.click('[data-nav="y+"]'); await A.click('[data-y="2025"]'); await A.click('[data-m="3"]'); await A.click('[data-nav="m-"]'); ok((await A.textContent("#date-pop .dp-t")) === "2025년2월", "연도 → 월 → 날짜, 달 이동");
  await A.click('[data-d="2025-02-12"]'); ok(!(await pop(A)) && (await title(A)) === "2025년 2월 10일 ~ 2월 16일", "날짜를 누르면 그 주로 이동 " + await title(A));
  await A.click("#cal-jump"); await A.keyboard.press("Escape"); await wait(100); ok(!(await pop(A)), "Esc로 닫기"); await A.click("#cal-jump"); await A.click(".top .brand"); await wait(100); ok(!(await pop(A)), "바깥을 누르면 닫힘"); await A.click("#cal-jump"); await A.click("#cal-jump"); ok(!(await pop(A)), "버튼을 다시 누르면 닫힘");
  await A.click(".calbar .seg >> text=일간"); await A.click("#cal-jump"); ok((await A.$$("#date-pop .edge")).length === 1 && !(await A.$("#date-pop .in")), "일간: 하루만 표시"); await A.click('[data-d="2025-03-01"]'); ok((await title(A)).includes("3월 1일"), "일간: 다음 달 날짜도 바로 선택");
  await A.click(".calbar .seg >> text=월간"); await A.click("#cal-jump"); await A.click('#date-pop [data-m="7"]'); ok(!(await pop(A)) && (await title(A)) === "2025년 7월", "월간: 월만 고르면 이동");
  // ── 일정 끌기: 시간 변경 · 복사 (마우스, 휴대폰은 길게 누르기)
  const evAt = (d, tm) => A.$eval(`[data-slot="${d} ${tm}"]`, (e) => { e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + 3]; });
  const dragTo = async (id, d, tm) => { await evAt(d, tm); const b = await A.$eval(`[data-sch="${id}"]`, (e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + 3]; }); const [x, y] = await evAt(d, tm); await A.mouse.move(b[0], b[1]); await A.mouse.down(); await A.mouse.move((b[0] + x) / 2, (b[1] + y) / 2, { steps: 4 }); await A.mouse.move(x, y, { steps: 4 }); };
  const rowOf = async (id) => (await q1("select starts_at, status, minutes from schedules where id=$1", [id]))[0];
  await A.setViewportSize({ width: 1440, height: 900 }); await toDay(A); await A.click(".calbar .seg >> text=일간"); await wait(150);
  await q1("update schedules set note='무릎 주의' where id='cf3'"); await refresh(A);
  await dragTo("cf3", fd, "15:30"); ok((await A.textContent("#tg-drop")) === "15:30", "끄는 동안 놓을 시각 표시"); await shot(A, "drag-desktop"); await A.mouse.up(); await A.waitForSelector("#drop-sheet"); await overflowCheck(A, "1440px 끌어 놓기 창"); await shot(A, "drop-desktop");
  ok(!(await A.$("#sch-sheet")), "끌어 놓으면 상세 창은 안 열림"); await A.click("#drop-move"); await A.waitForSelector("#drop-sheet", { state: "detached" }); await wait(500);
  ok(new Date((await rowOf("cf3")).starts_at).toISOString() === at(fd, "15:30"), "끌어서 시간 변경");
  await dragTo("cf3", fd, "16:30"); await A.mouse.up(); await A.waitForSelector("#drop-sheet"); await A.selectOption("#drop-time", "16:40"); await A.click("#drop-copy"); await A.waitForSelector("#drop-sheet", { state: "detached" }); await wait(500);
  const cp = await q1("select id, note, minutes, kind, trainer_id from schedules where member_id='m1' and starts_at=$1", [at(fd, "16:40")]); ok(cp.length === 1 && cp[0].note === "무릎 주의" && cp[0].minutes === 50 && cp[0].trainer_id === ID.adminA && new Date((await rowOf("cf3")).starts_at).toISOString() === at(fd, "15:30"), "끌어서 복사: 메모·길이 그대로, 원래 수업은 그대로");
  await dragTo("cf3", fd, "14:00"); await A.keyboard.press("Escape"); await A.mouse.up(); await wait(150); ok(!(await A.$("#drop-sheet")) && !(await A.$("#tg-drop")), "끄는 중 Esc: 그만두기");
  await dragTo("cf1", fd, "12:00"); await A.mouse.up(); await wait(150); ok(!(await A.$("#drop-sheet")), "관리자: 다른 강사 일정은 끌리지 않음"); while (await A.$(".modal-bg")) { await A.keyboard.press("Escape"); await wait(150); }
  await A.click('[data-sch="cf3"]'); ok(!!(await A.waitForSelector("#sch-sheet")), "끌지 않고 누르면 그대로 상세"); await A.keyboard.press("Escape"); await wait(150); await A.setViewportSize({ width: 440, height: 956 });
  const finger = async (p, id, hold) => { const c = await p.context().newCDPSession(p); await p.$eval(`[data-sch="${id}"]`, (e) => e.scrollIntoView({ block: "center" })); await wait(100); const [x, y] = await p.$eval(`[data-sch="${id}"]`, (e) => { const r = e.getBoundingClientRect(); return [r.x + 20, r.y + 10]; }); const s0 = await p.$eval(".main", (e) => e.scrollTop);
    const go = (type, dy) => c.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y: y + dy }] }); await go("touchStart", 0); await wait(hold); for (const dy of [15, 30, 45, 56]) { await go("touchMove", dy); await wait(30); } const seen = !!(await p.$("#tg-drop")); const sc = await p.$eval(".main", (e) => e.scrollTop) - s0; if (seen) await shot(p, "drag-phone"); await go("touchEnd", 0); await wait(200); return [seen, sc]; };
  await toDay(T); const f1 = await finger(T, "cf1", 500); ok(f1[0] && f1[1] === 0 && (await T.inputValue("#drop-time")) === "11:00", "휴대폰: 길게 눌러 끌면 화면은 멈추고 한 시간 뒤에 놓임 " + f1); await both(T, "끌어 놓기 창"); await T.click("#drop-move"); await wait(600); ok(new Date((await rowOf("cf1")).starts_at).toISOString() === at(fd, "11:00"), "휴대폰: 시간 변경 저장");
  const f2 = await finger(T, "cf1", 20); ok(!f2[0] && !(await T.$("#drop-sheet")), "휴대폰: 바로 밀면 일정이 안 끌림(스크롤) " + f2);
  await toDay(M); const f3 = await finger(M, "cf1", 500); ok(!f3[0] && !(await M.$("#drop-sheet")), "회원은 일정을 끌 수 없음"); while (await M.$(".modal-bg")) { await M.keyboard.press("Escape"); await wait(150); }
  await q1("delete from schedules where member_id='m1' and starts_at=$1", [at(fd, "16:40")]);
  await q1("delete from schedules where id like 'cf%'"); await q1("delete from assignments where id='ca1'");
  // ── 넓은 화면 (데스크탑 웹): 왼쪽 메뉴, 회원 목록과 정보 나란히, 좁히면 휴대폰 배치
  const DK = await login(browser, "adminA"); await DK.setViewportSize({ width: 1440, height: 900 }); await wait(200);
  const box = (sel) => DK.$eval(sel, (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const nb = await box("nav.nav"), mb = await box("main.main"); ok(nb.x === 0 && nb.h > nb.w && mb.x >= nb.w - 1 && mb.w > 1100, "데스크탑: 메뉴는 왼쪽, 본문은 나머지 폭 전부 " + JSON.stringify([nb, mb]));
  for (const [w, h] of [[1024, 768], [1440, 900]]) { await DK.setViewportSize({ width: w, height: h }); for (const k of ["home", "schedule", "assign", "member", "usage", "workout", "nutrition", "stats", "lesson", "products", "staff"]) { await tab(DK, k); await overflowCheck(DK, `${w}px ${k}`); if (["member", "workout", "nutrition", "stats"].includes(k)) await shot(DK, `desktop-${k}-${w}`); if (k === "lesson" || k === "products") await shot(DK, `desktop-${k}-${w}`); if (k === "staff") { await DK.waitForSelector("#st-save"); await shot(DK, "desktop-staff-" + w); } } }
  await tab(DK, "member"); const other = await DK.$eval(".mlrow:not(.on)", (e) => e.dataset.member); await DK.click(`.mlrow[data-member="${other}"] .minfo`); await wait(200);
  ok(await DK.inputValue("#m-name") === other && (await box(".mdlist")).x < (await box("#m-name")).x, "데스크탑: 목록에서 고르면 옆에 그 회원 정보");
  for (const w of [1440, 1280, 1100]) { await DK.setViewportSize({ width: w, height: 900 }); await wait(200); const [mi, ho, ib] = [await box("#m-name"), await box("#pkg-new"), await box("#b-date")];
    ok(w >= 1280 ? mi.x < ho.x && Math.abs(ho.y - mi.y) < 200 && ho.y < ib.y && ib.x > mi.x + mi.w : ho.y < mi.y && mi.y < ib.y, `${w}px 회원 화면: ` + (w >= 1280 ? "회원 정보 왼쪽, 보유 상품·인바디 오른쪽" : "한 열, 보유 상품 먼저")); await overflowCheck(DK, `${w}px 회원 두 열`); await shot(DK, "desktop-member-cols-" + w); } await DK.setViewportSize({ width: 1440, height: 900 }); await wait(200);
  await DK.click('#sub-member > .seg >> text=운동'); await wait(200); ok(await names(DK) === "A2담당,배정없음,혼자,회원" && !!(await DK.$('.mdbody .seg >> text=기록하기')) && (await navOn(DK)) === "member", "데스크탑: 운동을 열어도 왼쪽에 회원 목록");
  await DK.click('.mlrow[data-member="회원"] .minfo'); await wait(200); ok((await DK.textContent(".mlrow.on .mname")).startsWith("회원") && !!(await DK.$('.mdbody .seg >> text=기록하기')), "데스크탑: 운동을 보면서 회원 바꾸기"); await tab(DK, "member");
  await DK.click("#my-btn"); await DK.click("#menu-my"); await DK.waitForSelector(".sheet"); await DK.keyboard.press("Escape"); await wait(200); ok(!(await DK.$(".sheet")), "데스크탑: Esc로 옆 창 닫기");
  await DK.setViewportSize({ width: 440, height: 956 }); await wait(200); ok((await box("nav.nav")).y > 850 && !!(await DK.$('[data-act="edit"]')), "창을 좁히면 휴대폰 배치로");
  ok(errors.length === 0, "페이지 오류 없음 " + errors.join(" | "));
  console.log(`\n${passed}개 통과`); await browser.close(); await pool.end();
})().catch(async (e) => { console.error(e); for (const [t, p] of PAGES) { try { console.log("--", t, (await p.innerText(".app")).slice(0, 300).replace(/\n+/g, " / ")); } catch (x) {} } console.log("errors:", errors); process.exit(1); });
