# Kết quả Lượt B — Review ở hội thoại mới độc lập

- **Conversation ID:** `113ed7fd-9e0f-462a-bf49-2ca8d906aea6` (hội thoại mới hoàn toàn, chỉ đọc, không có lịch sử cài đặt)
- **Thời gian đo thực tế:** ~4 phút 16 giây (khởi tạo lúc `07:51:05Z`, hoàn tất lúc `07:55:21Z`)
- **Trạng thái sửa file:** Không sửa tệp nào (`git status --short` trống)

## Tóm tắt phát hiện Lượt B trả về
1. **(Trung bình)** `src/RoomsView.jsx:39-44, 88-100`: Giữ nguyên danh sách phòng cũ (stale data) khi gọi API lỗi, render `<div className="card-grid">` rỗng thừa khi lỗi lần đầu, và lộ thông báo lỗi tiếng Anh (`Failed to fetch` / `Load failed`).
2. **(Trung bình)** `src/RoomsView.jsx:12-25, 88-100`: Nháy khung hình sai (stale render frame) trước khi `useEffect` đặt `loading = true` (ví dụ đổi từ `50` sang `8` nháy thông báo không có phòng cho 8 người; đổi từ `abc` sang `20` nháy 3 phòng cũ).
3. **(Thấp)** `server/index.js:84`: API bỏ qua tham số `minCapacity` bị lặp (HTTP Parameter Pollution) — đã chứng minh 3 trường hợp: `minCapacity=8&minCapacity=abc` (`200`), `minCapacity=8&minCapacity=-5` (`200`), `minCapacity=&minCapacity=20` (`200` cả 3 phòng).
4. **(Thấp)** `src/RoomsView.jsx:16-51, 74`: Thiếu `AbortController` và không debounce khi gõ nhanh.
5. **(Thấp)** `tests/rooms-filter.api.test.js:18-61`: Bộ test API chưa phủ điều kiện biên bằng (`capacity === minCapacity`: `6, 10, 20`) và sát trên (`7, 11, 21`); đổi `>=` thành `>` thì 38 test vẫn xanh.
6. **(Thấp)** `src/RoomsView.jsx:69-86`: Thiếu `aria-describedby` nối `<input>` với thông báo lỗi `role="alert"`.

## Chạy thử đường sai
- Có: 36 case unit cho `parseAttendeeCount` + 9 case biên API (`1, 6, 7, 10, 11, 20, 21, MAX_SAFE_INTEGER, 08`) + 20 case lỗi API (kể cả `%ZZ`, SQLi, Unicode fullwidth `８`, `−8`) + 3 case tham số lặp + `npm test` (`38/38 pass`) — tổng 68 probe cases.
- Ghi chú giới hạn môi trường (`node_modules` chưa cài) tách riêng, không xếp thành lỗi của commit.
