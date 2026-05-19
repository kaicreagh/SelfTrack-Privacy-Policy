import ExcelJS from 'exceljs';

export interface BreakdownScene {
  sceneNumber: string;
  heading: string;
  location: string;
  timeOfDay: string;
  characters: string[];
  props: string[];
  setDecoration: string[];
  specialEffects: string[];
  makeup: string[];
  costumes: string[];
}

const CATEGORY_COLORS: Record<string, string> = {
  characters: 'FFFF6B6B',
  props: 'FFFFD93D',
  setDecoration: 'FF6BCB77',
  specialEffects: 'FFFF9F43',
  makeup: 'FFC77DFF',
  costumes: 'FF4ECDC4',
};

export async function generateBreakdownExcel(
  title: string,
  scenes: BreakdownScene[]
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'ScriptKai';
  workbook.created = new Date();

  // Summary sheet
  const summary = workbook.addWorksheet('Summary');
  summary.columns = [
    { header: 'Scene #', key: 'scene', width: 10 },
    { header: 'Scene Heading', key: 'heading', width: 40 },
    { header: 'Location', key: 'location', width: 25 },
    { header: 'Time of Day', key: 'timeOfDay', width: 15 },
    { header: 'Characters', key: 'characters', width: 30 },
    { header: 'Props', key: 'props', width: 30 },
    { header: 'Set Dec', key: 'setDecoration', width: 30 },
    { header: 'SFX', key: 'specialEffects', width: 20 },
    { header: 'Makeup', key: 'makeup', width: 20 },
    { header: 'Costumes', key: 'costumes', width: 30 },
  ];

  // Style header row
  summary.getRow(1).eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF000000' } };
    cell.font = { bold: true, color: { argb: 'FF00D4D4' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  });

  scenes.forEach((scene) => {
    summary.addRow({
      scene: scene.sceneNumber,
      heading: scene.heading,
      location: scene.location,
      timeOfDay: scene.timeOfDay,
      characters: scene.characters.join(', '),
      props: scene.props.join(', '),
      setDecoration: scene.setDecoration.join(', '),
      specialEffects: scene.specialEffects.join(', '),
      makeup: scene.makeup.join(', '),
      costumes: scene.costumes.join(', '),
    });
  });

  // Per-category sheets
  const categories: Array<{
    key: keyof BreakdownScene;
    label: string;
  }> = [
    { key: 'characters', label: 'Characters' },
    { key: 'props', label: 'Props' },
    { key: 'setDecoration', label: 'Set Decoration' },
    { key: 'specialEffects', label: 'Special Effects' },
    { key: 'makeup', label: 'Makeup' },
    { key: 'costumes', label: 'Costumes' },
  ];

  for (const cat of categories) {
    const sheet = workbook.addWorksheet(cat.label);
    const color = CATEGORY_COLORS[cat.key as string] || 'FF00D4D4';
    sheet.columns = [
      { header: 'Scene #', key: 'scene', width: 10 },
      { header: 'Location', key: 'location', width: 25 },
      { header: cat.label, key: 'item', width: 40 },
    ];

    sheet.getRow(1).eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF000000' } };
      cell.font = { bold: true, color: { argb: color } };
    });

    for (const scene of scenes) {
      const items = scene[cat.key] as string[];
      for (const item of items) {
        sheet.addRow({ scene: scene.sceneNumber, location: scene.location, item });
      }
    }
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
