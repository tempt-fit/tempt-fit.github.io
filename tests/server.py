#!/usr/bin/env python3
"""서버 규칙 시험: 빈 Postgres에 옛 서버를 만들고 upgrade.sql로 올린 뒤 계정 종류별 권한을 확인합니다.
사용법: PGPASSWORD=pg python3 tests/server.py   (로컬 Postgres 필요, 데이터베이스 tempt_test를 새로 만듦)"""
import json, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB = "tempt_test"
bad = 0

def psql(args, db=DB, stop=True):
    r = subprocess.run(["psql", "-h", "localhost", "-U", "postgres", "-d", db, "-qAt", "-v", "ON_ERROR_STOP=1" if stop else "ON_ERROR_STOP=0", *args], capture_output=True, text=True)
    err = "\n".join(l for l in r.stderr.splitlines() if "ERROR" in l)
    return r.stdout.strip(), err
def sql(q):
    out, err = psql(["-c", q])
    if err: raise SystemExit(f"SQL 오류: {err}\n{q}")
    return out
def run(path, db=DB):
    out, err = psql(["-f", os.path.join(ROOT, path)], db)
    return err
U = {k: f"00000000-0000-0000-0000-00000000000{i}" for i, k in enumerate(["master", "adminA", "trA", "trA2", "trB", "mem", "solo", "indie", "adminB"], 1)}
A, B = "aaaaaaaa-0000-0000-0000-000000000001", "bbbbbbbb-0000-0000-0000-000000000002"
def as_(who, *qs, keep=False):
    """그 계정으로 실행: (결과, 오류). keep이면 저장, 아니면 되돌림"""
    a = ["-c", "begin", "-c", "set local role authenticated", "-c", f"set local request.jwt.claim.sub = '{U[who]}'"]
    for q in qs: a += ["-c", q]
    return psql(a + ["-c", "commit" if keep else "rollback"])
def check(name, got, want):
    global bad
    ok = got == want
    if not ok: bad += 1
    print(("  ok  " if ok else "FAIL  ") + name + ("" if ok else f"\n        받은 값 {got!r}\n        기대 값 {want!r}"))
def ids(who, table, where="true"): return as_(who, f"select coalesce(string_agg(id::text, ',' order by id), '') from public.{table} where {where}")[0]
def ok(name, who, *qs, keep=False):
    out, err = as_(who, *qs, keep=keep); check(name, err, ""); return out
def no(name, who, q, why=None):
    """막혀야 하는 일: 오류가 나거나(why가 있으면 그 오류) 한 줄도 안 바뀜"""
    out, err = as_(who, q)
    check(name, bool(err and (why is None or why in err)) or (not err and out in ("", "0") and "returning" in q.lower()), True)

subprocess.run(["psql", "-h", "localhost", "-U", "postgres", "-d", "postgres", "-q", "-c", f"drop database if exists {DB}", "-c", f"create database {DB}"], check=True, capture_output=True)
print("1. 옛 서버와 예시 데이터")
psql(["-f", os.path.join(ROOT, "tests/test-supabase-shim.sql")], stop=False)
# 센터가 생기기 전에 기본 운동 한 벌이 원본이 되도록, 옛 파일은 두 번 실행(실서버와 같은 순서)
check("옛 스키마", run("supabase/archive/schema-20261123.sql"), "")
sql("insert into auth.users(id, email, raw_user_meta_data) values " + ",".join(f"('{i}', '{k}@x', '{json.dumps({'role': 'member', 'display_name': k})}')" for k, i in U.items() if k != "indie"))
sql(f"""
update profiles set role = 'admin' where id in ('{U['master']}','{U['adminA']}','{U['adminB']}');
update profiles set role = 'trainer' where id in ('{U['trA']}','{U['trA2']}','{U['trB']}');
update profiles set is_master = true where id = '{U['master']}';
insert into centers(id, name, trainer_code) values ('{A}', '센터A', 'CODEAAAAAA'), ('{B}', '센터B', 'CODEBBBBBB');
insert into center_staff(center_id, user_id, role) select (select id from centers where name = 'TEMPT PT'), '{U['master']}', 'admin';
insert into center_staff(center_id, user_id, role) values ('{A}','{U['adminA']}','admin'), ('{A}','{U['trA']}','trainer'), ('{A}','{U['trA2']}','trainer'), ('{B}','{U['trB']}','trainer'), ('{B}','{U['adminB']}','admin');
insert into members(id, user_id, name, data) values ('m1', '{U['mem']}', '회원', '{{"memo":"허리 주의"}}'), ('m2', null, '배정없음', '{{}}'), ('m3', null, 'A2담당', '{{"sex":"","birth":"","goal":"maintain","activityMode":"auto","meals":4}}'), ('solo', '{U['solo']}', '혼자', '{{}}');
insert into center_members(center_id, member_id) values ('{A}','m1'), ('{B}','m1'), ('{A}','m2'), ('{A}','m3');
insert into member_trainers(member_id, trainer_id, center_id) values ('m1','{U['trA']}','{A}'), ('m1','{U['trB']}','{B}'), ('m3','{U['trA2']}','{A}');
""")
pa, pb = A[:8], B[:8]
sql(f"""insert into exercises(id, name, category, muscles, muscles2, equipment, center_id, is_base, created_by)
  select p.x || '_' || t.id, t.name, t.category, t.muscles, t.muscles2, t.equipment, p.c, true, p.u from exercise_templates t, (values ('{pa}', '{A}'::uuid, '{U['adminA']}'::uuid), ('{pb}', '{B}'::uuid, '{U['adminB']}'::uuid)) p(x, c, u);
update exercises set note = '팔꿈치 45도' where id = '{pa}_bench';
update exercises set name = '우리 스쿼트' where id = 'squat';
insert into exercises(id, name, center_id, created_by) values ('exA', 'A센터 운동', '{A}', '{U['trA']}'), ('exM', '회원 운동', null, '{U['mem']}');
insert into sessions(id, member_id, date, center_id, is_public, created_by, created_at, entries) values
 ('s_priv', 'm1', '2026-11-01', '{A}', false, '{U['trA']}', now() - interval '20 days', '[{{"id":"1","kind":"strength","exId":"{pa}_bench","sets":[{{"w":40,"r":10,"rir":2}}]}},{{"id":"2","kind":"strength","exId":"{pa}_row","sets":[{{"w":40,"r":10,"rir":2}}]}},{{"id":"3","kind":"cardio","mode":"걷기","minutes":20,"avgHR":110}}]'),
 ('s_pub',  'm1', '2026-11-02', '{A}', true,  '{U['trA']}', now(), '[{{"id":"1","kind":"strength","exId":"squat","sets":[{{"w":40,"r":10,"rir":2}}]}},{{"id":"2","kind":"strength","exId":"exA","sets":[{{"w":40,"r":10,"rir":2}}]}}]'),
 ('s_own',  'm1', '2026-11-03', null,  true,  '{U['mem']}', now() - interval '20 days', '[{{"id":"1","kind":"strength","exId":"bench","sets":[{{"w":40,"r":10,"rir":2}}]}}]'),
 ('s_ownpriv', 'm1', '2026-11-04', null, false, '{U['mem']}', now(), '[]'),
 ('s_m2', 'm2', '2026-11-05', '{A}', true, '{U['adminA']}', now(), '[]');
insert into measurements(id, member_id, date, weight_kg, center_id, created_by, is_public) values ('b1', 'm1', '2026-11-01', 60, '{A}', '{U['trA']}', false);
update profiles set fav_exercises = '{{{pa}_row,{pa}_bench,row}}' where id = '{U['trA']}';
""")
T = ["profiles", "members", "center_members", "center_staff", "member_trainers", "sessions", "measurements", "centers"]
snap = lambda: {t: sql(f"select count(*) from {t}") for t in T}
stable = lambda: sql("select md5(string_agg(id||member_id||date||is_public||coalesce(center_id::text,'')||coalesce(created_by::text,'')||created_at, '|' order by id)) from sessions")
vis = lambda: {(w, t): ids(w, t) for w in ["master", "adminA", "trA", "trA2", "trB", "mem", "solo", "adminB"] for t in ["members", "sessions", "measurements"]}
before, sb, vb = snap(), stable(), vis()

print("2. 올리기")
check("upgrade-check.sql", run("supabase/upgrade-check.sql"), "")
check("미리 시험은 아무것도 안 바꿈", (snap(), stable(), vis(), sql("select to_regnamespace('backup_20261226') is null and to_regclass('public.packages') is null and to_regclass('public.exercise_templates') is not null")), (before, sb, vb, "t"))
check("upgrade.sql", run("supabase/upgrade.sql"), "")
check("표마다 줄 수 그대로", snap(), before)
check("기록의 날짜·센터·공개 여부·쓴 사람 그대로", stable(), sb)
va = vis()
for k in vb: check(f"보이는 범위 그대로: {k[0]} {k[1]}", va[k], vb[k])
check("두 번 올리면 멈춤", "ERROR" in run("supabase/upgrade.sql"), True)
check("schema.sql 다시 실행", run("supabase/schema.sql"), "")
ex = lambda s: sql(f"select string_agg(coalesce(e->>'exId','-'), ',' order by n) from sessions, jsonb_array_elements(entries) with ordinality x(e, n) where id = '{s}'")
check("안 고친 복사본은 기본 운동으로, 고친 것은 그대로", ex("s_priv"), f"{pa}_bench,row,-")
check("고친 기본 id는 새 id로", ex("s_pub"), "own_squat,exA")
check("원래 기본 운동 id는 그대로", ex("s_own"), "bench")
check("고친 운동 이름·설명 남음", sql(f"select string_agg(name||':'||note, ',' order by id) from exercises where id in ('own_squat', '{pa}_bench')"), "벤치프레스:팔꿈치 45도,우리 스쿼트:")
check("기본 스쿼트는 새로 들어옴", sql("select name||coalesce(created_by::text,'')||coalesce(center_id::text,'') from exercises where id = 'squat'"), "백스쿼트")
check("즐겨찾기 중복 없이", sql(f"select fav_exercises from profiles where id = '{U['trA']}'"), f"{{row,{pa}_bench}}")
check("사라진 운동을 가리키는 기록 없음", sql("select count(*) from sessions s, jsonb_array_elements(entries) e where e->>'exId' is not null and not exists (select 1 from exercises x where x.id = e->>'exId')"), "0")
check("남은 중복 복사본", sql("select count(*) from exercises where center_id is not null"), "3")
check("백업은 앱에서 못 읽음", "permission denied" in as_("adminA", "select count(*) from backup_20261226.members")[1], True)

