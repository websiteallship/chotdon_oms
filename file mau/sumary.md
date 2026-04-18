MASTER PROMPT: DỰ ÁN MINI-OMS TRÊN GOOGLE APPS SCRIPT
[1. BỐI CẢNH DỰ ÁN (CONTEXT)]
Tôi đang xây dựng một công cụ (Mini-OMS / Order Processing Tool) trên nền tảng Google Sheets và Google Apps Script (GAS).
Mục tiêu là tự động hóa luồng xử lý dữ liệu khách hàng (Data Lead) từ các kênh quảng cáo (ví dụ: LadiPage, TikTok, Facebook) có định dạng tự do, bóc tách thông tin, cho phép Sale chốt đơn qua Web UI, và xuất ra một file CSV chuẩn xác 100% theo format của hệ thống quản lý kho (OMS).

[2. ĐẦU VÀO & ĐẦU RA (INPUT & OUTPUT)]

Đầu vào (Raw Data): Các file CSV xuất từ hệ thống Landing Page.

Đặc điểm: Cấu trúc cột thay đổi tùy theo chiến dịch.

Dữ liệu thô: Cột Sản phẩm là dạng chuỗi văn bản tự do (VD: "Mua 2 cây dao cắt 229k + FREESHIP"). Cột Địa chỉ là chuỗi liền mạch (VD: "33 bình thung, bình an, dĩ an, Bình Dương").

Đầu ra (Expected Output): File CSV Template_Import_OR.csv.

Đặc điểm: Cấu trúc cố định nghiêm ngặt. Yêu cầu tách bạch rõ ràng các trường: SKU (Barcode), Số lượng, Người mua, Điện thoại, Tên phường/xã, Tên quận/huyện, Tên tỉnh/TP, Địa chỉ.

[3. CẤU TRÚC DATABASE (GOOGLE SHEETS)]
Hệ thống sử dụng các sheet sau làm cơ sở dữ liệu:

Master_Product: Chứa danh mục sản phẩm (SKU, Tên sản phẩm, Giá, Keywords nhận diện).

Master_Location: Chứa danh mục địa lý chuẩn (Tỉnh, Huyện, Xã và Mã code tương ứng).

Config_Mapping: Cấu hình động ghép nối cột (Source Column -> Target OMS Column) theo từng loại nguồn (Profile_Name).

Data_Leads: Nơi chứa dữ liệu thô import vào. Thêm các cột quản lý: Trạng thái, Sale phụ trách.

Data_Orders: Bảng chứa dữ liệu đã được chuẩn hóa (Transform) sau khi Sale chốt đơn. Đây là bảng dùng để xuất file CSV cho OMS.

[4. YÊU CẦU LOGIC CỐT LÕI (CORE MODULES)]
Bạn đóng vai trò là một System/Data Engineer & GAS Developer. Vui lòng ghi nhớ 3 thuật toán cốt lõi sau cần triển khai trong dự án:

Module 1: Dynamic Field Mapping (Ghép nối động): Hệ thống đọc cấu hình từ sheet Config_Mapping. Khi truyền vào một file Lead mới và chỉ định "Profile LadiPage", code phải tự động nhặt đúng cột từ file thô và đẩy vào đúng cột đích của bảng OMS mà không cần hard-code tên cột.

Module 2: Product Parser (Bóc tách sản phẩm): Dùng Regex và Keyword Matching. Quét cột Sản phẩm dạng text (VD: "Mua 2 cây mẫu 5018 màu cam"). Bóc tách ra Số lượng = 2, đối chiếu "màu cam" / "5018" với Master_Product để trích xuất chuẩn xác SKU (Barcode).

Module 3: Address Parser (Bóc tách địa chỉ): Chuyển đổi text thô thành 3 cấp hành chính. Sử dụng thuật toán cắt chuỗi (split bằng dấu phẩy) hoặc String Similarity để đối chiếu chuỗi gốc với sheet Master_Location, từ đó tách ra Tỉnh/TP, Quận/Huyện, Phường/Xã chuẩn.

[5. WORKFLOW VẬN HÀNH (OPERATIONAL FLOW)]

Ingestion: Tải data lead lên sheet Data_Leads theo chuẩn Profile đã chọn.

Processing: Script ngầm chạy Parser cho Sản phẩm và Địa chỉ.

UI Interaction (Web App): Trình bày dữ liệu lên HTML/JS Web App. Sale có thể chọn dòng, xem trước dữ liệu đã bóc tách, chỉnh sửa nếu sai, và bấm "Chốt Đơn".

Export: Dữ liệu chốt thành công đẩy sang Data_Orders. Có nút bấm tự động tạo và tải xuống file CSV chuẩn hóa.