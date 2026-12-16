# ZeroBots: luật bắt buộc cho AI
> Chủ dự án bổ sung file này dần. Đọc bản mới nhất trước khi làm. Luật ở đây ưu tiên hơn thói quen mặc định của AI.
> Đọc trước mọi việc: `decisions.md` (quyết định hiện hành, mới nhất thắng) và `docs/features.json` (tính năng đã duyệt). Nếu 2 file này chưa có: báo chủ dự án và đề xuất tạo.

ZeroBots (https://zerobots.network) là lớp chống bot cho BNB Chain: quest trên chuỗi, chỉ ví có Binance Agent ID mới được tính ("One Agent ID, one player"). Có Human Pass (soulbound), điểm danh, chiến dịch dự án tự tạo, Ecosystem Quest, HumanScore cho dApp khác gọi, tab cho dev/agent. Chạy trên **BNB Chain MAINNET (chainId 56)**, hợp đồng đã verify. Dự án riêng, không liên quan Agentic Starter, DogStarter, DogScreener. BNB Alpha Radar là sản phẩm khác (repo/thư mục `alpha`), không trộn code.

## A. 12 luật vàng
1. `main` = bản đang live. Thay đổi qua nhánh ngắn + PR nhỏ. Không để commit local quá 24 giờ.
2. **Repo CÔNG KHAI** (github.com/zero-bots/zerobots): không bao giờ commit `.env`, khoá, địa chỉ IP, file trong `web/brand-assets/`, thông tin cá nhân. Push chỉ khi chủ dự án nói "push".
3. Không bỏ, ẩn, thu nhỏ, đổi tên tính năng trong `docs/features.json` khi chưa đổi trạng thái trong file đó và nêu tên trong tin báo. Tìm trong file này trước khi đề xuất ý tưởng mới.
4. Quyết định (điểm, thang HumanScore, giới hạn chiến dịch, logo…) lấy từ `decisions.md`, không lấy từ trí nhớ hay chat cũ. Đổi ý thì sửa dòng cũ.
5. Trước khi nói "xong": chạy `scripts/qa-matrix.mjs` (+ test ở mục 10), ghi rõ test nào, kết quả, ảnh site thật.
6. Web production tự deploy qua `bash scripts/release.sh` khi mọi test qua hết, và chỉ từ commit đã push lên main (main luôn giống web đang chạy). Hợp đồng mainnet chỉ khi chủ dự án gõ "OK deploy mainnet". Lỗi sau deploy: rollback theo `docs/ROLLBACK.md` trước, sửa sau.
7. Mọi nút phải chạy thật; mọi lỗi hiện thông báo dễ hiểu. Không có gì "chết im lặng".
8. Mọi con số hiển thị (người thật, ví bị chặn, HumanScore, số ví Agent ID…) lấy từ chuỗi/API thật. Cùng một số phải giống nhau ở mọi trang và API. KHÔNG bịa số, không số mẫu gắn nhãn live.
9. Mỗi đợt tối đa 3 việc lớn; ý tưởng mới vào `docs/backlog.md`. Tính năng mới ẩn sau cờ, bật dần.
10. Thay đổi hàng loạt: làm thử 1 trang, chủ dự án duyệt, rồi mới làm cả site.
11. Thay đổi giao diện lớn: gửi ảnh mockup chụp từ bản chạy thật (390 và 1440, tối đa 3 phương án) trước khi build. Logo/nhân vật: KHÔNG vẽ mới bằng code; chỉ dùng file chính thức.
12. Việc >15 phút: đăng checklist, báo 1 dòng mỗi 20–30 phút; tin báo mở đầu "Xong" / "Đang chạy (bước x/y)" / "Kẹt, cần bạn làm…".

## 0. Làm việc với chủ dự án
- Trả lời TIẾNG VIỆT, lời thường, ngắn, kèm ảnh PNG (chủ dự án hay xem trên điện thoại). Chủ dự án không phải lập trình viên.
- Sản phẩm (chữ giao diện, code, comment, docs, commit) bằng TIẾNG ANH.
- Một tin nhiều góp ý: làm HẾT từng ý, trả lời đúng thứ tự, ý nào chưa làm thì nói lý do.
- Mục tiêu web: gọn, sạch, nhanh, dễ hiểu cho người mới và giám khảo; cảm giác công nghệ/robot, tối, điểm nhấn lime.

## 1. Cấu trúc repo
```
contracts/    Solidity (Hardhat ở gốc repo): AgentIdVerifier, HumanPass, CheckIn, Badges, QuestRegistry, HumanScore, kit/OnlyHuman
test/         test Hardhat (npm test)
deployments/  bsc.json  ← NGUỒN DUY NHẤT cho địa chỉ hợp đồng, owner, signer, Agent ID NFT
scripts/      deploy, verify, release.sh, qa-matrix.mjs, qa-layout.mjs, audit.mjs, smoke.mjs, lighthouse.mjs
web/          Next.js 15 + React 19 + viem. app/ (trang + api/), components/, lib/ (contracts.js, chain.js, inapp.js, i18n.js…)
              CSS: app/globals.css + app/theme-light.css (sinh lúc prebuild bởi scripts/theme-light.mjs). Không Tailwind
skills/zerobots/SKILL.md  bản sao của web/public/skill.md (npm run sync:skill)
docs/         INTEGRATE, PERMISSIONS, QA_MATRIX, ROLLBACK, AGENT_ID_VERIFICATION
.github/workflows/  ci, ops (indexer cron), smoke, uptime
```
Hạ tầng: Vercel (web + API, gói miễn phí). Không có cơ sở dữ liệu: số liệu đọc thẳng từ hợp đồng trên BNB Chain (RPC phía máy chủ, cache ngắn); yêu cầu chiến dịch và nhật ký vận hành lưu ở GitHub Issues; GitHub Actions chạy CI, smoke và uptime.

## 2. Sửa đúng giao diện được yêu cầu
| Giao diện | Nhận biết | Kiểm tra ở |
|---|---|---|
| Máy tính | trình duyệt rộng | Chromium 1440×900 |
| Web điện thoại | Safari/Chrome trên phone | WebKit 390×844 và iPhone SE 375×667 |
| App đã cài (PWA) | `display-mode: standalone`, `?in=app` → `html[data-inapp]` (xem `lib/inapp.js`) | WebKit 390×844 standalone |
| Trình duyệt trong Binance Wallet / Binance app | nơi người dùng thật mở nhiều nhất | 360–430px, WebKit |
- Không rõ thuộc giao diện nào: HỎI trước.
- CSS riêng một giao diện nằm dưới selector/media query của giao diện đó. KHÔNG sửa style dùng chung để vá một giao diện.
- App đã cài phải ở trong app: không hiện header/footer web; mỗi tab và mục menu giữ URL dưới `/app` (trừ "Open website", Telegram, Log out).
- Báo: "Đã sửa: [giao diện]. Đã kiểm tra không đổi: [còn lại]".

## 3. Co giãn mọi màn hình, mọi độ phân giải
- Cỡ chữ, khoảng cách dùng `clamp()`; tiêu đề lớn (60px/52px trên máy tính) phải co xuống mượt, không cố định px.
- Nội dung trong container `max-width` (~980–1200px) căn giữa; app trên máy tính căn giữa (max ~450px).
- KHÔNG dùng `zoom`/`transform: scale()` toàn trang.
- Kiểm tra: 360, 375, 390, 430, 768, 1024, 1366×768, 1440, 1920×1080, 2560×1440; thêm 1920 ở Windows scale 125%/150%. Không cuộn ngang, không chữ bị cắt.

## 4. Nhanh và mượt
- Số liệu, danh sách, bảng xếp hạng đọc từ API của web (máy chủ đọc chuỗi và cache). KHÔNG gọi RPC lặp nhiều ví trên trình duyệt. RPC chỉ cho việc của ví người dùng (kiểm tra Agent ID của chính họ, ký, xác nhận tx).
- Cache API ngắn, gom request; skeleton khi tải; rỗng có bước tiếp theo; lỗi có nút "Try again"; không hiện 0 giả khi API lỗi.
- Video luôn có bản MP4 (WebKit không chạy chỉ .webm); ảnh WebP/AVIF lazy-load.
- Đo `scripts/lighthouse.mjs` trước/sau; không được tụt điểm.

## 5. Đồng bộ mọi nơi
- Địa chỉ hợp đồng chỉ ở `deployments/bsc.json` → `web/lib/contracts.js`. Đổi hợp đồng: cập nhật cùng lúc README (bảng Contracts), `docs/PERMISSIONS.md`, trang `/contracts` và `/security`, `web/public/skill.md` + `npm run sync:skill`, `llms.txt`, `openapi.json`, `docs/INTEGRATE.md`.
- Đổi API: cập nhật `openapi.json`, skill.md, `/agents`, `docs/INTEGRATE.md` cùng đợt.
- Đổi tính năng/tên ở một nơi: sửa giống ở web, app, bot Telegram (@zero_bots_bot), docs.
- Cuối báo cáo: "Đã đồng bộ: [...]. Chưa đồng bộ (lý do): [...]".

## 6. Nhận diện thương hiệu (đo từ zerobots.network, 15/12/2026; logo theo `1 Brand-kit/LOGO-CHINH-THUC/BRAND-GUIDE.md`)
Tối, công nghệ, pixel robot, nhấn lime. Mặc định theme TỐI (`html[data-theme="dark"]`), có theme sáng.
| Biến | Tối | Sáng |
|---|---|---|
| `--bg` | #0A0C0F | #f6f7f9 |
| `--card` | #0E1116 | #f2f4f6 |
| `--line` | #1E242D | #e4e8ed |
| `--track` | #1B2029 | #e7e9ef |
| `--ink` (chữ) | #F2F4F7 | #060809 |
| `--mute` / `--dim` | #9AA3B0 / #7C8592 | #3b424c / #525962 |
| `--lime` (nhấn) | #C6FF3D | #6fa300 |
| `--coral` (chặn/lỗi) | #FF6B5A | #FF6B5A |
- Font (chủ dự án duyệt 15/12/2026): **Space Grotesk** cho mọi chữ (400 nội dung, 500/600 nhãn và nút, 700 tiêu đề và số lớn; số dùng `tabular-nums`). **JetBrains Mono** CHỈ cho địa chỉ ví/hợp đồng, tx hash, code, lệnh CLI và prompt để copy (để không nhầm 0/O, I/l). **Silkscreen** cho chữ pixel. Không dùng Inter. Không thêm font khác.
- Nút chính: nền lime, chữ đen, bo tròn hoàn toàn (999px), Space Grotesk 700, cao 38 (nhỏ) / 48 (lớn). Ngoại lệ: nút "Connect wallet" trên header trang chủ giữ màu trắng (chủ dự án chốt 16/12). Thẻ lớn bo 24px, thẻ nhỏ 14px, viền `--line`.
- Logo chính: robot D2 + chữ ZEROBOTS (Silkscreen); logo phụ: robot D2 riêng. Chọn bản theo nền (nen-toi, nen-sang, nen-lime, trang, den). Chỉ dùng file chính thức; không dùng logo cũ.
- Menu: Guide · Quests · Explorer · For projects · For judges · For agents · More · EN · Connect wallet.
- Chỉ dùng biến ở trên; không thêm màu, bo góc, kiểu nút mới khi chưa hỏi. Sáng và tối đều phải đẹp.

## 7. Chuẩn chi tiết giao diện (từ các đợt QA)
- Không cuộn ngang. Bảng trên điện thoại chuyển thành thẻ, không để bảng 640px trong khung 350px.
- Vùng chạm ≥24px, nút trên điện thoại ≥32px (nút chính nên ≥44px).
- Không để một chữ hoặc mũi tên đứng một mình ở dòng cuối của tiêu đề, nút, link. Nút "Open …" không rớt 2 dòng trên iPhone SE.
- Không cắt chữ bằng "…" mà không có nút More. Hàng tab bị tràn phải có hiệu ứng mờ dần ở mép.
- Không bao giờ có cùng một nút chính 2 lần trên màn hình. Không có gì bấm được nằm dưới thanh cố định ở đáy.
- Số nhiều đúng ngữ pháp ("1 real player", "2 real players"); không hiện kiểu "38/30" khi đã vượt mục tiêu.
- Popup/menu trên điện thoại vuốt xuống để đóng; nút cuối màn hình cách đáy `env(safe-area-inset-bottom)`.
- Thông báo nhỏ gọn, 1 dòng, tự ẩn; việc nhỏ chỉ hiện ✓ tại chỗ.

## 8. Nội dung và luật cuộc thi
- Tiếng Anh rõ ràng, ngắn. Mọi trang có điểm/huy hiệu ghi: "Points and badges are not tokens and have no cash value."
- KHÔNG có token. Không nhắc $ZBOT như sắp ra mắt; không hứa giá, lợi nhuận, airdrop.
- Luôn tuân luật Binance Agent ID Hackathon: không thu seed/private key/API secret/mã ghép nối; không đăng nhập bằng QR; không lưu phiên ví trên server; không approve vô hạn; không tên giả mạo Binance/BNB; không ví ảo, giao dịch khống; KHÔNG tra ví người khác theo tên .ai (chỉ hiện tên .ai của chính người dùng). Bảng xếp hạng chỉ hiện địa chỉ rút gọn.
- Kiểm tra Agent ID bằng `balanceOf(ví) > 0` trên NFT Agent ID (địa chỉ trong `deployments/bsc.json`).

## 9. An toàn
- Không đọc, in, sửa, commit `.env`, `.env.*`, private key, seed phrase, khoá signer, token bot. Không dán bí mật vào chat, không chụp màn hình chúng.
- Hợp đồng không upgradeable, dùng `Ownable2Step`: mọi thay đổi quyền owner/signer/minter phải hỏi trước và cập nhật `docs/PERMISSIONS.md` + `/security`.
- Hỏi trước khi deploy mainnet, tiêu BNB, hoặc việc không đảo ngược được. Không gõ mật khẩu hộ chủ dự án.
- Bên thứ ba (Binance, BscScan, Vercel, Neon…) lỗi phía họ 2 lần: dừng, soạn tin gửi support.

## 10. Quy trình mỗi lần sửa + test bắt buộc
1. Đọc `decisions.md`, `features.json`, file liên quan; xác định giao diện và các nơi cần đồng bộ.
2. Nhánh ngắn, sửa ít nhất có thể.
3. Test theo loại thay đổi:
| Đổi gì | Bắt buộc |
|---|---|
| Giao diện | `node scripts/qa-matrix.mjs <url>` (4 giao diện × sáng/tối, mọi route trong `docs/QA_MATRIX.md`) + `scripts/audit.mjs` + các cỡ ở luật 3 |
| Đăng nhập / ví / Agent ID | Đầu-cuối trên site thật: nối ví → kiểm tra Agent ID → mint Pass → điểm danh; cả ví có và không có Agent ID |
| Hợp đồng | `npm test` đủ; deploy testnet với MockAgentID trước; verify BscScan |
| API / indexer | `node scripts/smoke.mjs` phải "all checks passed"; số trên web = số API = số trên chuỗi |
4. Báo cáo tiếng Việt: Xong/Đang chạy/Kẹt; đã sửa gì, giao diện nào, đã đồng bộ gì, test nào + kết quả, ảnh trước/sau.

## 11. Luật bổ sung (chủ dự án thêm dần)
- Không bao giờ gợi ý Secure Auto Sign; prompt/hướng dẫn không được bỏ qua bước xác nhận từng giao dịch. (giữ từ quy tắc cũ)
- Daily Hub: mỗi tin tối đa 5 bước và 4.000 ký tự; chỉ dùng địa chỉ 0x đầy đủ. (giữ từ quy tắc cũ)
- Trang công khai viết "the ZeroBots developer", không bao giờ "team"; liên hệ contact@zerobots.network. Không ghi tên thật, email cá nhân, tên Agent ID của chủ dự án. (giữ từ quy tắc cũ)
- Tên Agent ID của người khác ẩn trên trang công khai (/humans, /u, bảng xếp hạng); /app chỉ hiện tên của địa chỉ đang xem. (giữ từ quy tắc cũ)
- Không dùng tài sản thương hiệu của bên khác hay nhạc game thật. Ứng dụng khác gọi là "ecosystem", không gọi "partner". (giữ từ quy tắc cũ)
- Không có chương trình thưởng BNB; chiến dịch tặng gas 0,001 BNB tạm dừng tới khi chấm giải xong. (giữ từ quy tắc cũ)
- Không viết lại lịch sử git, không force-push. Chỉ push bằng tài khoản GitHub `zero-bots`; không dùng tài khoản GitHub nào khác. (giữ từ quy tắc cũ)
- QA trước mọi deploy: WebKit thật (iPhone 13, iPhone SE, PWA standalone) + `docs/qa/round6/signin-restore/regress.mjs` (hiện 227 kiểm tra) + `node scripts/smoke.mjs` (có kiểm tra cho giám khảo). (giữ từ quy tắc cũ)
- Mọi lần deploy phải kèm `web/brand-assets` (không có thì /brand/studio trống). Gom deploy lại (Vercel miễn phí, tự xoá bản quá 7 ngày). (giữ từ quy tắc cũ)
- /brand công khai chỉ để xem; /brand/studio luôn sau BRAND_PASSWORD. (giữ từ quy tắc cũ)
- iPhone: hiện hướng dẫn "Add to Home Screen" một lần mỗi phiên (ẩn 3 ngày khi đóng); Android không tự bật popup. (giữ từ quy tắc cũ)
