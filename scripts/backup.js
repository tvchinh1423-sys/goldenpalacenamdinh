const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Danh sách tất cả 21 model trong hệ thống theo thứ tự độc lập -> phụ thuộc
const MODELS = [
  'user',
  'venue',
  'venuePricing',
  'servicePackage',
  'servicePackageItem',
  'servicePackagePricing',
  'addOnService',
  'addOnServicePricing',
  'menuCombo',
  'beverageItem',
  'lead',
  'proposal',
  'proposalVenue',
  'proposalAddOn',
  'proposalFavoriteMenu',
  'sessionTracking',
  'post',
  'aiRule',
  'aiUnansweredQuestion',
  'aiSystemConfig',
  'tableMenu'
];

async function main() {
  const noteArg = process.argv.slice(2).join('_').replace(/[^a-zA-Z0-9_-]/g, '') || 'checkpoint';
  const now = new Date();
  const timestamp = now.toISOString().replace(/[-:T]/g, '').slice(0, 14); // YYYYMMDDHHmmss
  const backupName = `backup_${timestamp}_${noteArg}`;

  const backupDir = path.join(process.cwd(), 'backups');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  console.log(`\n======================================================`);
  console.log(`🛡️  BẮT ĐẦU TẠO BẢN SAO LƯU (BACKUP) TOÀN DIỆN`);
  console.log(`⏰ Thời gian: ${now.toLocaleString('vi-VN')}`);
  console.log(`🏷️  Mã định danh: ${backupName}`);
  console.log(`======================================================\n`);

  // 1. Sao lưu Git State (Mã nguồn)
  let currentGitCommit = 'unknown';
  let currentBranch = 'main';
  try {
    currentGitCommit = execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim();
    currentBranch = execSync('git rev-parse --abbrev-ref HEAD', { encoding: 'utf8' }).trim();
    const gitTag = `backup-${timestamp}`;
    execSync(`git tag -a "${gitTag}" -m "Tự động backup trước khi cập nhật: ${backupName}"`);
    console.log(`✅ [MÃ NGUỒN GIT] Đã gắn nhãn an toàn: Tag "${gitTag}" (Commit: ${currentGitCommit.slice(0, 7)})`);
  } catch (err) {
    console.warn(`⚠️  [MÃ NGUỒN GIT] Không tạo được Git tag: ${err.message}`);
  }

  // 2. Sao lưu Database (PostgreSQL Cloud)
  console.log(`\n⏳ Đang trích xuất toàn bộ dữ liệu từ Database PostgreSQL...`);
  const backupData = {
    metadata: {
      backupName,
      createdAt: now.toISOString(),
      gitCommit: currentGitCommit,
      gitBranch: currentBranch,
      note: noteArg
    },
    tables: {}
  };

  let totalRecords = 0;
  for (const modelName of MODELS) {
    if (prisma[modelName] && typeof prisma[modelName].findMany === 'function') {
      try {
        const records = await prisma[modelName].findMany();
        backupData.tables[modelName] = records;
        totalRecords += records.length;
        console.log(`   - [${modelName}]: ${records.length} bản ghi`);
      } catch (err) {
        console.error(`   ❌ Lỗi khi đọc bảng ${modelName}:`, err.message);
        backupData.tables[modelName] = [];
      }
    }
  }

  const filePath = path.join(backupDir, `${backupName}.json`);
  fs.writeFileSync(filePath, JSON.stringify(backupData, null, 2), 'utf8');

  const stats = fs.statSync(filePath);
  const sizeKb = (stats.size / 1024).toFixed(2);

  console.log(`\n======================================================`);
  console.log(`🎉 SAO LƯU THÀNH CÔNG!`);
  console.log(`📁 File lưu trữ: ${filePath}`);
  console.log(`📊 Tổng dữ liệu: ${totalRecords} bản ghi across ${MODELS.length} bảng (${sizeKb} KB)`);
  console.log(`🔄 Khi muốn khôi phục lại bản này, chỉ cần chạy:`);
  console.log(`   npm run restore ${backupName}.json`);
  console.log(`======================================================\n`);
}

main()
  .catch(err => {
    console.error('❌ Lỗi tiến trình backup:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