print("3. 센터 관리자")
check("센터 회원 전부", ids("adminA", "members"), "m1,m2,m3")
check("센터 직원 이름", as_("adminA", "select string_agg(display_name, ',' order by display_name) from profiles where role <> 'member'")[0], "adminA,trA,trA2")
sess = lambda i, m, x="": f"insert into sessions(id, member_id, date{',center_id' if x else ''}) values ('{i}', '{m}', '2026-12-01'{x and ','+repr(x)}) returning center_id::text || is_public"
check("관리자가 쓴 기록은 센터 기록", ok("기록 쓰기", "adminA", sess("n1", "m2")), A + "true")
check("다른 센터로 위조 못 함", ok("기록 쓰기(위조)", "adminA", sess("n1", "m2", B)), A + "true")
ok("20일 지난 센터 기록 고치기", "adminA", "update sessions set note = 'x' where id = 's_priv'")
check("20일 지난 센터 기록 고쳐짐", as_("adminA", "update sessions set note='x' where id='s_priv' returning id")[0], "s_priv")
no("회원이 쓴 기록은 못 고침", "adminA", "update sessions set note='x' where id='s_own' returning id")
check("일정", ok("배정 없이도 센터 회원 수업 일정", "adminA", "insert into schedules(id, member_id, starts_at) values ('c1','m2', now() + interval '1 day') returning id"), "c1")
no("다른 센터 회원 일정", "adminB", "insert into schedules(id, member_id, starts_at) values ('c2','m2', now()) returning id")
ok("배정", "adminA", f"select assign_trainer('m2','{U['trA']}')")
no("다른 센터 강사 배정", "adminA", f"select assign_trainer('m2','{U['trB']}')", "not_allowed")
no("다른 센터 회원 배정", "adminB", f"select assign_trainer('m2','{U['trB']}')", "not_allowed")
inf = "'{\"joined\":\"2026-03-02\",\"work\":\"정규\",\"cats\":[\"gym\"],\"x\":\"버림\"}'"
ok("강사 근무 정보 저장", "adminA", f"select save_staff_info('{A}','{U['trA']}',{inf})", keep=True)
check("관리자: 저장한 근무 정보만, 모르는 칸은 버림", as_("adminA", "select (info->>'work')||(info->'cats'->>0)||(info ? 'x')::text from staff_info")[0], "정규gymfalse")
for k in ("trA", "trA2", "mem", "adminB"): check(f"{k}: 근무 정보 안 보임", as_(k, "select count(*) from staff_info")[0], "0")
no("강사가 근무 정보 쓰기", "trA", f"select save_staff_info('{A}','{U['trA']}','{{}}')", "not_allowed")
no("다른 센터 관리자가 쓰기", "adminB", f"select save_staff_info('{A}','{U['trA']}','{{}}')", "not_allowed")
no("다른 센터 강사 정보를 내 센터에 쓰기", "adminA", f"select save_staff_info('{A}','{U['trB']}','{{}}')", "not_allowed")
no("표에 바로 쓰기", "adminA", "update staff_info set info='{}'", "permission denied")
check("해제하면 근무 정보도 지워짐", ok("해제+정보", "adminA", f"select save_staff('{U['trA']}','','member','','')", "select count(*) from staff_info").strip(), "0")
sql("delete from staff_info")
print("3-1. 급여 설정과 직원 순서")
sql("update auth.users set encrypted_password = crypt('login-' || right(id::text, 1), gen_salt('bf', 4))")
one = lambda who, q, sid="": as_(who, f"set local request.jwt.claims = '{{\"session_id\":\"{sid}\"}}'", q, keep=True)[0]
see = "select (select count(*) from pay_types)"
check("가려짐: 관리자도 급여 설정이 안 옴", one("adminA", see), "0"); check("가려져도 근무 형태 이름은 옴", one("adminA", f"select string_agg(name, ',' order by sort) from pay_type_names('{A}')"), "정규직,파트타임,대강")
check("다른 센터·강사에게는 이름도 안 옴", one("adminB", f"select count(*) from pay_type_names('{A}')") + one("trA", f"select count(*) from pay_type_names('{A}')"), "00")
no("가려진 채 근무 형태 저장", "adminA", f"select save_pay_type('{A}',null,'몰래','{{}}',false)", "pay_locked"); no("가려진 채 직원 급여 계산", "adminA", f"select staff_pay_calc('{A}','{U['trA']}','2026-12')", "pay_locked"); no("가려진 채 직원 급여 저장", "adminA", f"select save_staff_pay('{A}','{U['trA']}','{{}}')", "pay_locked")
no("가려진 채 근무 형태 지우기", "adminA", f"select delete_pay_type('{sql(f"select id from pay_types where center_id='{A}' limit 1")}')", "pay_locked")
check("정하기 전 상태", one("adminA", "select pay_lock()"), '{"set": false, "login": true}'); check("정하기 전에는 못 엶", one("adminA", "select pay_unlock('1234')"), "none")
check("로그인 비밀번호가 틀리면 못 정함", one("adminA", "select pay_lock_set('x','1234')"), "wrong"); check("숫자 4~8자리만", one("adminA", "select pay_lock_set('login-2','12a4')") + one("adminA", "select pay_lock_set('login-2','123')"), "formatformat")
check("정하면 열림", one("adminA", "select pay_lock_set('login-2','1234')", "s1"), "ok"); check("그 로그인에서만 보임", one("adminA", see, "s1") + one("adminA", see, "s2"), "30")
check("비밀번호는 암호화", sql("select hash like '$2a$%' from pay_locks"), "t"); no("비밀번호 표는 못 읽음", "adminA", "select * from pay_locks", "permission denied"); no("열림 표에 바로 쓰기", "adminA", f"insert into pay_opens values ('{U['adminA']}','',now() + interval '1 day')", "permission denied"); no("횟수 함수 바로 부르기", "adminA", "select pay_miss()", "permission denied")
check("맞는 비밀번호로 다른 기기 열기", one("adminA", "select pay_unlock('1234')", "s2") + one("adminA", see, "s2"), "ok3"); one("adminA", "select pay_lock()", "s2"); check("가리면 그 로그인만 닫힘", one("adminA", see, "s1") + one("adminA", see, "s2"), "30")
check("비밀번호를 바꾸면 다른 기기는 가려짐", one("adminA", "select pay_lock_set('login-2','5678')", "s2") + one("adminA", see, "s1") + one("adminA", see, "s2"), "ok03"); sql("update pay_opens set until = now() - interval '1 second'"); check("시간이 지나면 가려짐", one("adminA", see, "s2"), "0")
check("다섯 번 틀리면 막힘", ",".join(one("adminA", "select pay_unlock('0000')") for _ in range(5)), "wrong,wrong,wrong,wrong,blocked"); check("막힌 동안은 맞아도 안 열림", one("adminA", "select pay_unlock('5678')") + one("adminA", "select pay_lock_set('login-2','5678')"), "blockedblocked")
sql("update pay_locks set block_until = now() - interval '1 second'"); check("5분 뒤 다시 열림", one("adminA", "select pay_unlock('5678')"), "ok")
sql(f"update auth.users set encrypted_password = null where id = '{U['trA2']}'"); check("간편 로그인만 쓰는 계정", one("trA2", "select pay_lock()") + one("trA2", "select pay_lock_set('','1234')"), '{"set": false, "login": false}no_login')
sql("delete from pay_locks"); sql("delete from pay_opens"); sql("insert into pay_opens select id, '', now() + interval '1 day' from auth.users")   # 아래 시험은 연 상태로
names = "select string_agg(name, ',' order by sort, created_at) from pay_types"
check("센터마다 기본 근무 형태 셋", as_("adminA", names)[0], "정규직,파트타임,대강")
for k in ("trA", "trA2", "mem", "solo"): check(f"{k}: 급여 설정 안 보임", as_(k, "select (select count(*) from pay_types) + (select count(*) from staff_pay)")[0], "0")
pid = lambda n, c=A: sql(f"select id from pay_types where center_id='{c}' and name='{n}'")
pt = lambda i, n, conf="{}", al="false", c=A: f"select save_pay_type('{c}',{repr(i) if i else 'null'},'{n}','{conf}',{al})"
sp = lambda t, conf, c=A: f"select save_staff_pay('{c}','{U[t]}',{conf})"
work = lambda t, w: f"select save_staff_info('{A}','{U[t]}','{{\"work\":\"{w}\"}}')"
ok("관리자: 근무 형태 고치기", "adminA", pt(pid("대강"), "대강", '{"base":"1500000","x":1,"priv":{"1":30000,"2":-5},"tax":{"on":false,"rate":"abc"},"inc":{"how":"over","unit":"%","val":500},"group":[{"from":4,"to":6,"pay":40000}]}'), keep=True)
check("아는 칸만, 범위 안의 숫자로", sql("select concat_ws('/', cfg->>'base', cfg ? 'x', cfg#>>'{priv,1}', cfg#>>'{priv,2}', cfg#>>'{tax,on}', cfg#>>'{tax,rate}', cfg#>>'{inc,val}', cfg#>>'{group,0,pay}', cfg->>'absent') from pay_types where cfg->>'base' = '1500000'"), "1500000/f/30000/0/false/0.00/100.00/40000/true")
for w in ("trA", "mem", "adminB"):
    no(f"{w}가 근무 형태 고치기", w, pt(pid("대강"), "대강"), "not_allowed"); no(f"{w}가 직원 급여 쓰기", w, sp("trA", "'{}'"), "not_allowed")
    no(f"{w}가 근무 형태 지우기", w, f"select delete_pay_type('{pid('파트타임')}')", "not_allowed"); no(f"{w}가 직원 순서 바꾸기", w, f"select save_staff_order('{A}', '{{}}')", "not_allowed")
no("다른 센터 근무 형태를 내 센터로", "adminA", pt(pid("대강", B), "대강"), "not_allowed")
no("다른 센터 강사 급여", "adminA", sp("trB", "'{}'"), "not_allowed")
no("표에 바로 쓰기(근무 형태)", "adminA", "update pay_types set cfg='{}'", "permission denied")
no("표에 바로 쓰기(직원 급여)", "adminA", "delete from staff_pay", "permission denied")
no("같은 이름 근무 형태", "adminA", pt(None, "대강 "), "pay_types_name_idx")
ok("직원 근무 형태", "adminA", work("trA", "대강"), work("trA2", "파트타임"), sp("trA", "'{\"base\":1}'"), sp("trA2", "'{\"base\":2}'"), keep=True)
check("관리자: 직원 급여 봄", as_("adminA", "select count(*) from staff_pay")[0], "2"); check("마스터: 직원 급여 봄", as_("master", "select count(*) from staff_pay")[0], "2")
for k in ("trA", "trA2", "mem", "adminB"): check(f"{k}: 직원 급여 안 보임", as_(k, "select count(*) from staff_pay")[0], "0")
no("쓰는 근무 형태는 못 지움", "adminA", f"select delete_pay_type('{pid('대강')}')", "pay_type_in_use")
ok("이름 바꾸고 일괄 적용", "adminA", pt(pid("대강"), "대타", al="true"), keep=True)
check("직원 정보 이름도 바뀌고 그 근무 형태만 일괄 적용", sql("select string_agg(info->>'work', ',' order by info->>'work') || (select string_agg(cfg->>'base', ',') from staff_pay) from staff_info"), "대타,파트타임2")
ok("다시 근무 형태를 따르기", "adminA", sp("trA2", "null"), keep=True); check("따로 설정 지워짐", sql("select count(*) from staff_pay"), "0")
sql(f"insert into center_staff(center_id, user_id, role) values ('{A}','{U['trB']}','admin')")
no("다른 관리자 급여는 마스터만", "adminA", sp("trB", "'{}'"), "master_only"); ok("마스터는 됨", "master", sp("trB", "'{}'"))
sql(f"delete from center_staff where center_id='{A}' and user_id='{U['trB']}'")
mp = "select lessons || '/' || show_pay || '/' || coalesce(gross::text, '-') || '/' || coalesce(net::text, '-') from my_pay()"
month = "to_char(now() at time zone 'Asia/Seoul', 'YYYY-MM')"
sql(f"insert into schedules(id, trainer_id, member_id, starts_at, minutes) values ('pay1', '{U['trA']}', 'm1', date_trunc('month', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul', 10)")
ok("급여 설정 1:1 3만 원", "adminA", pt(pid("대타"), "대타", '{"base":100000,"priv":{"1":30000}}'), keep=True)
check("강사: 꺼져 있으면 수업 횟수만", as_("trA", mp)[0], "1/false/-/-")
for w in ("trA", "mem", "adminB"):
    no(f"{w}가 급여 보이기 켜기", w, f"select save_pay_visible('{A}','{U['trA']}',true)", "not_allowed"); no(f"{w}가 직원 급여 계산 보기", w, f"select staff_pay_calc('{A}','{U['trA']}',{month})", "not_allowed")
