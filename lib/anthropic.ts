import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export interface SceneBreakdown {
  sceneHeading: string;
  sceneNumber: string;
  location: string;
  timeOfDay: string;
  characters: string[];
  props: string[];
  setDecoration: string[];
  specialEffects: string[];
  makeup: string[];
  costumes: string[];
}

const BREAKDOWN_SYSTEM = `You are a professional script supervisor and production breakdown expert.
You analyze screenplay scenes and extract production elements with high accuracy.
Always respond with valid JSON only — no markdown, no explanation.`;

const BREAKDOWN_PROMPT = (sceneText: string, sceneNumber: string) => `
Analyze this screenplay scene and extract all production elements.

Scene number: ${sceneNumber}
Scene text:
---
${sceneText}
---

Return a JSON object with exactly these keys:
{
  "sceneHeading": "the full slug line / scene heading",
  "sceneNumber": "${sceneNumber}",
  "location": "location name only",
  "timeOfDay": "DAY | NIGHT | DAWN | DUSK | CONTINUOUS | LATER | etc",
  "characters": ["every character who speaks or is described as present"],
  "props": ["all hand props, set props, and physical items characters interact with"],
  "setDecoration": ["furniture, decor, background items that dress the set"],
  "specialEffects": ["practical SFX, stunts, pyro, rain, wind, anything requiring SFX dept"],
  "makeup": ["special makeup, prosthetics, wounds, aging, anything non-standard"],
  "costumes": ["specific costume pieces, wardrobe items, or costume notes mentioned"]
}

Be thorough. If a category has nothing, return an empty array [].
Return only the JSON object, nothing else.
`;

export async function breakdownScene(
  sceneText: string,
  sceneNumber: string
): Promise<SceneBreakdown> {
  const message = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1024,
    system: BREAKDOWN_SYSTEM,
    messages: [
      {
        role: 'user',
        content: BREAKDOWN_PROMPT(sceneText, sceneNumber),
      },
    ],
  });

  const content = message.content[0];
  if (content.type !== 'text') throw new Error('Unexpected response type from Claude');

  try {
    const parsed = JSON.parse(content.text) as SceneBreakdown;
    return {
      sceneHeading: parsed.sceneHeading || '',
      sceneNumber: parsed.sceneNumber || sceneNumber,
      location: parsed.location || '',
      timeOfDay: parsed.timeOfDay || '',
      characters: Array.isArray(parsed.characters) ? parsed.characters : [],
      props: Array.isArray(parsed.props) ? parsed.props : [],
      setDecoration: Array.isArray(parsed.setDecoration) ? parsed.setDecoration : [],
      specialEffects: Array.isArray(parsed.specialEffects) ? parsed.specialEffects : [],
      makeup: Array.isArray(parsed.makeup) ? parsed.makeup : [],
      costumes: Array.isArray(parsed.costumes) ? parsed.costumes : [],
    };
  } catch {
    throw new Error(`Failed to parse Claude response: ${content.text.slice(0, 200)}`);
  }
}

// Parse raw script text into scenes
export function parseScenes(text: string): Array<{ sceneNumber: string; text: string }> {
  // Screenplay scene headings: INT./EXT. LOCATION - TIME
  const scenePattern =
    /^((?:INT\.|EXT\.|INT\/EXT\.|I\/E\.)\s+[^\n]+)$/gm;
  const scenes: Array<{ sceneNumber: string; text: string; startIndex: number }> = [];

  let match: RegExpExecArray | null;
  while ((match = scenePattern.exec(text)) !== null) {
    scenes.push({
      sceneNumber: String(scenes.length + 1),
      text: '',
      startIndex: match.index,
    });
  }

  // Assign text ranges
  return scenes.map((scene, i) => {
    const start = scene.startIndex;
    const end = i + 1 < scenes.length ? scenes[i + 1].startIndex : text.length;
    return {
      sceneNumber: scene.sceneNumber,
      text: text.slice(start, end).trim(),
    };
  });
}
