# TEMPT PT

센터 관리자·강사·회원이 함께 쓰는 운동·수업 관리 앱. 주소: https://tempt-fit.github.io/

저장소: `tempt-fit/tempt-fit.github.io` (2026-12-26에 `narcissus2m-ui/tempt-pt`에서 옮김). `main`의 `index.html`이 그대로 공개되므로 `main`에 합치면 바로 반영됩니다.

## 계정
| 계정 | 볼 수 있는 회원 | 구독 |
|---|---|---|
| 마스터 | 모든 센터 | 필요 없음 |
| 센터 관리자 | 자기 센터 회원 전부 | 필요 없음 |
| 센터 강사 | 배정받은 회원 | 필요 없음 |
| 개인 강사 (센터 코드 없이 가입) | 초대 코드로 연결한 회원 | 필요 (결제가 꺼져 있는 동안은 센터 강사 코드로만 열림) |
| 회원 | 본인 | 무료 |

권한은 화면과 서버(`supabase/schema.sql`의 행 단위 규칙) 양쪽에서 막습니다.

### 탭별 세부 권한
위 범위 안에서 할 수 있는 일을 권한 관리 탭에서 더 끌 수 있습니다. 마스터는 관리자·강사·회원, 센터 관리자는 자기 센터의 강사·회원을 정합니다. 처음에는 모두 켜져 있습니다.
- 저장: `center_perms`. 사람별(`user_id`) → 만든 직책별(`title_id`, 강사만) → 강사·관리자 기본값(둘 다 비어 있음) 순서로 먼저 정해진 값을 따릅니다. 만든 직책은 `center_titles`(강사만, 관리자는 센터 주인이라 직책 없음), 그 사람의 직책은 `center_staff.title_id`. 급여 보이기만 `staff_info.show_pay`에 있습니다.
- 항목을 더할 때: `schema.sql`의 `perm_keys`와 `app.jsx`의 `PERM_TABS`에 같은 이름으로 넣고, 서버 규칙(17번 구역 또는 해당 함수)과 화면의 `may()`를 같이 고칩니다. 두 목록이 같은지는 `e2e-perm.js`가 봅니다.
- 분석·소진률과 회원의 '담당 강사 프로필 보기'는 다른 화면에도 쓰는 자료라 메뉴와 화면만 숨기고, 나머지는 서버에서도 막습니다.

### 급여 가리기
급여 금액과 설정은 계정마다 정한 급여 비밀번호(`pay_locks`, 암호화)를 넣은 로그인(`pay_opens`)에만 서버가 보냅니다(`pay_open()`). 화면에서는 급여가 나오는 곳을 모두 `PayGate`로 감쌉니다.

## 폴더
- `app/app.jsx`, `app/head.html`: 앱 소스. `npm ci && npm run build` → `index.html`
- `supabase/schema.sql`: 서버 전체 (여러 번 실행해도 됨). `supabase/functions`: 결제·푸시·구글 캘린더 등 (켜지 않아도 앱은 동작)
- `manual-src/`: 안내서·용어집·약관 원본 → `guide/`, `legal/`

## Crack GYM과 함께 쓰는 공유 음식
'뉴트리션 아카이브' 탭과 영양 탭에서 쓰는 음식 성분표(이름·출처·기준 양·영양값)만 두 앱이 함께 씁니다. 회원·강사·관리자 누구나 등록하고 검색하며, 회원은 골라서 자기 식단에 그대로 적습니다. 식단 기록은 본인과 담당 강사·센터만 봅니다. 목록은 Crack GYM 서버(`shared_foods`)에만 있고, 앱 → `supabase/functions/food-share`(로그인했는지 확인, 계정 번호를 익명 번호로 바꿈) → Crack GYM의 `food-link` 순서로 오갑니다. 다른 정보는 오가지 않습니다.
- 켜기: Crack GYM 서버에 `schema.sql` 재실행과 `food-link` 배포 → 이 서버에 `food-share` 배포(Verify JWT 끔) → 두 서버의 Edge Functions Secrets에 같은 `FOOD_LINK_KEY`(긴 무작위 글자). 이 서버의 `schema.sql`은 바뀌지 않습니다.
- 끄기: 어느 한쪽의 `FOOD_LINK_KEY`를 지우면 공유 음식만 안 보이고 두 앱은 그대로 동작합니다.
- 시험: `E2E_DB=<TEMPT DB> CRACK_DB=<Crack GYM DB> CRACK_DIR=../crack-gym TZ=Asia/Seoul node tests/e2e-food.js` (실행마다 새 DB)

## 화면 모드 (다크·파스텔)
색은 `app/head.html`의 변수 두 벌(`:root`, `:root[data-theme=pastel]`)에만 있습니다. 새 화면을 만들 때 색을 직접 쓰지 말고 이 변수를 쓰세요. 고른 모드는 기기와 계정(`user_metadata.theme`)에 저장합니다. 시험: `node tests/e2e-theme.js`

## 화면 크기
창 너비 1024px 이상이면 데스크탑 배치(왼쪽 메뉴, 나란히 보기), 그보다 좁으면 휴대폰 배치. 기준은 `app/head.html`의 "넓은 화면" 구역과 `app.jsx`의 `useWide()` 두 곳이 같아야 합니다. `.pcols`·`.pcol`·`.duo`는 좁은 화면에서 없는 것처럼 동작합니다.

## 2026-11-23 서버를 새 구조로 올리기 (한 번만)
1. Supabase → Database → Backups에서 백업 확인
2. SQL Editor에서 `supabase/upgrade-check.sql` 전체 실행: 끝까지 시험하고 전부 되돌림
3. 오류가 없으면 `supabase/upgrade.sql` 전체 실행: 모든 표를 `backup_20261226`에 복사한 뒤 바꿈. 오류가 나면 아무것도 안 바뀜
4. 곧바로 이 변경을 `main`에 합치기 (예전 화면은 새 서버 규칙과 맞지 않음)

그 뒤의 서버 변경은 `supabase/schema.sql`만 다시 실행합니다.

## 시험
로컬 PostgreSQL(localhost, postgres/pg)과 Playwright가 필요합니다. 실제 서버에는 연결하지 않습니다.
```
PGPASSWORD=pg python3 tests/server.py                # 옛 서버 → 올리기 → 계정별 권한
TZ=Asia/Seoul node tests/e2e-center.js               # 위 DB로 센터·관리자·마스터 화면
TZ=Asia/Seoul node tests/e2e-{fit,billing,store,social,back}.js
```
상단 메뉴·알림(`e2e-top.js`)과 직원 급여·순서(`e2e-pay.js`), 탭별 권한(`e2e-perm.js`)은 예시 수업을 넣으므로 `server.py` 직후 `createdb -T tempt_test tempt_top`(급여는 `tempt_pay`, 권한은 `tempt_perm`)으로 복사한 DB를 씁니다.

휴대폰에서 접히는 카드는 다른 시험에서 `tests/unfold.js`가 바로 펼치고, 접기와 큰 탭은 `e2e-tidy.js`가 봅니다.

`e2e-fit`·`billing`·`store`는 `sb` DB(`tests/test-supabase-shim.sql` + `supabase/schema.sql`)를 씁니다.

회원 실제 정보와 비밀 키(`service_role`, `sb_secret_`)는 이 저장소에 넣지 않습니다.
