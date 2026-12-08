import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../apps/web/lib/generated/prisma/client';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  const pro = await prisma.professional.upsert({
    where: { handle: 'ana-exemplo' },
    update: {},
    create: {
      name: 'Ana Exemplo',
      handle: 'ana-exemplo',
      email: 'ana@example.com',
      timezone: 'America/Sao_Paulo',
    },
  });

  const hasServices = await prisma.service.count({ where: { professionalId: pro.id } });
  if (hasServices === 0) {
    await prisma.service.create({
      data: { professionalId: pro.id, name: 'Atendimento de 50 min', durationMin: 50 },
    });
    // Monday to Friday, 09:00-12:00 and 14:00-18:00.
    await prisma.availability.createMany({
      data: [1, 2, 3, 4, 5].flatMap((weekday) => [
        { professionalId: pro.id, weekday, startTime: '09:00', endTime: '12:00' },
        { professionalId: pro.id, weekday, startTime: '14:00', endTime: '18:00' },
      ]),
    });
  }
}

main().finally(() => prisma.$disconnect());
