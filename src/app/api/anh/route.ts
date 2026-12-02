import { bearer, noStore } from "@/lib/http";
import { MAX_PHOTO_BYTES, MAX_SMALL_BYTES, savePhoto, sniffImage, type PhotoFile } from "@/lib/photo-store";
import { storeMode, verifyAccess } from "@/lib/store";
import { authEnabled } from "@/lib/supabase/config";
import { getSessionUser } from "@/lib/supabase/server";

const tooLarge = () => Response.json({ error: "Ảnh quá lớn (tối đa 3MB)." }, { status: 413 });

/** Đọc một tệp ảnh trong form; trả về lỗi nếu không phải JPG/PNG/WebP hoặc quá lớn. */
async function readImage(value: FormDataEntryValue | null, max: number): Promise<PhotoFile | Response | null> {
  if (!(value instanceof Blob) || !value.size) return null;
  if (value.size > max) return tooLarge();
  const buf = new Uint8Array(await value.arrayBuffer());
  const type = sniffImage(buf);
  if (!type) return Response.json({ error: "Chỉ nhận ảnh JPG, PNG hoặc WebP." }, { status: 415 });
  return { buf, type };
}

/**
 * Tải một ảnh cưới lên. Thân yêu cầu là form: `anh` (ảnh đã nén ở trình duyệt) và `nho` (bản ~640px, không bắt buộc).
 * Quyền: đã đăng nhập, hoặc có token quản lý của thiệp đang sửa (header X-Wedding + Authorization),
 * hoặc site chưa bật đăng nhập (bản thử nghiệm).
 */
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return Response.json({ error: "Invalid origin" }, { status: 403 });
  if (!storeMode()) return Response.json({ error: "Chưa cấu hình nơi lưu ảnh." }, { status: 503 });

  const user = await getSessionUser();
  let owner = user?.id ?? "";
  if (!user && authEnabled) {
    const slug = (request.headers.get("x-wedding") ?? "").slice(0, 80);
    const token = bearer(request);
    const access = slug && token ? await verifyAccess(slug, { token }).catch(() => null) : null;
    if (!access?.ok) return Response.json({ error: "Vui lòng đăng nhập để tải ảnh lên.", login: true }, { status: 401 });
    owner = slug;
  }

  // Chặn sớm theo header; yêu cầu không khai báo độ dài vẫn bị kiểm tra từng tệp bên dưới.
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_PHOTO_BYTES + MAX_SMALL_BYTES + 64 * 1024) return tooLarge();

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Chưa có ảnh." }, { status: 400 });
  }
  const main = await readImage(form.get("anh"), MAX_PHOTO_BYTES);
  if (!main) return Response.json({ error: "Chưa có ảnh." }, { status: 400 });
  if (main instanceof Response) return main;
  const small = await readImage(form.get("nho"), MAX_SMALL_BYTES);
  if (small instanceof Response) return small;

  try {
    const saved = await savePhoto(main, owner || "dev", small ?? undefined);
    return Response.json(saved, { status: 201, headers: noStore });
  } catch (e) {
    console.error("Photo upload failed", e);
    return Response.json({ error: "Chưa tải được ảnh lên. Vui lòng thử lại." }, { status: 503 });
  }
}
