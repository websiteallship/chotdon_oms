---
name: 10-active-skills
description: "ACTIVE_SKILLS tracker cho dự án Mini-OMS. Liệt kê các skills đang active, khi nào dùng skill nào."
type: rule
scope: always
---

# ACTIVE_SKILLS — Mini-OMS

## Project Skills (Custom)

| Skill | Trigger khi... |
|-------|---------------|
| `gas-oms-dev` | Viết/sửa bất kỳ file `.gs` |
| `vn-address-parser` | Viết/debug `AddressParser.gs` hoặc cần parse địa chỉ VN |
| `oms-product-parser` | Viết/debug `ProductParser.gs` hoặc cần parse sản phẩm |

## Library Skills (Copied từ skills-old)

| Skill | Trigger khi... |
|-------|---------------|
| `google-sheets-automation` | Cần pattern đọc/ghi Sheets không có trong `gas-oms-dev` |
| `ui-ux-designer` | Thiết kế layout mới, wireframe, design decision |
| `ui-skills` | Cần constraints/checklist cho interface |
| `theme-factory` | Chọn/điều chỉnh color palette |
| `mermaid-expert` | Vẽ diagram (ERD, flow, state machine) |
| `verification-before-completion` | Trước khi báo cáo hoàn thành task |
| `performance-optimizer` | Optimization ngoài những gì đã có trong `05-performance-rules.md` |
| `subagent-driven-development` | Task lớn cần chạy song song |

## Rules Priority Order

Khi có conflict giữa các rules:

```
01-project-overview        (highest — các nguyên tắc cốt lõi)
04-security-rules          (next — security không thỏa hiệp)
06-data-schema-rules       (next — schema bất biến)
07-business-logic-rules    (next — logic nghiệp vụ)
05-performance-rules       (consider — không trade off với correctness)
02-gas-coding-standards    (apply — coding style)
03-ui-ux-rules             (apply — UI consistency)
08-frontend-js-rules       (apply — JS patterns)
09-testing-rules           (verify — trước khi done)
```

## Quick Reference: Rules by Phase

### Phase 1: Setup & Config
- `01-project-overview` — architecture tổng quan
- `04-security-rules` — clone sheet, không hardcode ID
- `06-data-schema-rules` — tạo đúng 6 sheets

### Phase 2: Backend GAS
- `02-gas-coding-standards` — naming, error handling
- `05-performance-rules` — batch ops, CacheService
- `07-business-logic-rules` — phone normalize, COD, status flow
- Skill: `gas-oms-dev` + `vn-address-parser` + `oms-product-parser`

### Phase 3: Frontend WebApp
- `03-ui-ux-rules` — design tokens, components
- `08-frontend-js-rules` — google.script.run, state, DOM
- Skill: `ui-ux-designer` + `ui-skills`

### Phase 4: Testing & Deploy
- `09-testing-rules` — test cases, checklist
- Skill: `verification-before-completion`

## Notes & Decisions Log

| Ngày | Quyết định | Lý do |
|------|-----------|-------|
| 2026-04-16 | Màu sắc là trường MANDATORY | Không có màu → SKU sai → kho xuất nhầm |
| 2026-04-16 | Combo: qty = paid + free | Kho xuất theo tổng thực tế |
| 2026-04-16 | Không sửa sheet gốc | Bảo vệ data gốc khách hàng |
| 2026-04-16 | Map theo header name, không index | Chống vỡ khi source thay đổi cột |
| 2026-04-16 | _Extra JSON cho unmapped columns | Không mất data khi schema thay đổi |
| 2026-04-16 | Versioned profiles | Import cũ không ảnh hưởng khi update mapping |
| 2026-04-16 | Light mode only | Môi trường làm việc ban ngày, ưu tiên readability |
| 2026-04-16 | Shoelace 2.20.1 (không upgrade) | Stable, đủ component, Web Awesome migrate sau MVP |
