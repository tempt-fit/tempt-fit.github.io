// 공유 음식 요청을 Crack GYM 서버의 food-link로 전달. 로그인한 계정(회원·강사·관리자)인지 여기서 확인하고, 계정 번호는 되돌릴 수 없는 익명 번호로 바꿔 보냄.
// 보내는 것은 아래 FIELDS의 음식 값과 익명 번호뿐(검색은 검색어만). 이름·이메일·식단 기록은 보내지 않음.
const FIELDS = { search: ["q"], mine: [], add: ["name", "kind", "source", "unit", "kcal", "carb", "protein", "fat", "sugar", "satfat", "sodium"], remove: ["id"], use: ["id"], report: ["id"], forget: [] };
export async function anonId(uid, secret) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode("food-share:" + uid)))].map((x) => x.toString(16).padStart(2, "0")).join("");
}
export async function handleFoodShare({ body, uid, role, secret, url, fetchFn = fetch, timeout = 4000 }) {
  if (!uid) return [401, { error: "login_required" }];
  if (!role) return [403, { error: "no_profile" }];
  if (!secret) return [503, { error: "not_ready" }];
  const b = body && typeof body === "object" ? body : {};
  if (!Object.hasOwn(FIELDS, b.action)) return [400, { error: "bad_request" }];
  const out = { action: b.action };
  if (b.action !== "search") out.who = await anonId(uid, secret); // 검색은 검색어만 보냄
  for (const k of FIELDS[b.action]) out[k] = b[k];
  try {
    const res = await fetchFn(url, { method: "POST", headers: { "Content-Type": "application/json", "x-food-key": secret }, body: JSON.stringify(out), signal: AbortSignal.timeout(timeout) });
    const data = await res.json();
    if (res.ok) return [200, { data: data.data ?? null }];
    return res.status === 400 ? [400, { error: data.error || "rejected" }] : [502, { error: "link_down" }];
  } catch (e) { return [502, { error: "link_down" }]; } // 저쪽 서버가 멈췄거나 느림: 앱은 공유 음식만 빼고 그대로
}
