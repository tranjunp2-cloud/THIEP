-- Hàm "giữ dự án hoạt động" cho gói miễn phí: Supabase tạm dừng dự án không có hoạt động khoảng 1 tuần.
-- GitHub Actions (.github/workflows/supabase-keepalive.yml) gọi hàm này vài ngày một lần bằng khoá anon.
-- Hàm chỉ trả về giờ hiện tại của cơ sở dữ liệu — không đọc hay ghi bảng nào.
create or replace function public.keepalive()
returns timestamptz
language sql
stable
as $$ select now() $$;

revoke all on function public.keepalive() from public;
grant execute on function public.keepalive() to anon;
