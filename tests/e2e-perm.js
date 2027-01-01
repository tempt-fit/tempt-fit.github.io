// 탭별 세부 권한 e2e: 권한 관리 화면(마스터·센터 관리자), 끈 항목이 관리자·강사·회원 화면에서 사라지는지, 한 사람만 다르게, 급여 보이기 연동
// 실행: PGPASSWORD=pg python3 tests/server.py 뒤에 createdb -T tempt_test tempt_perm, 그다음
//      E2E_DB=tempt_perm TZ=Asia/Seoul node tests/e2e-perm.js [스크린샷 폴더]   (설정을 바꾸므로 복사한 DB를 씀)
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
process.env.E2E_DB = process.env.E2E_DB || "tempt_perm";
const { users, handle, pool, ANON } = require("./fake");
const ROOT = path.resolve(__dirname, "..");
const SHOTS = process.argv[2] || "/tmp/permshots", FILE = "https://app.test/", KEY = "crackgym.guide.v1";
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
// 급여 화면은 급여 비밀번호로 열어야 보임 (e2e-pay에서 자세히 시험)
const unlock = async (p) => { await p.waitForSelector("#pay-pin, #pay-hide"); if (await p.$("#pay-hide")) return; if (await p.$("#pay-login")) { await p.fill("#pay-login", "secret12"); await p.fill("#pay-pin2", "2580"); } await p.fill("#pay-pin", "2580"); await p.click("#pay-key-ok"); await p.waitForSelector("#pay-hide"); };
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
const tab = async (p, k) => { await p.click(`nav [data-tab=${k}]`); await wait(250); };
const segs = (p, sel) => p.$$eval(sel + " > .seg button", (L) => L.map((b) => b.textContent));
const has = async (p, sel) => !!(await p.$(sel));
async function overflow(p, tag) {
  const bad = await p.evaluate(() => {
    const out = [];
    if (document.documentElement.scrollWidth > window.innerWidth + 1) out.push("page-x " + document.documentElement.scrollWidth);
    document.querySelectorAll(".swrow, .permsec, .permsec h4, #perm-tab button, #perm-tab h3, nav button span").forEach((el) => {
      const r = el.getBoundingClientRect(); if (!r.width) return;
      if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth) out.push((el.id || el.className || el.tagName) + ": " + el.textContent.trim().slice(0, 24));
      if (r.right > window.innerWidth) out.push("밖으로 " + (el.id || el.className) + " " + el.textContent.trim().slice(0, 24));
      const lh = parseFloat(getComputedStyle(el).lineHeight) || 20, cs = getComputedStyle(el);
      if (el.matches(".btn, .seg:not(.tiles) button, nav span") && r.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) > lh * 1.7) out.push("wrap " + el.textContent.trim().slice(0, 24));
    });
    return out;
  });
  ok(!bad.length, `${tag}: 넘침·줄바꿈 없음` + (bad.length ? " → " + bad.slice(0, 6).join(" | ") : ""));
}
const both = async (p, tag) => {
  await overflow(p, "440px " + tag); await p.screenshot({ path: `${SHOTS}/${tag.replace(/[ ·]/g, "-")}.png` });
  await p.setViewportSize({ width: 320, height: 640 }); await wait(150); await overflow(p, "320px " + tag); await p.setViewportSize(PHONE); await wait(100);
};
const A = "aaaaaaaa-0000-0000-0000-000000000001";
const role = async (p, l) => { await p.click(`#perm-role [data-role="${l}"]`); await wait(150); }; // admin | trainer | member
const row = async (p, n) => { if (await has(p, "#perm-back")) await p.click("#perm-back"); await p.click(`#perm-rows [data-row="${n}"]`); await p.waitForSelector("#perm-list"); };
const man = async (p, n) => { await p.click(`#perm-people [data-who="${n}"]`); await wait(100); };
const openAll = async (p) => { for (const x of await p.$$('.permhead[aria-expanded="false"]')) await x.click(); await wait(80); };
const flip = async (p, k) => { const sel = `[data-perm="${k}"] input`; if (!(await p.isVisible(sel))) await openAll(p); await p.waitForSelector(sel + ":not(:disabled)"); const was = await p.isChecked(sel); await p.click(sel); await p.waitForFunction(([s, w]) => { const e = document.querySelector(s); return e && e.checked === !w && !e.disabled; }, [sel, was]); };
const set = (r, patch, who = null) => pool.query("delete from center_perms where center_id=$1 and role=$2 and user_id is not distinct from $3 and title_id is null", [A, r, who]).then(() => patch && pool.query("insert into center_perms(center_id, role, user_id, perms) values ($1,$2,$3,$4)", [A, r, who, JSON.stringify(patch)]));
const off = (...ks) => Object.fromEntries(ks.map((k) => [k, false]));

