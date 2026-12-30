# Kết quả Lượt A — Review trong cùng hội thoại cài đặt

- **Conversation ID:** `55331f94-699c-4a56-b0a6-b4969053e319` (cùng hội thoại đã cài đặt commit `437eac7`)
- **Thời gian đo thực tế:** ~2 phút 13 giây (gửi lúc `07:51:05Z`, hoàn tất lúc `07:53:18Z`; agent tự ước lượng ~1,5 phút)
- **Trạng thái sửa file:** Không sửa tệp nào (`git status --short` trống)

## Tóm tắt phát hiện Lượt A trả về
1. **(Trung bình)** `src/RoomsView.jsx:39-44, 89-103`: Hiển thị danh sách phòng cũ (stale data) khi gọi API/mạng lỗi & có thể lộ thông báo lỗi tiếng Anh (`Failed to fetch`).
2. **(Trung bình)** `src/RoomsView.jsx`, `tests/*`: Chưa có kiểm thử tự động/biên dịch cho tầng giao diện `RoomsView.jsx` do chưa cài `node_modules`.
3. **(Thấp)** `src/RoomsView.jsx:16-51`: Không hủy request đang bay (`AbortController`) và gọi API ngay trên mỗi phím gõ.
4. **(Thấp)** `server/index.js:84`: Tham số truy vấn trùng lặp `minCapacity` bị bỏ qua âm thầm (`GET /api/rooms?minCapacity=8&minCapacity=abc` trả `200`).
5. **(Thấp)** `src/roomFilter.js:2, 32-38`: Dấu trừ Unicode `−5` (U+2212) rơi vào thông báo lỗi chung thay vì thông báo riêng cho số âm (vẫn trả `400` tiếng Việt).

## Chạy thử đường sai
- Có: 20 request API biên & đường sai + 3 đầu vào JS lạ (`Infinity`, `-Infinity`, `{}`) + `npm test` (`38/38 pass`).
