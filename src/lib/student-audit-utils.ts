import type { Player } from '@/lib/types';
import { formatFullNameWithoutMother } from '@/lib/marathiNameHelper';

export type StudentAuditFilter =
  | 'all'
  | 'boys'
  | 'girls'
  | 'missing-apaar'
  | 'missing-pen-saral'
  | 'missing-photo'
  | 'missing-dob'
  | 'archived';

export function isPlayerArchived(p: Partial<Player>): boolean {
  return p.status === 'tc_issued' || p.status === 'left' || p.status === 'alumni';
}

export function matchesAuditFilter(p: Partial<Player>, filter: StudentAuditFilter): boolean {
  const archived = isPlayerArchived(p);
  if (filter === 'archived') return archived;
  if (archived) return false;

  switch (filter) {
    case 'boys':
      return p.gender === 'Male';
    case 'girls':
      return p.gender === 'Female';
    case 'missing-apaar':
      return !(p.apaarId || '').trim();
    case 'missing-pen-saral':
      return !(p.penNumber || '').trim() && !(p.saralId || '').trim();
    case 'missing-photo':
      return !(p.photoUrl || '').trim();
    case 'missing-dob':
      return !(p.dob || '').trim();
    case 'all':
    default:
      return true;
  }
}

export interface AuditCounts {
  active: number;
  boys: number;
  girls: number;
  missingApaar: number;
  missingPenSaral: number;
  missingPhoto: number;
  missingDob: number;
  archived: number;
}

export function getAuditCounts(players: Partial<Player>[]): AuditCounts {
  const counts: AuditCounts = {
    active: 0,
    boys: 0,
    girls: 0,
    missingApaar: 0,
    missingPenSaral: 0,
    missingPhoto: 0,
    missingDob: 0,
    archived: 0,
  };

  for (const p of players) {
    if (isPlayerArchived(p)) {
      counts.archived++;
      continue;
    }
    counts.active++;
    if (p.gender === 'Male') counts.boys++;
    else if (p.gender === 'Female') counts.girls++;
    if (!(p.apaarId || '').trim()) counts.missingApaar++;
    if (!(p.penNumber || '').trim() && !(p.saralId || '').trim()) counts.missingPenSaral++;
    if (!(p.photoUrl || '').trim()) counts.missingPhoto++;
    if (!(p.dob || '').trim()) counts.missingDob++;
  }

  return counts;
}

export interface DuplicateWarning {
  field: string;
  value: string;
  existingName: string;
  existingStd: string;
}

const normalizeIdVal = (v?: string) => (v || '').replace(/\s+/g, '').trim().toLowerCase();
const normalizeNameVal = (v?: string) => (v || '').replace(/\s+/g, ' ').trim().toLowerCase();

function hasConflictingUniqueIds(a: Partial<Player>, b: Partial<Player>): boolean {
  const uniqueKeys: Array<keyof Player> = ['apaarId', 'generalRegisterNumber', 'aadharNumber'];
  for (const key of uniqueKeys) {
    const va = normalizeIdVal(a[key] as string | undefined);
    const vb = normalizeIdVal(b[key] as string | undefined);
    if (va && vb && va !== 'none' && va !== '---' && vb !== 'none' && vb !== '---' && va !== vb) {
      return true;
    }
  }
  return false;
}

function scorePlayerCompleteness(p: Partial<Player>): number {
  let score = 0;
  if ((p.photoUrl || '').trim()) score += 4;
  if ((p.apaarId || '').trim()) score += 3;
  if ((p.generalRegisterNumber || '').trim()) score += 3;
  if ((p.saralId || '').trim()) score += 2;
  if ((p.dob || '').trim()) score += 2;
  if ((p.weight || '').toString().trim()) score += 1;
  if ((p.height || '').toString().trim()) score += 1;
  if ((p.nameMarathi || '').trim()) score += 1;
  if ((p.name || '').trim()) score += 1;
  return score;
}

function mergeMissingFields<T extends Partial<Player>>(primary: T, secondary: T): T {
  const merged: Record<string, any> = { ...primary };
  for (const [key, val] of Object.entries(secondary)) {
    const existing = merged[key];
    const isEmpty =
      existing === undefined ||
      existing === null ||
      (typeof existing === 'string' && !existing.trim()) ||
      (Array.isArray(existing) && existing.length === 0);
    const hasVal =
      val !== undefined &&
      val !== null &&
      !(typeof val === 'string' && !val.trim()) &&
      !(Array.isArray(val) && val.length === 0);
    if (isEmpty && hasVal) {
      merged[key] = val;
    }
  }
  return merged as T;
}

/**
 * Deduplicates active student records that share the same standard and student name
 * (English or Marathi) without conflicting unique IDs, keeping the most complete record.
 */
