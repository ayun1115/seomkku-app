"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { NOTE_MAX, TITLE_MAX, photoPath, validateMemory, type MemoryErrors } from "@/lib/memory";
import { resizePhoto } from "@/lib/resizePhoto";
import { useOnline } from "@/lib/useOnline";
import { BuildingStage } from "./BuildingStage";

type Status = "idle" | "saving" | "saved" | "error";

export function RecordForm({ userId }: { userId: string }) {
  const online = useOnline();
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<MemoryErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [saveError, setSaveError] = useState("");
  const [savedId, setSavedId] = useState<string | null>(null);

  // 미리보기 주소는 쓰고 나면 정리한다
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0] ?? null;
    setFile(picked);
    setPreviewUrl(picked ? URL.createObjectURL(picked) : null);
    setErrors((prev) => ({ ...prev, photo: undefined }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (status === "saving") return;
    const found = validateMemory({ title, note }, file);
    setErrors(found);
    if (Object.keys(found).length > 0 || !file) return;

    setStatus("saving");
    setSaveError("");
    const supabase = createClient();
    const id = crypto.randomUUID();
    const path = photoPath(userId, id);
    let uploaded = false;
    try {
      const blob = await resizePhoto(file);
      const up = await supabase.storage.from("photos").upload(path, blob, { contentType: "image/jpeg" });
      if (up.error) throw up.error;
      uploaded = true;

      // 건물 설계도는 다음 단계(AI)에서 만든다. 지금은 "아직 안 만듦" 표시로 저장한다.
      const ins = await supabase.from("memories").insert({
        id,
        title: title.trim(),
        note: note.trim(),
        photo_path: path,
        blueprint: { status: "pending" }, // 저장 직후 서버(API)가 사진을 보고 3D 건물로 채운다
        is_demo: true,
      });
      if (ins.error) throw ins.error;
      setSavedId(id);
      setStatus("saved");
    } catch {
      // 글 저장이 실패했으면 이미 올라간 사진은 지운다 (쓸모없는 사진이 남지 않게)
      if (uploaded) await supabase.storage.from("photos").remove([path]);
      setStatus("error");
      setSaveError("저장하지 못했어요. 인터넷을 확인하고 다시 시도해 주세요. (사진과 글은 그대로 남아 있어요)");
    }
  }

  function reset() {
    setFile(null);
    setPreviewUrl(null);
    setTitle("");
    setNote("");
    setErrors({});
    setStatus("idle");
    setSavedId(null);
    if (fileInput.current) fileInput.current.value = "";
  }

  if (status === "saved" && savedId) {
    return (
      <section role="status" className="flex flex-col items-center gap-3 rounded-2xl bg-white p-6 text-center shadow-sm">
        <p className="text-lg font-semibold text-sky-900">기억을 남겼어요 🌴</p>
        <p className="text-sm text-slate-600">
          <b>{title.trim()}</b> 기억이 저장됐어요. 이제 사진이 건물이 돼요.
        </p>
        <BuildingStage memoryId={savedId} />
        <button type="button" onClick={reset} className="min-h-11 w-full rounded-xl bg-sky-700 px-4 font-semibold text-white">
          기억 하나 더 남기기
        </button>
        <Link href="/" className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-sky-200 px-4 text-sky-800">
          홈으로
        </Link>
      </section>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-slate-700">사진</span>
        {previewUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={previewUrl} alt="고른 사진 미리보기" className="max-h-64 w-full rounded-xl object-cover" />
        )}
        <input
          ref={fileInput}
          id="photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={onPick}
          className="sr-only"
          aria-describedby="photo-help"
        />
        <label
          htmlFor="photo"
          className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-sky-300 bg-sky-50 px-4 font-medium text-sky-800"
        >
          {file ? "다른 사진 고르기" : "사진 고르기"}
        </label>
        <p id="photo-help" className="text-xs text-slate-500">
          사진 속 위치 정보는 올리기 전에 지워져요.
        </p>
        {errors.photo && (
          <p role="alert" className="text-sm text-red-600">
            {errors.photo}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="title" className="text-sm font-medium text-slate-700">
          이름
        </label>
        <input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={TITLE_MAX + 10}
          placeholder="예: 돌담 카페"
          className="min-h-11 rounded-xl border border-slate-300 px-3 text-base outline-none focus:border-sky-500"
        />
        {errors.title && (
          <p role="alert" className="text-sm text-red-600">
            {errors.title}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="note" className="text-sm font-medium text-slate-700">
          메모 (선택)
        </label>
        <textarea
          id="note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={4}
          placeholder="그날의 기억을 적어 보세요"
          className="rounded-xl border border-slate-300 px-3 py-2 text-base outline-none focus:border-sky-500"
        />
        <p className="self-end text-xs text-slate-500">
          {note.length}/{NOTE_MAX}
        </p>
        {errors.note && (
          <p role="alert" className="text-sm text-red-600">
            {errors.note}
          </p>
        )}
      </div>

      {status === "error" && (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          {saveError}
        </p>
      )}
      {!online && <p className="text-sm text-amber-700">지금은 인터넷이 끊겨 있어요. 연결되면 저장할 수 있어요.</p>}

      <button
        type="submit"
        disabled={status === "saving" || !online}
        className="min-h-11 rounded-xl bg-sky-700 px-4 font-semibold text-white disabled:opacity-50"
      >
        {status === "saving" ? "저장하는 중…" : "기억 남기기"}
      </button>
      <Link href="/" className="inline-flex min-h-11 items-center justify-center text-sm text-slate-500">
        취소
      </Link>
    </form>
  );
}
