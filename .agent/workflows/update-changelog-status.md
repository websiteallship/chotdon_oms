---
name: update-changelog-status
description: Quy trình chuẩn để cập nhật trạng thái dự án và changelog.
---

# Quy trình Cập nhật Change Log và Trạng thái Dự án

## 1. Phân tích Hiện trạng
- Kiểm tra mã nguồn hiện tại, so sánh với `docs/ROADMAP.md` và `docs/FEATURES.md`.
- Chạy các test case (nếu có, ví dụ `Tests.gs`) để xác nhận các tính năng đã hoàn thành.

## 2. Cập nhật Tài liệu
- **CHANGELOG.md**: Thêm phiên bản mới, ngày tháng, và liệt kê các thay đổi (Added, Changed, Deprecated, Removed, Fixed, Security).
- **ROADMAP.md**: Đánh dấu `[x]` cho các mục đã hoàn thành, chuyển sang mục tiêu tiếp theo.
- **FEATURES.md**: Cập nhật trạng thái các tính năng thành "Hoàn thành" hoặc "Đang phát triển".

## 3. Xác minh
- Đọc lại các file đã chỉnh sửa.
- Đảm bảo tính nhất quán giữa các file tài liệu.