export function deduplicatePlayers<T extends Partial<Player>>(players: T[]): {
  uniquePlayers: T[];
  duplicateIds: string[];
} {
  const uniquePlayers: T[] = [];
  const duplicateIds: string[] = [];

  for (const candidate of players) {
    if (isPlayerArchived(candidate)) {
      uniquePlayers.push(candidate);
      continue;
    }

    const candStd = normalizeIdVal(candidate.std);
    const candEn = normalizeNameVal(formatFullNameWithoutMother(candidate.name, candidate.motherName));
    const candMr = normalizeNameVal(formatFullNameWithoutMother(candidate.nameMarathi, candidate.motherName));
    const candApaar = normalizeIdVal(candidate.apaarId);
    const candGr = normalizeIdVal(candidate.generalRegisterNumber);
    const candAadhar = normalizeIdVal(candidate.aadharNumber);

    const existingIdx = uniquePlayers.findIndex((existing) => {
      if (isPlayerArchived(existing)) return false;

      // Match by unique government/school IDs if present
      const exApaar = normalizeIdVal(existing.apaarId);
      if (candApaar && exApaar && candApaar !== 'none' && candApaar !== '---' && candApaar === exApaar) return true;
      const exGr = normalizeIdVal(existing.generalRegisterNumber);
      if (candGr && exGr && candGr !== 'none' && candGr !== '---' && candGr === exGr) return true;
      const exAadhar = normalizeIdVal(existing.aadharNumber);
      if (candAadhar && exAadhar && candAadhar !== 'none' && candAadhar !== '---' && candAadhar === exAadhar) return true;

      if (normalizeIdVal(existing.std) !== candStd) return false;
      if (hasConflictingUniqueIds(existing, candidate)) return false;

      const exEn = normalizeNameVal(formatFullNameWithoutMother(existing.name, existing.motherName));
      const exMr = normalizeNameVal(formatFullNameWithoutMother(existing.nameMarathi, existing.motherName));

      const enMatch = Boolean(candEn && exEn && candEn === exEn);
      const mrMatch = Boolean(candMr && exMr && candMr === exMr);
      return enMatch || mrMatch;
    });

    if (existingIdx === -1) {
      uniquePlayers.push(candidate);
      continue;
    }

    const existing = uniquePlayers[existingIdx];
    const existingScore = scorePlayerCompleteness(existing);
    const candidateScore = scorePlayerCompleteness(candidate);

    if (candidateScore > existingScore) {
      uniquePlayers[existingIdx] = mergeMissingFields(candidate, existing);
      if (existing.id) duplicateIds.push(existing.id);
    } else {
      uniquePlayers[existingIdx] = mergeMissingFields(existing, candidate);
      if (candidate.id) duplicateIds.push(candidate.id);
    }
  }

  return { uniquePlayers, duplicateIds };
}

/**
 * Checks for duplicate G.R. No., Saral ID, APAAR ID, Aadhaar, or Student Name (within same Std)
 * against existing active students.
 */
export function findDuplicateStudentIds(
  players: Partial<Player>[],
  candidate: Partial<Player>,
  excludeId?: string
): DuplicateWarning[] {
  const warnings: DuplicateWarning[] = [];
  const fields: Array<{ key: keyof Player; label: string }> = [
    { key: 'generalRegisterNumber', label: 'G.R. No.' },
    { key: 'saralId', label: 'Saral ID' },
    { key: 'apaarId', label: 'APAAR ID' },
    { key: 'aadharNumber', label: 'Aadhaar No.' },
  ];

  for (const { key, label } of fields) {
    const val = normalizeIdVal(candidate[key] as string | undefined);
    if (!val || val === 'none' || val === '---') continue;

    const match = players.find((p) => {
      if (excludeId && p.id === excludeId) return false;
      if (isPlayerArchived(p)) return false;
      return normalizeIdVal(p[key] as string | undefined) === val;
    });

    if (match) {
      warnings.push({
        field: label,
        value: String(candidate[key]).trim(),
        existingName: match.nameMarathi || match.name || 'Unknown',
        existingStd: match.std || '?',
      });
    }
  }

  const candStd = normalizeIdVal(candidate.std);
  const candEn = normalizeNameVal(candidate.name);
  const candMr = normalizeNameVal(candidate.nameMarathi);

  if (candStd && (candEn || candMr)) {
    const nameMatch = players.find((p) => {
      if (excludeId && p.id === excludeId) return false;
      if (isPlayerArchived(p)) return false;
      if (normalizeIdVal(p.std) !== candStd) return false;
      if (hasConflictingUniqueIds(p, candidate)) return false;
      const pEn = normalizeNameVal(p.name);
      const pMr = normalizeNameVal(p.nameMarathi);
      return (candEn && pEn && candEn === pEn) || (candMr && pMr && candMr === pMr);
    });

    if (nameMatch) {
      warnings.push({
        field: 'Student Name',
        value: (candidate.nameMarathi || candidate.name || '').trim(),
        existingName: nameMatch.nameMarathi || nameMatch.name || 'Unknown',
        existingStd: nameMatch.std || '?',
      });
    }
  }

  return warnings;
}
