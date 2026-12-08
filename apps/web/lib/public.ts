import 'server-only';
import { notFound } from 'next/navigation';
import { prisma } from './db';

export async function getPublicProfessional(handle: string) {
  const pro = await prisma.professional.findUnique({
    where: { handle: handle.toLowerCase() },
    select: {
      id: true,
      name: true,
      handle: true,
      timezone: true,
      minBookingNoticeMin: true,
      minCancelNoticeMin: true,
      maxHorizonDays: true,
    },
  });
  if (!pro) notFound();
  return pro;
}
