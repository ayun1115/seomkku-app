import { fitSize, PHOTO_MAX_SIDE } from "./memory";

/**
 * 사진을 브라우저 안에서 줄여서 JPEG로 다시 만든다. (서버로 가기 전에 실행)
 * - 용량이 작아져 업로드가 빠르고
 * - 사진 속 숨은 정보(EXIF)에 들어 있는 촬영 위치(GPS)가 함께 지워진다. 위치는 저장하지 않는다는 약속을 지키는 방법이다.
 */
export async function resizePhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const { width, height } = fitSize(bitmap.width, bitmap.height, PHOTO_MAX_SIDE);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    ctx.drawImage(bitmap, 0, 0, width, height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob"))), "image/jpeg", 0.85),
    );
  } finally {
    bitmap.close();
  }
}
