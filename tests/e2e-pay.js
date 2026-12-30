// 직원 관리 e2e: 급여 설정(근무 형태) · 직원별 급여와 예상 금액 · 직원 목록 순서 · 강사에게 급여 보이기
// 실행: PGPASSWORD=pg python3 tests/server.py 뒤에 createdb -T tempt_test tempt_pay, 그다음
//      E2E_DB=tempt_pay TZ=Asia/Seoul node tests/e2e-pay.js [스크린샷 폴더]   (예시 수업·판매를 넣으므로 복사한 DB를 씀)
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
process.env.E2E_DB = process.env.E2E_DB || "tempt_pay";
const { users, handle, pool, ANON } = require("./fake");
const ROOT = path.resolve(__dirname, "..");
const SHOTS = process.argv[2] || "/tmp/payshots", FILE = "https://app.test/", KEY = "crackgym.guide.v1";
fs.mkdirSync(SHOTS, { recursive: true });
const NM = ROOT + "/node_modules/";
const LIBS = {
  "react.production.min.js": NM + "react/umd/react.production.min.js",
  "react-dom.production.min.js": NM + "react-dom/umd/react-dom.production.min.js",
  "supabase.js": NM + "@supabase/supabase-js/dist/umd/supabase.js",
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const q1 = async (sql, a) => (await pool.query(sql, a)).rows;
let passed = 0; const errors = [];
const ok = (c, m) => { if (!c) throw new Error("FAIL: " + m); passed++; console.log("✓", m); };
const PIN = "2580", LOGIN = "secret12";
// 급여 비밀번호: 처음이면 정하고, 아니면 넣어서 열기. 이미 열려 있으면 그대로
const unlock = async (p) => { await p.waitForSelector("#pay-pin, #pay-hide"); if (await p.$("#pay-hide")) return; if (await p.$("#pay-login")) { await p.fill("#pay-login", LOGIN); await p.fill("#pay-pin2", PIN); } await p.fill("#pay-pin", PIN); await p.click("#pay-key-ok"); await p.waitForSelector("#pay-hide"); };
const ID = Object.fromEntries(["master", "adminA", "trA", "trA2", "trB", "mem", "solo", "indie", "adminB"].map((k, i) => [k, `00000000-0000-0000-0000-00000000000${i + 1}`]));
const PHONE = { width: 440, height: 956 }, DESK = { width: 1440, height: 900 };

async function login(browser, who, view = PHONE, theme = "dark") {
  if (!users.has(who + "@x.kr")) { const r = (await q1("select id, raw_user_meta_data m from auth.users where id=$1", [ID[who]]))[0]; users.set(who + "@x.kr", { id: r.id, password: "secret12", meta: r.m }); }
  const ctx = await browser.newContext({ viewport: view, deviceScaleFactor: +(process.env.SCALE || 1), isMobile: view === PHONE, hasTouch: view === PHONE, timezoneId: "Asia/Seoul", locale: "ko-KR" });
  await ctx.route("**/*", async (route) => {
    const req = route.request(), url = req.url(), cors = { "access-control-allow-origin": "*" };
    if (url === FILE) return route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: fs.readFileSync(ROOT + "/index.html") });
    if (url.startsWith("https://test.supabase.co/")) {
      const buf = req.postDataBuffer(), [status, body] = await handle(req.method(), url, req.headers(), buf ? buf.toString("utf8") : null, buf);
      return route.fulfill({ status, contentType: "application/json", headers: cors, body: body == null ? "" : JSON.stringify(body) });
    }
    const name = url.split("/").pop();
    if (LIBS[name]) return route.fulfill({ status: 200, contentType: "application/javascript", body: fs.readFileSync(LIBS[name]) });
    return route.fulfill({ status: 200, body: "" });
  });
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on("pageerror", (e) => errors.push(who + " " + e.message));
  await ctx.addInitScript(require("./unfold"));
  await ctx.addInitScript(([k, key, t]) => { localStorage.setItem(key + ".server", JSON.stringify({ url: "https://test.supabase.co", key: k })); localStorage.setItem(key + ".tour", "*"); localStorage.setItem(key + ".theme", t); }, [ANON, KEY, theme]);
  await p.goto(FILE); await p.waitForSelector("#a-email");
  await p.fill("#a-email", who + "@x.kr"); await p.fill("#a-pw", "secret12"); await p.click("button[type=submit]"); await p.waitForSelector("nav.nav"); await wait(400);
  return p;
}
const tab = async (p, k) => { await p.click(`nav [data-tab=${k === "pay" ? "staff" : k}]`); await wait(200); if (k === "pay" || (k === "staff" && await p.$("#staff-tab"))) { await p.click(`#staff-tab > .seg button:has-text("${k === "pay" ? "급여 설정" : "직원 목록"}")`); await wait(200); if (k === "pay" && !p.noPin) await unlock(p); } };
async function overflow(p, tag) {
  const bad = await p.evaluate(() => {
    const out = [];
    if (document.documentElement.scrollWidth > window.innerWidth + 1) out.push("page-x " + document.documentElement.scrollWidth);
    document.querySelectorAll(".mypay b, .swrow, #staff-tab button, #staff-tab .chip, #staff-tab h3, #staff-tab h4, #staff-tab b, #staff-tab .payrow, #staff-tab .paygrp, #staff-tab .payppl, #staff-tab .paygrp-p, #staff-tab .paywon").forEach((el) => {
      const r = el.getBoundingClientRect(); if (!r.width) return;
      if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth) out.push((el.id || el.className || el.tagName) + ": " + el.textContent.trim().slice(0, 24));
      if (r.right > window.innerWidth) out.push("밖으로 " + (el.id || el.className) + " " + el.textContent.trim().slice(0, 24));
      const lh = parseFloat(getComputedStyle(el).lineHeight) || 20, cs = getComputedStyle(el);
      if (el.matches(".btn, .seg:not(.tiles) button") && r.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) > lh * 1.7) out.push("wrap " + el.textContent.trim().slice(0, 24));
    });
    return out;
  });
  ok(!bad.length, `${tag}: 넘침·줄바꿈 없음` + (bad.length ? " → " + bad.slice(0, 6).join(" | ") : ""));
}
const both = async (p, tag) => {
  const f = `${SHOTS}/${tag.replace(/[ ·]/g, "-")}`;
  await overflow(p, "440px " + tag); await p.screenshot({ path: f + ".png" });
  await p.setViewportSize({ width: 320, height: 640 }); await wait(150); await overflow(p, "320px " + tag); await p.screenshot({ path: f + "-320.png" });
  await p.setViewportSize(PHONE); await wait(100);
};

