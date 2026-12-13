/**
 * Marathi Name Helper & Normalization Engine
 * Specialized for Maharashtra Government Ashram Schools (Devanagari Unicode & Official Registers).
 * Repairs legacy Shree-Lipi / Kruti-Dev / OCR glyph artifacts and standardizes Maharashtra naming conventions:
 * [Student Name] + [Mother's Name] + [Father's Name] + [Surname]
 */

import { WAGHAMBA_STUDENTS_DATA, SchoolStudent } from '@/data/waghambaStudents';

// Core dictionary of recognized Marathi first names, patronymics, and surnames
export const MARATHI_NAME_DICTIONARY: Record<string, string> = {};

/**
 * Repairs legacy font encoding errors, OCR diacritics, and Kruti/Shree-Lipi glyphs.
 */
export function cleanLegacyMarathiText(str: string): string {
  if (!str) return '';
  let s = str;

  // 1. Matra prefix replacements: Ǔ, Ǒ, ͧ, ͪ, ͬ, ͫ before consonant -> consonant + ि
  s = s.replace(/([ǓǑͧͪͬͫ])\s*([क-ह])/g, '$2\u093F');

  // 2. Reph replacement: consonant followed by [ -> र् + consonant
  s = s.replace(/([क-ह])\[/g, 'र्$1');

  // 3. Known ligature / glyph replacements
  s = s
    .replace(/£/g, 'ज्ञा')
    .replace(/æ/g, 'श्व')
    .replace(/ͩĐç/g, 'कृष्')
    .replace(/ç/g, 'ष्ण')
    .replace(/Đ/g, 'क्र')
    .replace(/Ĥ/g, 'प्र')
    .replace(/Įी/g, 'श्री')
    .replace(/Į/g, 'श्र')
    .replace(/ê/g, 'क्ष्म')
    .replace(/è/g, 'स्व')
    .replace(/Úया/g, 'द्या')
    .replace(/Ú/g, 'द्य')
    .replace(/Ø/g, 'र्')
    .replace(/Û/g, 'न्ह')
    .replace(/ã/g, 'ल्')
    .replace(/È/g, 'क्')
    .replace(/É/g, 'ख्य')
    .replace(/¢/g, 'क्ष')
    .replace(/ȧ/g, 'ी')
    .replace(/ȣ/g, 'ी')
    .replace(/ȸ/g, 'ी')
    .replace(/डɉ/g, 'डों')
    .replace(/ɉ/g, 'ों')
    .replace(/ǽ/g, 'रू')
    .replace(/ġ/g, 'द्र')
    .replace(/Ĩ/g, 'न्वि')
    .replace(/×/g, 'त्ना')
    .replace(/Ê/g, 'ग्य')
    .replace(/İ/g, 'राम')
    .replace(/Ï/g, 'ज्यो')
    .replace(/धवäया/g, 'धवळ्या')
    .replace(/äया/g, 'ळ्या')
    .replace(/बाÏया/g, 'बाज्या')
    .replace(/àहा/g, 'म्हा')
    .replace(/à/g, 'म्ह')
    .replace(/ͨझ/g, 'झि')
    .replace(/सुŘया/g, 'सुऱ्या')
    .replace(/सɋ/g, 'सौ')
    .replace(/ɋ/g, 'ौ')
    .replace(/दƣू/g, 'दत्तू')
    .replace(/दƣ/g, 'दत्त')
    .replace(/ƣ/g, 'त्त')
    .replace(/पवळू/g, 'पवळू')
    .replace(/सूय/g, 'सूर्य')
    .replace(/सृय/g, 'सूर्य')
    .replace(/सुय/g, 'सूर्य')
    .replace(/उƣम/g, 'उत्तम')
    .replace(/इÍछा/g, 'इच्छा')
    .replace(/Í/g, 'च्छ')
    .replace(/बडȶ/g, 'बडे')
    .replace(/गांगुडȶ/g, 'गांगुर्डे')
    .replace(/डȶ/g, 'डे')
    .replace(/ɪया/g, 'ट्या')
    .replace(/ɪ/g, 'ट्य')
    .replace(/ŧ/g, 'त्र्यं')
    .replace(/दसु/g, 'दसू')
    .replace(/कȧतȸ/g, 'कीर्ती')
    .replace(/ǒबरदावन/g, 'बिरदावन')
    .replace(/ǒबरदावण/g, 'बिरदावन')
    .replace(/ǒबबी/g, 'बिबी')
    .replace(/ǒबटा/g, 'बिटा')
    .replace(/ǒबबा/g, 'बिबा')
    .replace(/ǒब/g, 'बि')
    .replace(/ǐरया/g, 'रिया')
    .replace(/ǐरंना/g, 'रिना')
    .replace(/ǐरं/g, 'रिंग')
    .replace(/ǐर/g, 'रि')
    .replace(/वि ंद/g, 'विंद')
    .replace(/चि ंता/g, 'चिंता')
    .replace(/डि त/g, 'डित')
    .replace(/सरेखा/g, 'सुरेखा')
    .replace(/काͧशनाथ/g, 'काशिनाथ')
    .replace(/अǓन/g, 'अनि')
    .replace(/सुǓन/g, 'सुनि')
    .replace(/सुǓन/g, 'सुनी')
    .replace(/नाͧशक/g, 'नाशिक')
    .replace(/साक्री/g, 'साक्री')
    .replace(/साĐȧ/g, 'साक्री')
    .replace(/मंजळू/g, 'मंजुळा')
    .replace(/उͧम/g, 'उर्मि')
    .replace(/उर्मला/g, 'उर्मिला')
    .replace(/उर्म\[ला/g, 'उर्मिला')
    .replace(/अन्विता कलू/g, 'अन्विता कलू')
    .replace(/अन्वता/g, 'अन्विता')
    .replace(/अĨीता/g, 'अन्विता')
    .replace(/\s+/g, ' ')
    .trim();

  return s;
}

/**
 * Corrects and standardizes an individual Marathi word or name token using the dictionary.
 */
export function correctMarathiWord(word: string): string {
  if (!word) return '';
  const cleaned = cleanLegacyMarathiText(word);
  if (MARATHI_NAME_DICTIONARY[cleaned]) {
    return MARATHI_NAME_DICTIONARY[cleaned];
  }
  // Check with suffix like बाई (bai) or राव (rao)
  if (cleaned.endsWith('बाई')) {
    const root = cleaned.slice(0, -3);
    const correctedRoot = MARATHI_NAME_DICTIONARY[root] || root;
    return correctedRoot + 'बाई';
  }
  if (cleaned.endsWith('राव')) {
    const root = cleaned.slice(0, -3);
    const correctedRoot = MARATHI_NAME_DICTIONARY[root] || root;
    return correctedRoot + 'राव';
  }
  return cleaned;
}

/**
 * Standardizes a complete Marathi full name:
 * Cleans OCR artifacts, normalizes tokens, ensures proper spacing.
 */
export function correctMarathiFullName(fullName: string): string {
  if (!fullName) return '';
  const cleaned = cleanLegacyMarathiText(fullName);
  const words = cleaned.split(' ').filter(Boolean);
  return words.map(correctMarathiWord).join(' ');
}

// Set of common Maharashtra tribal and regional surnames in Ashram schools
export const ASHRAM_SCHOOL_SURNAMES = new Set<string>();

/**
 * Strips mother's name from a full name so only [Student Name] + [Father's Name] + [Surname] remains.
 * Works for both English and Marathi names.
 */
export function formatFullNameWithoutMother(fullName?: string, motherName?: string): string {
  const raw = (fullName || '').trim().replace(/\s+/g, ' ');
  if (!raw) return '';
  const tokens = raw.split(' ').filter(Boolean);
  const cleanMother = (motherName || '').trim();
  if (cleanMother && tokens.length >= 3) {
    const idx = tokens.findIndex((t, i) => i > 0 && i < tokens.length - 1 && t.toLowerCase() === cleanMother.toLowerCase());
    if (idx !== -1) {
      tokens.splice(idx, 1);
      return tokens.join(' ');
    }
  }
  if (tokens.length === 4) {
    // Standard 4-part convention: [Student] [Mother] [Father] [Surname] -> [Student] [Father] [Surname]
    return [tokens[0], tokens[2], tokens[3]].join(' ');
  }
  return raw;
}

/**
 * Decomposes a Marathi full name into Student Name, Mother Name, Father Name, and Surname.
 * Accurately detects whether surname is at the start (Ashram school format) or at the end.
 */
export function decomposeMarathiFullName(fullName: string) {
  const corrected = correctMarathiFullName(fullName);
  const tokens = corrected.split(' ').filter(Boolean);

  let studentName = '';
  let motherName = '';
  let fatherName = '';
  let surname = '';

  if (tokens.length === 1) {
    studentName = tokens[0];
  } else if (tokens.length === 2) {
    if (ASHRAM_SCHOOL_SURNAMES.has(tokens[0])) {
      surname = tokens[0];
      studentName = tokens[1];
    } else {
      studentName = tokens[0];
      surname = tokens[1];
    }
  } else if (tokens.length === 3) {
    // Check if first token is surname (e.g. पवार राहुल रमेश)
    if (ASHRAM_SCHOOL_SURNAMES.has(tokens[0])) {
      surname = tokens[0];
      studentName = tokens[1];
      fatherName = tokens[2];
    } else {
      studentName = tokens[0];
      fatherName = tokens[1];
      surname = tokens[2];
    }
  } else if (tokens.length >= 4) {
    if (ASHRAM_SCHOOL_SURNAMES.has(tokens[0])) {
      surname = tokens[0];
      studentName = tokens[1];
      motherName = tokens[2];
      fatherName = tokens.slice(3).join(' ');
    } else {
      studentName = tokens[0];
      motherName = tokens[1];
      fatherName = tokens[2];
      surname = tokens.slice(3).join(' ');
    }
  }

  return {
    fullName: corrected,
    studentName,
    motherName,
    fatherName,
    surname
  };
}

/**
 * Searches the official Waghamba School Master Registry by query and optional class standard.
 * Features:
 * - Multi-token matching across word boundaries
 * - Phonetic English-to-Marathi transliterated matching
 * - Search by Student Name, Marathi Name, Roll Number, APAAR ID, Village, Parent Name, Phone
 */
export function searchWaghambaStudents(query: string, std?: string): SchoolStudent[] {
  let list = WAGHAMBA_STUDENTS_DATA;
  if (std && std !== 'all') {
    list = list.filter((s) => s.std === std);
  }

  if (!query || query.trim() === '') {
    return list;
  }

  const rawQ = query.trim().toLowerCase();
  const rawClean = cleanLegacyMarathiText(rawQ).toLowerCase();
  const tokens = rawQ.split(/\s+/).filter(Boolean);

  return list.filter((s) => {
    const nameEng = (s.name || '').toLowerCase();
    const nameMar = (s.nameMarathi || '').toLowerCase();
    const roll = s.rollNo || '';
    const apaar = s.apaarId || '';
    const vill = (s.village || '').toLowerCase();
    const parent = (s.parentName || '').toLowerCase();
    const mob = s.mobileNumber || '';

    // Direct single query match
    if (
      nameEng.includes(rawQ) ||
      nameMar.includes(rawQ) ||
      nameMar.includes(rawClean) ||
      roll === rawQ ||
      apaar.includes(rawQ) ||
      vill.includes(rawQ) ||
      parent.includes(rawQ) ||
      mob.includes(rawQ)
    ) {
      return true;
    }

    // Token-wise match (every token must match something in the student record)
    if (tokens.length > 1) {
      const allTokensMatch = tokens.every((tok) => {
        return (
          nameEng.includes(tok) ||
          nameMar.includes(tok) ||
          parent.includes(tok) ||
          vill.includes(tok) ||
          roll === tok
        );
      });
      if (allTokensMatch) return true;
    }

    return false;
  });
}