no("계산 함수 바로 부르기", "trA", f"select pay_calc('{A}','{U['trA']}',{month},false)", "permission denied"); no("설정 함수 바로 부르기", "trA", f"select pay_cfg('{A}','{U['trA']}')", "permission denied")
ok("급여 보이기 켜기", "adminA", f"select save_pay_visible('{A}','{U['trA']}',true)", keep=True)
check("강사: 켜면 세전·세후", as_("trA", mp)[0], "1/true/130000/125710"); check("관리자 계산과 같음", as_("adminA", f"select (r->>'gross') || '/' || (r->>'net') from staff_pay_calc('{A}','{U['trA']}',{month}) r")[0], "130000/125710")
check("켜도 급여 설정 표는 안 보임", as_("trA", "select (select count(*) from pay_types) + (select count(*) from staff_pay) + (select count(*) from staff_info)")[0], "0")
check("강사: 켜져 있어도 가려져 있으면 금액이 안 옴", one("trA", mp, "닫힘"), "1/true/-/-"); check("다른 강사는 그대로 꺼짐", as_("trA2", mp)[0], "0/false/-/-"); check("회원은 아무것도 없음", as_("mem", "select count(*) from my_pay()")[0], "0")
ok("근무 정보를 고쳐도 보이기는 그대로", "adminA", work("trA", "대타"), keep=True); check("보이기 그대로", as_("trA", mp)[0], "1/true/130000/125710")
ok("모두 끄기", "adminA", f"select save_pay_visible('{A}',null,false)", keep=True); check("끄면 다시 횟수만", as_("trA", mp)[0], "1/false/-/-")
sql("update schedules set kind = 'bonus' where id = 'pay1'"); check("보강은 안 셈", as_("trA", mp)[0], "0/false/-/-")
sql("delete from schedules where id = 'pay1'")
ok("직원 순서", "adminA", f"select save_staff_order('{A}', array['{U['trA2']}','{U['adminA']}']::uuid[])", keep=True)
check("순서 저장, 빠진 직원은 끝", sql(f"select string_agg(p.display_name, ',' order by s.sort nulls last) from center_staff s join profiles p on p.id = s.user_id where s.center_id='{A}'"), "trA2,adminA,trA")
for w in ("trA", "mem", "adminB"): no(f"{w}가 근무 형태 순서 바꾸기", w, f"select save_pay_type_order('{A}', '{{}}')", "not_allowed")
check("근무 형태 순서", ok("근무 형태 순서 저장", "adminA", f"select save_pay_type_order('{A}', array['{pid('파트타임')}','{pid('대타')}','{pid('정규직')}']::uuid[])", names).strip(), "파트타임,대타,정규직")
check("다른 센터 근무 형태는 그대로", sql(f"select string_agg(name, ',' order by sort) from pay_types where center_id='{B}'"), "정규직,파트타임,대강")
check("다른 센터 순서는 그대로", sql(f"select count(sort) from center_staff where center_id='{B}'"), "0")
sql(f"update staff_info set info='{{\"work\":\"정규\"}}' where trainer_id='{U['trA']}'"); sql(f"update staff_info set info='{{\"work\":\"프리랜서\"}}' where trainer_id='{U['trA2']}'")
check("schema.sql 다시 실행", run("supabase/schema.sql"), "")
check("예전 근무 형태 옮김", sql(f"select string_agg(info->>'work', ',' order by info->>'work') from staff_info") + "|" + as_("adminA", names)[0], "정규직,프리랜서|정규직,파트타임,대타,프리랜서")
sql("delete from staff_info"); sql(f"delete from pay_types where name='프리랜서'"); sql("update pay_types set name='대강', cfg=pay_clean('{}') where name='대타'"); sql("update center_staff set sort=null")
prof = lambda t, j: f"select save_trainer_profile('{U[t]}','{json.dumps(j, ensure_ascii=False)}')"
ok("강사: 내 프로필 저장", "trA", prof("trA", {"nickname": "코치A", "career": "5년", "listed": True, "photo": U["trA"] + "/a.jpg", "role": "admin"}), keep=True)
ok("관리자: 우리 센터 강사 프로필 수정", "adminA", prof("trA", {"certs": "2급", "listed": False}), keep=True)
check("보낸 칸만 바뀌고 찾기 공개는 본인만", sql(f"select concat_ws('/', tprofile->>'nickname', tprofile->>'career', tprofile->>'certs', tprofile->>'listed', tprofile ? 'role', role) from profiles where id='{U['trA']}'"), "코치A/5년/2급/true/f/trainer")
for a, t in (("mem", "trA"), ("trA2", "trA"), ("adminB", "trA"), ("trA", "adminA"), ("mem", "mem")): no(f"{a}가 {t} 프로필 고치기", a, prof(t, {"career": "x"}), "not_allowed")
no("남의 폴더 사진 지정", "trA", prof("trA", {"photo": U["trA2"] + "/a.jpg"}), "bad_photo")
ok("마스터: 관리자 프로필 수정", "master", prof("adminA", {"career": "x"}))
up = lambda t: f"insert into storage.objects(bucket_id, name) values ('trainer-photo','{U[t]}/a.jpg') returning 1"
ok("강사: 내 사진 올리기", "trA", up("trA"), keep=True)
for a in ("mem", "trA2", "adminB"): no(f"{a}: 남의 사진 올리기", a, up("trA"), "row-level")
see = "select count(*) from storage.objects where bucket_id='trainer-photo'"
for a, n in (("mem", "1"), ("adminA", "1"), ("trA2", "1"), ("solo", "0"), ("adminB", "0")): check(f"{a}: 사진 보기 {n}", as_(a, see)[0], n)
check("회원은 사진 못 지움", as_("mem", "with d as (delete from storage.objects where bucket_id='trainer-photo' returning 1) select count(*) from d")[0], "0")
sql(f"delete from storage.objects where bucket_id='trainer-photo'; update profiles set tprofile='{{}}' where id='{U['trA']}'")
no("강사를 관리자로(마스터만)", "adminA", f"select save_staff('{U['trA']}','a','admin','','')", "master_only")
no("직접 역할 바꾸기", "trA", f"update profiles set role='admin', is_master=true, sub_until='2099-01-01' where id='{U['trA']}' and false returning id")
check("직접 역할 바꾸기는 무시됨", as_("trA", f"update profiles set role='admin', is_master=true, sub_until='2099-01-01' where id='{U['trA']}'", f"select role||is_master||coalesce(sub_until::text,'-') from profiles where id='{U['trA']}'")[0], "trainerfalse-")
no("센터 직원 표 직접 쓰기", "trA", f"update center_staff set role='admin' where user_id='{U['trA']}'", "permission denied")
no("강사 코드 직접 보기", "adminA", "select trainer_code from centers", "permission denied")
check("강사 코드는 자기 센터 것만", as_("adminA", "select string_agg(trainer_code, ',') from my_center_codes()")[0], "CODEAAAAAA")
check("강사는 강사 코드를 못 봄", as_("trA", "select count(*) from my_center_codes()")[0], "0")
check("관리자가 등록한 회원은 센터 회원, 배정은 비어 있음", ok("등록", "adminA", f"insert into members(id, trainer_id, name) values ('n9','{U['adminA']}','새')",
  "select (select count(*) from center_members where member_id='n9')||'/'||(select count(*) from member_trainers where member_id='n9')||'/'||(select count(*) from members where id='n9')"), "1/0/1")
check("강사 해제: 담당 풀리고 회원은 센터에 남음", ok("해제", "adminA", f"select save_staff('{U['trA2']}','','member','','')", f"select (select count(*) from member_trainers where trainer_id='{U['trA2']}')||'/'||(select count(*) from members where id='m3')"), "\n0/1".strip("\n"))
no("하나뿐인 관리자는 계정 삭제 전 넘겨야 함", "adminA", "select delete_my_account()", "last_admin")

prod = lambda i, c: f"insert into products(id, center_id, name, total, price) values ('{i}','{c}','PT',10,500000)"
ok("관리자: 상품 만들기", "adminA", prod("pa", A), keep=True); ok("마스터: 다른 센터 상품", "master", prod("pb", B), keep=True)
no("다른 센터 상품 만들기", "adminA", prod("px", B), "row-level security"); no("강사는 상품을 못 만듦", "trA", prod("px", A), "row-level security")
no("강사는 상품을 못 고침", "trA", "update products set price=1 where id='pa' returning id"); no("다른 센터 상품 지우기", "adminA", "delete from products where id='pb' returning id")
check("상품은 자기 센터 것만 봄", [ids(w, "products") for w in ("adminA", "trA", "trB", "master", "mem")], ["pa", "pa", "pb", "pa,pb", ""])
pkg = lambda p, m="m1": f"insert into packages(id, member_id, total, expires_on, product_id, product_name) values ('pp','{m}',10,'2027-12-31','{p}','가짜')"
check("상품으로 개설: 이름은 서버가 적음", ok("개설", "trA", pkg("pa"), "select product_id||product_name from packages where id='pp'"), "paPT")
no("다른 센터 상품으로 개설", "trA", pkg("pb"), "bad_product")
no("회원이 다니지 않는 센터 상품", "master", pkg("pb", "m2"), "bad_product")
check("상품을 지워도 수업은 남음", ok("삭제", "adminA", pkg("pa"), "delete from products where id='pa'", "select coalesce(product_id,'없음')||product_name||total from packages where id='pp'"), "없음PT10")
# 종목 카테고리 · 수업 기한 · 가격
cat = lambda i, c, n: f"insert into product_categories(id, center_id, name) values ('{i}','{c}','{n}')"
no("강사는 종목을 못 만듦", "trA", cat("kx", A, "헬스")); no("다른 센터 종목 만들기", "adminA", cat("kx", B, "헬스"))
sql(cat("ka", A, "헬스")); sql(cat("kb", B, "헬스"))
check("종목은 자기 센터 것만 봄", [ids(w, "product_categories", "kind = 'pass'") for w in ("adminA", "trA", "trB", "mem")], ["ka", "ka", "kb", ""]); check("대여 종류는 처음부터 세 가지, 자기 센터 것만", [as_(w, "select count(*) from product_categories where kind='rental'")[0] for w in ("adminA", "trB", "mem")], ["3", "3", "0"])
no("같은 이름 종목은 한 번만", "adminA", cat("kc", A, " 헬스 "), "product_categories_name_idx")
no("다른 센터 종목으로 상품", "adminA", f"insert into products(id, center_id, name, total, category_id) values ('pc','{A}','PT',20,'kb')", "bad_category")
check("기한 100일·20회 → 1회당 5일, 기한을 비우면 수업 수 × 7일", ok("기한", "adminA", f"insert into products(id, center_id, name, total, valid_days, category_id) values ('pc','{A}','PT',20,100,'ka')", f"insert into products(id, center_id, name, total) values ('pd','{A}','PT2',10)", "select string_agg(valid_days||'/'||per_days, ' ' order by id) from products where id in ('pc','pd')"), "100/5 70/7")
check("종목을 지워도 상품은 남음", ok("종목 삭제", "adminA", f"insert into products(id, center_id, name, total, category_id) values ('pc','{A}','PT',20,'ka')", "delete from product_categories where id='ka'", "select name||coalesce(category_id,'없음') from products where id='pc'"), "PT없음")
# 관리자가 담당 강사 이름으로 판매 · 시작일/종료일 수정
sale = lambda t, m="m1": f"insert into packages(id, member_id, trainer_id, total, starts_on, expires_on, price) values ('ps','{m}','{U[t]}',10,'2027-01-01','2027-03-01',500000)"
own = "select trainer_id from packages where id='ps'"
check("관리자가 우리 강사 이름으로 판매", ok("판매", "adminA", sale("trA"), own), U["trA"])
check("다른 센터 강사 이름으로는 안 됨 (본인으로)", ok("판매", "adminA", sale("trB"), own), U["adminA"])
check("강사는 남의 이름으로 못 팖 (본인으로)", ok("판매", "trA", sale("trA2"), own), U["trA"])
sql(sale("trA"))
check("관리자가 시작일·종료일 수정", ok("수정", "adminA", "update packages set starts_on='2027-01-05', expires_on='2027-04-01' where id='ps'", "select starts_on||' '||expires_on||' '||trainer_id from packages where id='ps'"), "2027-01-05 2027-04-01 " + U["trA"])
no("다른 센터 관리자는 못 고침", "adminB", "update packages set expires_on='2028-01-01' where id='ps' returning id"); no("다른 강사는 못 고침", "trA2", "update packages set expires_on='2028-01-01' where id='ps' returning id")
no("다른 센터 관리자는 못 지움", "adminB", "delete from packages where id='ps' returning id"); no("회원은 못 고침", "mem", "update packages set price=1 where id='ps' returning id")
shp = lambda i, k, n: f"insert into products(id, center_id, name, total, price, share, share_count) values ('{i}','{A}','듀엣',10,50000,{k},{n})"
check("공유 상품 저장", ok("공유", "adminA", shp("sh", "'lesson'", 2), "select share||share_count from products where id='sh'"), "lesson2")
no("공유 인원 없는 공유 상품", "adminA", shp("sh", "'session'", "null"), "products_share_pair")
no("공유 안 하는데 인원만 있음", "adminA", shp("sh", "''", 2), "products_share_pair")
no("혼자 공유", "adminA", shp("sh", "'lesson'", 1), "share_count")
sql("delete from packages where id='ps'; delete from products; delete from product_categories")

