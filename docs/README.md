# Mini-OMS — Tài liệu kỹ thuật

> **Tool chuyển đổi data lead thô → CSV chuẩn OMS kho vận**  
> Nền tảng: Google Sheets + Google Apps Script + HTML Web App

---

## Tổng quan

Mini-OMS là công cụ tự động hóa luồng dữ liệu từ nguồn lead marketing (LadiPage, Zapati, TikTok, Facebook) sang file CSV chuẩn 50 cột để import vào hệ thống OMS kho vận.

Hỗ trợ **3-5 Sale** sử dụng đồng thời để chốt đơn hàng, quản lý trạng thái, và export đơn theo đúng template.

---

## Cấu trúc tài liệu

| File | Nội dung |
|------|---------|
| [README.md](./README.md) | File này — tổng quan & index |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Kiến trúc hệ thống, tech stack, data flow |
| [TECH-STACK.md](./TECH-STACK.md) | Chi tiết từng công nghệ: version, CDN, giới hạn, migration path |
| [FEATURES.md](./FEATURES.md) | Danh sách tính năng (implemented / planned) |
| [MODULES.md](./MODULES.md) | Tài liệu các GAS module (API, logic, examples) |
| [DATA-SCHEMA.md](./DATA-SCHEMA.md) | Cấu trúc Google Sheets, column definitions |
| [ROADMAP.md](./ROADMAP.md) | Kế hoạch phát triển theo giai đoạn |
| [API.md](./API.md) | GAS function reference (google.script.run) |
| [DEPLOYMENT.md](./DEPLOYMENT.md) | Hướng dẫn setup & deploy |
| [CHANGELOG.md](./CHANGELOG.md) | Lịch sử thay đổi |

---

## Quick Start

```
1. Mở Google Apps Script → tạo project mới
2. Copy toàn bộ .gs files vào project
3. Deploy → "Web App" → "Anyone with link"
4. Mở Web App URL → Settings → paste Google Sheet URL
5. Import CSV → Chốt đơn → Export
```

Chi tiết xem [DEPLOYMENT.md](./DEPLOYMENT.md).

---

## Tech Stack

| Layer | Tech | Ghi chú |
|-------|------|---------|
| Backend | Google Apps Script | Deploy as Web App |
| Database | Google Sheets | 6 sheets |
| Frontend | HTML + Vanilla JS | Trong GAS HtmlService |
| UI Components | Shoelace 2.20.1 | CDN jsDelivr |
| Styling | Tailwind CSS CDN | |
| Icons | Lucide | CDN unpkg |
| Virtual Scroll | Hyperlist | CDN jsDelivr |

---

## Brands hiện tại

| Brand Code | Tên | SKU Count |
|-----------|-----|-----------|
| `ALL` | Allship — Dao cắt băng keo | 4 SKU |
| `ZPT` | Zapati — Dép da nam | 105 SKU |

---

## Liên kết nhanh

- [Cấu trúc module GAS →](./MODULES.md)
- [Schema 6 sheets →](./DATA-SCHEMA.md)
- [Roadmap →](./ROADMAP.md)
- [API Reference →](./API.md)
