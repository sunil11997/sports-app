/**
 * Multi-Sport Coaching & Rules Knowledge Base
 * Cleared static data; types and lookup fallback preserved for compatibility.
 */

export interface StructuredDrill {
  id: string;
  sport: string;
  nameEn: string;
  nameMr: string;
  category: 'Fundamental' | 'Tactical' | 'Conditioning';
  setup: string;
  objective: string;
  durationMin: number;
  repetitions: string;
  restSeconds: number;
  coachingCues: string[];
  commonMistakes: string[];
  progression: string;
  regression: string;
  safetyPrecautions: string[];
  successCriteria: string;
}

export interface SportOfficialRules {
  sport: string;
  governingBody: string;
  courtDimensions: string;
  teamSize: string;
  matchDuration: string;
  officialAgeCutoff: string;
  equipmentSpecifications: string[];
  officialRules: string[];
  tacticalRecommendations: string[];
}

export const OFFICIAL_SPORTS_RULES: Record<string, SportOfficialRules> = {};

export const STRUCTURED_COACHING_DRILLS: Record<string, StructuredDrill[]> = {};

export function getCoachingDrillSpecs(drillName: string, sport?: string): StructuredDrill {
  const cleanName = (drillName || '').trim() || 'Drill';
  const lowerName = cleanName.toLowerCase();
  const cleanSport = sport || 'Sports';

  return {
    id: `drill_${cleanSport.toLowerCase()}_${lowerName.replace(/[^a-z0-9]/g, '_')}`,
    sport: cleanSport,
    nameEn: cleanName,
    nameMr: cleanName,
    category: 'Fundamental',
    setup: '',
    objective: '',
    durationMin: 20,
    repetitions: '10 - 12',
    restSeconds: 30,
    coachingCues: [],
    commonMistakes: [],
    progression: '',
    regression: '',
    safetyPrecautions: [],
    successCriteria: '',
  };
}