print("4. 강사")
check("다른 센터의 비공개 기록은 날짜만", as_("trB", "select string_agg(id||center_name, ',' order by id) from private_records()")[0], "b1센터A,s_ownpriv,s_priv센터A")
no("3일 지난 기록", "trA", "update sessions set note='x' where id='s_priv' returning id")
check("3일 안 기록", as_("trA", "update sessions set note='x' where id='s_pub' returning id")[0], "s_pub")
no("다른 센터 기록", "trB", "delete from sessions where id='s_pub' returning id")
no("배정 안 된 회원 기록", "trA", sess("n2", "m2"))
check("구독 없이 센터 강사 일정", ok("일정", "trA", "insert into schedules(id, member_id, starts_at) values ('c3','m1', now() + interval '1 day') returning id"), "c3")
check("구독 없이 패키지·과제", ok("패키지", "trA", "insert into packages(id, member_id, total, expires_on) values ('p1','m1',10,'2027-12-31') returning id", "insert into assignments(id, member_id, due_on) values ('a1','m1','2027-01-01') returning id"), "p1\na1")
check("등급 한도 없음", ok("회원 20명 등록", "trA", f"insert into members(id, trainer_id, name) select 'z'||g, '{U['trA']}', 'z' from generate_series(1,20) g", "select count(*) from members where id like 'z%'"), "20")
check("등록한 회원의 센터·담당", ok("등록", "trA", f"insert into members(id, trainer_id, name) values ('n8','{U['trA']}','새')", "select center_id from member_trainers where member_id='n8'"), A)
check("센터 운동 같이 봄", as_("trA2", "select string_agg(id, ',' order by id) from exercises where created_by is not null")[0], f"{pa}_bench,exA")
check("다른 센터는 맡은 회원의 센터 운동까지만", as_("adminB", "select string_agg(id, ',' order by id) from exercises where created_by is not null")[0], f"{pa}_bench,exA,exM")
no("남의 운동 고치기", "trA2", "update exercises set name='x' where id='exA' returning id")
no("기본 운동 고치기", "adminA", "update exercises set name='x' where id='bench' returning id")
check("센터 회원은 해제돼도 안 지워짐", ok("담당 해제", "trA2", f"select unlink_trainer('m3','{U['trA2']}')", "reset role", "select count(*) from members where id='m3'").strip(), "1")

print("5. 회원")
ok("공개 바꾸기", "mem", "select set_record_public('session','s_priv',true)")
no("남이 공개 바꾸기", "trA", "select set_record_public('session','s_priv',true)", "not_allowed")
check("직접 공개 바꾸기·센터 바꾸기는 무시됨", as_("mem", "update sessions set is_public=false, center_id=null, note='q' where id='s_own'", "select is_public||note from sessions where id='s_own'")[0], "trueq")
check("강사 메모는 못 바꿈", as_("mem", "update members set data='{\"memo\":\"x\"}' where id='m1'", "select data->>'memo' from members where id='m1'")[0], "허리 주의")
check("센터 나가기: 그 센터만 끊김", ok("나가기", "mem", f"select leave_center('m1','{A}')", "select (select string_agg(center_id::text, ',') from center_members where member_id='m1')||'/'||(select count(*) from member_trainers where member_id='m1')").strip(), B + "/1")
no("남의 센터 연결 끊기", "solo", f"select leave_center('m1','{A}')", "not_allowed")
code = sql("select invite_code from members where id='m3'")
sql(f"insert into sessions(id, member_id, date, center_id, created_by) values ('s_m3','m3','2026-11-09','{A}','{U['trA2']}'); insert into packages(id, trainer_id, member_id, total, expires_on) values ('pk3','{U['trA2']}','m3',10,'2027-12-31')")
check("혼자 쓰던 회원이 코드로 연결: 기록·패키지·센터가 합쳐짐", ok("연결", "solo", f"select claim_member('{code}')",
  "select (select string_agg(id, ',') from sessions)||'/'||(select member_id from packages)||'/'||(select center_id from center_members)||'/'||(select count(*) from member_trainers)"), f"solo\ns_m3/solo/{A}/1")
check("연결된 회원이 계정을 지우면 센터 기록은 남음", ok("계정 삭제", "mem", "select delete_my_account()", "reset role", "select count(*)||coalesce(max(user_id::text),'') from members where id='m1'").strip(), "1")
no("회원은 회원 등록 못 함", "mem", f"insert into members(id, trainer_id, name) values ('h','{U['mem']}','h') returning id")

print("6. 가입과 개인 강사")
def signup(k, meta): return psql(["-c", f"insert into auth.users(id, email, raw_user_meta_data) values ('{U[k]}', '{k}@x', '{json.dumps(meta)}')"])[1]
check("틀린 강사 코드", "bad_signup_code" in signup("indie", {"role": "trainer", "signup_code": "NOPE"}), True)
check("코드 없는 강사", signup("indie", {"role": "trainer", "display_name": "indie", "center_id": A}), "")
check("가입 정보로 센터를 꾸며낼 수 없음", sql(f"select role||in_center(id) from profiles where id='{U['indie']}'"), "trainerfalse")
reg = f"insert into members(id, trainer_id, name) values ('i1','{U['indie']}','개인') returning id"
no("구독 전 회원 등록", "indie", reg)
no("강사가 직접 구독 늘리기", "indie", f"select set_subscription('{U['indie']}','2099-01-01','pro')", "master_only")
ok("마스터가 구독 지정", "master", f"select set_subscription('{U['indie']}','2099-01-01','basic')", keep=True)
ok("구독 후 회원 등록", "indie", reg, keep=True)
check("개인 회원 연결", sql("select count(*)||coalesce(max(center_id::text),'없음') from member_trainers where member_id='i1'"), "1없음")
check("개인 강사 기록", ok("쓰기", "indie", sess("i_s", "i1").replace("center_id::text || is_public", "coalesce(center_id::text,'없음')"), keep=True), "없음")
check("센터는 개인 회원을 못 봄", ids("adminA", "members", "id='i1'"), "")
ok("센터 코드로 들어가기", "indie", "select join_center('codebbbbbb')")
no("틀린 코드로 들어가기", "indie", "select join_center('zzz')", "invalid_code")
no("회원이 강사 코드 쓰기", "mem", "select join_center('CODEBBBBBB')", "trainer_only")
for k in ("indie",):
    ok("개인 강사 계정 삭제", k, "select delete_my_account()", keep=True)
    check("계정 없는 개인 회원은 함께 지워짐", sql("select count(*) from members where id='i1'"), "0")
check("코드로 가입한 센터 강사", signup("indie", {"role": "trainer", "signup_code": "codeaaaaaa", "display_name": "새강사"}), "")
check("센터에 바로 들어감", sql(f"select (select role from profiles where id='{U['indie']}')||center_id from center_staff where user_id='{U['indie']}'"), "trainer" + A)
sql(f"delete from auth.users where id='{U['indie']}'")
check("관리자 가입", signup("indie", {"role": "admin", "display_name": "새관리자"}), "")
check("코드를 넣기 전에는 회원 권한", sql(f"select role from profiles where id='{U['indie']}'"), "member")
no("관리자 초대 코드는 마스터만", "adminA", "select issue_admin_code('x')", "not_allowed")
inv = ok("초대 코드 발급", "master", "select issue_admin_code('테스트')", keep=True)
no("틀린 초대 코드", "indie", "select activate_admin('NOPE','새 센터')", "invalid_code")
ok("센터 열기", "indie", f"select activate_admin('{inv}','새 센터')", keep=True)
check("관리자가 됨", sql(f"select p.role||s.role from profiles p join center_staff s on s.user_id=p.id where p.id='{U['indie']}'"), "adminadmin")
no("쓴 코드 다시 쓰기", "solo", f"select activate_admin('{inv}','x')")
check("빈 센터 관리자는 계정과 센터를 지울 수 있음", ok("삭제", "indie", "select delete_my_account()", "reset role", "select count(*) from centers where name='새 센터'").strip(), "0")

print("6-1. 일정 알림")
NT = lambda who: sql(f"select coalesce(string_agg(title || '|' || body, ' / ' order by id), '') from notifications where user_id = '{U[who]}'")
def fresh(): sql("delete from notifications")
sql("update members set name='회원' where id='m1'")
KST = "to_char({} at time zone 'Asia/Seoul', 'MM.DD HH24:MI')"
t1, t2 = "date_trunc('hour', now()) + interval '2 days'", "date_trunc('hour', now()) + interval '3 days'"
k1, k2 = sql("select " + KST.format(f"({t1})")), sql("select " + KST.format(f"({t2})"))
who1 = "회원 회원 · " + sql(f"select tname('{U['trA']}')") + " 강사 · "
fresh(); ok("강사가 예약", "trA", f"insert into schedules(id, member_id, starts_at) values ('nt1','m1',{t1})", keep=True)
check("센터 관리자에게 예약 알림", NT("adminA"), f"새 수업 일정|{who1}{k1}")
check("예약한 강사 본인에게는 안 감", NT("trA"), ""); check("다른 센터 직원에게는 안 감", NT("adminB") + NT("trB"), ""); check("회원에게는 예전처럼 한 개", NT("mem").count("새 수업 일정"), 1)
fresh(); ok("시간 변경", "trA", f"update schedules set starts_at={t2} where id='nt1'", keep=True); check("변경 알림: 앞뒤 시각", NT("adminA"), f"일정 변경|{who1}{k1} → {k2}")
fresh(); ok("길이만 변경", "trA", "update schedules set minutes=30 where id='nt1'", keep=True); check("변경 알림: 길이", NT("adminA"), f"일정 변경|{who1}{k2} · 50분 → 30분")
fresh(); ok("메모만 변경", "trA", "update schedules set note='x' where id='nt1'", keep=True); check("메모만 바꾸면 알림 없음", NT("adminA"), "")
fresh(); ok("삭제", "trA", "delete from schedules where id='nt1'", keep=True); check("삭제 알림", NT("adminA"), f"일정 취소|{who1}{k2}")
fresh(); ok("한꺼번에 등록", "trA", f"select bulk_schedule(jsonb_build_array(jsonb_build_object('id','nb1','member_id','m1','starts_at',{t1}), jsonb_build_object('id','nb2','member_id','m1','starts_at',{t2})))", keep=True)
check("한꺼번에 등록: 알림 하나", NT("adminA"), f"새 일정 2개|{who1}한꺼번에 등록")
sql("delete from schedules where id in ('nb1','nb2')"); fresh()
ok("회원이 일정 요청", "mem", f"insert into requests(kind, member_id, trainer_id, want_at) values ('book','m1','{U['trA']}',{t1})", keep=True)
ok("강사가 승인", "trA", "select decide_request((select id from requests where status='pending' and member_id='m1' limit 1), true)", keep=True)
check("승인으로 생긴 예약도 관리자에게", NT("adminA"), f"새 수업 일정|{who1}{k1}")
sql(f"insert into notifications(user_id, kind, title) values ('{U['adminA']}','schedule','a'), ('{U['mem']}','schedule','b')")
ok("남의 알림까지 읽음으로 시도", "adminA", "select read_notes((select array_agg(id) from (select generate_series(1, 100000) id) x))", keep=True)
check("읽음은 내 알림만", sql(f"select count(*) filter (where user_id='{U['adminA']}' and not read) || '/' || count(*) filter (where title='b' and not read) from notifications"), "0/1")
no("직원 알림 함수는 앱에서 못 부름", "adminA", f"select notify_schedule_staff('m1','{U['trA']}','x','y',null)", "permission denied")
sql("delete from schedules where id like 'rq%'"); sql("delete from requests where member_id='m1'"); fresh()

