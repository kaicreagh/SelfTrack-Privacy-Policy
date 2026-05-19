import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest } from '@/lib/auth';
import { generateHighlightedPdf } from '@/lib/pdf';
import { generateBreakdownExcel } from '@/lib/excel';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const format = req.nextUrl.searchParams.get('format') || 'excel';

  const script = await prisma.script.findFirst({
    where: { id: params.id, project: { userId: session.userId } },
    include: {
      project: true,
      scenes: {
        include: { elements: true },
        orderBy: { sceneNumber: 'asc' },
      },
    },
  });

  if (!script) return NextResponse.json({ error: 'Script not found' }, { status: 404 });
  if (script.status !== 'done') {
    return NextResponse.json({ error: 'Script processing is not complete' }, { status: 409 });
  }

  if (format === 'excel') {
    const scenes = script.scenes.map((scene) => ({
      sceneNumber: scene.sceneNumber,
      heading: scene.heading,
      location: scene.location,
      timeOfDay: scene.timeOfDay,
      characters: scene.elements.filter((e) => e.category === 'characters').map((e) => e.name),
      props: scene.elements.filter((e) => e.category === 'props').map((e) => e.name),
      setDecoration: scene.elements.filter((e) => e.category === 'setDecoration').map((e) => e.name),
      specialEffects: scene.elements.filter((e) => e.category === 'specialEffects').map((e) => e.name),
      makeup: scene.elements.filter((e) => e.category === 'makeup').map((e) => e.name),
      costumes: scene.elements.filter((e) => e.category === 'costumes').map((e) => e.name),
    }));

    const buffer = await generateBreakdownExcel(script.project.title, scenes);
    return new NextResponse(buffer as unknown as BodyInit, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${script.filename.replace('.pdf', '')}_breakdown.xlsx"`,
      },
    });
  }

  if (format === 'pdf') {
    const pdfBuffer = await readFile(script.pdfPath);
    const buffer = await generateHighlightedPdf(pdfBuffer, []);
    return new NextResponse(buffer as unknown as BodyInit, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${script.filename.replace('.pdf', '')}_highlighted.pdf"`,
      },
    });
  }

  return NextResponse.json({ error: 'Unknown format. Use ?format=excel or ?format=pdf' }, { status: 400 });
}