(async () => {
  await pool.query("delete from center_perms; update center_staff set created_at = now() - interval '1 day'");
  await pool.query("insert into products(id,center_id,name,total) values ('pm_p',$1,'PT 10회',10) on conflict do nothing", [A]);
  await pool.query("insert into packages(id,trainer_id,member_id,total,starts_on,expires_on,product_name) values ('pm_k',$1,'m1',10,'2020-01-01','2099-01-01','PT') on conflict do nothing", [ID.trA]);
  await pool.query("set session_replication_role = replica"); await pool.query("insert into schedules(id,trainer_id,member_id,kind,starts_at) values ('pm_s',$1,'m1','lesson',(date_trunc('day', now() at time zone 'Asia/Seoul') + interval '1 day 12 hours') at time zone 'Asia/Seoul') on conflict do nothing", [ID.trA]); await pool.query("set session_replication_role = origin");
  await q1("update auth.users set encrypted_password = crypt('secret12', gen_salt('bf', 4))"); await q1("delete from pay_opens"); await q1("delete from pay_locks");
  const b = await chromium.launch();

  // 1. 마스터: 항목이 서버와 같고, 끄면 저장됨
  let p = await login(b, "master"); await p.evaluate(([k, a]) => localStorage.setItem(k, a), [KEY + ".act", A]);
  if (!(await p.$eval("#act-chip", (e) => e.textContent)).includes("센터A")) { await p.click("#act-chip"); await p.click('#master-menu [data-center="센터A"]'); await wait(700); }
  await tab(p, "admin"); await p.waitForSelector("#perm-rows"); ok((await p.$$eval("#perm-role button b", (L) => L.map((e) => e.textContent).join())) === "관리자,직원,회원" && !(await has(p, "#perm-list")), "탭 셋, 누르면 목록이 먼저"); await both(p, "직책 목록 처음");
  for (const [l, r, n] of [["관리자", "admin", "모든 관리자"], ["회원", "member", "모든 회원"], ["직원", "trainer", "강사"]]) {
    await role(p, r); await both(p, "목록 " + l); await row(p, n); await both(p, "권한 접힘 " + l); await openAll(p); const ui = (await p.$$eval("#perm-list [data-perm]", (L) => L.map((e) => e.dataset.perm))).sort().join(), sv = (await q1("select perm_keys($1) k", [r]))[0].k.sort().join();
    ok(ui === sv, `${l}: 화면의 항목이 서버와 같음 (${sv.split(",").length}개)`); ok(await p.$$eval("#perm-list input", (L) => L.every((e) => e.checked)), `${l}: 처음에는 모두 켜짐`); await both(p, "권한 " + l);
  }
  await flip(p, "work.view");
  ok(await p.$$eval('[data-perm-tab="회원 관리 › 운동"] input', (L) => L.map((e) => +e.checked + "" + +e.disabled).join()) === "00,01,01,01,10", "보기를 끄면 추가·수정·삭제가 같이 꺼지고 잠김");
  ok(JSON.stringify((await q1("select perms p from center_perms where role='trainer' and user_id is null"))[0].p) === '{"work.view":false}', "끈 항목만 저장됨");
  ok((await p.textContent('[data-perm-tab="회원 관리 › 운동"] .permhead')).includes("기록 보기, 기록 추가"), "접어도 꺼진 항목이 보임"); await man(p, "trA"); ok(!(await p.isChecked('[data-perm="work.view"] input')), "한 사람: 기본값을 따름");
  ok(!(await has(p, "#perm-people .tag")), "따로 설정 전에는 표시 없음"); await flip(p, "work.view"); ok(await has(p, '[data-perm="work.view"] .tag') && (await p.textContent('#perm-people [data-who="trA"]')).includes("따로 설정"), "따로 설정 표시"); await both(p, "권한 한 사람");
  const pay0 = await p.isChecked('[data-perm="pay"] input'); await flip(p, "pay"); ok((await q1("select show_pay s from staff_info where trainer_id=$1 and center_id=$2", [ID.trA, A]))[0].s === !pay0, "급여 보이기를 권한 관리에서 바꿈");
  await tab(p, "staff"); await p.click('#staff-tab > .seg button:has-text("급여 설정")'); await unlock(p); await p.waitForSelector("#pay-show"); ok(await p.isChecked('[data-show="trA"] input') === !pay0, "급여 설정에도 같은 값");
  await p.click('[data-show="trA"] input'); await wait(900); await tab(p, "admin"); await p.waitForSelector("#perm-rows"); ok((await p.textContent('#perm-rows [data-row="강사"]')).includes("따로 설정 1명") && (await p.textContent('#perm-rows [data-row="강사"]')).includes("꺼짐"), "목록에 꺼진 수와 따로 설정한 사람 수"); await row(p, "강사"); await man(p, "trA"); ok(await p.isChecked('[data-perm="pay"] input') === pay0, "급여 설정에서 바꾸면 권한 관리에도 같은 값");
  let t = await login(b, "trA"), t2 = await login(b, "trA2");
  await tab(t, "member"); await tab(t2, "member"); ok((await segs(t, "#sub-member")).includes("운동") && !(await segs(t2, "#sub-member")).includes("운동"), "한 사람만 켠 강사는 운동이 보이고 다른 강사는 안 보임");
  await t.context().close(); await t2.context().close();
  await p.click("#perm-reset button"); await p.click("#perm-reset-ok"); await p.waitForSelector("#perm-reset", { state: "detached" }); ok(!(await q1("select 1 from center_perms where user_id is not null")).length, "따로 설정 모두 지우기");
  await p.context().close();

  // 2. 강사: 끈 메뉴와 버튼이 사라짐
  t = await login(b, "trA"); await tab(t, "schedule"); ok(await has(t, "#cal-add") && (await segs(t, "#sub-schedule")).join() === "캘린더,과제", "강사 켬(기준): 추가 버튼과 과제"); await t.context().close();
  await set("trainer", off("cal.add", "cal.edit", "cal.del", "cal.req", "asg.view", "mem.add", "mem.edit", "body.add", "body.del", "work.view", "ex.add", "meal.view", "stats.view", "lesson.sell", "lesson.edit", "lesson.del", "usage.view", "prof.edit"));
  t = await login(b, "trA"); await t.screenshot({ path: SHOTS + "/강사-홈.png" }); const home = await t.textContent(".main"); ok(!/오늘 목표 섭취|심박 존|최근 운동|재등록 예정|부위별 회복/.test(home), "강사 홈: 끈 탭의 카드가 없음");
  await tab(t, "schedule"); ok(!(await has(t, "#cal-add")) && !(await has(t, "#sub-schedule > .seg")) && !(await has(t, '#cal-tabs [data-k="task"]')) && (await t.textContent("#cal-hint")).includes("꺼 두었어요"), "강사 일정: 추가·과제 없음");
  await t.click('#cal-tabs [data-k="all"]'); await t.click("[aria-label=다음]"); await t.click("[aria-label=이전]"); if (!(await has(t, "[data-sch=pm_s]"))) await t.click("[aria-label=다음]"); await t.click("[data-sch=pm_s]"); await t.waitForSelector("#sch-sheet"); ok(await has(t, "#sch-off") && !(await has(t, "#sch-save")) && !(await has(t, "#sch-del")) && !(await has(t, "#sch-cancel")), "강사 일정 상세: 보기만"); await t.click("#sch-sheet .modal-h button");
  await tab(t, "member"); ok((await segs(t, "#sub-member")).join() === "회원,상품 판매", "강사 회원 관리: 회원과 상품 판매만 " + (await segs(t, "#sub-member")).join()); ok(!(await t.textContent(".mbrowser")).includes("운동 기록 없음") && !(await has(t, '[aria-label="회원 추가"]')), "강사: 회원 추가 없음");
  await t.click('[data-member] [data-act="edit"]'); await t.waitForSelector("#m-name"); ok(await t.isDisabled("#m-name") && !(await has(t, "#b-w")) && !(await has(t, "#pkg-new")) && !(await has(t, "[data-act=pkg-edit]")) && !(await has(t, "#m-bulk")) && !(await has(t, "#m-assign")), "강사 회원 정보: 고치기·인바디·판매 없음"); await both(t, "강사 회원 정보");
  await t.click('#m-back'); await t.click('#sub-member > .seg button:has-text("상품 판매")'); ok(await t.isDisabled("[data-lesson]") && (await t.textContent("#lesson-hint")).includes("꺼 두었어요"), "강사 상품 판매: 판매 못 함");
  await tab(t, "staff"); ok(await has(t, "#tp-off") && await t.isDisabled("#tp-nick") && !(await has(t, "#tp-save")), "강사 프로필: 못 고침"); await t.context().close();
  await set("trainer", off("work.add", "work.del", "ex.add")); t = await login(b, "trA"); await tab(t, "member"); await t.click('#sub-member > .seg button:has-text("운동")'); await wait(200); ok(!(await t.textContent(".main")).includes("기록하기"), "강사 운동: 기록 추가 없음"); await t.context().close(); await set("trainer", null);

  // 3. 센터 관리자: 자기 센터의 강사·회원만. 마스터가 끄면 메뉴가 사라짐
  p = await login(b, "adminA"); await tab(p, "admin"); await p.waitForSelector("#perm-rows"); ok((await p.$$eval("#perm-role button b", (L) => L.map((e) => e.textContent).join())) === "직원,회원" && !(await has(p, "#adm-centers")) && !(await has(p, "#inv-issue")), "센터 관리자: 직원·회원만, 센터 목록과 초대 코드 없음"); await both(p, "센터 관리자");
  await role(p, "member"); await p.click("#perm-add"); await p.waitForSelector("#perm-people button"); await both(p, "회원 추가"); const mn = await p.$eval("#perm-people button[data-who]", (e) => e.dataset.who); await man(p, mn); await flip(p, "coach.view"); ok((await q1("select count(*)::int n from center_perms where role='member' and user_id is not null"))[0].n === 1, "회원 한 명만 따로 설정"); await p.click("#perm-back"); ok((await p.textContent(`#perm-rows [data-row="${mn}"]`)).includes("따로 설정"), "따로 설정한 회원이 목록에 남음"); await both(p, "회원 목록 따로"); await row(p, mn); await p.click("#perm-reset button"); await p.click("#perm-reset-ok"); await p.waitForSelector("#perm-reset", { state: "detached" });
  await row(p, "모든 회원"); await flip(p, "req.send"); await flip(p, "coach.view"); await p.context().close();
  t = await login(b, "mem"); await tab(t, "schedule"); const c1 = await has(t, "#cal-add"); await tab(t, "trainers"); await wait(200); const one = await t.$("#tr-list [data-trainer=trA] button"); if (one) await one.click(); await t.waitForSelector("#tr-profile"); ok(!(await has(t, "#tp-req")) && !(await t.textContent("#tr-profile")).includes("담당 강사"), "회원: 요청 버튼과 강사 프로필 없음"); ok(c1, "회원: 다른 센터 강사에게는 요청할 수 있어 추가 버튼은 남음"); await t.context().close(); await set("member", null);
  await set("admin", off("perm.edit", "lesson.view", "ctr.view", "wage.view", "staff.edit", "staff.out", "staff.code", "mem.assign", "mem.leave", "prod.add", "prod.del"));
  p = await login(b, "adminA"); ok(!(await has(p, "nav [data-tab=admin]")), "관리자: 권한 바꾸기를 끄면 권한 관리가 없음");
  await tab(p, "products"); ok(!(await has(p, "#products-tab > .seg")) && !(await has(p, "#prod-new")) && !(await has(p, "#cat-new")) && (await p.textContent("#products-tab")).includes("PT 10회") && !(await has(p, '[aria-label="상품 삭제"]')), "관리자 상품 관리: 상품 판매을 끄면 상품 생성이 바로 열리고 추가·삭제 없음");
  await tab(p, "staff"); await p.click('[data-staff="trA"] .mrow'); await p.waitForSelector("#st-off"); ok(!(await has(p, "#staff-tab > .seg")) && !(await has(p, "#trainer-code")) && !(await has(p, "#st-save")) && !(await has(p, "#st-assign")) && !(await p.textContent("#st-part")).includes("급여") && await p.isDisabled("#st-name"), "관리자 직원 관리: 보기만"); await p.screenshot({ path: SHOTS + "/관리자-직원.png" });
  await set("admin", off("staff.edit")); await p.reload(); await p.waitForSelector("nav.nav"); await wait(400); await tab(p, "staff"); await p.click('[data-staff="trA"] .mrow'); await p.click("#st-out"); ok(await has(p, "#st-save") && (await p.textContent("#st-save")) === "강사 해제", "정보 수정을 꺼도 센터에서 해제는 됨");
  await set("admin", off("wage.edit")); await p.reload(); await p.waitForSelector("nav.nav"); await wait(400); await tab(p, "staff"); await p.click('#staff-tab > .seg button:has-text("급여 설정")'); await unlock(p); await p.waitForSelector("#pay-types"); ok(!(await has(p, "#pay-save")) && !(await has(p, "#pay-new")) && await p.isDisabled("#pay-base"), "관리자 급여 설정: 보기만"); await p.context().close(); await set("admin", null);

  // 3-1. 직책: 여러 개 만들고, 직책 권한을 정하고, 사람별 설정이 먼저
  p = await login(b, "adminA"); await tab(p, "admin"); await p.waitForSelector("#perm-rows"); ok((await p.textContent("#perm-add")) === "추가+", "직책 옆에 글자로 추가+");
  const add = async (n) => { if (await has(p, "#perm-back")) await p.click("#perm-back"); if (!(await has(p, "#title-new"))) await p.click("#perm-add"); await p.fill("#title-new", n); await p.click("#title-add"); }, rows = () => p.$$eval("#perm-rows [data-row]", (L) => L.map((e) => e.dataset.row).join());
  for (const n of ["팀장", "수석 강사"]) { await add(n); await p.waitForSelector("#title-del"); ok((await p.textContent("#perm-tab .card h3")) === n, "만들면 바로 그 직책의 권한: " + n); }
  await add("팀장"); await p.waitForSelector("#perm-err"); ok((await p.textContent("#perm-err")).includes("이미 있어요"), "같은 이름의 직책은 막음"); await both(p, "직책 추가");
  await add("관리자"); await wait(150); ok((await p.textContent("#perm-err")).includes("이미 있는") && !(await q1("select 1 from center_titles where name='관리자'")).length, "기본 직책과 같은 이름은 막음"); await p.click("#perm-add"); ok(!(await has(p, "#title-new")), "추가 닫기");
  await p.click("#title-ord"); await both(p, "직책 순서"); await p.click('[aria-label="수석 강사 위로"]'); await p.click("#ord-save"); await p.waitForSelector("#perm-rows"); ok((await rows()) === "강사,수석 강사,팀장", "직책 순서 바꾸기");
  await row(p, "팀장"); await p.click("#title-put"); await p.click('#title-staff [data-staff="trA"]'); await p.waitForSelector('#title-staff [data-staff="trA"].on:not(:disabled)'); await both(p, "직원 넣기"); await p.click("#title-put"); ok(await has(p, '#perm-people [data-who="trA"]') && !(await has(p, '#perm-people [data-who="trA2"]')), "그 직책인 사람만 보임"); await flip(p, "stats.view"); ok(await has(p, '[data-perm="stats.view"] .own'), "직책이 정한 항목 표시"); await both(p, "만든 직책"); await p.click("#perm-back"); ok(/trA.*꺼짐 1개|꺼짐 1개.*trA/.test(await p.textContent('#perm-rows [data-row="팀장"]')), "목록에 직원 이름과 꺼진 수"); await both(p, "직책 목록");
  await tab(p, "staff"); ok((await p.textContent('[data-staff="trA"] .mlast')).includes("팀장") && !(await has(p, "[data-staff] .own")), "직원 목록에 직책"); await p.click('[data-staff="trA"] .mrow'); await p.waitForSelector("#st-role"); const rl = () => p.$eval("#st-role", (e) => e.selectedOptions[0].textContent); ok(await rl() === "팀장" && !(await has(p, "#st-title")) && !(await p.textContent(".main")).includes("역할"), "직원 정보에는 직책 칸 하나"); await both(p, "직원 정보 직책");
  await p.selectOption("#st-role", { label: "수석 강사" }); await p.click("#st-save"); await p.waitForSelector("#st-msg"); ok((await q1("select t.name n from center_staff s join center_titles t on t.id=s.title_id where s.user_id=$1", [ID.trA]))[0].n === "수석 강사", "직원 정보에서 직책 바꾸기");
  await p.selectOption("#st-role", "trainer"); await p.click("#st-save"); await p.waitForFunction(() => document.querySelector('[data-staff="trA"] .mlast').textContent.trim() === "강사"); ok(true, "다시 강사로"); await p.selectOption("#st-role", { label: "팀장" }); await p.click("#st-save"); await p.waitForFunction(() => document.querySelector('[data-staff="trA"] .mlast').textContent.includes("팀장") && document.querySelector("#st-msg"));
  await p.click("#st-back"); await p.click('[data-staff="adminA"] .mrow'); await wait(200); ok(!(await has(p, "#st-role")) && (await p.textContent('[data-staff="adminA"] .mlast')).includes("관리자"), "관리자는 직책 칸이 없음"); t = await login(b, "trA"); t2 = await login(b, "trA2"); await tab(t, "member"); await tab(t2, "member"); ok(!(await segs(t, "#sub-member")).includes("분석") && (await segs(t2, "#sub-member")).includes("분석"), "팀장만 분석이 안 보임"); await t.context().close(); await t2.context().close();
  await tab(p, "admin"); await p.waitForSelector("#perm-rows"); await row(p, "강사"); ok(!(await has(p, '#perm-people [data-who="trA"]')) && await has(p, '#perm-people [data-who="trA2"]'), "강사에는 직책을 따로 정하지 않은 사람만"); await row(p, "팀장"); await man(p, "trA"); ok(!(await p.isChecked('[data-perm="stats.view"] input')) && (await p.textContent("#perm-now")).includes("팀장"), "사람별: 직책 설정을 따름"); await flip(p, "stats.view"); await both(p, "사람별 직책");
  t = await login(b, "trA"); await tab(t, "member"); ok((await segs(t, "#sub-member")).includes("분석"), "따로 설정한 사람은 직책보다 자기 설정"); await t.context().close();
  await tab(p, "staff"); await p.waitForSelector('[data-staff="trA"] .own'); ok((await p.textContent('[data-staff="trA"] .own')) === "권한 따로 설정" && !(await has(p, '[data-staff="trA2"] .own')), "직원 목록에 따로 설정 표시"); await both(p, "직원 표시"); if (!(await has(p, "#st-perm-own button"))) await p.click('[data-staff="trA"] .mrow'); await p.click("#st-perm-own button"); await p.waitForSelector('#perm-people [data-who="trA"].on'); ok(true, "직원 정보에서 권한으로 이동");
  await openAll(p); await p.click('[data-perm="stats.view"] button.own'); await p.waitForSelector('[data-perm="stats.view"] .own', { state: "detached" }); ok(!(await p.isChecked('[data-perm="stats.view"] input')), "항목 하나만 되돌리면 다시 직책을 따름");
  await row(p, "팀장"); await p.click("#title-ren"); await p.fill("#title-name", "총괄"); await p.click("#title-save"); await p.waitForFunction(() => document.querySelector("#perm-tab .card h3").textContent === "총괄"); await p.click("#title-del"); await p.click("#title-del-ok"); await p.waitForSelector("#perm-rows"); ok((await rows()) === "강사,수석 강사" && !(await q1("select 1 from center_perms where title_id is not null")).length, "직책 이름 바꾸기와 삭제"); await p.context().close();

  // 4. 넓은 화면, 두 화면 모드
  for (const th of ["dark", "pastel"]) { p = await login(b, "adminA", DESK, th); await tab(p, "admin"); await p.waitForSelector("#perm-list"); await overflow(p, "1440px " + th); await p.screenshot({ path: `${SHOTS}/넓은-${th}.png` }); await p.context().close(); }
  ok(!errors.length, "화면 오류 없음 " + errors.join(" | "));
  await b.close(); await pool.end(); console.log(`\n모두 통과 (${passed})`);
})().catch((e) => { console.error(e.message.split("\n").slice(0, 6).join("\n"), errors); process.exit(1); });
