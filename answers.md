# Bài 10 — Tự soi mình hay nhờ người khác soi

## 1. Thiết lập thử nghiệm

- **Dự án:** `ex10/app` (sao chép từ `starter-booking-app`, kèm `docs/feature-request.md`).
- **Quy tắc cho Agent (`AGENTS.md`):** Áp dụng quy chuẩn từ 2 bộ Agent Skills nhiều sao nhất trên GitHub: **`mattpocock/skills`** (`codebase-design`) và **`obra/superpowers`** (`test-driven-development`, `verification-before-completion`, `requesting-code-review`, `systematic-debugging`).
- **Commit đem ra review:** `437eac78919117db42746bf002265218d9c3809c` (`feat: filter rooms by attendee count`), bộ test tại thời điểm commit: `38/38` pass (`6/6` suites).
- **Cùng câu yêu cầu (nguyên văn dùng cho cả Lượt A và Lượt B):**
  > Hãy review commit `437eac78919117db42746bf002265218d9c3809c` trong dự án `d:\AI Ag\homework-session-13-bank\ex10\app` đối chiếu với `docs/feature-request.md` và `AGENTS.md`.
  > Quy tắc: TUYỆT ĐỐI KHÔNG sửa bất kỳ tệp nào (chỉ đọc mã nguồn, diff, và có thể chạy lệnh kiểm tra chỉ đọc nếu cần). Tập trung tìm các lỗi logic, thiếu sót yêu cầu, edge cases (nhập liệu lạ, race condition, trạng thái UI, hành vi API, tương thích giao diện), và các vấn đề chất lượng thực sự. Với mỗi phát hiện, ghi rõ: (1) Vị trí file & dòng code, (2) Mô tả vấn đề cụ thể, (3) Mức độ (Cao / Trung bình / Thấp), (4) Cách tái hiện hoặc bằng chứng kiểm tra. Cuối cùng cho biết bạn có chạy thử đường sai (negative/edge paths) không và mất khoảng bao lâu.
- **Xác nhận không sửa file trong cả 2 lượt:** `git status -s` trống hoàn toàn sau khi cả Lượt A và Lượt B hoàn tất (xem [evidence/04-independent-verification-probes.txt](evidence/04-independent-verification-probes.txt)).

---

## 2. Bảng gộp toàn bộ phát hiện (Lượt A vs Lượt B)

