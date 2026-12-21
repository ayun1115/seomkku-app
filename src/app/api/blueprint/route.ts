import { NextResponse, type NextRequest } from "next/server";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { isPending, sanitizeBuilding, type StoredBuilding } from "@/lib/building";
import { pickDemo } from "@/lib/demoBuildings";
import { meshFromSolids } from "@/lib/solids";
import { DEFAULT_MODEL, GEMINI_TIMEOUT_MS, buildRequestBody, isTransientStatus, parseGeminiText } from "@/lib/gemini";

// AI가 좌표를 쓰는 데 시간이 걸린다 (Vercel에서 최대 60초까지 기다린다)
export const maxDuration = 60;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

class AiError extends Error {}

// 기억 하나의 사진으로 3D 건물(분석 + 좌표)을 만든다. AI 호출은 이 서버 코드에서만 한다.
// - GEMINI_API_KEY가 없으면 미리 만든 데모 건물을 쓰고 "데모"로 표시한다. (이건 저장한다)
// - AI가 잠깐 바쁘거나 쓸 수 없는 좌표를 주면 데모를 "임시로만" 보여 주고 저장하지 않는다.
//   그래서 화면에서 "AI로 다시 짓기"를 누르면 다시 시도할 수 있다.
export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as { memoryId?: unknown } | null;
  const memoryId = typeof body?.memoryId === "string" ? body.memoryId : "";
  if (!UUID.test(memoryId)) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  // 보안 규칙(RLS) 덕분에 내 기억만 읽힌다. 남의 id를 넣으면 "없음"이 나온다.
  const { data: memory, error: readError } = await supabase
    .from("memories")
    .select("id, title, note, photo_path, blueprint")
    .eq("id", memoryId)
    .maybeSingle();
  if (readError) return NextResponse.json({ error: "read_failed" }, { status: 500 });
  if (!memory) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const apiKey = process.env.GEMINI_API_KEY;

  // 이미 AI가 만든 건물이면 다시 만들지 않는다 (AI 호출을 아끼기 위해).
  // 데모로 저장된 건물은, 키가 있으면 AI로 다시 지을 수 있다.
  if (!isPending(memory.blueprint)) {
    const stored = memory.blueprint as StoredBuilding;
    if (stored.source === "gemini" || !apiKey) {
      return NextResponse.json({ building: stored, isDemo: stored.source !== "gemini", reused: true, reason: stored.source === "gemini" ? undefined : "no_key" });
    }
  }

  if (!apiKey) {
    const stored: StoredBuilding = { ...pickDemo(memory.id), source: "demo" };
    const { error } = await supabase.from("memories").update({ blueprint: stored, is_demo: true }).eq("id", memory.id);
    if (error) return NextResponse.json({ error: "save_failed" }, { status: 500 });
    return NextResponse.json({ building: stored, isDemo: true, reason: "no_key" });
  }

  try {
    const photo = await supabase.storage.from("photos").download(memory.photo_path);
    if (photo.error || !photo.data) throw new AiError("photo_download");
    const base64 = Buffer.from(await photo.data.arrayBuffer()).toString("base64");

    const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const payload = JSON.stringify(buildRequestBody(base64, "image/jpeg", memory.title, memory.note));

    // 서버가 잠깐 바쁠 때(503·429)는 몇 초 뒤 한 번 더 해 본다
    let res: Response | null = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
        body: payload,
        signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
      });
      if (res.ok || !isTransientStatus(res.status) || attempt === 1) break;
      await sleep(3000);
    }
    if (!res || !res.ok) throw new AiError(`gemini_http_${res?.status ?? 0}`);

    const parsed = parseGeminiText(await res.json());
    if (parsed === null) throw new AiError("gemini_unparsable");
    // AI가 쓴 덩어리(solids)와 판(quads)을 점·면으로 바꾼 뒤, 같은 검사 도구로 확인한다
    const raw = parsed as { name?: unknown; analysis?: unknown; solids?: unknown; quads?: unknown };
    const built = meshFromSolids(raw.solids, raw.quads);
    const clean = sanitizeBuilding({ name: raw.name, analysis: raw.analysis, mesh: { vertices: built.vertices, faces: built.faces } });
    if (!clean.ok) throw new AiError(`gemini_${clean.reason}`);

    // 품질 기록용: 숫자만 남긴다 (사진·키·AI 글 내용은 남기지 않는다)
    console.info("[blueprint] gemini 성공", JSON.stringify({ ...clean.stats, solids: built.solidsUsed, skippedSolids: built.solidsSkipped, quads: built.quadsUsed }));

    const stored: StoredBuilding = { ...clean.building, source: "gemini" };
    const { error } = await supabase.from("memories").update({ blueprint: stored, is_demo: false }).eq("id", memory.id);
    if (error) return NextResponse.json({ error: "save_failed" }, { status: 500 });
    return NextResponse.json({ building: stored, isDemo: false, stats: clean.stats });
  } catch (err) {
    // 키나 사진 내용은 기록하지 않고, 실패 종류만 남긴다
    const reason = err instanceof AiError ? err.message : "gemini_failed";
    console.warn("[blueprint] AI 대신 임시 데모 건물을 보여 줍니다(저장 안 함):", reason);
    return NextResponse.json({ building: { ...pickDemo(memory.id), source: "demo" }, isDemo: true, reason, retryable: true });
  }
}
