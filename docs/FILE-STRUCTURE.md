# FILE STRUCTURE — Mini-OMS Tool Import

> Cập nhật: 2026-04-16

---

## Tổng quan cây thư mục

```
tool_import_oms/
├── .agent/                         # Agent intelligence layer
│   ├── rules/                      # Project rules & coding standards
│   │   ├── 01-project-overview.md  # Tổng quan dự án, mục tiêu, scope
│   │   ├── 02-gas-coding-standards.md  # GAS coding conventions
│   │   ├── 03-ui-ux-rules.md       # UI/UX rules cho Google HTML Service
│   │   ├── 04-security-rules.md    # Security rules (XSS, injection, auth)
│   │   ├── 05-performance-rules.md # Performance rules (cache, batch ops)
│   │   ├── 06-data-schema-rules.md # Data schema & validation rules
│   │   ├── 07-business-logic-rules.md  # Business logic (orders, parsing)
│   │   ├── 08-frontend-js-rules.md # Frontend JS rules (Vanilla JS)
│   │   ├── 09-testing-rules.md     # Testing standards & checklist
│   │   └── 10-active-skills.md     # Danh sách skills đang active
│   │
│   ├── skills/                     # Agent skill modules (26 skills)
│   │   ├── gas-oms-dev/            # ⭐ GAS + Google Sheets patterns
│   │   ├── oms-product-parser/     # ⭐ SKU/product parser logic
│   │   ├── vn-address-parser/      # ⭐ VN address fuzzy matching
│   │   ├── backend-security-coder/ # Secure backend coding
│   │   ├── frontend-security-coder/# XSS prevention, output sanitization
│   │   ├── browser-automation/     # Playwright/Puppeteer patterns
│   │   ├── code-refactoring-refactor-clean/ # Clean code, SOLID
│   │   ├── core-components/        # Core UI component library
│   │   ├── frontend-ui-dark-ts/    # Dark UI system (Tailwind + Framer)
│   │   ├── google-sheets-automation/   # Sheets OAuth standalone
│   │   ├── googlesheets-automation/    # Sheets via Rube MCP
│   │   ├── mermaid-expert/         # Mermaid diagram generation
│   │   ├── odoo-sales-crm-expert/  # Odoo Sales/CRM guide
│   │   ├── performance-optimizer/  # Bottleneck analysis & fix
│   │   ├── pipedrive-automation/   # Pipedrive CRM automation
│   │   ├── plan-writing/           # Structured task planning
│   │   ├── senior-fullstack/       # Full-stack best practices
│   │   ├── subagent-driven-development/ # Multi-subagent execution
│   │   ├── theme-factory/          # Font & color theme system
│   │   ├── tool-design/            # Agent tool architecture
│   │   ├── ui-skills/              # UI constraints for agents
│   │   ├── ui-ux-designer/         # UX design & wireframes
│   │   ├── verification-before-completion/ # Completion verification
│   │   ├── web-performance-optimization/   # Core Web Vitals, bundle
│   │   ├── writing-plans/          # Multi-step planning skill
│   │   └── xlsx-official/          # Excel/XLSX handling
│   │
│   └── skills-old/                 # Archived skill versions (deprecated)
│
├── docs/                           # Project documentation
│   ├── FILE-STRUCTURE.md           # ← File này — sơ đồ cấu trúc
│   ├── README.md                   # Giới thiệu tổng quan dự án
│   ├── ARCHITECTURE.md             # Kiến trúc hệ thống (GAS + Sheets)
│   ├── DATA-SCHEMA.md              # Schema dữ liệu Google Sheets
│   ├── MODULES.md                  # Mô tả các module GAS
│   ├── FEATURES.md                 # Danh sách tính năng
│   ├── API.md                      # API endpoints (doGet/doPost)
│   ├── TECH-STACK.md               # Công nghệ sử dụng
│   ├── ROADMAP.md                  # Lộ trình phát triển
│   ├── DEPLOYMENT.md               # Hướng dẫn deploy GAS
│   ├── CHANGELOG.md                # Lịch sử thay đổi
│   └── implementation_plan.md      # Kế hoạch triển khai chi tiết
│
└── file mau/                       # File mẫu & dữ liệu test
    ├── Template_Import_OR.csv          # Template import đơn hàng (gốc)
    ├── Template_Import_OR chu thich.csv # Template có chú thích cột
    ├── Template_Import_OR quan huyen.csv # Template đầy đủ quận/huyện (~764KB)
    ├── 2026 - DATA DAO CẮT BĂNG KEO - LadiPage.csv  # Data mẫu Brand Allship
    ├── 2026 - DATA ZAPATI - D005.csv   # Data mẫu Brand Zapati
    ├── Danh sách sản phẩm dep zapati-20260416.csv    # Master SKU Zapati
    ├── danh sach san pham dao cat.csv  # Master SKU Allship
    └── sumary.md                       # Tóm tắt cấu trúc file mẫu
```

---

## Phân loại theo vai trò

| Thư mục | Vai trò | Ai dùng |
|---------|---------|---------|
| `.agent/rules/` | Project rules — agent đọc trước khi code | AI Agent |
| `.agent/skills/` | Skill modules — năng lực chuyên biệt | AI Agent |
| `docs/` | Documentation — tham khảo kỹ thuật | Dev + Agent |
| `file mau/` | Sample data — test & validate parser | Dev + QA |

---

## Docs quan trọng nhất

| File | Nội dung cốt lõi |
|------|-----------------|
| `ARCHITECTURE.md` | Kiến trúc Brand→Profile→Data trên Sheets |
| `DATA-SCHEMA.md` | Schema đầy đủ các sheet (Master, Orders, Config) |
| `MODULES.md` | Từng module GAS: Parser, Address, Importer... |
| `API.md` | doGet/doPost routing, request/response format |
| `implementation_plan.md` | Phase-by-phase roadmap có task breakdown |

---

## Skills ưu tiên cho dự án này

| Skill | Dùng khi |
|-------|---------|
| `gas-oms-dev` | Bất kỳ code GAS nào |
| `oms-product-parser` | Parse SKU, combo, COD từ raw text |
| `vn-address-parser` | Bóc tách địa chỉ Tỉnh/Huyện/Xã |
| `backend-security-coder` | Validate input, auth token |
| `performance-optimizer` | Tối ưu batch ops, CacheService |