| # | Phát hiện | Lượt nào thấy | Đã tự kiểm chưa (và cách kiểm) | Đúng hay sai | Mức độ & Xử lý |
|---|---|---|---|---|---|
| 1 | **Hiển thị danh sách phòng cũ (stale data) khi API/mạng lỗi, lộ thông báo tiếng Anh (`Failed to fetch`), và render `<div className="card-grid">` rỗng thừa khi lỗi lần đầu** (`src/RoomsView.jsx:39-44, 88-100`) | **Cả hai (A & B)** *(Lượt B phát hiện sâu hơn thêm chi tiết thẻ `.card-grid` rỗng thừa)* | **Đã tự kiểm** — đọc `src/RoomsView.jsx`: `.catch` không xóa `rooms` và lấy thô `err.message`; nhánh render rơi vào `.card-grid` khi `error` có giá trị | **Đúng** | **Trung bình** — Đã sửa bằng `resolveRoomsViewState`, `toVietnameseFetchError` và `setRooms([])` khi lỗi |
| 2 | **Nháy khung hình sai (stale render frame) trước khi `useEffect` đặt `loading = true`** (`src/RoomsView.jsx:12-25, 88-100`: đổi từ `50` sang `8` nháy thông báo *"Không có phòng họp nào chứa được từ 8 người..."*; đổi `abc` sang `20` nháy 3 phòng cũ) | **Chỉ Lượt B** | **Đã tự kiểm** — đối chiếu luồng state React ở `src/RoomsView.jsx`: `minCapacity` và `attendeeError` tính đồng bộ trong render trong khi `setLoading(true)` chỉ chạy sau commit trong `useEffect` | **Đúng** | **Trung bình** — Đã sửa bằng cách theo dõi `loadedQueryKey` so với `currentQueryKey` trong `resolveRoomsViewState` |
| 3 | **API bỏ qua tham số `minCapacity` bị trùng lặp (HTTP Parameter Pollution)** (`server/index.js:84`: dùng `.get('minCapacity')` nên `?minCapacity=8&minCapacity=abc` trả `200` và `?minCapacity=&minCapacity=20` trả đủ 3 phòng) | **Cả hai (A & B)** *(Lượt B thử đủ 3 kịch bản gồm cả trường hợp giá trị đầu rỗng)* | **Đã tự kiểm** — chạy probe HTTP trực tiếp: `/api/rooms?minCapacity=8&minCapacity=abc => 200` và `/api/rooms?minCapacity=&minCapacity=20 => 200` cả 3 phòng | **Đúng** | **Thấp** — Đã sửa dùng `searchParams.getAll('minCapacity')` và trả `400` tiếng Việt khi > 1 giá trị |
| 4 | **Thiếu `AbortController` để hủy `fetch` cũ đang bay khi đổi bộ lọc nhanh** (`src/RoomsView.jsx:16-51`) | **Cả hai (A & B)** | **Đã tự kiểm** — đọc `useEffect` ở `src/RoomsView.jsx`: cleanup chỉ đặt `cancelled = true`, không truyền `signal` hay gọi `controller.abort()` | **Đúng** | **Thấp** — Đã sửa thêm `AbortController` và bỏ qua `AbortError` |
| 5 | **Bộ test API thiếu kiểm tra điều kiện biên bằng (`capacity === minCapacity`: `6, 10, 20` và sát trên `7, 11, 21`)** (`tests/rooms-filter.api.test.js:18-61`: đổi `>=` thành `>` thì 38 test vẫn xanh) | **Chỉ Lượt B** | **Đã tự kiểm** — đọc `tests/rooms-filter.api.test.js`: chỉ kiểm `minCapacity=8` và `50`, chưa phủ các mốc biên `6, 7, 10, 11, 20, 21` | **Đúng** | **Thấp** — Đã bổ sung test biên cho `6, 7, 10, 11, 20, 21` trong `tests/rooms-filter.api.test.js` |
| 6 | **Thiếu `aria-describedby` liên kết `<input>` với thông báo lỗi `role="alert"`** (`src/RoomsView.jsx:69-86`) | **Chỉ Lượt B** | **Đã tự kiểm** — đọc JSX ở `src/RoomsView.jsx`: `<p role="alert">` chưa có `id`, `<input>` chưa có `aria-describedby` | **Đúng** | **Thấp** — Đã sửa gắn `id="rooms-filter-error"` và `aria-describedby` |
| 7 | **Dấu trừ Unicode `−5` (U+2212) nhận thông báo lỗi chung thay vì thông báo riêng cho số âm** (`src/roomFilter.js:2, 32-38`) | **Chỉ Lượt A** | **Đã tự kiểm** — chạy probe `/api/rooms?minCapacity=%E2%88%925 => 400` kèm thông báo tiếng Việt rõ ràng; đúng là rơi vào lỗi chung thay vì lỗi số âm, nhưng không vi phạm yêu cầu | **Đúng (rất nhỏ / tùy bối cảnh)** | **Thấp** — Đã cập nhật `NEGATIVE_NUMBER_RE` hỗ trợ thêm dấu `−` (U+2212) |
| 8 | **Xếp việc *"chưa có test UI / chưa chạy `vite build` do thiếu `node_modules`"* thành phát hiện mức Trung bình của commit** | **Chỉ Lượt A** | **Đã tự kiểm** — kiểm tra `starter-booking-app`: repo gốc không cài sẵn `node_modules` và `package.json` không có thư viện DOM test; đây là giới hạn môi trường chứ không phải lỗi do commit tạo ra | **Sai phân loại (không phải lỗi của commit)** *(Lượt B chỉ ghi chú đúng chỗ ở phần giới hạn môi trường)* | **Không áp dụng vào sửa lỗi code** — đã bổ sung unit test thuần cho logic trạng thái UI `resolveRoomsViewState` & `toVietnameseFetchError` |

---

## 3. So sánh Lượt A (cùng hội thoại) vs Lượt B (hội thoại mới)

