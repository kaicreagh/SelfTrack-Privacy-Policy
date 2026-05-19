import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest } from '@/lib/auth';
import { extractTextFromPdf } from '@/lib/pdf';
import { breakdownScene, parseScenes } from '@/lib/anthropic';

const CATEGORY_COLORS: Record<string, string> = {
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

  const script = await prisma.script.findFirst({
    where: { id: params.id, project: { userId: session.userId } },
    include: { project: true },
  });

  if (!script) return NextResponse.json({ error: 'Script not found' }, { status: 404 });
  if (script.status === 'processing') {
    return NextResponse.json({ error: 'Already processing' }, { status: 409 });
  }

  await prisma.script.update({ where: { id: params.id }, data: { status: 'processing' } });

  // Run async — respond immediately so client can poll
  (async () => {
    try {
      const pdfBuffer = await readFile(script.pdfPath);
      const { text } = await extractTextFromPdf(pdfBuffer);
      const rawScenes = parseScenes(text);

      for (const raw of rawScenes) {
        if (raw.text.trim().length < 10) continue;

        const breakdown = await breakdownScene(raw.text, raw.sceneNumber);

        const scene = await prisma.scene.create({
          data: {
            scriptId: params.id,
            sceneNumber: breakdown.sceneNumber,
            heading: breakdown.sceneHeading,
            location: breakdown.location,
            timeOfDay: breakdown.timeOfDay,
            rawText: raw.text,
          },
        });

        const elements = [];
        for (const [category, items] of Object.entries({
          characters: breakdown.characters,
          props: breakdown.props,
          setDecoration: breakdown.setDecoration,
          specialEffects: breakdown.specialEffects,
          makeup: breakdown.makeup,
          costumes: breakdown.costumes,
        })) {
          for (const name of items as string[]) {
            if (name.trim()) {
              elements.push({
                sceneId: scene.id,
                category,
                name: name.trim(),
                color: CATEGORY_COLORS[category] || '#00D4D4',
              });
            }
          }
        }

        if (elements.length > 0) {
          await prisma.element.createMany({ data: elements });
        }
      }

      await prisma.script.update({
        where: { id: params.id },
        data: { status: 'done', processedAt: new Date() },
      });
    } catch (err) {
      console.error('[Breakdown] Error:', err);
      await prisma.script.update({ where: { id: params.id }, data: { status: 'error' } });
    }
  })();

  return NextResponse.json({ message: 'Breakdown started', scriptId: params.id });
}

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const script = await prisma.script.findFirst({
    where: { id: params.id, project: { userId: session.userId } },
    include: {
      scenes: {
        include: { elements: true },
        orderBy: { sceneNumber: 'asc' },
      },
    },
  });

  if (!script) return NextResponse.json({ error: 'Script not found' }, { status: 404 });
  return NextResponse.json(script);
}
