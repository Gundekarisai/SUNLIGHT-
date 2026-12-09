import { GoogleGenAI } from '@google/genai';

export function normalizeText(val: unknown): string {
  return String(val || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizePlate(val: unknown): string {
  return String(val || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

export function levenshtein(a: string, b: string): number {
  if (!a) return b.length;
  if (!b) return a.length;
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[a.length][b.length];
}

export function stringSimilarity(a: string, b: string): number {
  const na = normalizeText(a);
  const nb = normalizeText(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  const dist = levenshtein(na, nb);
  return Math.max(0, 1 - dist / Math.max(na.length, nb.length));
}

export function tokenOverlap(a: string, b: string): number {
  const ta = new Set(normalizeText(a).split(' ').filter((w) => w.length > 2));
  const tb = new Set(normalizeText(b).split(' ').filter((w) => w.length > 2));
  if (!ta.size || !tb.size) return 0;
  let shared = 0;
  ta.forEach((t) => {
    for (const candidate of tb) {
      if (t === candidate || (t.length > 4 && levenshtein(t, candidate) <= 1)) {
        shared++;
        break;
      }
    }
  });
  return shared / Math.max(ta.size, tb.size);
}

export type MatchBand =
  | 'Very strong candidate'
  | 'Strong candidate'
  | 'Possible candidate'
  | 'Low similarity';

export interface ServerMatchResult {
  score: number;
  band: MatchBand;
  matchingCharacteristics: string[];
  differences: string[];
}

export function getBand(score: number): MatchBand {
  if (score >= 90) return 'Very strong candidate';
  if (score >= 75) return 'Strong candidate';
  if (score >= 50) return 'Possible candidate';
  return 'Low similarity';
}

export function scorePersonPair(missing: Record<string, any>, found: Record<string, any>): ServerMatchResult {
  let weighted = 0;
  let totalWeight = 0;
  const matchingCharacteristics: string[] = [];
  const differences: string[] = [];

  if (missing.fullName && found.approximateName && !found.unidentified && !/unidentified/i.test(String(found.approximateName))) {
    totalWeight += 20;
    const sim = stringSimilarity(missing.fullName, found.approximateName);
    weighted += sim * 20;
    if (sim >= 0.65) matchingCharacteristics.push(`Name similarity (${missing.fullName} ~ ${found.approximateName})`);
    else differences.push('Reported names differ');
  }

  const ageA = Number(missing.age);
  const ageB = Number(found.approximateAge);
  if (!Number.isNaN(ageA) && !Number.isNaN(ageB) && ageA > 0 && ageB > 0) {
    totalWeight += 18;
    const diff = Math.abs(ageA - ageB);
    const s = diff <= 2 ? 1 : diff <= 5 ? 0.8 : diff <= 10 ? 0.45 : 0;
    weighted += s * 18;
    if (s >= 0.75) matchingCharacteristics.push(`Approximate age (${ageA} vs ~${ageB})`);
    else differences.push(`Age difference (${ageA} vs ~${ageB})`);
  } else if (found.approximateAgeRange) {
    const nums = String(found.approximateAgeRange).match(/\d+/g)?.map(Number) || [];
    if (nums.length && !Number.isNaN(ageA) && ageA > 0) {
      totalWeight += 18;
      const avg = nums.reduce((x, y) => x + y, 0) / nums.length;
      const diff = Math.abs(ageA - avg);
      const s = diff <= 4 ? 1 : diff <= 8 ? 0.65 : 0;
      weighted += s * 18;
      if (s >= 0.65) matchingCharacteristics.push(`Age range (${found.approximateAgeRange})`);
      else differences.push('Age outside estimated range');
    }
  }

  if (missing.gender && found.gender && String(found.gender).toLowerCase() !== 'unknown') {
    totalWeight += 12;
    if (normalizeText(missing.gender) === normalizeText(found.gender)) {
      weighted += 12;
      matchingCharacteristics.push(`Gender (${missing.gender})`);
    } else {
      differences.push('Gender mismatch');
    }
  }

  totalWeight += 20;
  const foundLoc = found.rescueLocation || found.locationDiscovered || found.currentLocation || '';
  const locSim = Math.max(
    tokenOverlap(missing.lastKnownLocation, foundLoc),
    stringSimilarity(missing.lastKnownLocation, foundLoc)
  );
  const sameDisaster = missing.disasterId && found.disasterId && missing.disasterId === found.disasterId ? 0.45 : 0;
  const locScore = Math.min(1, locSim * 0.65 + sameDisaster);
  weighted += locScore * 20;
  if (locScore >= 0.45) matchingCharacteristics.push('Same disaster zone & location corridor');

  totalWeight += 15;
  const clothSim = tokenOverlap(missing.clothingDescription, found.clothing);
  weighted += clothSim * 15;
  if (clothSim >= 0.25) matchingCharacteristics.push('Clothing descriptors overlap');
  else if (missing.clothingDescription && found.clothing) differences.push('Clothing descriptions differ');

  const marksA = [missing.tattoos, missing.scars, missing.birthmarks, missing.distinguishingMarks].filter(Boolean).join(' ');
  const marksB = [found.tattoos, found.scars, found.birthmarks, found.distinguishingMarks, found.distinguishingCharacteristics]
    .filter(Boolean)
    .join(' ');
  if (marksA && marksB) {
    totalWeight += 15;
    const markSim = tokenOverlap(marksA, marksB);
    weighted += markSim * 15;
    if (markSim >= 0.2) matchingCharacteristics.push('Distinguishing physical marks');
  }

  const score = totalWeight > 0 ? Math.round((weighted / totalWeight) * 100) : 0;
  return { score, band: getBand(score), matchingCharacteristics, differences };
}

export function scoreAssetPair(lost: Record<string, any>, found: Record<string, any>): ServerMatchResult {
  let weighted = 0;
  let totalWeight = 0;
  const matchingCharacteristics: string[] = [];
  const differences: string[] = [];

  if (lost.category && found.category) {
    totalWeight += 15;
    if (lost.category === found.category) {
      weighted += 15;
      matchingCharacteristics.push(`Category (${lost.category})`);
    } else {
      differences.push(`Category differs (${lost.category} vs ${found.category})`);
    }
  }

  const plateA = normalizePlate(lost.registrationNumber);
  const plateB = normalizePlate(found.registrationNumber);
  if (plateA && plateB) {
    totalWeight += 45;
    if (plateA === plateB) {
      weighted += 45;
      matchingCharacteristics.push(`Exact registration plate (${plateA})`);
    } else if (plateA.includes(plateB) || plateB.includes(plateA)) {
      weighted += 39;
      matchingCharacteristics.push(`Partial registration match (${plateA} ~ ${plateB})`);
    } else {
      const dist = levenshtein(plateA, plateB);
      const sim = Math.max(0, 1 - dist / Math.max(plateA.length, plateB.length));
      weighted += sim * 45;
      if (sim >= 0.65) matchingCharacteristics.push(`Similar plate (${plateA} ~ ${plateB})`);
      else differences.push('Registration numbers differ');
    }
  }

  const descA = [lost.title, lost.manufacturer, lost.model, lost.color, lost.description].filter(Boolean).join(' ');
  const descB = [found.title, found.manufacturer, found.model, found.color, found.description].filter(Boolean).join(' ');
  totalWeight += 25;
  const descSim = tokenOverlap(descA, descB);
  weighted += descSim * 25;
  if (descSim >= 0.25) matchingCharacteristics.push('Make, model, colour & details');

  totalWeight += 15;
  const locSim = tokenOverlap(lost.location, found.location);
  weighted += locSim * 15;
  if (locSim >= 0.25) matchingCharacteristics.push('Recovery area proximity');

  const score = totalWeight > 0 ? Math.round((weighted / totalWeight) * 100) : 0;
  return { score, band: getBand(score), matchingCharacteristics, differences };
}

export async function analyzeAssetImageWithGemini(
  imageBase64: string,
  mimeType: string
): Promise<{ description: string | null; fallbackUsed: boolean; error?: string }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return { description: null, fallbackUsed: true };
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: cleanBase64
            }
          },
          {
            text: 'Describe only non-sensitive physical attributes of this lost or recovered vehicle or belonging (category, colour, manufacturer/model if visible, visible registration characters if a vehicle, distinctive stickers or damage). Return a concise plain-text summary. Do not include personal names or people.'
          }
        ]
      }
    });

    const text = response.text?.trim();
    if (!text) {
      return { description: null, fallbackUsed: true };
    }
    return { description: text, fallbackUsed: false };
  } catch (err: any) {
    return {
      description: null,
      fallbackUsed: true,
      error: err?.message || 'Gemini analysis unavailable; fallback active'
    };
  }
}