print("6-2. 수업할 강사 고르기 · 누가 해도 같은 수강권에서 차감")
sql(f"""insert into members(id, name) values ('sp','나눔'); insert into center_members(center_id, member_id) values ('{A}','sp'), ('{B}','sp');
insert into member_trainers(member_id, trainer_id, center_id) values ('sp','{U['trA']}','{A}'), ('sp','{U['trA2']}','{A}'), ('sp','{U['trB']}','{B}')""")
pkg = lambda i, t, n, st="current_date": f"insert into packages(id, trainer_id, member_id, total, starts_on, expires_on) values ('{i}','{U[t]}','sp',{n},{st},current_date + 60)"
sch = lambda i, t=None, at=t1: f"insert into schedules(id, member_id, starts_at{', trainer_id' if t else ''}) values ('{i}','sp',{at}{','+repr(U[t]) if t else ''}) returning package_id"
row = lambda i: sql(f"select p.id || '|' || (select k from (values {','.join(f"('{v}'::uuid,'{k}')" for k, v in U.items())}) x(u, k) where u = s.trainer_id) || '|' || coalesce((select k from (values {','.join(f"('{v}'::uuid,'{k}')" for k, v in U.items())}) x(u, k) where u = s.booked_by), '') from schedules s left join packages p on p.id = s.package_id where s.id = '{i}'")
sql(pkg("sk1", "trA", 2)); check("수강권에 센터가 적힘", sql("select center_id from packages where id='sk1'"), A)
fresh(); no("강사는 다른 담당 강사 수업으로 못 잡음", "trA", sch("sc0", "trA2"), "bad_trainer")
fresh(); ok("관리자가 담당 강사 수업으로 잡기", "adminA", sch("sc1", "trA2"), keep=True); check("고른 강사 수업, 같은 수강권에서 차감, 잡은 사람 남음", row("sc1"), "sk1|trA2|adminA")
check("고른 강사에게 알림", NT("trA2").count("새 수업 일정"), 1); check("잡은 본인에게는 안 감", NT("adminA"), "")
no("담당이 아닌 강사 수업으로는 못 잡음", "adminA", sch("sc3", "indie"), "bad_trainer"); no("다른 센터 강사 수업으로는 못 잡음", "adminA", sch("sc3", "trB"), "bad_trainer"); no("담당 아닌 회원은 못 잡음", "trA2", sch("sc3").replace("'sp'", "'m2'"))
ok("다른 센터 강사 수업", "trB", sch("sc4"), keep=True); check("다른 센터 강사 수업은 이 수강권에서 안 빠짐", sql("select package_id is null from schedules where id='sc4'"), "t")
sql(pkg("sk2", "trA2", 5, "current_date + 1"))
check("자기가 판 수강권 먼저", ok("trA2 수업", "trA2", sch("sc5")), "sk2"); check("판 것이 없거나 다 차면 같은 센터 수강권", ok("trA 수업 2개", "trA", sch("sc6"), sch("sc7", None, t2)), "sk1\nsk2")
pick = lambda i, p: f"insert into schedules(id, member_id, starts_at, package_id) values ('{i}','sp',{t1},'{p}') returning package_id"
check("고른 수강권에서 차감", ok("trA가 sk2 고름", "trA", pick("sc5", "sk2")), "sk2"); check("고른 수강권으로 바꾸기", ok("바꾸기", "trA", pick("sc5", "sk1"), "update schedules set package_id='sk2' where id='sc5' returning package_id"), "sk1\nsk2")
sql(f"insert into packages(id, trainer_id, member_id, total, expires_on) values ('skx','{U['trA']}','m1',5,current_date+60)")
no("다른 회원 수강권은 못 고름", "trA", pick("sc5", "skx"), "bad_package"); no("없는 수강권은 못 고름", "trA", pick("sc5", "zz"), "bad_package"); no("다른 센터 강사는 이 수강권을 못 고름", "trB", pick("sc5", "sk1"), "bad_package")
no("잡은 뒤에도 다른 회원 수강권으로 못 바꿈", "adminA", "update schedules set package_id='skx' where id='sc1' returning id", "bad_package"); sql("delete from packages where id='skx'")
check("한꺼번에 등록도 고른 수강권", ok("한꺼번에", "trA", f"select bulk_schedule(jsonb_build_array(jsonb_build_object('id','sc9','member_id','sp','package_id','sk2','starts_at',{t1})))", "select package_id from schedules where id='sc9'"), "1\nsk2")
ok("잡아 준 사람이 시각 바꾸기", "adminA", f"update schedules set starts_at={t2} where id='sc1'", keep=True); check("시각을 옮겨도 강사·수강권 그대로", row("sc1") + sql(f"select starts_at = {t2} from schedules where id='sc1'"), "sk1|trA2|adminAt")
no("다른 강사는 남의 일정을 못 고침", "trA", "update schedules set note='x' where id='sc1' returning id"); no("강사 바꿔치기·잡은 사람 바꿔치기 안 됨", "trB", f"update schedules set booked_by='{U['trB']}' where id='sc1' returning id")
ok("바꿔치기 시도", "trA2", f"update schedules set booked_by='{U['trA']}', trainer_id='{U['trA']}' where id='sc1'", keep=True); check("바꿔치기해도 그대로", row("sc1"), "sk1|trA2|adminA")
ok("한꺼번에 등록도 강사 고르기", "adminA", f"select bulk_schedule(jsonb_build_array(jsonb_build_object('id','sc8','member_id','sp','trainer_id','{U['trA2']}','starts_at',{t1})))", keep=True); check("한꺼번에: 고른 강사 수업", row("sc8"), "sk2|trA2|adminA")
no("한꺼번에: 담당 아닌 강사는 안 됨", "adminA", f"select bulk_schedule(jsonb_build_array(jsonb_build_object('id','sc9','member_id','sp','trainer_id','{U['trB']}','starts_at',{t1})))", "bad_trainer")
check("잡아 준 사람이 지우기", as_("adminA", "delete from schedules where id='sc8' returning id")[0], "sc8")
no("안쪽 함수는 앱에서 못 부름", "trA", f"select can_book_for('sp','{U['trA2']}')", "permission denied")
check("schema.sql을 다시 실행해도 그대로", (run("supabase/schema.sql"), row("sc1"), sql("select center_id from packages where id='sk1'")), ("", "sk1|trA2|adminA", A))
sql("delete from members where id='sp'"); fresh()

print("7. 마스터")
check("모든 회원", ids("master", "members"), "m1,m2,m3,solo")
check("고른 센터로 회원 등록", ok("등록", "master", f"insert into members(id, trainer_id, name, data) values ('q1','{U['master']}','새','{{\"_center\":\"{B}\"}}')", "select center_id from center_members where member_id='q1'"), B)
check("고른 센터로 기록", ok("기록", "master", sess("q2", "m1", B)), B + "true")
ok("강사를 관리자로", "master", f"select save_staff('{U['trB']}','','admin','','')")
for t in ["billing_keys", "billing_secrets", "push_tokens", "payments_archive", "apple_tokens"]: no(f"{t}는 앱에서 못 읽음", "master", f"select * from {t}", "permission denied")
no("링크 정리 함수는 앱에서 못 부름", "adminA", f"select drop_link('m1','{U['trA']}')", "permission denied")

print("8. 탭별 세부 권한")
def setp(r, patch, uid=None, c=A, who="master"):
    return as_(who, f"select save_perms('{c}','{r}',{'null' if uid is None else chr(39)+U[uid]+chr(39)},{'null' if patch is None else chr(39)+json.dumps(patch)+chr(39)})", keep=True)[1]
def off(who): return as_(who, "select coalesce(string_agg(array_to_string(off, ' '), '|' order by center_id), '') from my_perms()")[0]
def lone(): sql("delete from center_perms")
check("처음에는 모두 켜짐", off("trA") + off("adminA") + off("mem"), "|")
check("마스터는 목록에 없음(늘 켜짐)", as_("master", "select count(*) from my_perms()")[0], "0")
sql(f"insert into sessions(id, member_id, date, center_id, created_by, entries) values ('p_s','m1','2026-12-01','{A}','{U['trA']}','[]')")
sql(f"insert into measurements(id, member_id, date, weight_kg, center_id, created_by) values ('p_b','m1','2026-12-01',60,'{A}','{U['trA']}')")
sql(f"insert into schedules(id, member_id, trainer_id, starts_at) values ('p_c','m1','{U['trA']}',{t1})")
sql(f"insert into assignments(id, member_id, trainer_id, title, due_on) values ('p_a','m1','{U['trA']}','과제','2027-01-10')")
sql(f"insert into packages(id, member_id, trainer_id, total, starts_on, expires_on) values ('p_p','m1','{U['trA']}',10,'2026-12-01','2027-03-01')")
sql(f"insert into products(id, center_id, name, total) values ('p_d','{A}','상품',10)")
sql(f"insert into meals(id, member_id, date, name, created_by) values ('p_m','m1','2026-12-01','밥','{U['mem']}')")
sql(f"insert into requests(id, kind, member_id, trainer_id, want_at) values ('00000000-0000-0000-0000-000000009001','book','m1','{U['trA']}',{t2})")
up_s = lambda i: f"insert into sessions(id, member_id, date, center_id, entries, note) values ('{i}','m1','2026-12-01','{A}','[]','x') on conflict (id) do update set note = excluded.note returning id"
up_b = lambda i: f"insert into measurements(id, member_id, date, weight_kg, center_id) values ('{i}','m1','2026-12-01',61,'{A}') on conflict (id) do update set weight_kg = excluded.weight_kg returning id"
T_ = {"cal.add": f"insert into schedules(id, member_id, starts_at) values ('p_c2','m1',{t2}) returning id", "cal.edit": "update schedules set note='x' where id='p_c' returning id", "cal.del": "delete from schedules where id='p_c' returning id",
  "cal.req": "select decide_request('00000000-0000-0000-0000-000000009001', true)", "asg.view": "select id from assignments where id='p_a'", "asg.add": f"insert into assignments(id, member_id, trainer_id, title, due_on) values ('p_a2','m1','{U['trA']}','x','2027-01-10') returning id",
  "asg.edit": "update assignments set title='y' where id='p_a' returning id", "asg.del": "delete from assignments where id='p_a' returning id", "mem.add": f"insert into members(id, trainer_id, name) values ('p_n','{U['trA']}','새')", "mem.edit": "update members set name='바꿈' where id='m1' returning id",
  "body.add": up_b("p_b2"), "body.del": "delete from measurements where id='p_b' returning id", "work.view": "select id from sessions where id='p_s'", "work.add": up_s("p_s2"), "work.edit": up_s("p_s"), "work.del": "delete from sessions where id='p_s' returning id",
  "ex.add": f"insert into exercises(id, name, center_id) values ('p_e','새운동','{A}') returning id", "meal.view": "select id from meals where id='p_m'", "lesson.view": "select id from products where id='p_d'",
  "lesson.sell": f"insert into packages(id, member_id, trainer_id, total, starts_on, expires_on) values ('p_p2','m1','{U['trA']}',10,'2026-12-01','2027-03-01') returning id", "lesson.edit": "update packages set total=11 where id='p_p' returning id", "lesson.del": "delete from packages where id='p_p' returning id",
  "prof.edit": f"select save_trainer_profile('{U['trA']}','{{}}')"}
