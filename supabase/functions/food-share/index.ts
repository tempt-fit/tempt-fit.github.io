// Supabase Edge Function: food-share (Crack GYM과 회원 음식 공유)
// 앱 → 이 함수(회원 확인) → Crack GYM 서버의 food-link. 음식 목록은 Crack GYM 서버 한 곳에만 있음.
// 배포: Supabase 대시보드 › Edge Functions › food-share (core.js와 함께), "Verify JWT" 끔(로그인한 회원인지 아래에서 직접 확인)
// 비밀 값: Edge Functions › Secrets 에 FOOD_LINK_KEY = Crack GYM 서버의 FOOD_LINK_KEY와 같은 값
// 끄기: FOOD_LINK_KEY를 지우면 공유 음식만 안 보이고 앱은 그대로 동작
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { handleFoodShare } from "./core.js";

const LINK_URL = "https://mvwdtdxpyolbszbzosnu.supabase.co/functions/v1/food-link"; // Crack GYM 서버
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data } = token ? await sb.auth.getUser(token) : { data: null };
  const uid = data?.user?.id ?? null;
  const role = uid ? (await sb.from("profiles").select("role").eq("id", uid).maybeSingle()).data?.role ?? null : null;
  const [status, out] = await handleFoodShare({ body: await req.json().catch(() => ({})), uid, role, secret: Deno.env.get("FOOD_LINK_KEY") ?? "", url: LINK_URL });
  return new Response(JSON.stringify(out), { status, headers: { ...CORS, "Content-Type": "application/json" } });
});