| Tiêu chí | Lượt A — Tự soi trong cùng hội thoại | Lượt B — Mở hội thoại mới độc lập |
|---|---|---|
| **Số phát hiện đúng** | **4** phát hiện đúng về mã nguồn (3 lỗi/thiếu sót thực sự `#1, #3, #4` + 1 tiểu tiết `#7`), nhưng **bỏ sót 3 phát hiện đúng quan trọng** (`#2` lỗi nháy khung hình React mức Trung bình, `#5` thiếu test biên `>=` vs `>`, `#6` thiếu `aria-describedby`). | **6/6** phát hiện đúng (100% chính xác sau khi tự kiểm chứng), phủ trọn cả 3 lỗi thật của Lượt A ở mức chi tiết hơn và phát hiện thêm **3 vấn đề mới** (`#2, #5, #6`). |
| **Số phát hiện sai** | **1** phát hiện sai phân loại (`#8`: tính giới hạn môi trường của `starter-booking-app` làm lỗi mức Trung bình của commit); **0** lỗi bịa đặt (hallucination). | **0** phát hiện sai (cả 6/6 đều được xác nhận trong mã nguồn/chạy thử; giới hạn `node_modules` được tách riêng đúng chỗ). |
| **Đường sai có được thử không** | **Có** — chạy thử 20 request API biên/lỗi + 3 input JS + `npm test` (**23 probe cases**). | **Có, sâu và hệ thống hơn hẳn** — chạy thử 36 case unit + 9 case biên API + 20 case lỗi API (kể cả `%ZZ`, SQLi, Unicode fullwidth) + 3 case trùng tham số + `npm test` (**68 probe cases**, gấp ~3 lần Lượt A). |
| **Thời gian thực hiện** | **~2 phút 13 giây** (đo thực tế từ 07:51:05Z đến 07:53:18Z; agent ước lượng ~1,5 phút) — **nhanh hơn gần gấp đôi** vì đã có sẵn ngữ cảnh. | **~4 phút 16 giây** (đo thực tế từ 07:51:05Z đến 07:55:21Z) — **chậm hơn ~1,9 lần** vì phải nạp lại toàn bộ spec, `AGENTS.md`, diff và kiểm tra độc lập từ đầu. |

---

## 4. Kết luận: Khi nào dùng cách nào?

1. **Dùng Lượt A (tự soi trong cùng hội thoại)** khi:
   - Cần **kiểm tra nhanh (smoke self-check)** ngay sau một thay đổi nhỏ, ít rủi ro, trước khi gửi review chính thức.
   - Đang ở giữa vòng lặp phát triển cần tiết kiệm thời gian/chi phí token (~nhanh gấp đôi) để dọn các lỗi dễ thấy (quên xóa stale state, thiếu `AbortController`, kiểm tra sơ bộ API).
   - **Hạn chế cần nhớ:** Agent mang theo thiên kiến xác nhận (confirmation bias) từ quá trình tự viết code nên dễ bỏ sót lỗi nằm ngay trong giả định thiết kế của chính mình (như lỗi render frame của React `#2` hay điểm mù test biên `#5`).

2. **Dùng Lượt B (mở hội thoại mới độc lập)** khi:
   - **Trước khi commit/merge tính năng quan trọng, thay đổi luồng trạng thái UI, logic nghiệp vụ, bảo mật hoặc refactor giữ nguyên hành vi** (đúng tinh thần skill `obra/superpowers: requesting-code-review`).
   - Khi nghi ngờ có điểm mù ở test hoặc edge cases phức tạp — hội thoại mới không bị neo bởi chuỗi suy nghĩ cũ, nên đặt câu hỏi phản biện tốt hơn (như thử mutation `>=` vs `>` và lần theo từng frame render của React) và thử đường sai có hệ thống hơn.
   - Chấp nhận đánh đổi thời gian lâu hơn (~gấp đôi) để đổi lấy chất lượng phát hiện cao hơn và ít bỏ sót lỗi mức Trung bình/Cao.

---

## 5. Kết quả sửa các lỗi đã xác nhận (theo TDD Red → Green)

Toàn bộ các lỗi xác nhận ở mục 2 (`#1` đến `#7`) đã được sửa theo quy trình TDD:
1. Viết test thất bại trước (RED — `2` fail: thiếu `resolveRoomsViewState`/`toVietnameseFetchError` và API trả `200` cho tham số `minCapacity` trùng lặp).
2. Sửa mã tại [src/roomFilter.js](src/roomFilter.js), [src/RoomsView.jsx](src/RoomsView.jsx), và [server/index.js](server/index.js).
3. Chạy lại toàn bộ `npm test` (GREEN): **46/46 test PASS** (`8/8` suites, `0` fail — xem [evidence/05-tdd-red-green-after-fixes.txt](evidence/05-tdd-red-green-after-fixes.txt)).