(async () => {
  // 지난달 수업과 판매: 1:1 두 번(한 번 노쇼), 듀엣 한 번, 체험 한 번, 그룹 한 번, 취소와 보강
  const lm = new Date(); lm.setDate(1); lm.setMonth(lm.getMonth() - 1);
  const L0 = `${lm.getFullYear()}-${String(lm.getMonth() + 1).padStart(2, "0")}-`, cid = (await q1("select center_id c from center_staff where user_id=$1", [ID.trA]))[0].c;
  const pk = (i, n, price, prod = "null") => `insert into packages(id,trainer_id,member_id,total,expires_on,product_name,price,product_id,created_at) values ('${i}','${ID.trA}','m1',10,'2099-01-01','${n}',${price},${prod},'${L0}03T03:00:00Z');`;
  const sc = (i, m, d, pkg, st = "planned", k = "lesson") => `insert into schedules(id,trainer_id,member_id,kind,starts_at,status,package_id) values ('${i}','${ID.trA}','${m}','${k}','${L0}${d}T10:00:00+09:00','${st}',${pkg ? `'${pkg}'` : "null"});`;
  await pool.query(`set session_replication_role = replica; insert into products(id,center_id,name,total,valid_days,share,share_count) values ('py_g','${cid}','소그룹',10,50,'lesson',6);`
    + pk("py1", "PT", 1500000) + pk("py2", "체험권", 100000) + pk("py3", "소그룹", "null", "'py_g'")
    + sc("py_a", "m1", "05", "py1") + sc("py_b", "m1", "06", "py1", "noshow") + sc("py_c", "m1", "07", "py1") + sc("py_d", "m2", "07", "") + sc("py_e", "m1", "08", "py2") + sc("py_f", "m1", "09", "py3") + sc("py_g", "m1", "10", "py1", "canceled") + sc("py_h", "m1", "11", "", "planned", "bonus")
    + "set session_replication_role = default;");
  const browser = await chromium.launch();
  await q1("update auth.users set encrypted_password = crypt($1, gen_salt('bf', 4))", [LOGIN]); await q1("delete from pay_opens"); await q1("delete from pay_locks");
  const A = await login(browser, "adminA");
  // ── 급여 가리기
  A.noPin = true; await tab(A, "pay"); await A.waitForSelector("#pay-key-set"); ok(!(await A.$("#pay-types")) && await A.isDisabled("#pay-key-ok"), "처음에는 가려져 있고 급여 비밀번호부터 정함"); await both(A, "급여 비밀번호 정하기");
  await A.fill("#pay-login", "틀림"); await A.fill("#pay-pin", "2a5b80"); ok(await A.inputValue("#pay-pin") === "2580", "숫자만 들어감"); await A.fill("#pay-pin2", "2581"); await A.click("#pay-key-ok"); ok((await A.textContent("#pay-key-err")).includes("서로 달라요"), "두 번이 다르면 안내");
  await A.fill("#pay-pin2", PIN); await A.click("#pay-key-ok"); await A.waitForSelector("#pay-key-err >> text=로그인 비밀번호가 맞지 않아요"); await A.fill("#pay-login", LOGIN); await A.click("#pay-key-ok"); await A.waitForSelector("#pay-types"); ok(true, "로그인 비밀번호가 맞아야 정하고 열림");
  await A.click("#pay-hide"); await A.waitForSelector("#pay-key"); ok(!(await A.$("#pay-types")) && !(await A.$("#pay-show")), "지금 가리기"); await both(A, "급여 가려짐");
  await A.fill("#pay-pin", "1111"); await A.click("#pay-key-ok"); await A.waitForSelector("#pay-key-err"); ok((await A.textContent("#pay-key-err")).includes("급여 비밀번호가 맞지") && await A.inputValue("#pay-pin") === "", "틀리면 안 열림"); await unlock(A);
  await A.click('nav [data-tab=home]'); await wait(2000); ok((await q1("select count(*) from pay_opens"))[0].count === "0", "다른 탭으로 가면 서버도 닫힘"); await tab(A, "pay"); ok(!!(await A.waitForSelector("#pay-key")), "돌아오면 다시 가려져 있음"); await unlock(A);
  await A.evaluate(() => { const n = Date.now; Date.now = () => n() + 4 * 60000; }); await A.mouse.move(50, 300); await A.waitForSelector("#pay-key"); ok(!(await A.$("#pay-types")), "3분 넘게 쓰지 않으면 가려짐"); await unlock(A);
  await A.reload(); await A.waitForSelector("nav.nav"); await wait(300); await tab(A, "pay"); ok(!!(await A.waitForSelector("#pay-key")), "새로고침하면 가려짐"); await A.click('nav [data-tab=staff]'); await A.click('#staff-tab > .seg button:has-text("직원 목록")');
  await A.click('[data-staff="trA"] .mrow'); ok((await A.$$("#st-work option")).length === 4, "가려져 있어도 근무 형태는 고를 수 있음"); await A.click("#st-part >> text=급여"); await A.waitForSelector("#pay-key"); ok(!(await A.$("#st-pay")), "직원 한 명의 급여도 가려짐"); await both(A, "직원 급여 가려짐"); await A.click("nav [data-tab=home]"); A.noPin = false; await tab(A, "pay");
  // ── 근무 형태와 급여 설정
  await tab(A, "pay"); await A.waitForSelector("#pay-types");
  ok((await A.$$eval("#pay-types [data-type]", (L) => L.map((x) => x.textContent).join())) === "정규직0명,파트타임0명,대강0명", "기본 근무 형태와 직원 수"); await both(A, "급여 설정");
  const save = async () => { await A.click("#pay-save"); await A.waitForSelector("#pay-msg"); };
  await A.click('#pay-types [data-type="파트타임"]'); ok(await A.isDisabled("#pay-save") && !(await A.$("#pay-all")), "바꾼 게 없으면 저장 잠김, 따로 설정한 직원이 없으면 일괄 적용 칸 없음");
  await A.fill("#pay-base", "1000000"); ok(await A.inputValue("#pay-base") === "1,000,000", "금액 쉼표");
  await A.selectOption("#pay-inc-how", "over"); await A.click(".payform >> text=+100만원"); await A.fill("#pay-inc-val", "10");
  await A.click("#pay-tax-own"); await A.fill("#pay-tax-rate", "8.8"); await both(A, "급여 기본 설정"); await A.click('#pay-tax label:has-text("3.3%")');
  await A.click(".payform >> text=수업료 설정"); await A.fill("#pay-priv-1", "30000"); await A.click("#pay-priv-all"); ok(await A.inputValue("#pay-priv-3") === "30,000", "모두 같은 금액");
  await A.fill("#pay-priv-2", "50000"); await A.fill("#pay-trial-1", "20000");
  const grp = async (i, ...v) => { const L = await (await A.$$("#pay-group .paygrp"))[i].$$("input"); for (let k = 0; k < 3; k++) await L[k].fill(v[k]); };
  await grp(0, "1", "8", "50000"); await A.click("#pay-group-add"); await grp(1, "8", "10", "70000");
  ok(await A.isDisabled("#pay-save") && (await A.textContent("#pay-bad")).includes("겹쳐요"), "그룹 인원이 겹치면 저장 잠김"); await grp(1, "9", "10", "70000"); await both(A, "급여 수업료 설정"); await save();
  const c = (await q1("select cfg from pay_types where name='파트타임' and center_id=$1", [cid]))[0].cfg;
  ok(c.base === 1000000 && c.inc.how === "over" && c.inc.min === 1000000 && c.inc.val === 10 && c.tax.on && c.tax.rate === 3.3 && c.absent && c.priv["1"] === 30000 && c.priv["2"] === 50000 && c.priv["3"] === 30000 && c.trial["1"] === 20000 && c.group.length === 2 && c.group[1].pay === 70000, "급여 설정 저장");
  await A.click("#pay-open"); await A.fill("#pay-new", "파트타임"); await A.click("#pay-add"); await A.waitForSelector("#pay-err"); ok((await A.textContent("#pay-err")).includes("같은 이름의 근무 형태"), "같은 이름은 막고 안내");
  await A.fill("#pay-new", "주말반"); await A.click("#pay-add"); await A.waitForSelector('#pay-types .on[data-type="주말반"]'); await A.fill("#pay-name", "주말"); await save(); ok(!!(await A.$('#pay-types [data-type="주말"]')), "근무 형태 추가하고 이름 바꾸기");
  await A.click("#pay-del"); await A.click("#pay-del-ok"); await A.waitForSelector('#pay-types [data-type="주말"]', { state: "detached" }); ok(true, "근무 형태 지우기");
  const kinds = () => A.$$eval("#pay-types [data-type]", (L) => L.map((x) => x.dataset.type).join());
  await A.click("#pay-ord"); await A.click('[aria-label="대강 위로"]'); await both(A, "근무 형태 순서 바꾸기"); await A.click("#ord-save"); await A.waitForSelector("#pay-types"); ok(await kinds() === "정규직,대강,파트타임", "근무 형태 순서 저장 " + await kinds());
  await tab(A, "home"); await tab(A, "pay"); await A.waitForSelector("#pay-types"); ok(await kinds() === "정규직,대강,파트타임", "다시 열어도 같은 순서");
  // ── 직원에게 근무 형태 → 예상 급여
  await tab(A, "staff"); await A.click('[data-staff="trA"] .mrow'); await A.click("#st-part >> text=급여"); await unlock(A); await A.waitForSelector("#pay-none"); ok(true, "근무 형태를 고르기 전에는 안내");
  await A.click("#st-part >> text=근무 정보"); ok((await A.$$eval("#st-work option", (L) => L.slice(1).map((x) => x.textContent).join())) === "정규직,대강,파트타임", "직원 정보의 근무 형태도 같은 순서"); await A.selectOption("#st-work", "파트타임"); await A.click("#st-save"); await A.waitForSelector("#st-msg");
  await A.click("#st-part >> text=급여"); await unlock(A); await A.waitForSelector("#pay-sum"); await A.click("#pay-sum >> text=지난달"); await wait(500);
  const net = () => A.textContent("#pay-net"), sum = await A.textContent("#pay-sum");
  ok(await net() === "1,199,080원", "예상 급여: 기본급 + 수업료 + 인센티브 − 세금 " + sum);
  ok(["30,000원 × 2회", "수업 1:2", "체험 1:1", "그룹 1~8명", "판매 1,600,000원", "판매 1건은 빠졌"].every((x) => sum.includes(x)), "노쇼 포함, 취소·보강 제외, 같은 시각은 듀엣, 체험·그룹 구분"); await both(A, "직원 급여");
  await A.click("#pay-own"); await A.waitForSelector("#st-pay .payform"); ok(await A.inputValue("#pay-base") === "1,000,000", "따로 설정은 근무 형태 설정에서 시작");
  await A.uncheck("#pay-absent input"); await both(A, "직원 급여 따로 설정"); await A.click("#st-pay-save"); await A.waitForSelector("#st-pay-msg"); await wait(500); ok(await net() === "1,170,070원", "이 직원만 결석 빼기 " + await net());
  // ── 일괄 적용
  const owns = async () => +(await q1("select count(*) from staff_pay"))[0].count;
  await tab(A, "pay"); await A.click('#pay-types [data-type="파트타임"]'); ok((await A.textContent("#pay-staff")).includes("따로 설정") && await A.isDisabled("#pay-del"), "따로 설정한 직원 표시, 쓰는 근무 형태는 못 지움");
  await A.fill("#pay-base", "2000000"); await save(); ok(await owns() === 1, "체크하지 않으면 따로 설정한 직원은 그대로");
  await A.check("#pay-all"); await save(); ok(await owns() === 0 && !(await A.$("#pay-all")), "일괄 적용");
  await A.click("#pay-staff .linkbtn"); await A.waitForSelector("#pay-sum"); await A.click("#pay-sum >> text=지난달"); await wait(500); ok(await net() === "2,166,080원", "직원 이름 → 그 직원 급여, 바뀐 기본급으로 계산 " + await net());
  await A.click("#pay-from .linkbtn"); await A.waitForSelector("#pay-types"); ok(true, "직원 급여 → 급여 설정");
  // ── 직원 순서
  const order = (p) => p.$$eval("[data-staff]", (L) => L.map((x) => x.dataset.staff).join());
  await tab(A, "home"); await tab(A, "staff"); ok(await order(A) === "adminA,trA,trA2", "처음은 이름순"); await A.click("#st-ord"); await A.click('[aria-label="trA2 위로"]'); await both(A, "직원 순서 바꾸기");
  const g = await (await A.$('[data-order="trA2"] .ordgrip')).boundingBox(), top = await (await A.$('[data-order="adminA"]')).boundingBox();
  await A.mouse.move(g.x + 10, g.y + 10); await A.mouse.down(); await A.mouse.move(g.x + 10, g.y - 10, { steps: 3 }); await A.mouse.move(g.x + 10, top.y + 4, { steps: 5 }); await A.mouse.up();
  await A.click("#ord-save"); await A.waitForSelector("#st-order", { state: "detached" }); ok(await order(A) === "trA2,adminA,trA", "화살표와 끌기로 바꾼 순서 저장 " + await order(A));
  await tab(A, "member"); await A.click('[data-member="배정없음"] [data-act="edit"]'); await A.waitForSelector("#m-assign-t"); ok((await A.$$eval("#m-assign-t option", (L) => L.map((x) => x.textContent).filter((x) => /^trA/.test(x)).join())) === "trA2,trA", "회원의 강사 배정 칸도 같은 순서");
  // ── 데스크탑 · 파스텔, 마스터, 강사
  const D = await login(browser, "adminA", DESK, "pastel"); await tab(D, "staff"); ok(await order(D) === "trA2,adminA,trA", "다시 로그인해도 같은 순서"); await D.click('[data-staff="trA"] .mrow'); await D.click("#st-part >> text=급여"); await unlock(D); await D.waitForSelector("#pay-sum"); await D.click("#pay-sum >> text=지난달"); await wait(500); await overflow(D, "PC 직원 급여"); await D.screenshot({ path: SHOTS + "/pc-staff.png" });
  await D.click("#pay-hide"); await D.waitForSelector("#pay-key"); await D.screenshot({ path: SHOTS + "/pc-staff-locked.png" }); D.noPin = true; await tab(D, "pay"); await D.waitForSelector("#pay-key"); await overflow(D, "PC 급여 가려짐"); await D.screenshot({ path: SHOTS + "/pc-locked.png" }); D.noPin = false; await tab(D, "pay"); await D.click('#pay-types [data-type="파트타임"]'); await overflow(D, "PC 급여 설정"); await D.screenshot({ path: SHOTS + "/pc-pay.png" }); await D.click(".payform >> text=수업료 설정"); await overflow(D, "PC 수업료 설정"); await D.screenshot({ path: SHOTS + "/pc-fee.png" });
  // ── 강사 계정: 끄면 수업 횟수만, 켜면 세전·세후까지. 이번 달 첫날 0시 수업 하나(늘 지난 수업)
  const now = new Date(), m1 = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01T00:00:00+09:00`;
  await q1("insert into schedules(id,trainer_id,member_id,starts_at,minutes) values ('py_now',$1,'m1',$2,10)", [ID.trA, m1]);
  const T = await login(browser, "trA"); await tab(T, "staff"); await T.waitForSelector(".mypay");
  const my = (k) => T.$eval(".mypay", (e, x) => { const b = e.querySelector(`[data-k=${x}]`); return b && b.textContent; }, k);
  ok(await my("count") === "1회" && !(await my("gross")) && !(await my("net")) && !(await T.textContent(".main")).includes("급여") && !(await T.$("#staff-tab, #pay-types")), "꺼짐: 강사는 수업 횟수만"); await both(T, "강사 수업 횟수");
  await tab(A, "home"); await tab(A, "pay"); await A.click('[data-show="trA"] .switch'); await A.waitForSelector('[data-show="trA"] .switch:checked:not(:disabled)'); await both(A, "강사에게 급여 보이기"); await A.locator("#pay-show").scrollIntoViewIfNeeded(); await A.screenshot({ path: SHOTS + "/보이기.png" });
  await T.reload(); await T.waitForSelector("nav.nav"); await tab(T, "staff"); await T.waitForSelector(".mypay [data-k=hidden]"); ok(!(await my("gross")) && await my("count") === "1회", "켜져 있어도 금액은 가려져 있음"); await both(T, "강사 금액 가려짐"); await T.click("#mypay-show"); await unlock(T); await T.waitForSelector(".mypay [data-k=net]"); ok(await my("count") === "1회" && await my("gross") === "2,030,000원" && await my("net") === "1,963,010원", "켜짐: 수업 횟수, 세전, 세후 " + await my("gross") + " " + await my("net")); await both(T, "강사 급여");
  await A.click("#pay-show-all"); await A.waitForSelector("#pay-show-all:disabled"); await wait(400); await A.click("#pay-show-none"); await A.waitForSelector("#pay-show-none:disabled"); await wait(400); ok((await A.$$("#pay-show .switch:checked")).length === 0, "모두 켜기 · 모두 끄기");
  await T.reload(); await T.waitForSelector("nav.nav"); await tab(T, "staff"); await T.waitForSelector(".mypay"); ok(!(await my("gross")), "끄면 다시 수업 횟수만");
  ok(!errors.length, "화면 오류 없음 " + errors.join(" | "));
  await browser.close(); await pool.end(); console.log(`모두 통과 (${passed})`);
})().catch((e) => { console.error(e.message, errors); process.exit(1); });
