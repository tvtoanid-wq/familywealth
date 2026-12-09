# FamilyWealth — "Ví Nhà Mình"

Ứng dụng PWA quản lý tài chính & tài sản gia đình (riêng tư).

| Tài liệu | Nội dung |
|---|---|
| [`PLAN.md`](PLAN.md) | Đặc tả gốc (nguồn sự thật) |
| [`SETUP_GUIDE.md`](SETUP_GUIDE.md) | Cài đặt tài khoản Supabase, Google, Vercel từng bước |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | Quyết định kiến trúc & giả định |
| [`docs/PHASE1_REPORT.md`](docs/PHASE1_REPORT.md) | Báo cáo Phase gần nhất |

## Lệnh thường dùng (PowerShell)
```powershell
npm ci              # cài thư viện
npm run dev         # chạy thử: http://localhost:3000
npm run check       # typecheck + lint + unit test + build
npm run test:db     # test RLS (cần Postgres tạm, chạy tự động trên GitHub Actions)
```

> Clone repo vào ổ local (ví dụ `D:\Projects\familywealth`), **không** đặt trong Google Drive/OneDrive.