A_ = {**{k: v for k, v in T_.items() if k not in ("lesson.view", "prof.edit")}, "mem.assign": f"select assign_trainer('m2','{U['trA']}')", "mem.leave": f"select leave_center('m2','{A}')", "mem.del": "delete from members where id='m2' returning id",
  "prod.add": f"insert into products(id, center_id, name, total) values ('p_d2','{A}','새',10) returning id", "prod.edit": "update products set name='z' where id='p_d' returning id", "prod.del": "delete from products where id='p_d' returning id",
  "staff.edit": f"select save_staff_info('{A}','{U['trA']}','{{}}')", "staff.out": f"select save_staff('{U['trA']}','','member','','')", "staff.code": "select count(*) from my_center_codes()",
  "wage.view": f"select id from pay_types where center_id='{A}'", "wage.edit": f"select save_pay_type('{A}', null, '새형태', '{{}}', false)", "perm.edit": f"select save_perms('{A}','trainer',null,'{{\"cal.add\":false}}')"}
A_["mem.add"] = A_["mem.add"].replace(U["trA"], U["adminA"])
blocked = lambda r: bool(r[1]) or r[0] in ("", "0")
for r, who, M in (("trainer", "trA", T_), ("admin", "adminA", A_)):
    sql(f"update requests set trainer_id='{U[who]}' where id='00000000-0000-0000-0000-000000009001'")
    wrong = []
    for k, q in M.items():
        lone(); a = as_(who, q)
        setp(r, {k: False}); b = as_(who, q); leak = [x for x in M if x != k and x.split(".")[0] != k.split(".")[0] and as_(who, M[x])[1] and x not in ("staff.code",)] if k in ("work.view", "wage.view", "asg.view") else []
        if a[1] or not blocked(b) or leak: wrong.append((k, a, b, leak))
    check(f"{dict(trainer="강사", admin="관리자")[r]}: 항목 {len(M)}개가 켜면 되고 끄면 막힘", wrong, [])
lone(); setp("admin", {"staff.view": False, "wage.view": False}); check("직원·급여를 끈 관리자는 직원 정보를 못 읽음", as_("adminA", "select count(*) from staff_info")[0], "0")
lone(); setp("trainer", {"work.view": False}); check("보기를 끄면 추가·수정·삭제도 꺼짐", off("trA"), "work.view work.add work.edit work.del"); check("보기를 끄면 추가도 막힘", blocked(as_("trA", up_s("p_s3"))), True)
check("다른 센터 강사는 그대로", off("trB"), ""); check("회원 본인 기록은 그대로", as_("mem", "select id from sessions where id='p_s'")[0], "p_s")
setp("trainer", {"work.view": True}, "trA"); check("한 사람만 따로 켬", off("trA") + "/" + off("trA2")[:9], "/work.view"); check("따로 켠 사람은 보임", ids("trA", "sessions", "id='p_s'"), "p_s")
setp("trainer", {"work.view": False}, "trA"); check("켠 값도 따로 남음", sql("select perms from center_perms where user_id is not null"), '{"work.view": false}'); setp("trainer", {"work.view": None}, "trA"); check("항목 하나만 되돌리면 줄이 안 남음", sql("select count(*) from center_perms where user_id is not null"), "0")
setp("trainer", {"cal.add": False}, "trA"); setp("trainer", None, "trA"); check("사람 설정 처음으로", off("trA"), "work.view work.add work.edit work.del"); setp("trainer", None); check("역할 설정 처음으로", off("trA") + sql("select count(*) from center_perms"), "0")
setp("member", {"req.send": False}); no("회원: 요청을 끄면 막힘", "mem", f"insert into requests(kind, member_id, trainer_id, want_at) values ('book','m1','{U['trA']}',{t2})")
ok("회원: 취소 요청은 됨", "mem", f"insert into requests(kind, schedule_id, member_id, trainer_id) values ('cancel','p_c','m1','{U['trA']}')")
ok("회원: 다른 센터 강사에게는 됨", "mem", f"insert into requests(kind, member_id, trainer_id, want_at) values ('book','m1','{U['trB']}',{t2})")
lone(); check("관리자도 강사 권한을 바꿈", setp("trainer", {"cal.del": False}, who="adminA"), ""); check("관리자도 강사 한 명·회원 한 명", setp("trainer", {"cal.del": True}, "trA", who="adminA") + setp("member", {"req.send": False}, "mem", who="adminA"), "")
for name, a in {"관리자 권한은 마스터만": ("admin", {"cal.add": False}, None, A, "adminA"), "다른 센터는 못 바꿈": ("trainer", {"cal.add": False}, None, B, "adminA"), "강사는 못 바꿈": ("trainer", {"cal.del": True}, None, A, "trA"), "역할이 다른 사람": ("trainer", {"cal.del": False}, "mem", A, "master"), "다른 센터 사람": ("trainer", {"cal.del": False}, "trB", A, "master")}.items(): check(name, "not_allowed" in setp(*a), True)
check("없는 항목은 거절", "bad_perm" in setp("member", {"work.view": False}), True); check("켜고 끄는 값만", "bad_perm" in setp("trainer", {"cal.add": "x"}), True)
no("앱에서 표를 바로 못 고침", "adminA", f"insert into center_perms(center_id, role) values ('{A}','admin')", "permission denied")
check("강사는 설정 표를 못 읽음", as_("trA", "select count(*) from center_perms")[0], "0"); check("다른 센터 관리자도 못 읽음", as_("adminB", "select count(*) from center_perms")[0], "0")
setp("trainer", {"cal.add": False}, "trA2"); ok("강사 해제", "adminA", f"select save_staff('{U['trA2']}','','member','','')", f"select 1/(case when exists (select 1 from center_perms where user_id='{U['trA2']}') then 0 else 1 end)")
lone(); setp("trainer", {"work.view": False, "cal.add": False, "mem.edit": False}); check("센터 없는 강사는 그대로", off("indie"), "")
lone()
for t in ("sessions", "measurements", "schedules", "assignments", "packages", "products", "meals"): sql(f"delete from {t} where id like 'p\\_%'")
# 직책: 사람 → 직책 → 모든 강사
who = lambda w, q: as_(w, q, keep=True)
tl = who("adminA", f"select save_title('{A}',null,' 팀장 ')")[0]; tl2 = who("adminA", f"select save_title('{A}',null,'수석')")[0]
check("직책 여러 개", sql(f"select string_agg(name, ',' order by sort) from center_titles where center_id='{A}'"), "팀장,수석")
who("adminA", f"select save_title_order('{A}', array['{tl2}','{tl}']::uuid[])"); check("직책 순서", sql("select string_agg(name, ',' order by sort) from center_titles"), "수석,팀장")
no("같은 이름의 직책", "adminA", f"select save_title('{A}',null,'팀장')", "title_taken"); no("강사는 직책을 못 만듦", "trA", f"select save_title('{A}',null,'x')", "not_allowed"); no("강사는 자기 직책을 못 바꿈", "trA", f"select set_staff_title('{A}','{U['trA']}','{tl}')", "not_allowed")
no("다른 센터 관리자", "adminB", f"select save_title('{A}','{tl}','x')", "not_allowed"); no("관리자에게는 직책 없음", "master", f"select set_staff_title('{A}','{U['adminA']}','{tl}')", "not_allowed"); no("다른 센터 직책", "adminB", f"select set_staff_title('{B}','{U['trB']}','{tl}')", "not_allowed")
who("adminA", f"select set_staff_title('{A}','{U['trA']}','{tl}')"); pt = lambda p: who("adminA", f"select save_perms('{A}','trainer',null,{'null' if p is None else chr(39)+json.dumps(p)+chr(39)},'{tl}')")[1]
check("직책 권한 저장", pt({"cal.add": False}), ""); check("그 직책인 강사만 꺼짐", off("trA") + "/" + off("trA2"), "cal.add/"); no("서버에서도 막힘", "trA", T_["cal.add"])
setp("trainer", {"cal.add": False, "cal.del": False}); pt({"cal.add": True}); check("직책이 모든 강사보다 먼저", off("trA") + "/" + off("trA2"), "cal.del/cal.add cal.del")
setp("trainer", {"cal.add": False, "cal.del": True}, "trA"); check("사람이 직책보다 먼저", off("trA"), "cal.add")
setp("trainer", None); pt({"cal.del": False}); check("직책을 바꿔도 따로 켠 사람은 그대로", off("trA"), "cal.add"); setp("trainer", None, "trA"); check("사람 설정을 지우면 직책을 따름", off("trA"), "cal.del")
check("직책 권한은 강사만", "not_allowed" in who("master", f"select save_perms('{A}','member',null,'{{}}','{tl}')")[1], True)
setp("admin", {"perm.edit": False}); no("권한 바꾸기를 끈 관리자는 직책을 못 줌", "adminA", f"select set_staff_title('{A}','{U['trA']}',null)", "not_allowed"); setp("admin", None)
check("강사는 센터 직책을 볼 수 있고 다른 센터는 못 봄", as_("trA", "select count(*) from center_titles")[0] + as_("trB", "select count(*) from center_titles")[0], "20")
ok("관리자가 되면 직책이 빠짐", "master", f"select save_staff('{U['trA']}','','admin','','')", f"select 1/(case when title_id is null then 1 else 0 end) from center_staff where user_id='{U['trA']}'")
who("adminA", f"select delete_title('{A}','{tl}')"); check("직책을 지우면 모든 강사 설정", off("trA") + sql("select count(*) from center_perms") + sql("select count(title_id) from center_staff"), "00")
sql("delete from center_titles")
sql("delete from requests where id='00000000-0000-0000-0000-000000009001'")

# 예전 결제 내역: 회원을 맡은 직원만 보고, 앱에서는 아무도 못 씀. 회원이 연결해 기록을 합치면 같이 옮겨짐
sql("insert into past_payments(id, member_id, paid_at, title, kind, amount, method) values ('y1','m1','2026-01-05 10:00+09','30회','발급',1000000,'카드'),('y2','m1','2026-02-01 10:00+09','30회','환불',-400000,'현금')")
check("예전 결제: 맡은 강사·센터 관리자·마스터만 봄", "/".join(ids(w, "past_payments") for w in ["trA", "adminA", "master", "trA2", "mem", "indie"]), "y1,y2/y1,y2/y1,y2///")
setp("trainer", {"lesson.view": False}); check("예전 결제: 레슨 상품 보기를 끄면 안 보임", ids("trA", "past_payments"), ""); setp("trainer", None)
for w in ["trA", "adminA", "master", "mem"]:
    no("예전 결제: " + w + "도 앱에서 못 씀", w, "insert into past_payments(id, member_id, paid_at) values ('y3','m1',now())", "permission denied"); no("예전 결제: " + w + "도 못 지움", w, "delete from past_payments where id='y1'", "permission denied")
check("예전 결제: 기록을 합칠 때도 옮김", sql("select count(*) from pg_proc where proname='claim_member' and prosrc like '%past_payments set member_id = own%'"), "1")

