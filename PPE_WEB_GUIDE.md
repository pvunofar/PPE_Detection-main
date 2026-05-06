# PPE Detection Web Application

## Tổng quan
Ứng dụng web phát hiện thiết bị bảo hộ lao động (PPE) sử dụng YOLOv8 và Flask. Hệ thống có thể phát hiện và đánh giá việc sử dụng thiết bị bảo hộ trong môi trường xây dựng.

## Tính năng chính

### 🔍 Phát hiện PPE
- **Mũ bảo hiểm (Hardhat)**: Phát hiện việc đeo/không đeo mũ bảo hiểm
- **Áo phản quang (Safety Vest)**: Phát hiện việc mặc/không mặc áo phản quang  
- **Khẩu trang (Mask)**: Phát hiện việc đeo/không đeo khẩu trang
- **Người (Person)**: Phát hiện và đếm số người trong ảnh
- **Thiết bị khác**: Cọc tiêu, máy móc, xe cộ

### 📊 Dashboard thông minh
- **Điểm an toàn**: Tính toán từ 0-100 dựa trên tỷ lệ tuân thủ PPE
- **Trạng thái an toàn**: AN TOÀN (≥80), CẢNH BÁO (50-79), NGUY HIỂM (<50)
- **Thống kê real-time**: Số lượng từng loại PPE được phát hiện
- **Cảnh báo vi phạm**: Danh sách chi tiết các vi phạm

### 📷 Đa phương thức input
- **Upload ảnh**: Hỗ trợ JPG, PNG, GIF, BMP, WebP
- **Upload video**: Hỗ trợ MP4, AVI, MOV, MKV, WMV, FLV, WebM
- **Camera trực tiếp**: Sử dụng webcam để phát hiện real-time
- **Tự động chụp**: Chụp và phân tích mỗi 2 giây
- **Chụp thủ công**: Chụp ảnh theo yêu cầu

### 📈 Quản lý lịch sử
- **Lưu trữ tự động**: Lưu tất cả kết quả phát hiện
- **Xem chi tiết**: Click vào ảnh để xem thông tin đầy đủ
- **Xuất CSV**: Export dữ liệu để phân tích
- **Xóa dữ liệu**: Quản lý storage

## Cài đặt và chạy

### 1. Cài đặt dependencies
```bash
pip install -r requirements.txt
```

### 2. Đảm bảo model file
Đặt file `best.pt` vào một trong các vị trí:
- Thư mục gốc: `best.pt`
- Thư mục models: `models/best.pt`
- Đường dẫn tuyệt đối: `D:\Vsvode\Python\PPE_Detection_Main\models\best.pt`

### 3. Chạy ứng dụng
```bash
python app.py
```

### 4. Truy cập web
Mở trình duyệt và truy cập: `http://localhost:5000`

## Cách sử dụng

### Upload ảnh/video
1. Click nút "Tải file lên"
2. Chọn file ảnh hoặc video từ máy tính
3. Hệ thống sẽ tự động phân tích:
   - **Video**: Xử lý từng khung hình và tạo video có chú thích

### Sử dụng Camera
1. Click "Bật Camera" để khởi động webcam
2. Bật "Tự động phát hiện" để phân tích liên tục mỗi 2 giây
3. Hoặc click "Chụp ảnh" để chụp thủ công
4. Click "Tắt Camera" khi hoàn thành

### Điều chỉnh cài đặt
- **Độ tin cậy**: Kéo thanh trượt để thay đổi ngưỡng confidence (0.1-1.0)
- **Tự động phát hiện**: Bật/tắt chế độ phân tích tự động
- **Tần suất xử lý video**: Điều chỉnh số khung hình được xử lý (10-60)

### Xem lịch sử
- Cuộn xuống phần "Lịch sử phát hiện"
- Click vào ảnh/video để xem chi tiết
- Click "Xuất CSV" để tải dữ liệu
- Click "Xóa lịch sử" để xóa tất cả

### Điều khiển video
- **Phát/Tạm dừng**: Điều khiển phát video
- **Thanh tiến trình**: Tua đến vị trí bất kỳ
- **Tải video**: Download video đã xử lý

## Thuật toán tính điểm an toàn

### Công thức cơ bản
```
Điểm = (PPE_có_sẵn / PPE_yêu_cầu) × 100 - (Vi_phạm × 10)
```

### Chi tiết
- **PPE yêu cầu**: Mỗi người cần Mũ bảo hiểm + Áo phản quang (2 PPE/người)
- **Vi phạm**: Mỗi vi phạm (NO-Hardhat, NO-Safety Vest, NO-Mask) trừ 10 điểm
- **Trường hợp đặc biệt**: Nếu không phát hiện người nào, điểm = 100

### Phân loại trạng thái
- **AN TOÀN**: Điểm ≥ 80 (màu xanh)
- **CẢNH BÁO**: Điểm 50-79 (màu vàng)  
- **NGUY HIỂM**: Điểm < 50 (màu đỏ)

## Cấu trúc file

```
PPE_Detection_Main/
├── app.py                 # Flask backend
├── requirements.txt       # Python dependencies
├── templates/
│   └── index.html        # Giao diện web
├── static/
│   ├── style.css         # CSS styling
│   └── script.js         # JavaScript logic
├── models/
│   └── best.pt           # YOLOv8 model
└── results/              # Thư mục lưu kết quả
```

## Troubleshooting

### Model không load được
- Kiểm tra file `best.pt` có tồn tại
- Kiểm tra đường dẫn trong `app.py`
- Đảm bảo đã cài đặt `ultralytics`

### Camera không hoạt động
- Cho phép trình duyệt truy cập camera
- Kiểm tra camera không bị ứng dụng khác sử dụng
- Thử refresh trang web

### Lỗi upload file
- Kiểm tra định dạng file được hỗ trợ
- Đảm bảo file không quá 16MB
- Kiểm tra quyền ghi thư mục `results/`

## API Endpoints

### POST /predict
Upload và phân tích ảnh
- **Input**: Form data với file ảnh
- **Output**: JSON với detections, safety score, violations

### GET /results/<filename>
Lấy ảnh kết quả đã xử lý

### GET /health
Kiểm tra trạng thái hệ thống

## Tùy chỉnh

### Thêm loại PPE mới
1. Cập nhật `PPE_CLASSES` trong `script.js`
2. Thêm logic tính điểm trong `calculate_safety_metrics()`
3. Cập nhật giao diện hiển thị

### Thay đổi thuật toán tính điểm
Chỉnh sửa hàm `calculate_safety_metrics()` trong `app.py`

### Tùy chỉnh giao diện
Chỉnh sửa file `style.css` và `index.html`

## Hỗ trợ
- Email: support@example.com
- GitHub: [Repository Link]
- Documentation: [Wiki Link]
