# SETUP_GUIDE — Hướng dẫn cài đặt (Phần 1: Tài khoản & môi trường)

> Dành cho người không chuyên. Làm lần lượt từ trên xuống, mỗi bước có ô ☐ để đánh dấu.
> Thời gian ước tính: **45–60 phút**. Dùng máy tính Windows, trình duyệt Chrome.
> Tên nút/menu trên các trang web có thể đổi nhẹ theo thời gian — nếu không thấy đúng chữ, tìm chữ gần giống hoặc chụp màn hình gửi Claude.

**Bảo mật — đọc trước:**
- Chỉ có **2 giá trị** được dán vào app: *Project URL* và *Publishable key*. Hai giá trị này được phép công khai.
- **Không bao giờ** gửi cho ai (kể cả dán vào chat) các giá trị: *Database password*, *Secret key / service_role key*, *Google Client Secret*. Lưu chúng vào trình quản lý mật khẩu (Google Password Manager / Bitwarden).

---

## Bước 0. Cài công cụ trên máy Windows (làm 1 lần)
☐ **0.1 Node.js 22 LTS:** vào https://nodejs.org → tải bản **LTS** → cài, bấm Next đến hết.
☐ **0.2 Git:** vào https://git-scm.com/download/win → tải và cài (giữ mặc định).
☐ **0.3 Kiểm tra:** mở **PowerShell** (bấm Start, gõ `PowerShell`, Enter) rồi gõ:
```powershell
node -v     # phải hiện v22.x.x trở lên
git --version
```
☐ **0.4 Tải mã nguồn về ổ D (KHÔNG để trong Google Drive / OneDrive):**
```powershell
mkdir D:\Projects -Force
cd D:\Projects
git clone https://github.com/tvtoanid-wq/familywealth.git
cd familywealth
npm ci
```
(Lần đầu `git clone` có thể mở cửa sổ đăng nhập GitHub → bấm **Sign in with your browser**.)

## Bước 1. Tạo tài khoản & project Supabase (database)
☐ **1.1** Vào https://supabase.com → **Start your project** → **Continue with GitHub** (dùng tài khoản GitHub `tvtoanid-wq`).
☐ **1.2** Tạo Organization nếu được hỏi: tên `Gia dinh Toan`, gói **Free**.
☐ **1.3** Bấm **New project**, điền:
| Ô | Giá trị |
|---|---|
| Project name | `familywealth-dev` |
| Database Password | bấm **Generate a password** → **lưu vào trình quản lý mật khẩu** |
| Region | **Southeast Asia (Singapore)** — gần Việt Nam nhất |

Bấm **Create new project**, chờ ~2 phút.
☐ **1.4** Lấy 2 giá trị cho app: bấm nút **Connect** (góc trên) hoặc vào **Project Settings → API Keys**:
- **Project URL** dạng `https://abcdxyz.supabase.co`
- **Publishable key** dạng `sb_publishable_...` (nếu chỉ thấy *anon public key* dạng `eyJ...` thì dùng khóa đó).

☐ **1.5** Ghi lại **Project ref** = phần `abcdxyz` trong URL (dùng ở bước 3 và 5).

> Sau này khi chạy thật, lặp lại Bước 1 để tạo project thứ hai tên `familywealth-prod` (Phase 6). Gói Free tạm dừng project sau 7 ngày ít dùng; project dev bị dừng thì vào Supabase bấm **Resume project** là chạy lại, dữ liệu còn nguyên.

## Bước 2. Tạo file `.env.local` trên máy
☐ Trong PowerShell (đang ở `D:\Projects\familywealth`):
```powershell
Copy-Item .env.example .env.local
notepad .env.local
```
☐ Thay 2 dòng bằng giá trị ở bước 1.4, lưu file (Ctrl+S), đóng Notepad:
```
NEXT_PUBLIC_SUPABASE_URL=https://abcdxyz.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_....
```
File `.env.local` đã được chặn không cho đưa lên GitHub.

