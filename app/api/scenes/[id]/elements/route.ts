import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest } from '@/lib/auth';

const schema = z.object({
  name: z.string().min(1).max(200),
  category: z.enum(['characters', 'props', 'setDecoration', 'specialEffects', 'makeup', 'costumes']),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
});

const COLORS: Record<string, string> = {
  characters: '#FF6B6B',
  props: '#FFD93D',
  setDecoration: '#6BCB77',
  specialEffects: '#FF9F43',
  makeup: '#C77DFF',
  costumes: '#4ECDC4',
};

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Verify ownership
  const scene = await prisma.scene.findFirst({
    where: { id: params.id, script: { project: { userId: session.userId } } },
  });
  if (!scene) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  let body: unknown;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const element = await prisma.element.create({
    data: {
      sceneId: params.id,
      name: parsed.data.name,
      category: parsed.data.category,
      color: parsed.data.color || COLORS[parsed.data.category] || '#00D4D4',
    },
  });

  return NextResponse.json(element, { status: 201 });
}
