"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BuildingViewer } from "./BuildingViewer";
import { isStoredBuilding, type StoredBuilding } from "@/lib/building";

type State =
  | { kind: "building" }
  | { kind: "done"; building: StoredBuilding; isDemo: boolean; reason?: string }
  | { kind: "error"; message: string };

const SUMMARY: [Exclude<keyof StoredBuilding["analysis"], "parts">, string][] = [
  ["overview", "전체"],
  ["dimensions", "크기·비율"],
  ["layout", "배치(앞뒤 굴곡)"],
  ["roof", "지붕"],
  ["walls", "벽"],
  ["hidden", "추측한 부분"],
];

// "왜 데모가 나왔는지"를 쉬운 말로 알려 준다
function demoNotice(reason?: string): string {
  if (reason === "no_key") return "서버에 AI 키가 없어서 미리 만든 데모 건물을 보여 드려요.";
  if (reason?.startsWith("gemini_http_5") || reason === "gemini_http_429")
    return "AI 서버가 지금 바빠서 임시로 데모 건물을 보여 드려요. 잠시 뒤 'AI로 다시 짓기'를 눌러 보세요.";
  if (reason === "gemini_unparsable" || reason === "gemini_too_few_faces" || reason === "gemini_no_mesh" || reason === "gemini_flat_mesh")
    return "AI가 쓴 모양을 쓸 수 없었어요. 임시로 데모 건물을 보여 드려요. 'AI로 다시 짓기'를 눌러 보세요.";
  return "AI로 건물을 짓지 못해서 임시로 데모 건물을 보여 드려요. 'AI로 다시 짓기'를 눌러 보세요.";
}

// 저장된 기억의 사진으로 건물을 짓고(서버 API), 다 지어지면 3D로 보여 준다.
export function BuildingStage({ memoryId }: { memoryId: string }) {
  const [state, setState] = useState<State>({ kind: "building" });
  const started = useRef(false);

  const build = useCallback(async () => {
    setState({ kind: "building" });
    try {
      const res = await fetch("/api/blueprint", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ memoryId }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || !isStoredBuilding(data.building)) throw new Error(String(data?.error ?? res.status));
      setState({ kind: "done", building: data.building, isDemo: Boolean(data.isDemo), reason: data.reason });
    } catch {
      setState({ kind: "error", message: "건물을 짓지 못했어요. 인터넷을 확인하고 다시 시도해 주세요. (기억은 이미 저장돼 있어요)" });
    }
  }, [memoryId]);

  useEffect(() => {
    if (started.current) return; // 개발 모드에서 두 번 실행돼도 한 번만 호출
    started.current = true;
    void build();
  }, [build]);

  if (state.kind === "building") {
    return (
      <div role="status" aria-busy="true" className="flex flex-col items-center gap-3 py-6 text-center">
        <div className="size-16 animate-bounce rounded-xl bg-sky-200" aria-hidden="true" />
        <p className="font-medium text-sky-900">건물 짓는 중…</p>
        <p className="text-xs text-slate-500">사진을 꼼꼼히 살펴보고 모양을 만들어요. 최대 1분쯤 걸려요.</p>
      </div>
    );
  }

  if (state.kind === "error") {
    return (
      <div className="flex flex-col items-center gap-3 py-4 text-center">
        <p role="alert" className="text-sm text-red-700">
          {state.message}
        </p>
        <button type="button" onClick={() => void build()} className="min-h-11 w-full rounded-xl bg-sky-700 px-4 font-semibold text-white">
          다시 짓기
        </button>
      </div>
    );
  }

  const { building, isDemo, reason } = state;
  const canRetry = isDemo && reason !== "no_key";
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-center gap-2">
        <p className="text-lg font-semibold text-sky-900">{building.name}</p>
        {isDemo && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">데모</span>}
      </div>
      <BuildingViewer mesh={building.mesh} label={building.name} />

      {isDemo ? (
        <>
          <p role="status" className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
            {demoNotice(reason)}
          </p>
          {canRetry && (
            <button type="button" onClick={() => void build()} className="min-h-11 w-full rounded-xl bg-sky-700 px-4 font-semibold text-white">
              AI로 다시 짓기
            </button>
          )}
        </>
      ) : (
        <details className="rounded-xl bg-sky-50 px-3 py-2 text-left text-sm text-slate-700">
          <summary className="min-h-11 cursor-pointer py-2 font-medium">AI가 본 것</summary>
          <dl className="grid gap-1 pb-2">
            {SUMMARY.map(([key, label]) => (
              <div key={key}>
                <dt className="inline font-medium text-sky-900">{label}: </dt>
                <dd className="inline">{building.analysis?.[key] || "—"}</dd>
              </div>
            ))}
          </dl>
          {(building.analysis?.parts?.length ?? 0) > 0 && (
            <>
              <p className="mt-2 font-medium text-sky-900">부분별 분석 ({building.analysis.parts.length}개)</p>
              <ul className="mt-1 grid gap-1 pb-2 text-xs">
                {building.analysis.parts.map((p, i) => (
                  <li key={i} className="rounded-lg bg-white px-2 py-1">
                    <b>{p.part}</b> · {p.face} · {p.position} · 크기 {p.size} · {p.shape} · {p.color}
                  </li>
                ))}
              </ul>
            </>
          )}
        </details>
      )}
    </div>
  );
}
