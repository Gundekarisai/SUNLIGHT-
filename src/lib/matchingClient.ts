import type {
  AssetReport,
  FoundPersonReport,
  MatchCandidate,
  MissingPersonReport,
  RestrictedRecoveryCase
} from '../types';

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

function stringSimilarity(a: string, b: string): number {
  const na = normalizeText(a);
  const nb = normalizeText(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  return Math.max(0, 1 - levenshtein(na, nb) / Math.max(na.length, nb.length));
}

function tokenOverlap(a: string, b: string): number {
  const ta = new Set(normalizeText(a).split(' ').filter((w) => w.length > 2));
  const tb = new Set(normalizeText(b).split(' ').filter((w) => w.length > 2));
  if (!ta.size || !tb.size) return 0;
  let shared = 0;
  ta.forEach((t) => {
    for (const c of tb) {
      if (t === c || (t.length > 4 && levenshtein(t, c) <= 1)) {
        shared++;
        break;
      }
    }
  });
  return shared / Math.max(ta.size, tb.size);
}

export function getMatchBand(score: number): MatchCandidate['band'] {
  if (score >= 90) return 'Very strong candidate';
  if (score >= 75) return 'Strong candidate';
  if (score >= 50) return 'Possible candidate';
  return 'Low similarity';
}

export function computePersonMatch(
  missing: MissingPersonReport,
  found: FoundPersonReport
): Omit<MatchCandidate, 'id' | 'status' | 'createdAt'> {
  let weighted = 0;
  let total = 0;
  const matchingCharacteristics: string[] = [];
  const differences: string[] = [];

  if (!found.unidentified && found.approximateName) {
    total += 20;
    const sim = stringSimilarity(missing.fullName, found.approximateName);
    weighted += sim * 20;
    if (sim >= 0.65) matchingCharacteristics.push(`Name match (${missing.fullName} ~ ${found.approximateName})`);
    else differences.push(`Reported name differs (${missing.fullName} vs ${found.approximateName})`);
  }

  total += 18;
  const ageDiff = Math.abs(missing.age - found.approximateAge);
  const ageScore = ageDiff <= 2 ? 1 : ageDiff <= 5 ? 0.8 : ageDiff <= 10 ? 0.45 : 0;
  weighted += ageScore * 18;
  if (ageScore >= 0.75) matchingCharacteristics.push(`Approximate age (${missing.age} vs ~${found.approximateAge})`);
  else differences.push(`Age difference (${missing.age} vs ~${found.approximateAge})`);

  if (found.gender !== 'Unknown') {
    total += 12;
    if (missing.gender === found.gender) {
      weighted += 12;
      matchingCharacteristics.push(`Gender (${missing.gender})`);
    } else {
      differences.push('Gender mismatch');
    }
  }

  total += 20;
  const locSim = Math.max(
    tokenOverlap(missing.lastKnownLocation, `${found.rescueLocation} ${found.currentLocation}`),
    stringSimilarity(missing.lastKnownLocation, found.rescueLocation)
  );
  const disBoost = missing.disasterId === found.disasterId ? 0.45 : 0;
  const locScore = Math.min(1, locSim * 0.65 + disBoost);
  weighted += locScore * 20;
  if (locScore >= 0.45) matchingCharacteristics.push('Same disaster zone & location proximity');

  total += 15;
  const clothSim = tokenOverlap(missing.clothingDescription, found.clothing);
  weighted += clothSim * 15;
  if (clothSim >= 0.25) matchingCharacteristics.push('Clothing description overlap');
  else if (missing.clothingDescription && found.clothing) differences.push('Clothing details differ');

  const marksA = [missing.tattoos, missing.scars, missing.birthmarks, missing.distinguishingMarks].filter(Boolean).join(' ');
  const marksB = found.distinguishingMarks;
  if (marksA && marksB) {
    total += 15;
    const mSim = tokenOverlap(marksA, marksB);
    weighted += mSim * 15;
    if (mSim >= 0.2) matchingCharacteristics.push('Distinguishing physical marks');
  }

  const score = total > 0 ? Math.round((weighted / total) * 100) : 0;
  return {
    matchType: 'missing-found',
    sourceId: missing.id,
    sourceCaseId: missing.caseId,
    sourceLabel: missing.fullName,
    targetId: found.id,
    targetCaseId: found.caseId,
    targetLabel: found.unidentified ? `Unidentified (${found.hospitalOrShelter})` : found.approximateName,
    score,
    band: getMatchBand(score),
    matchingCharacteristics,
    differences,
    restricted: false,
    isDemo: Boolean(missing.isDemo || found.isDemo)
  };
}

export function computeRestrictedMatch(
  missing: MissingPersonReport,
  restricted: RestrictedRecoveryCase
): Omit<MatchCandidate, 'id' | 'status' | 'createdAt'> {
  let weighted = 0;
  let total = 0;
  const matchingCharacteristics: string[] = [];
  const differences: string[] = [];

  const ageNums = restricted.approximateAgeRange.match(/\d+/g)?.map(Number) || [];
  if (ageNums.length) {
    total += 20;
    const avg = ageNums.reduce((a, b) => a + b, 0) / ageNums.length;
    const diff = Math.abs(missing.age - avg);
    const s = diff <= 4 ? 1 : diff <= 8 ? 0.65 : 0;
    weighted += s * 20;
    if (s >= 0.65) matchingCharacteristics.push(`Age range (${restricted.approximateAgeRange})`);
    else differences.push('Estimated age outside range');
  }

  if (restricted.gender !== 'Unknown') {
    total += 15;
    if (missing.gender === restricted.gender) {
      weighted += 15;
      matchingCharacteristics.push(`Gender (${restricted.gender})`);
    } else {
      differences.push('Gender mismatch');
    }
  }

  total += 25;
  const locSim = tokenOverlap(missing.lastKnownLocation, restricted.locationDiscovered);
  const disBoost = missing.disasterId === restricted.disasterId ? 0.45 : 0;
  const locScore = Math.min(1, locSim * 0.65 + disBoost);
  weighted += locScore * 25;
  if (locScore >= 0.45) matchingCharacteristics.push('Disaster & discovery corridor');

  total += 20;
  const clothSim = tokenOverlap(missing.clothingDescription, restricted.clothing);
  weighted += clothSim * 20;
  if (clothSim >= 0.25) matchingCharacteristics.push('Clothing descriptors');

  const marksA = [missing.tattoos, missing.scars, missing.birthmarks, missing.distinguishingMarks].filter(Boolean).join(' ');
  const marksB = [restricted.tattoos, restricted.scars, restricted.birthmarks, restricted.distinguishingCharacteristics].filter(Boolean).join(' ');
  if (marksA && marksB) {
    total += 20;
    const mSim = tokenOverlap(marksA, marksB);
    weighted += mSim * 20;
    if (mSim >= 0.2) matchingCharacteristics.push('Physical marks (non-biometric text match)');
  }

  const score = total > 0 ? Math.round((weighted / total) * 100) : 0;
  return {
    matchType: 'missing-restricted',
    sourceId: missing.id,
    sourceCaseId: missing.caseId,
    sourceLabel: missing.fullName,
    targetId: restricted.id,
    targetCaseId: restricted.caseId,
    targetLabel: `Restricted Recovery (${restricted.authorityHandling})`,
    score,
    band: getMatchBand(score),
    matchingCharacteristics,
    differences,
    restricted: true,
    isDemo: Boolean(missing.isDemo || restricted.isDemo)
  };
}

export function computeAssetMatch(
  lost: AssetReport,
  found: AssetReport
): Omit<MatchCandidate, 'id' | 'status' | 'createdAt'> {
  let weighted = 0;
  let total = 0;
  const matchingCharacteristics: string[] = [];
  const differences: string[] = [];

  total += 15;
  if (lost.category === found.category) {
    weighted += 15;
    matchingCharacteristics.push(`Category (${lost.category})`);
  } else {
    differences.push(`Category differs (${lost.category} vs ${found.category})`);
  }

  const plateA = normalizePlate(lost.registrationNumber);
  const plateB = normalizePlate(found.registrationNumber);
  if (plateA && plateB) {
    total += 45;
    if (plateA === plateB) {
      weighted += 45;
      matchingCharacteristics.push(`Exact registration number (${plateA})`);
    } else if (plateA.includes(plateB) || plateB.includes(plateA)) {
      weighted += 39;
      matchingCharacteristics.push(`Partial registration match (${plateA} ~ ${plateB})`);
    } else {
      const sim = Math.max(0, 1 - levenshtein(plateA, plateB) / Math.max(plateA.length, plateB.length));
      weighted += sim * 45;
      if (sim >= 0.65) matchingCharacteristics.push(`Similar plate (${plateA} ~ ${plateB})`);
      else differences.push('Registration plates differ');
    }
  }

  const descA = [lost.title, lost.manufacturer, lost.model, lost.color, lost.description].filter(Boolean).join(' ');
  const descB = [found.title, found.manufacturer, found.model, found.color, found.description].filter(Boolean).join(' ');
  total += 25;
  const dSim = tokenOverlap(descA, descB);
  weighted += dSim * 25;
  if (dSim >= 0.25) matchingCharacteristics.push('Make, model, colour & identifying details');

  total += 15;
  const lSim = tokenOverlap(lost.location, found.location);
  weighted += lSim * 15;
  if (lSim >= 0.25) matchingCharacteristics.push('Location proximity');

  const score = total > 0 ? Math.round((weighted / total) * 100) : 0;
  return {
    matchType: 'asset-asset',
    sourceId: lost.id,
    sourceCaseId: lost.caseId,
    sourceLabel: `${lost.title}${lost.registrationNumber ? ` (${lost.registrationNumber})` : ''}`,
    targetId: found.id,
    targetCaseId: found.caseId,
    targetLabel: `${found.title}${found.registrationNumber ? ` (${found.registrationNumber})` : ''}`,
    score,
    band: getMatchBand(score),
    matchingCharacteristics,
    differences,
    restricted: false,
    isDemo: Boolean(lost.isDemo || found.isDemo)
  };
}
