import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Create roles
  const adminRole = await prisma.role.create({
    data: {
      name: 'admin',
      permissions: JSON.stringify(['read', 'write', 'delete']),
    },
  });

  const vetRole = await prisma.role.create({
    data: {
      name: 'vet',
      permissions: JSON.stringify(['read', 'write']),
    },
  });

  const receptionistRole = await prisma.role.create({
    data: {
      name: 'receptionist',
      permissions: JSON.stringify(['read']),
    },
  });

  console.log('Roles created');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
