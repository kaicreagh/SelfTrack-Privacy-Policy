import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const passwordHash = await bcrypt.hash('demo1234', 12);

  const user = await prisma.user.upsert({
    where: { email: 'demo@scriptkai.com' },
    update: {},
    create: {
      email: 'demo@scriptkai.com',
      passwordHash,
      name: 'Demo User',
      emailVerified: true,
      ndaAcceptedAt: new Date(),
    },
  });

  await prisma.subscription.upsert({
    where: { userId: user.id },
    update: {},
    create: { userId: user.id, tier: 'indie', status: 'active' },
  });

  const project = await prisma.project.upsert({
    where: { id: 'demo-project-001' },
    update: {},
    create: {
      id: 'demo-project-001',
      userId: user.id,
      title: 'Sample Film Project',
    },
  });

  // Create a sample script with pre-populated scenes
  const existingScript = await prisma.script.findFirst({ where: { projectId: project.id } });
  if (!existingScript) {
    const script = await prisma.script.create({
      data: {
        projectId: project.id,
        filename: 'sample_screenplay.pdf',
        pdfPath: '/dev/null',
        status: 'done',
        pageCount: 8,
        processedAt: new Date(),
      },
    });

    const scene1 = await prisma.scene.create({
      data: {
        scriptId: script.id,
        sceneNumber: '1',
        heading: 'INT. COFFEE SHOP - DAY',
        location: 'COFFEE SHOP',
        timeOfDay: 'DAY',
        rawText: `INT. COFFEE SHOP - DAY

MAYA (30s, sharp eyes, paint-stained jacket) nurses an espresso.
Her laptop is open. A worn NOTEBOOK lies beside it.

The BARISTA slides a croissant across the counter.

MAYA
(not looking up)
I didn't order this.

BARISTA
You look like you need it.

A STRANGER in a black coat sits two tables away, watching her.`,
      },
    });

    await prisma.element.createMany({
      data: [
        { sceneId: scene1.id, category: 'characters', name: 'MAYA', color: '#FF6B6B' },
        { sceneId: scene1.id, category: 'characters', name: 'BARISTA', color: '#FF6B6B' },
        { sceneId: scene1.id, category: 'characters', name: 'STRANGER', color: '#FF6B6B' },
        { sceneId: scene1.id, category: 'props', name: 'Espresso', color: '#FFD93D' },
        { sceneId: scene1.id, category: 'props', name: 'Laptop', color: '#FFD93D' },
        { sceneId: scene1.id, category: 'props', name: 'Worn notebook', color: '#FFD93D' },
        { sceneId: scene1.id, category: 'props', name: 'Croissant', color: '#FFD93D' },
        { sceneId: scene1.id, category: 'setDecoration', name: 'Coffee shop counter', color: '#6BCB77' },
        { sceneId: scene1.id, category: 'costumes', name: "Paint-stained jacket (Maya)", color: '#4ECDC4' },
        { sceneId: scene1.id, category: 'costumes', name: 'Black coat (Stranger)', color: '#4ECDC4' },
      ],
    });

    const scene2 = await prisma.scene.create({
      data: {
        scriptId: script.id,
        sceneNumber: '2',
        heading: 'EXT. CITY STREET - NIGHT',
        location: 'CITY STREET',
        timeOfDay: 'NIGHT',
        rawText: `EXT. CITY STREET - NIGHT

Rain hammers the pavement. PRACTICAL RAIN EFFECT.

Maya runs, clutching the notebook. Her jacket is soaked.
A CAR speeds past, headlights catching her face — aged 20 years by the MAKEUP DEPT.

She ducks into an alley. SMOKE from a manhole drifts across.

A SMOKE MACHINE effect fills the frame.`,
      },
    });

    await prisma.element.createMany({
      data: [
        { sceneId: scene2.id, category: 'characters', name: 'MAYA', color: '#FF6B6B' },
        { sceneId: scene2.id, category: 'props', name: 'Notebook', color: '#FFD93D' },
        { sceneId: scene2.id, category: 'specialEffects', name: 'Practical rain effect', color: '#FF9F43' },
        { sceneId: scene2.id, category: 'specialEffects', name: 'Smoke machine effect', color: '#FF9F43' },
        { sceneId: scene2.id, category: 'makeup', name: 'Aged 20 years (Maya)', color: '#C77DFF' },
        { sceneId: scene2.id, category: 'costumes', name: 'Soaked jacket (Maya)', color: '#4ECDC4' },
        { sceneId: scene2.id, category: 'setDecoration', name: 'Manhole with smoke', color: '#6BCB77' },
      ],
    });
  }

  console.log('Seed complete.');
  console.log('Demo login: demo@scriptkai.com / demo1234');
  console.log('Note: Email OTP is logged to console in dev mode.');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
