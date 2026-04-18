# Mini-OMS (Tool Import OMS)

Dự án Mini-OMS dựa trên Google Apps Script (GAS).

## 1. Yêu cầu môi trường
- [Node.js](https://nodejs.org/) (Khuyến nghị LTS)
- Git

## 2. Cài đặt và thiết lập
1. **Kéo code về máy:**
   ```bash
   git clone <REPO_URL>
   cd tool_import_oms
   ```

2. **Cài đặt Clasp (Google Clasp) toàn cục:**
   ```bash
   npm install -g @google/clasp
   ```

3. **Đăng nhập Google Clasp:**
   ```bash
   clasp login
   ```
   *Làm theo hướng dẫn trên trình duyệt để cấp quyền truy cập.*

## 3. Thực thi và Phát triển
Để đẩy code lên Google Apps Script tự động mỗi khi có thay đổi:

```bash
cd gas
clasp push --watch
```
*Lưu ý: Mọi code GAS (`.gs`, `.html`) đều nằm trong thư mục `gas/`. Đảm bảo có file `.clasp.json` hợp lệ trong thư mục này với `scriptId` của dự án.*