## Bước 3. Tạo bảng dữ liệu trên Supabase (chạy migration)
☐ **3.1** Trong PowerShell:
```powershell
npx supabase login
```
Bấm Enter → trình duyệt mở ra hiện **mã xác nhận 8 ký tự** → bấm **Copy code** → quay lại PowerShell, bấm chuột phải để dán → Enter. Thấy "You are now logged in" là xong.
☐ **3.2** Nối thư mục với project (thay `abcdxyz` bằng Project ref ở 1.5):
```powershell
npx supabase link --project-ref abcdxyz
```
Nếu được hỏi mật khẩu database → dán **Database Password** ở bước 1.3 (gõ không hiện chữ là bình thường) → Enter. (CLI bản mới thường không hỏi.)
☐ **3.3** Đẩy cấu trúc database lên:
```powershell
npx supabase db push --remote
```
(Supabase CLI 3.x bắt buộc thêm `--remote`, nếu không nó tìm database trên máy.) Gõ `Y` khi được hỏi. Thành công khi thấy dòng `Finished supabase db push`.
☐ **3.4** Kiểm tra: vào Supabase → **Table Editor** → thấy các bảng `families`, `accounts`, `transactions`, ... (khoảng 25 bảng), mỗi bảng có nhãn **RLS enabled**.

> Cách dự phòng nếu 3.1–3.3 lỗi: vào **SQL Editor** → **New query** → mở lần lượt 4 file trong thư mục `supabase\migrations\` (theo thứ tự tên) → copy toàn bộ nội dung → dán → **Run**. Báo Claude nếu có dòng đỏ.

## Bước 4. Tạo Google OAuth Client (đăng nhập bằng Google)
☐ **4.1** Vào https://console.cloud.google.com → đăng nhập Gmail của Anh → chấp nhận điều khoản nếu được hỏi.
☐ **4.2** Ô chọn project (góc trên bên trái) → **New Project** → tên `Vi Nha Minh` → **Create** → chọn project vừa tạo.
☐ **4.3** Menu ☰ → **APIs & Services → OAuth consent screen** (có thể hiện là **Google Auth Platform**) → **Get started**:
| Ô | Giá trị |
|---|---|
| App name | `Ví Nhà Mình` |
| User support email | Gmail của Anh |
| Audience | **External** |
| Contact email | Gmail của Anh |

Bấm **Create**. Sau đó vào mục **Audience** → bấm **Publish app** → **Confirm** (app chỉ xin tên + email + ảnh đại diện nên không cần Google duyệt). `[Cần kiểm tra khi làm thật]`
☐ **4.4** Vào **Clients** (hoặc **Credentials → Create credentials → OAuth client ID**):
- Application type: **Web application**, Name: `Supabase`
- **Authorized redirect URIs** → **Add URI** → dán: `https://abcdxyz.supabase.co/auth/v1/callback` (thay `abcdxyz` bằng Project ref)
- Bấm **Create** → hiện **Client ID** và **Client Secret** → bấm **Download JSON** hoặc copy cả hai vào trình quản lý mật khẩu.

## Bước 5. Bật đăng nhập Google trong Supabase
☐ **5.1** Supabase → **Authentication → Sign In / Providers** (hoặc **Providers**) → **Google** → bật **Enable**.
☐ **5.2** Dán **Client ID** và **Client Secret** ở bước 4.4 → **Save**.
☐ **5.3** **Authentication → URL Configuration**:
- **Site URL:** `http://localhost:3000` (sẽ đổi sang địa chỉ Vercel ở Bước 6.5)
- **Redirect URLs** → **Add URL**, thêm lần lượt:
  - `http://localhost:3000/**`
  - `https://*-tvtoanid-wqs-projects.vercel.app/**` `[Giả định — sửa theo tên nhóm Vercel thật ở bước 6.4]`

## Bước 6. Tạo tài khoản Vercel & bản preview trên điện thoại
☐ **6.1** Vào https://vercel.com/signup → chọn **Hobby** (miễn phí, dùng cá nhân) → **Continue with GitHub**.
☐ **6.2** **Add New… → Project** → mục **Import Git Repository** → chọn `familywealth` → **Import**. (Nếu không thấy repo: bấm **Adjust GitHub App Permissions** → cho phép repo `familywealth`.)
☐ **6.3** Mở **Environment Variables**, thêm 2 biến (giống `.env.local`):
| Key | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key |

