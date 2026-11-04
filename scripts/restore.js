const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Thứ tự xoá dữ liệu (Bảng con xoá trước, bảng cha xoá sau để không bị vướng khoá ngoại FK)
const DELETE_ORDER = [
  'proposalFavoriteMenu',
  'proposalAddOn',
  'proposalVenue',
  'proposal',
  'lead',
  'tableMenu',
  'servicePackagePricing',
  'servicePackageItem',
  'servicePackage',
  'addOnServicePricing',
  'addOnService',
  'venuePricing',
  'venue',
  'menuCombo',
  'beverageItem',
  'sessionTracking',
  'post',
  'aiRule',
  'aiUnansweredQuestion',
  'aiSystemConfig',
  'user'
];

// Thứ tự thêm lại dữ liệu (Bảng cha tạo trước, bảng con tạo sau)
const INSERT_ORDER = [...DELETE_ORDER].reverse();

async function main() {
  const backupDir = path.join(process.cwd(), 'backups');
  if (!fs.existsSync(backupDir)) {
    console.error('❌ Thư mục backups không tồn tại hoặc chưa có bản sao lưu nào!');
    process.exit(1);
  }

  // Xác định file backup cần khôi phục
  let targetFile = process.argv[2];
  if (!targetFile) {
    const files = fs.readdirSync(backupDir).filter(f => f.endsWith('.json')).sort().reverse();
    if (files.length === 0) {
      console.error('❌ Không tìm thấy bản backup (.json) nào trong thư mục backups/');
      process.exit(1);
    }
    targetFile = files[0];
    console.log(`ℹ️ Không chỉ định file, tự động chọn bản backup mới nhất: ${targetFile}`);
  }

  const filePath = path.isAbsolute(targetFile) ? targetFile : path.join(backupDir, targetFile);
  if (!fs.existsSync(filePath)) {
    console.error(`❌ File backup không tồn tại: ${filePath}`);
    process.exit(1);
  }

  console.log(`\n======================================================`);
  console.log(`⚠️  BẮT ĐẦU KHÔI PHỤC DỮ LIỆU TỪ BẢN SAO LƯU`);
  console.log(`📁 File nguồn: ${filePath}`);
  console.log(`======================================================\n`);

  const raw = fs.readFileSync(filePath, 'utf8');
  const backup = JSON.parse(raw);

  console.log(`📌 Thông tin bản backup:`);
  console.log(`   - Tên: ${backup.metadata?.backupName}`);
  console.log(`   - Thời gian tạo: ${backup.metadata?.createdAt}`);
  console.log(`   - Git commit: ${backup.metadata?.gitCommit?.slice(0, 7)} (nhánh ${backup.metadata?.gitBranch})`);
  console.log(`   - Ghi chú: ${backup.metadata?.note}\n`);

  console.log(`⏳ Đang làm sạch và khôi phục dữ liệu PostgreSQL...`);

  // Xoá dữ liệu hiện tại theo thứ tự an toàn
  for (const modelName of DELETE_ORDER) {
    if (prisma[modelName] && typeof prisma[modelName].deleteMany === 'function') {
      try {
        await prisma[modelName].deleteMany({});
      } catch (err) {
        console.warn(`   ⚠️ Xoá bảng ${modelName} có cảnh báo: ${err.message}`);
      }
    }
  }

  // Khôi phục lại từng bảng từ backup
  let totalRestored = 0;
  for (const modelName of INSERT_ORDER) {
    const rows = backup.tables?.[modelName] || [];
    if (prisma[modelName] && rows.length > 0) {
      let count = 0;
      for (const row of rows) {
        try {
          // Chuẩn hoá kiểu Date nếu có
          const formatted = { ...row };
          for (const key of Object.keys(formatted)) {
            if (typeof formatted[key] === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(formatted[key])) {
              formatted[key] = new Date(formatted[key]);
            }
          }
          await prisma[modelName].create({ data: formatted });
          count++;
        } catch (err) {
          console.error(`   ❌ Lỗi chèn dòng vào ${modelName}:`, err.message);
        }
      }
      totalRestored += count;
      console.log(`   ✅ Đã khôi phục [${modelName}]: ${count}/${rows.length} bản ghi`);
    }
  }

  console.log(`\n======================================================`);
  console.log(`🎉 KHÔI PHỤC DỮ LIỆU DATABASE THÀNH CÔNG!`);
  console.log(`📊 Tổng cộng đã nạp lại ${totalRestored} bản ghi về đúng thời điểm sao lưu.`);
  if (backup.metadata?.gitCommit) {
    console.log(`💡 Mẹo: Nếu mã nguồn code cũng bị lỗi, Chinh có thể quay lại code lúc backup bằng lệnh:`);
    console.log(`   git checkout ${backup.metadata.gitCommit.slice(0, 7)}`);
  }
  console.log(`======================================================\n`);
}

main()
  .catch(err => {
    console.error('❌ Lỗi tiến trình khôi phục:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
