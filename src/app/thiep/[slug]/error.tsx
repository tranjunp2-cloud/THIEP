"use client";

import { useEffect } from "react";

/**
 * Lỗi khi tải thiệp (thường là nơi lưu dữ liệu tạm thời không phản hồi).
 * Khác với "không tìm thấy": link vẫn đúng, khách chỉ cần thử lại.
 */
export default function InvitationError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="thiep">
      <section className="section" style={{ minHeight: "100svh", display: "grid", placeItems: "center", textAlign: "center" }}>
        <div>
          <p className="eyebrow">Xin lỗi</p>
          <h2 style={{ margin: "16px 0" }}>Thiệp chưa mở được</h2>
          <p className="script">Đường truyền đang chập chờn một chút. Bạn thử mở lại sau giây lát nhé.</p>
          <p style={{ marginTop: 28 }}>
            <button type="button" className="text-link" onClick={() => retry()} style={{ background: "none", border: 0, cursor: "pointer", font: "inherit" }}>
              Mở lại thiệp
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}