Bấm **Deploy**, chờ 1–3 phút → thấy pháo hoa 🎉.
☐ **6.4** Ghi lại địa chỉ app, dạng `https://familywealth-xxxx.vercel.app`. Gửi địa chỉ này cho Claude (an toàn, không phải bí mật).
☐ **6.5** Quay lại Supabase → **URL Configuration** → đổi **Site URL** thành địa chỉ ở 6.4 → **Save**.

## Bước 7. Thử cài app lên điện thoại (chưa cần đăng nhập)
☐ **Samsung (Chrome):** mở địa chỉ ở 6.4 → menu ⋮ → **Thêm vào màn hình chính** / **Cài đặt ứng dụng** → mở từ icon "Ví Nhà Mình".
☐ **iPhone (Safari — bắt buộc Safari):** mở địa chỉ ở 6.4 → nút **Chia sẻ** (ô vuông mũi tên lên) → **Thêm vào MH chính** → **Thêm**.
☐ Kiểm tra: app mở toàn màn hình (không có thanh địa chỉ), chữ không bị tai thỏ che, icon đúng hình ngôi nhà + đồng xu.

**Gửi lại cho Claude:** (1) địa chỉ Vercel ở 6.4; (2) ảnh chụp màn hình app trên 2 điện thoại; (3) báo "xong SETUP Phần 1". **Không gửi** mật khẩu, Secret key, Client Secret.

---

# PHẦN 2 — Trước khi thử đăng nhập (Phase 2)

## Bước 8. Cho phép mọi tài khoản Gmail đăng nhập (Publish app)
Mặc định Google để app ở chế độ **Testing**: chỉ Gmail có trong danh sách "test users" mới đăng nhập được.
☐ **8.1** Mở https://console.cloud.google.com/auth/audience?project=vi-nha-minh-517213
☐ **8.2** Mục **Publishing status: Testing** → bấm **Publish app** → **Confirm**. App chỉ xin tên + email + ảnh đại diện nên Google không yêu cầu duyệt `[Cần kiểm tra khi làm thật]`.
☐ (Cách khác, nếu không muốn publish) **Test users → + Add users** → thêm Gmail của Anh và của vợ.
☐ **8.3** Ở trang **Clients → Supabase**: secret cũ (đuôi `rBLr`) không dùng nữa → **Disable** → 🗑 xóa. Giữ secret đuôi `48qf`.

## Bước 9. Tự động deploy khi có code mới (nối Vercel ↔ GitHub)
☐ **9.1** Mở https://vercel.com/tvtoanid-wq/familywealth/settings/git
☐ **9.2** **Connect Git Repository** → **GitHub** → nếu được hỏi thì **Install** Vercel cho GitHub → chọn **Only select repositories** → `familywealth` → **Install**.
☐ **9.3** Chọn repo `familywealth` → **Connect**. Từ giờ mỗi lần Claude đẩy code lên nhánh `main`, Vercel tự build bản mới (1–3 phút).

## Bước 10. Áp migration mới lên Supabase (mỗi Phase có migration)
Trong PowerShell, thư mục `D:\Projects\familywealth`:
```powershell
git pull
npx supabase db push --remote
npx supabase migration list --remote
```
Cột **Remote** phải có đủ các dòng như cột **Local** (Phase 2 thêm `20261209000005_onboarding`).

## Bước 11. Thử đăng nhập trên điện thoại
☐ **Samsung:** mở icon "Ví Nhà Mình" → **Tiếp tục với Google** → chọn Gmail → quay về app → **Tạo gia đình mới** → làm wizard.
☐ **iPhone (vợ):** mở icon → **Tiếp tục với Google** → quay về app → **Tôi có mã mời** → nhập mã Anh gửi (Cài đặt → Mời người nhà).
☐ Nếu iPhone đăng nhập xong mà vẫn ở màn đăng nhập: xóa icon khỏi màn hình chính → mở **Safari** → vào địa chỉ app → đăng nhập trong Safari → **Chia sẻ → Thêm vào MH chính** lại (iOS 16.7+ mang theo phiên đăng nhập khi cài).