print("9. 회원이 보는 상품 · 계약서 서명")
SIG = "data:image/png;base64,iVBOR" + "A" * 400
sql("create table keep_p as select * from packages; delete from packages; delete from notifications where kind='contract'")
sql(f"insert into packages(id, member_id, trainer_id, total, starts_on, expires_on, price, note) values ('k0','m1','{U['trA']}',3,'2026-12-01','2027-03-01',null,'스튜디오메이트 Private Lesson 33회 · 전체 33회 중 3회 남음 (12/30 기준)'),('k1','m1','{U['trA']}',10,'2026-12-01','2027-03-01',500000,'깎아 줌')")
check("메모는 따로 옮겨지고 상품 줄에는 없음", sql("select string_agg(note, '') from packages") + "/" + sql("select count(*) from package_notes"), "/2")
nt = lambda w: as_(w, "select count(*) from package_notes")[0]
check("메모: 맡은 강사·관리자·마스터만", "/".join(nt(w) for w in ["trA", "adminA", "master", "mem", "trA2", "indie"]), "2/2/2/0/0/0")
no("메모 표는 앱에서 바로 못 씀", "trA", "update package_notes set note='x'", "permission denied")
sql("alter table packages disable trigger packages_note; update packages set note = '스튜디오메이트 Private Lesson 33회 · 전체 33회 중 3회 남음 (12/30 기준)' where id='k0'; alter table packages enable trigger packages_note")
check("schema.sql 다시 실행", run("supabase/schema.sql"), ""); check("옮긴 수강권은 원래 이름이 상품 이름으로", sql("select product_name || '/' || note from packages where id='k0'"), "Private Lesson 33회/")
ok("상품 이름은 앱에서 못 바꿈", "trA", "update packages set product_name='가짜' where id='k0'", "select 1/(case when product_name='가짜' then 0 else 1 end) from packages where id='k0'")
check("양식이 없으면 계약서 없음", sql("select bool_or(contract_on) from packages"), "f"); no("양식 없이 서명 요청 불가", "trA", "update packages set contract_on=true where id='k1'", "no_contract_form")
biz = lambda w, inf='{"name":"템트","x":"y"}': as_(w, f"select save_contract_biz('{A}', '{inf}')", keep=True)[1]
fid = lambda n="기본": sql(f"select id from contract_forms where name='{n}'")
def form(w, body="제1조 환급", act="true", c=A, n="기본", kind="count", r="{}", new=False):
    f = "" if new else fid(n)
    return as_(w, f"""select save_contract_form('{c}', {f"'{f}'" if f else "null"}, '{n}', '{kind}', '{body}', {act}, '{r}')""", keep=True)[1]
check("사업자 정보가 없으면 계약서를 못 켬", "contract_biz" in form("adminA"), True); check("사업자 정보: 관리자만, 상호는 꼭", ["not_allowed" in biz(w) for w in ("trA", "adminB", "mem")] + ["contract_biz" in biz("adminA", "{}")], [True] * 4)
check("사업자 정보 저장", biz("adminA") + sql("select info->>'name' || (info ? 'x')::text from contract_biz"), "템트false")
check("계약서: 강사·다른 센터 관리자·회원은 못 씀", ["not_allowed" in form(w) for w in ("trA", "adminB", "mem")], [True] * 3); check("빈칸이 남으면 저장 안 됨", "contract_blank" in form("adminA", "수업 [ ]시간 전"), True)
check("계약서 저장", form("adminA") + sql("select count(*) from contract_forms"), "1"); check("계약서·사업자 정보는 센터 직원만 읽음", "".join(as_(w, f"select count(*) from {t}")[0] for t in ("contract_forms", "contract_biz") for w in ("trA", "adminB", "mem")), "100100")
check("같은 이름은 안 됨", "contract_forms_name_idx" in form("adminA", new=True), True); check("다른 센터의 계약서는 못 고침", "no_contract_form" in as_("adminB", f"select save_contract_form('{B}', '{fid()}', 'x', 'count', 'x', false, '{{}}')")[1], True)
for t in ("contract_forms", "contract_biz"): no("표는 앱에서 바로 못 고침: " + t, "adminA", f"delete from {t}", "permission denied")
rl = lambda r, kind="count": form("adminA", r=r, kind=kind); tm = lambda n, first="null": sql(f"select contract_terms(rules, {n}, {first})->'terms' from contract_forms")
check("기준이 없으면 계약서에 안 나옴", sql("select contract_terms(rules, 10, null)::text || contract_terms_days(rules, 90) from contract_forms"), "{}{}"); check("기준: 잘못된 값은 거절", ["contract_rules" in rl(r) for r in ('{"cancelPct":101}', '{"cancelPct":"x"}', '{"hold":[["a",1]]}', '{"hold":[[0,1]]}', '{"hold":[5]}', '{"holdDays":[["90일",1]]}')], [True] * 6)
check("기준: 절반(소수점 버림), 20회 7일, 30회 14일", rl('{"cancelPct":"50","hold":[["30","14"],["20","7"]],"holdDays":[[90,7]],"x":1}') + sql("select rules from contract_forms") + "".join(f"{tm(n)}" for n in (1, 11, 19, 20, 29, 30)), '{"hold": [[20, 7], [30, 14]], "cancelPct": 50}' + "".join('{"hold": %d, "cancel": %d}' % x for x in ((0, 0), (0, 5), (0, 9), (7, 10), (7, 14), (14, 15))))
check("옮긴 수강권은 처음 횟수로 계산", tm(3, 33), '{"of": 33, "hold": 14, "cancel": 16}')
check("기간제 기준: 90일 7일, 180일 14일", rl('{"cancelPct":"50","holdDays":[["180","14"],["90","7"]]}', "period") + sql("select rules::text || (select string_agg(contract_terms_days(rules, d)->'terms'->>'hold', ' ' order by d) from unnest(array[30,90,179,180]) d) from contract_forms"), '{"holdDays": [[90, 7], [180, 14]]}0 7 7 14'); rl("{}")
sales = lambda: int(sql(f"select pay_calc('{A}', '{U['trA']}', to_char(now() at time zone 'Asia/Seoul', 'YYYY-MM'), true)->>'sales'")); s0 = sales()
sql("update packages set first_total=33, sold_on='2026-08-28', price=2310000 where id='k0'"); check("옮긴 수강권은 이번 달 판매 금액에 안 잡힘", (s0, sales()), (500000, 500000))
sql(f"update packages set contract_on=true, form_id='{fid()}'"); check("계약서: 처음 횟수와 실제 판매일", sql("select contract_doc('k0')->'product'->>'firstTotal' || '/' || (contract_doc('k0')->'product'->>'total') || '/' || (contract_doc('k0')->>'soldOn')"), "33/3/2026-08-28")
check("계약서: 앱에서 판 상품은 판매한 날", sql("select (contract_doc('k1')->>'soldOn')::date = (now() at time zone 'Asia/Seoul')::date and contract_doc('k1')->'product'->>'firstTotal' is null"), "t"); sql("update packages set contract_on=false")
as_("trA", "update packages set first_total=1, sold_on=null where id='k0'", "update packages set first_total=9, sold_on='2020-01-01' where id='k1'", "insert into packages(id, member_id, total, starts_on, expires_on, first_total, sold_on) values ('kx','m1',10,'2026-12-01','2027-03-01',9,'2020-01-01')", keep=True)
check("처음 횟수·판매일은 앱에서 못 바꿈", sql("select string_agg(id || coalesce(first_total::text, '-') || coalesce(sold_on::text, '-'), ' ' order by id) from packages where id in ('k0','k1','kx')"), "k0332026-08-28 k1-- kx--"); sql("delete from packages where id='kx'; delete from notifications where kind='contract'")
setp("admin", {"ctr.edit": False, "ctr.del": False}); check("수정·삭제를 끈 관리자: 추가만 됨", ["not_allowed" in x for x in (form("adminA"), biz("adminA"), as_("adminA", f"select set_contract_form_active('{fid()}', false)")[1], as_("adminA", f"select delete_contract_form('{fid()}')")[1], form("adminA", n="새것"))], [True] * 4 + [False]); setp("admin", None)
setp("admin", {"ctr.add": False}); check("추가를 끈 관리자", "not_allowed" in form("adminA", n="또"), True); setp("admin", None); check("안 쓰는 계약서 지우기", as_("adminA", f"select delete_contract_form('{fid('새것')}')", keep=True)[1] + sql("select count(*) from contract_forms"), "1")
sell = lambda i, price, f=True: as_("trA", f"insert into packages(id, member_id, total, starts_on, expires_on, price, form_id) values ('{i}','m1',10,'2026-12-01','2027-03-01',{price},{f"'{fid()}'" if f else "null"})", keep=True)[1]
check("직접 입력: 계약서를 안 고르면 없음", sell("kn", 1, False) + sql("select contract_on from packages where id='kn'"), "f"); sql("delete from packages where id='kn'")
asks = lambda: sql("select count(*) from notifications where kind='contract' and title='계약서 서명'")
check("고른 계약서가 붙고 회원에게 알림", sell("k2", 300000) + sql("select contract_on from packages where id='k2'") + asks(), "t1"); check("가격 미정이면 아직 알리지 않음", sell("k3", "null") + asks(), "1")
as_("trA", "update packages set price=100000 where id='k3'", keep=True); check("가격을 적으면 알림", asks(), "2"); as_("trA", "update packages set price=110000 where id='k3'", keep=True); check("가격을 고쳐도 다시 알리지 않음", asks(), "2")
ask = lambda i, f: as_("trA", f"update packages set contract_on=true, form_id={f} where id='{i}'", keep=True)[1]
check("계약서를 안 고르면 요청 못 함", "no_contract_form" in ask("k1", "null"), True); check("예전 상품도 계약서를 골라 서명 요청", ask("k1", f"'{fid()}'") + asks(), "3")
form("adminA", "기간제", n="기간", kind="period"); form("adminA", "꺼짐", "false", n="꺼짐"); check("이용 방식이 다르거나 꺼진 계약서로는 요청 못 함", ["no_contract_form" in as_("trA", f"update packages set contract_on=true, form_id='{fid(n)}' where id='k0'")[1] for n in ("기간", "꺼짐")], [True] * 2)
as_("trA", f"update packages set form_id='{fid('꺼짐')}' where id='k1'", keep=True); as_("trA", "update packages set form_id=null where id='k1'", keep=True); check("요청한 뒤에는 계약서를 못 바꿈", sql("select form_id from packages where id='k1'"), fid())
hh = lambda i, w="mem": as_(w, f"select get_contract('{i}')->>'hash'"); h1 = hh("k1")[0]
check("계약서 내용: 회원·강사·관리자", [hh("k1", w)[0] == h1 and len(h1) == 32 for w in ("mem", "trA", "adminA", "master")], [True] * 4); check("관계없는 사람은 못 봄", ["not_allowed" in hh("k1", w)[1] for w in ("trB", "trA2", "solo", "adminB")], [True] * 4)
check("계약서에 실제 조건, 직원 메모는 없음", sql("select (d->'product'->>'price') || (d->'member'->>'name') || (d::text like '%깎아%')::text from contract_doc('k1') d"), "500000회원false")
sg = lambda w, i, h, g=SIG: as_(w, f"select sign_contract('{i}','{h}','{g}')", keep=True)[1]
for w in ("trA", "adminA", "master", "solo"): check("서명은 회원 본인만: " + w, "not_allowed" in sg(w, "k1", h1), True)
check("서명 그림이 아니면 거절", ["bad_signature" in sg("mem", "k1", h1, g) for g in ("", "x" * 400, "data:image/svg+xml;base64," + "A" * 400)], [True] * 3)
as_("trA", "update packages set price=510000 where id='k1'", keep=True); check("보는 사이 조건이 바뀌면 거절", "contract_changed" in sg("mem", "k1", h1), True); h1 = hh("k1")[0]
as_("trA", "update packages set price=null where id='k3'", keep=True); check("가격 미정이면 서명 못 함", "contract_no_price" in sg("mem", "k3", hh("k3")[0]), True)
check("서명", sg("mem", "k1", h1), ""); check("판 강사와 센터 관리자에게 알림", sql("select count(distinct user_id) from notifications where title='계약서 서명 완료'"), "2"); check("두 번은 안 됨", "contract_signed" in sg("mem", "k1", h1), True)
as_("adminA", "update packages set price=1, expires_on='2027-05-01' where id='k1'", keep=True); form("adminA", "바뀐 양식"); check("서명한 내용은 그대로", sql("select (doc->'product'->>'price') || (doc->>'body') from contracts"), "510000제1조 환급")
kn = lambda w: as_(w, "select count(*) from contracts")[0]; check("계약서: 회원·판 강사·관리자·마스터만", "".join(kn(w) for w in ("mem", "trA", "adminA", "master", "trA2", "trB", "adminB", "solo")), "11110000")
for w in ("mem", "trA", "adminA", "master"): no("계약서는 앱에서 못 고침: " + w, w, "update contracts set signature='x'", "permission denied"); no("못 지움: " + w, w, "delete from contracts", "permission denied"); no("바로 못 넣음: " + w, w, "insert into contracts(member_id,doc,doc_hash,signature) values ('m1','{}','','')", "permission denied")
setp("trainer", {"lesson.view": False}); check("레슨 상품 보기를 끈 강사는 못 봄", kn("trA") + kn("mem"), "01"); setp("trainer", None)
kid = sql("select id from contracts"); vd = lambda w: as_(w, f"select void_contract('{kid}')", keep=True)[1]
check("다시 서명 받기: 회원·다른 강사·다른 센터는 안 됨", ["not_allowed" in vd(w) for w in ("mem", "trA2", "trB", "adminB")], [True] * 4); n0 = int(asks()); check("다시 서명 받기", vd("adminA") + sql("select voided_at is not null from contracts") + str(int(asks()) - n0), "t1"); check("다시 서명, 예전 것도 남음", sg("mem", "k1", hh("k1")[0]) + sql("select count(*) from contracts"), "2")
check("서명을 기다리는 회원이 있으면 못 지움", "form_used" in as_("adminA", f"select delete_contract_form('{fid()}')")[1], True); check("기다리는 동안 이용 방식을 못 바꿈", "form_kind" in form("adminA", kind="period"), True)
as_("trA", "delete from packages where id='k1'", keep=True); check("상품을 지워도 계약서는 남음", kn("mem"), "2")
check("끄기", as_("adminA", f"select set_contract_form_active('{fid()}', false)", keep=True)[1], ""); check("계약서를 끄면 새 상품에는 안 붙고, 이미 요청한 것은 서명 가능", sell("k4", 1) + sql("select contract_on from packages where id='k4'") + sg("mem", "k2", hh("k2")[0]), "f")
sql("delete from packages where id not in ('k0','k2')"); check("기다리는 것이 없으면 지우고, 서명한 것은 남음", as_("adminA", f"select delete_contract_form('{fid()}')", keep=True)[1] + sql("select contract_on::text || coalesce(form_id::text, '-') from packages where id='k2'") + kn("mem"), "true-3")
check("지운 계약서로 서명한 것을 다시 받으면 새로 골라야 함", as_("adminA", "select void_contract(id) from contracts where package_id='k2'", keep=True)[1] + sql("select contract_on from packages where id='k2'"), "f")
sql("insert into contract_forms(center_id, name, body) values ('%s', '기본', '제1조')" % A); sql(f"update packages set contract_on=true, form_id='{fid()}' where id='k2'")
no("서버 안 함수는 앱에서 못 부름", "mem", "select contract_doc('k2')", "permission denied"); check("기록을 합칠 때 계약서도 옮김", sql("select count(*) from pg_proc where proname='claim_member' and prosrc like '%contracts set member_id = own%'"), "1")
sql("delete from contracts"); sql("delete from packages; insert into packages select * from keep_p; drop table keep_p"); sql("delete from contract_forms; delete from contract_biz"); sql("delete from notifications where kind='contract'")

