# Thư mục sao lưu dữ liệu (Backups)

Thư mục này chứa các file sao lưu tự động trước mỗi lần nâng cấp hệ thống Golden Palace.

## 1. Lệnh tạo bản sao lưu mới (Trước khi cập nhật)
Chạy lệnh sau tại thư mục `golden-palace`:
```bash
npm run backup [ghi_chú_ngắn]
```
*Ví dụ:*
```bash
npm run backup truoc_khi_cap_nhat_gia
```

**Hệ thống sẽ tự động làm 2 việc:**
1. Lưu toàn bộ 21 bảng trong Database PostgreSQL (bao gồm thứ tự ảnh sảnh, thực đơn, khách hàng, cấu hình AI...) thành 1 file `.json` có gắn ngày giờ.
2. Tự động tạo 1 Git Tag tương ứng để đánh dấu mã nguồn phiên bản đó.

---

## 2. Lệnh khôi phục lại khi gặp sự cố
### Khôi phục lại bản backup mới nhất:
```bash
npm run restore
```

### Khôi phục lại một bản backup cụ thể:
```bash
npm run restore backup_20261104092332_initial_setup.json
```

### Quay lại mã nguồn code lúc backup:
Nếu cần đưa cả mã nguồn code về thời điểm sao lưu:
```bash
git checkout backup-YYYYMMDDHHmmss
```
*(Tên Git tag được in rõ trong thông tin metadata của từng file backup).*
