import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest } from '@/lib/auth';

const updateSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  category: z.enum(['characters', 'props', 'setDecoration', 'specialEffects', 'makeup', 'costumes']).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
});

async function getElementWithOwner(elementId: string, userId: string) {
  return prisma.element.findFirst({
    where: {
      id: elementId,
      scene: { script: { project: { userId } } },
    },
  });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const element = await getElementWithOwner(params.id, session.userId);
  if (!element) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  let body: unknown;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const COLORS: Record<string, string> = {
    characters: '#FF6B6B',
    props: '#FFD93D',
    setDecoration: '#6BCB77',
    specialEffects: '#FF9F43',
    makeup: '#C77DFF',
    costumes: '#4ECDC4',
  };

  const updateData: Record<string, string> = {};
  if (parsed.data.name) updateData.name = parsed.data.name;
  if (parsed.data.category) {
    updateData.category = parsed.data.category;
    updateData.color = COLORS[parsed.data.category] || element.color;
  }
  if (parsed.data.color) updateData.color = parsed.data.color;

  const updated = await prisma.element.update({ where: { id: params.id }, data: updateData });
  return NextResponse.json(updated);
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const element = await getElementWithOwner(params.id, session.userId);
  if (!element) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  await prisma.element.delete({ where: { id: params.id } });
  return NextResponse.json({ message: 'Deleted' });
}