# PHẦN 3 — Chạy thật hằng ngày (Phase 6)

## Bước 12. Cài app lên màn hình chính
**Samsung (Chrome):** mở địa chỉ app trong Chrome → bấm dấu **⋮** (góc phải trên) → **Thêm vào màn hình chính** (hoặc **Cài đặt ứng dụng**) → **Cài đặt**. Mở bằng icon "Ví Nhà Mình".
**iPhone (Safari — bắt buộc dùng Safari, không dùng Chrome):** mở địa chỉ app → bấm nút **Chia sẻ** (hình vuông có mũi tên lên, ở giữa thanh dưới) → kéo xuống chọn **Thêm vào MH chính** → **Thêm**. Cần iOS ≥ 16.4 (iPhone của vợ: iOS 18.7 — đạt).
Sau khi cài: đăng nhập lại 1 lần trong icon mới (xem Bước 11), rồi đặt PIN ở **Cài đặt → Khóa PIN**.

## Bước 13. Thêm người dùng mới
Mỗi Gmail mới muốn đăng nhập phải được thêm vào **Test users** (Google Cloud → Auth → Audience → Test users → + Add users), tối đa 100 người. Sau đó Quản lý tạo mã mời ở **Cài đặt → Mời người nhà**.

## Bước 14. Việc định kỳ
☐ **Đầu mỗi tháng:** app nhắc Quản lý → **Cài đặt → Sao lưu & khôi phục** → tải bản sao lưu JSON → chép vào Google Drive/OneDrive.
☐ **Cuối mỗi tháng:** **Chốt sổ** (menu 🔔 hoặc `/chot-so`).
☐ **Mỗi vài tuần:** mở app ít nhất 1 lần/tuần để Supabase Free không tự tạm dừng.
☐ **Khi Claude báo có bản mới:** làm Bước 10 (nếu có migration) rồi Vercel tự deploy (nếu đã nối Bước 9).

## Phụ lục A — Chạy kiểm tra trên máy Windows (PowerShell)
```powershell
cd D:\Projects\familywealth
npm run typecheck   # kiểm tra kiểu TypeScript
npm run lint        # kiểm tra quy chuẩn code
npm run test        # unit test
npm run build       # build bản chạy thật
npm run dev         # chạy thử trên máy: mở http://localhost:3000
```
Test RLS/database (`npm run test:db`) cần một Postgres tạm (không dùng Supabase cloud); bộ test này **tự chạy trên GitHub** mỗi lần có code mới (tab **Actions** của repo).

## Phụ lục B — Rủi ro gói miễn phí `[Cần kiểm tra định kỳ]`
| Dịch vụ | Giới hạn chính | Cách xử lý |
|---|---|---|
| Supabase Free | Tạm dừng sau 7 ngày ít hoạt động (khôi phục được trong 1 năm); dung lượng DB 0,5 GB; không có sao lưu theo thời điểm | Dùng hằng ngày; dừng thì bấm Resume; **xuất Backup JSON hằng tháng** (tính năng ở Phase 5) |
| Vercel Hobby | Chỉ cho dùng cá nhân, phi thương mại | Phù hợp app gia đình |
| Google OAuth | App ở chế độ **Testing** (không publish được vì cần tên miền riêng + chính sách riêng tư): chỉ ≤ 100 test users; `[Cần kiểm tra]` Google có thể buộc đăng nhập lại định kỳ (token Testing hết hạn sau 7 ngày với một số loại quyền) | Thêm Gmail vào Test users; nếu bị hỏi đăng nhập lại thì đăng nhập lại |
| Supabase Free (thêm) | Ít hoạt động ≥ 7 ngày → tạm dừng; `[Cần kiểm tra]` số liệu hiện hành tại trang giá của Supabase | Mở app thường xuyên; sao lưu JSON hằng tháng |
| Vercel Hobby (thêm) | `[Cần kiểm tra]` hạn mức băng thông/build hằng tháng | Gia đình 2 người rất xa hạn mức; xem tab Usage |
