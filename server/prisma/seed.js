const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const ADMIN_EMAIL = 'afilatadmin21@gmail.com';
const ADMIN_PASSWORD = 'Afilat@1920';

async function main() {
  console.log('🔐 Creating/updating admin account in database...\n');

  const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);

  const admin = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: {
      name: 'Admin',
      password: hashedPassword,
      role: 'ADMIN',
    },
    create: {
      name: 'Admin',
      email: ADMIN_EMAIL,
      password: hashedPassword,
      role: 'ADMIN',
    },
  });

  console.log('✅ Admin account ready:', admin.email);
}

main()
  .catch((e) => {
    console.error('❌ Admin seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });