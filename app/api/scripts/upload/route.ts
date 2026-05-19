import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest, checkRateLimit } from '@/lib/auth';
import { extractTextFromPdf } from '@/lib/pdf';

const UPLOAD_DIR = path.join(process.cwd(), 'uploads');
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  if (!checkRateLimit(`upload:${session.userId}`, 10, 60 * 60 * 1000)) {
    return NextResponse.json({ error: 'Upload limit reached. Try again in an hour.' }, { status: 429 });
  }

  // Check subscription page limits
  const subscription = await prisma.subscription.findUnique({ where: { userId: session.userId } });
  const tier = subscription?.tier || 'free';

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }

  const file = formData.get('file') as File | null;
  const projectId = formData.get('projectId') as string | null;

  if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  if (!projectId) return NextResponse.json({ error: 'Project ID required' }, { status: 400 });
  if (file.type !== 'application/pdf') return NextResponse.json({ error: 'Only PDF files are accepted' }, { status: 400 });
  if (file.size > MAX_FILE_SIZE) return NextResponse.json({ error: 'File too large (max 50MB)' }, { status: 400 });

  const project = await prisma.project.findFirst({
    where: { id: projectId, userId: session.userId },
  });
  if (!project) return NextResponse.json({ error: 'Project not found' }, { status: 404 });

  const buffer = Buffer.from(await file.arrayBuffer());

  // Extract page count for limit check
  let pageCount = 0;
  let extractedText = '';
  try {
    const result = await extractTextFromPdf(buffer);
    pageCount = result.pages;
    extractedText = result.text;
  } catch {
    return NextResponse.json({ error: 'Could not parse PDF. Make sure it contains selectable text.' }, { status: 422 });
  }

  if (tier === 'free' && pageCount > 10) {
    return NextResponse.json(
      { error: `Free trial is limited to 10 pages. This script has ${pageCount} pages. Upgrade to continue.` },
      { status: 403 }
    );
  }

  // Save file
  await mkdir(UPLOAD_DIR, { recursive: true });
  const filename = `${session.userId}_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const filePath = path.join(UPLOAD_DIR, filename);
  await writeFile(filePath, buffer);

  const script = await prisma.script.create({
    data: {
      projectId,
      filename: file.name,
      pdfPath: filePath,
      status: 'pending',
      pageCount,
    },
  });

  return NextResponse.json({ scriptId: script.id, pageCount, message: 'Upload successful' }, { status: 201 });
}
