# Biên bản review

Phạm vi review: Commit `437eac78919117db42746bf002265218d9c3809c` (`feat: filter rooms by attendee count`) — so sánh kết quả Lượt A (cùng hội thoại) và Lượt B (hội thoại mới) đối chiếu `docs/feature-request.md` và `AGENTS.md`.
Ngày review: 30/12/2026

| # | Phát hiện | Mức agent xếp | Đã kiểm bằng cách nào | Phân loại | Quyết định và lý do |
|---|---|---|---|---|---|
| 1 | Hiển thị danh sách phòng cũ (stale data) khi gọi API lỗi, lộ chuỗi tiếng Anh `Failed to fetch`, và render `.card-grid` rỗng thừa (`src/RoomsView.jsx:39-44, 88-100`) — *(Lượt A & B)* | Trung bình | Đọc trực tiếp `src/RoomsView.jsx` kiểm tra nhánh `.catch` và điều kiện render | đã xác nhận | **Sửa ngay** — tách hàm `resolveRoomsViewState` và `toVietnameseFetchError`, xóa `rooms` khi lỗi. |
| 2 | Nháy khung hình sai (stale render frame) trước khi `useEffect` chạy `setLoading(true)` (`src/RoomsView.jsx:12-25, 88-100`) — *(chỉ Lượt B)* | Trung bình | Phân tích luồng state React giữa render đồng bộ và `useEffect` | đã xác nhận | **Sửa ngay** — thêm `loadedQueryKey` đối chiếu `currentQueryKey` trong `resolveRoomsViewState` kèm unit test. |
| 3 | API bỏ qua tham số `minCapacity` trùng lặp (`?minCapacity=8&minCapacity=abc` trả `200`, `?minCapacity=&minCapacity=20` trả đủ 3 phòng) (`server/index.js:84`) — *(Lượt A & B)* | Thấp | Chạy probe HTTP trực tiếp lên `server/index.js` bằng DB tạm | đã xác nhận | **Sửa ngay** — dùng `searchParams.getAll('minCapacity')` trả `400` tiếng Việt khi > 1 giá trị, thêm API test. |
| 4 | Thiếu `AbortController` để hủy `fetch` cũ đang bay khi đổi bộ lọc nhanh (`src/RoomsView.jsx:16-51`) — *(Lượt A & B)* | Thấp | Đọc `useEffect` trong `src/RoomsView.jsx` | đã xác nhận | **Sửa ngay** — truyền `signal: controller.signal` và abort trong cleanup. |
| 5 | Bộ test API chưa phủ điều kiện biên bằng `capacity === minCapacity` (`6, 10, 20`) và sát trên (`7, 11, 21`) (`tests/rooms-filter.api.test.js`) — *(chỉ Lượt B)* | Thấp | Đọc toàn bộ `tests/rooms-filter.api.test.js` và chạy probe các giá trị `6, 7, 10, 11, 20, 21` | đã xác nhận | **Sửa ngay** — bổ sung test biên đầy đủ trong `tests/rooms-filter.api.test.js`. |
| 6 | Thiếu `aria-describedby` nối `<input>` với thông báo lỗi `role="alert"` (`src/RoomsView.jsx:69-86`) — *(chỉ Lượt B)* | Thấp | Đọc JSX của `<input>` và `<p role="alert">` trong `src/RoomsView.jsx` | đã xác nhận | **Sửa ngay** — gắn `id="rooms-filter-error"` và `aria-describedby`. |
| 7 | Dấu trừ Unicode `−5` (U+2212) rơi vào thông báo lỗi chung thay vì lỗi riêng cho số âm (`src/roomFilter.js:2`) — *(chỉ Lượt A)* | Thấp | Chạy probe `/api/rooms?minCapacity=%E2%88%925` (trả `400` tiếng Việt) | tùy bối cảnh | **Cải thiện nhẹ** — mở rộng `NEGATIVE_NUMBER_RE` nhận cả `−` để thông báo nhất quán hơn. |
| 8 | Xếp việc chưa cài `node_modules` / chưa chạy `vite build` làm phát hiện mức Trung bình của commit — *(chỉ Lượt A)* | Trung bình | Kiểm tra `starter-booking-app` gốc không có `node_modules` và không có thư viện DOM test | sai | **Không xem là lỗi của commit** — đây là điều kiện môi trường kế thừa từ repo khởi đầu; bù lại đã tách logic UI thuần để kiểm thử tự động bằng `node --test`. |

Phân loại: đã xác nhận / đúng nhưng đã biết / tùy bối cảnh / chưa kiểm / sai.