print("10. 회원권(횟수제·기간제)·대여권")
sql("select seed_rental_cats(id) from centers"); check("대여 종류 세 가지가 센터마다 한 번씩", sql("select count(*) = 3 * (select count(*) from centers) from product_categories where kind='rental'"), "t"); check("예전 상품·보유 상품은 모두 횟수제", sql("select (select count(*) from products where kind<>'count') + (select count(*) from packages where kind<>'count')"), "0")
sql("create table keep_p as select * from packages; create table keep_g as select * from products; delete from packages; delete from products")
rc = sql(f"select id from product_categories where center_id='{A}' and name='락커'")
P = lambda i, kind, extra="", vals="", total="null", days=30: f"insert into products(id, center_id, name, kind, total, valid_days, price{extra}) values ('{i}','{A}','{i}','{kind}',{total},{days},100000{vals})"
ok("대여권 만들기", "adminA", P("gl", "rental", ", category_id, counts_sales", f",'{rc}',false"), P("gw", "rental", ", counts_sales, bookable, share, share_count", ",false,true,'lesson',2", days=60), keep=True)
check("대여권은 수업 예약·공유 없음", sql("select bookable::text || share from products where id='gw'"), "false"); no("회원권에 대여 종류는 못 붙임", "adminA", P("gx", "period", ", category_id", f",'{rc}'"), "bad_category")
no("횟수제는 수업 수가 있어야 함", "adminA", P("gx", "count"), "")
LINK = """'[{"id":"gl","own":false},{"id":"gw","own":true},{"id":"none"},{"id":"gc"}]'"""
ok("횟수제·기간제 만들기", "adminA", P("gc", "count", ", rentals", "," + LINK, 10, 50), P("gp", "period", ", bookable", ",true", 5, 90), P("gq", "period", ", counts_sales", ",false"), keep=True)
check("연결은 대여권만, 기간제는 수업 수 없음", sql("select (select rentals::text from products where id='gc') || '|' || (select (total is null)::text from products where id='gp')"), '[{"id": "gl", "own": false}, {"id": "gw", "own": true}]|true')
no("강사는 상품을 못 만듦", "trA", P("gx", "period"))
S = lambda i, g, total="null", extra="", vals="", d="current_date", e="current_date + 50": f"insert into packages(id, member_id, product_id, total, starts_on, expires_on, price{extra}) values ('{i}','m1','{g}',{total},{d},{e},100000{vals})"
biz("adminA"); form("adminA", "제1조", r='{"cancelPct": 50, "hold": [[10, 7]]}'); form("adminA", "기간제 글", n="기간", kind="period", r='{"holdDays": [[90, 7]]}'); form("adminA", "꺼짐", "false", n="꺼짐")
pick = lambda g, n: as_("adminA", f"update products set form_id='{fid(n)}' where id='{g}' returning form_id", keep=True)
check("상품의 계약서: 이용 방식이 같은 것만", ["bad_form" in pick("gc", "기간")[1], "bad_form" in pick("gp", "기본")[1]], [True] * 2); ok("상품에 계약서 고르기", "adminA", f"update products set form_id='{fid()}' where id='gc'", f"update products set form_id='{fid('기간')}' where id='gp'", f"update products set form_id='{fid()}' where id='gl'", keep=True)
check("대여권은 계약서를 안 받음", sql("select string_agg(id || (form_id is not null), ' ' order by id) from products"), "gctrue glfalse gptrue gqfalse gwfalse"); check("쓰는 계약서는 못 지움", "form_used" in as_("adminA", f"select delete_contract_form('{fid()}')")[1], True)
ok("회원권과 대여권을 함께 판매", "trA", S("xc", "gc", 10), S("xl", "gl", "null", ", bundle_id, bundle_same", ",'xc',true", e="current_date + 1"), S("xw", "gw", "null", ", bundle_id, bundle_same, kind", ",'xc',false,'count'", e="current_date + 60"), keep=True)
check("포함된 대여권: 0원, 매출 제외, 같은 기간, 계약서 없음", sql("select string_agg(concat_ws('/', id, kind, price, counts_sales, contract_on, expires_on - current_date), ' ' order by id) from packages"), "xc/count/100000/t/t/50 xl/rental/0/f/f/50 xw/rental/0/f/f/60")
check("계약서에 포함된 대여권과 횟수 기준", sql("select jsonb_array_length(d->'product'->'rentals') || '/' || (d->'terms'->>'cancel') from contract_doc('xc') d"), "2/5")
ok("회원권 기간 고치기", "trA", "update packages set expires_on = current_date + 80 where id='xc'", keep=True); check("같은 기간 대여권만 따라감", sql("select string_agg((expires_on - current_date)::text, ' ' order by id) from packages"), "80 80 60")
ok("종류·매출 인정·묶음 바꿔치기", "trA", "update packages set kind='count', counts_sales=true, bundle_id=null, price=5 where id='xl'", keep=True); check("바꿔치기해도 그대로", sql("select concat_ws('/', kind, counts_sales, bundle_id, price) from packages where id='xl'"), "rental/f/xc/0")
ok("기간제·대여권 따로 판매", "trA", S("xp", "gp"), S("xq", "gq"), S("xr", "gl"), keep=True); no("다른 회원의 회원권에는 못 묶음", "trA", S("xz", "gl", "null", ", bundle_id", ",'zzz'"), "bad_product")
check("기간제 상품에는 기간제 계약서", sql("select (d->'terms')::text || (d->'product'->>'kind') || coalesce(d->'product'->>'total', '-') || (d->>'body') from contract_doc('xp') d"), '{"hold": 0}period-기간제 글'); check("계약서 없는 상품", sql("select contract_on from packages where id='xq'"), "f")
ok("상품의 계약서 바꾸기", "adminA", f"update products set form_id='{fid('꺼짐')}' where id='gc'", keep=True); check("이미 판 것은 판 때의 계약서", sql("select form_id from packages where id='xc'"), fid()); ok("꺼진 계약서를 고른 상품 판매", "trA", S("xo", "gc", 10), keep=True); check("꺼진 계약서는 안 붙음", sql("select contract_on from packages where id='xo'"), "f"); sql("delete from packages where id='xo'")
sl = lambda: int(sql(f"select pay_calc('{A}', '{U['trA']}', to_char(now() at time zone 'Asia/Seoul', 'YYYY-MM'), true)->>'sales'")); check("매출 인정인 것만 판매 금액 (횟수제 + 기간제)", sl(), 200000)
ok("상품의 매출 인정을 나중에 바꿈", "adminA", "update products set counts_sales = not counts_sales", keep=True); check("이미 판 것은 그대로", sl(), 200000)
no("판매한 상품은 종류를 못 바꿈", "adminA", "update products set kind='period' where id='gc' returning id", "sold_kind")
bk = lambda i, at, p="null": f"insert into schedules(id, member_id, starts_at, package_id) values ('{i}','m1',{at},{p}) returning package_id"
check("수업은 횟수제 먼저", ok("수업", "trA", bk("y1", t1)), "xc"); check("기간제를 골라 잡기", ok("수업", "trA", bk("y1", t1, "'xp'")), "xp"); no("수업 예약을 끈 기간제는 못 고름", "trA", bk("y1", t1, "'xq'"), "bad_package"); no("대여권은 못 고름", "trA", bk("y1", t1, "'xl'"), "bad_package")
ok("회원권 지우기", "trA", "delete from packages where id='xc'", keep=True); check("포함된 대여권도 지워지고 따로 판 것은 남음", sql("select string_agg(id, ' ' order by id) from packages"), "xp xq xr"); check("횟수제가 없으면 기간제에서", ok("수업", "trA", bk("y1", t1)), "xp")
sql("delete from packages where id='xp'"); check("쓸 것이 없으면 안 붙음 (대여권·예약 끈 기간제)", ok("수업", "trA", bk("y1", t1)), ""); check("schema.sql을 다시 실행해도 그대로", run("supabase/schema.sql") + sql("select count(*) from product_categories where kind='rental' and name='락커'"), sql("select count(*) from centers"))
sql("delete from packages; delete from products; insert into products select * from keep_g; insert into packages select * from keep_p; drop table keep_p, keep_g; delete from contract_forms; delete from contract_biz; delete from notifications where kind='contract'")

print("\n모두 통과" if not bad else f"\n실패 {bad}개"); sys.exit(bool(bad))
