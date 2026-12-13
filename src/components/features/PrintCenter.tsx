"use client";

import React, { useState, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Printer,
  Search,
  Sparkles,
  FileSpreadsheet,
  Calendar,
  Users,
  Ruler,
  Trophy,
  AlertTriangle,
  HeartPulse,
  SlidersHorizontal,
  CheckCircle2,
  TrendingDown,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import {
  cn,
  getAgeValidation,
  getOfficialSchoolName,
  getTeacherName,
  transliterateEnglishToMarathi,
} from '@/lib/utils';
import { getIndiaLocalDateString } from '@/lib/date-utils';
import { getAthleteRTPStatus } from '@/lib/returnToPlay';
import { isPlayerArchived } from '@/lib/student-audit-utils';
import { TEACHER_SIGN_B64 } from '@/lib/teacherSignature';
import { TRIBAL_DEV_LOGO_B64, AMRIT_MAHOTSAV_LOGO_B64 } from '@/lib/headerLogos';

type PresetId =
  | 'u14_all'
  | 'u17_boys'
  | 'u17_girls'
  | 'u19_all'
  | 'age_wise'
  | 'tall_wise'
  | 'att_day'
  | 'att_month'
  | 'att_year'
  | 'best_players'
  | 'bad_players'
  | 'injured_players'
  | 'custom';

type AttendanceMode = 'none' | 'day' | 'month' | 'year';
type SortMode =
  | 'category'
  | 'age_asc'
  | 'age_desc'
  | 'height_desc'
  | 'height_asc'
  | 'score_desc'
  | 'score_asc'
  | 'att_desc'
  | 'att_asc'
  | 'std'
  | 'name';

type ColumnKey =
  | 'gr'
  | 'stdGender'
  | 'dobAge'
  | 'category'
  | 'body'
  | 'sport'
  | 'attendance'
  | 'score'
  | 'injury'
  | 'contact';

const SPORTS_LIST = [
  'All',
  'Kabaddi',
  'Kho Kho',
  'Volleyball',
  'Athletics',
  'Handball',
  'Running',
  'Shot Put',
  'Javelin Throw',
  'Disc Throw',
  'Long Jump',
  'High Jump',
  'Yoga',
  'PT Mass',
];

const SUGGESTIONS: Array<{
  id: PresetId;
  label: string;
  desc: string;
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeColor: string;
}> = [
  {
    id: 'u14_all',
    label: 'Under-14 Players',
    desc: 'All U14 Boys & Girls (2027-28)',
    keywords: 'u14 under 14 fourteen forteen junior category',
    icon: Users,
    badgeColor: 'bg-emerald-600',
  },
  {
    id: 'u17_boys',
    label: 'Under-17 Boys',
    desc: 'U17 Boys Squad (2027-28)',
    keywords: 'u17 under 17 seventeen boys male',
    icon: Users,
    badgeColor: 'bg-blue-600',
  },
  {
    id: 'u17_girls',
    label: 'Under-17 Girls',
    desc: 'U17 Girls Squad (2027-28)',
    keywords: 'u17 under 17 seventeen girls female',
    icon: Users,
    badgeColor: 'bg-pink-600',
  },
  {
    id: 'u19_all',
    label: 'Under-19 Players',
    desc: 'U19 Senior Boys & Girls',
    keywords: 'u19 under 19 nineteen senior',
    icon: Users,
    badgeColor: 'bg-purple-600',
  },
  {
    id: 'age_wise',
    label: 'Age-Wise Players',
    desc: 'Sorted by exact age & DOB',
    keywords: 'age wise dob birthday chronological',
    icon: Calendar,
    badgeColor: 'bg-indigo-600',
  },
  {
    id: 'tall_wise',
    label: 'Tall / Height-Wise',
    desc: 'Sorted tallest to shortest (cm)',
    keywords: 'tall height cm weight bmi physical',
    icon: Ruler,
    badgeColor: 'bg-teal-600',
  },
  {
    id: 'att_day',
    label: '1-Day Attendance',
    desc: 'Present & Absent for a single date',
    keywords: 'one day 1 day single date attendance present absent',
    icon: CheckCircle2,
    badgeColor: 'bg-sky-600',
  },
  {
    id: 'att_month',
    label: 'Full Month Attendance',
    desc: 'Monthly Present, Absent & %',
    keywords: 'full month monthly attendance register',
    icon: Calendar,
    badgeColor: 'bg-cyan-700',
  },
  {
    id: 'att_year',
    label: 'Full Year Attendance',
    desc: 'Yearly attendance summary & %',
    keywords: 'full year annual yearly attendance',
    icon: Calendar,
    badgeColor: 'bg-blue-800',
  },
  {
    id: 'best_players',
    label: 'Best Players',
    desc: 'Top Fitness & Skill performers',
    keywords: 'best top elite high score performer star',
    icon: Trophy,
    badgeColor: 'bg-amber-600',
  },
  {
    id: 'bad_players',
    label: 'Needs Improvement',
    desc: 'Low fitness or low attendance',
    keywords: 'bad weak low poor needs improvement attention',
    icon: TrendingDown,
    badgeColor: 'bg-orange-600',
  },
  {
    id: 'injured_players',
    label: 'Injured Players',
    desc: 'Active injuries & RTP recovery list',
    keywords: 'injure injured injury medical health rtp',
    icon: HeartPulse,
    badgeColor: 'bg-rose-600',
  },
];

export function PrintCenter({ store }: { store: any }) {
  const todayStr = useMemo(() => getIndiaLocalDateString(), []);
  const currentMonthStr = todayStr.slice(0, 7);

  const [suggestQuery, setSuggestQuery] = useState('');
  const [activePreset, setActivePreset] = useState<PresetId>('u14_all');
  const [reportTitle, setReportTitle] = useState('Under-14 Players List (2027-28)');
  const [refYear, setRefYear] = useState<number>(2027);
  const [categoryFilter, setCategoryFilter] = useState<string>('U14');
  const [genderFilter, setGenderFilter] = useState<string>('All');
  const [stdFilter, setStdFilter] = useState<string>('All');
  const [sportFilter, setSportFilter] = useState<string>('All');
  const [statusScope, setStatusScope] = useState<'all' | 'best' | 'bad' | 'injured'>('all');
  const [sortMode, setSortMode] = useState<SortMode>('category');

  const [attMode, setAttMode] = useState<AttendanceMode>('none');
  const [attDate, setAttDate] = useState<string>(todayStr);
  const [attMonth, setAttMonth] = useState<string>(currentMonthStr);
  const [attYear, setAttYear] = useState<string>('2026-27');

  const [columns, setColumns] = useState<Record<ColumnKey, boolean>>({
    gr: true,
    stdGender: true,
    dobAge: true,
    category: true,
    body: true,
    sport: true,
    attendance: false,
    score: true,
    injury: false,
    contact: false,
  });

  const applyPreset = (id: PresetId) => {
    setActivePreset(id);
    if (id === 'u14_all') {
      setReportTitle(`Under-14 Players List (${refYear}-${(refYear + 1) % 100})`);
      setCategoryFilter('U14');
      setGenderFilter('All');
      setStatusScope('all');
      setAttMode('none');
      setSortMode('std');
      setColumns((c) => ({ ...c, dobAge: true, category: true, body: true, sport: true, attendance: false, injury: false }));
    } else if (id === 'u17_boys') {
      setReportTitle(`Under-17 Boys List (${refYear}-${(refYear + 1) % 100})`);
      setCategoryFilter('U17');
      setGenderFilter('Male');
      setStatusScope('all');
      setAttMode('none');
      setSortMode('std');
      setColumns((c) => ({ ...c, dobAge: true, category: true, body: true, sport: true, attendance: false, injury: false }));
    } else if (id === 'u17_girls') {
      setReportTitle(`Under-17 Girls List (${refYear}-${(refYear + 1) % 100})`);
      setCategoryFilter('U17');
      setGenderFilter('Female');
      setStatusScope('all');
      setAttMode('none');
      setSortMode('std');
    } else if (id === 'u19_all') {
      setReportTitle(`Under-19 Players List (${refYear}-${(refYear + 1) % 100})`);
      setCategoryFilter('U19');
      setGenderFilter('All');
      setStatusScope('all');
      setAttMode('none');
      setSortMode('std');
    } else if (id === 'age_wise') {
      setReportTitle(`Age-Wise Player Directory (${refYear}-${(refYear + 1) % 100})`);
      setCategoryFilter('All');
      setGenderFilter('All');
      setStatusScope('all');
      setAttMode('none');
      setSortMode('age_asc');
      setColumns((c) => ({ ...c, dobAge: true, category: true }));
    } else if (id === 'tall_wise') {
      setReportTitle('Height / Tall-Wise Players Report');
      setCategoryFilter('All');
      setGenderFilter('All');
      setStatusScope('all');
      setAttMode('none');
      setSortMode('height_desc');
      setColumns((c) => ({ ...c, body: true }));
    } else if (id === 'att_day') {
      setReportTitle(`One-Day Attendance Report (${attDate})`);
      setCategoryFilter('All');
      setGenderFilter('All');
      setStatusScope('all');
      setAttMode('day');
      setSortMode('std');
      setColumns((c) => ({ ...c, attendance: true, body: false }));
    } else if (id === 'att_month') {
      setReportTitle(`Full Month Attendance Report (${attMonth})`);
      setCategoryFilter('All');
      setGenderFilter('All');
      setStatusScope('all');
      setAttMode('month');
      setSortMode('att_desc');
      setColumns((c) => ({ ...c, attendance: true, body: false }));
    } else if (id === 'att_year') {
      setReportTitle(`Full Year Attendance Report (${attYear})`);
      setCategoryFilter('All');
      setGenderFilter('All');
      setStatusScope('all');
      setAttMode('year');
      setSortMode('att_desc');
      setColumns((c) => ({ ...c, attendance: true, body: false }));
    } else if (id === 'best_players') {
      setReportTitle('Best & Top Performing Players');
      setCategoryFilter('All');
      setGenderFilter('All');
      setStatusScope('best');
      setAttMode('none');
      setSortMode('score_desc');
      setColumns((c) => ({ ...c, score: true, sport: true }));
    } else if (id === 'bad_players') {
      setReportTitle('Players Needing Improvement (Low Fitness / Attendance)');
      setCategoryFilter('All');
      setGenderFilter('All');
      setStatusScope('bad');
      setAttMode('month');
      setSortMode('score_asc');
      setColumns((c) => ({ ...c, score: true, attendance: true }));
    } else if (id === 'injured_players') {
      setReportTitle('Injured & Medical Recovery (RTP) Players List');
      setCategoryFilter('All');
      setGenderFilter('All');
      setStatusScope('injured');
      setAttMode('none');
      setSortMode('std');
      setColumns((c) => ({ ...c, injury: true, body: false }));
    }
  };

  const visibleSuggestions = useMemo(() => {
    const q = suggestQuery.toLowerCase().trim();
    if (!q) return SUGGESTIONS;
    return SUGGESTIONS.filter(
      (s) =>
        s.label.toLowerCase().includes(q) ||
        s.desc.toLowerCase().includes(q) ||
        s.keywords.includes(q)
    );
  }, [suggestQuery]);

  const players = useMemo(() => {
    return (store?.data?.players || []).filter((p: any) => !isPlayerArchived(p));
  }, [store?.data?.players]);

  const attendanceMap = useMemo(() => store?.data?.attendance || {}, [store?.data?.attendance]);
  const fitnessMap = useMemo(() => store?.data?.fitness || {}, [store?.data?.fitness]);
  const sportSkillsMap = useMemo(() => store?.data?.sportSkills || {}, [store?.data?.sportSkills]);
  const healthIncidents = useMemo(() => store?.data?.healthIncidents || [], [store?.data?.healthIncidents]);

  const evaluatedRows = useMemo(() => {
    const yearStart = parseInt(attYear.split('-')[0], 10) || 2026;
    const yearStartStr = `${yearStart}-06-01`;
    const yearEndStr = `${yearStart + 1}-05-31`;

    // Pre-collect attendance entries per player for fast month/year aggregation
    const attStatsByPlayer: Record<string, { present: number; absent: number }> = {};
    if (attMode === 'month' || attMode === 'year') {
      Object.entries(attendanceMap).forEach(([key, val]) => {
        if (val !== 'P' && val !== 'A') return;
        const parts = key.split('_');
        if (parts.length < 2) return;
        const datePart = parts[parts.length - 1] === 'Morning' || parts[parts.length - 1] === 'Evening'
          ? parts[parts.length - 2]
          : parts[parts.length - 1];
        const pid = parts.slice(0, parts[parts.length - 1] === 'Morning' || parts[parts.length - 1] === 'Evening' ? -2 : -1).join('_');

        const matchesPeriod =
          attMode === 'month'
            ? datePart.startsWith(attMonth)
            : datePart >= yearStartStr && datePart <= yearEndStr;

        if (!matchesPeriod) return;
        if (!attStatsByPlayer[pid]) attStatsByPlayer[pid] = { present: 0, absent: 0 };
        if (val === 'P') attStatsByPlayer[pid].present += 1;
        else attStatsByPlayer[pid].absent += 1;
      });
    }

    return players.map((p: any) => {
      const ageVal = getAgeValidation(p.dob, refYear);
      const marathiName = p.nameMarathi || transliterateEnglishToMarathi(p.name) || p.name;
      const heightNum = parseFloat(String(p.height || '').replace(/[^\d.]/g, '')) || 0;
      const weightNum = parseFloat(String(p.weight || '').replace(/[^\d.]/g, '')) || 0;

      // Fitness + Skill combined score
      const fit = fitnessMap[p.id];
      const fitScore = fit ? parseFloat(String(fit.score || '0')) || 0 : 0;
      const primarySport = sportFilter !== 'All' ? sportFilter : p.sports?.[0];
      const skillObj = primarySport ? sportSkillsMap[`${p.id}_${primarySport}`] : null;
      const skillScore = skillObj ? parseFloat(String(skillObj.score || '0')) || 0 : 0;
      const bestScore = fitScore > 0 && skillScore > 0
        ? Math.round((fitScore + skillScore) / 2)
        : Math.max(fitScore, skillScore);

      // Attendance summary
      let attLabel = '-';
      let attPct = -1;
      if (attMode === 'day') {
        const m = attendanceMap[`${p.id}_${attDate}_Morning`];
        const e = attendanceMap[`${p.id}_${attDate}_Evening`];
        const legacy = attendanceMap[`${p.id}_${attDate}`];
        if (m || e) {
          attLabel = `M: ${m || '-'} | E: ${e || '-'}`;
          attPct = m === 'P' || e === 'P' ? 100 : 0;
        } else if (legacy) {
          attLabel = legacy === 'P' ? 'Present (P)' : 'Absent (A)';
          attPct = legacy === 'P' ? 100 : 0;
        } else {
          attLabel = 'Not Marked';
        }
      } else if (attMode === 'month' || attMode === 'year') {
        const st = attStatsByPlayer[p.id];
        if (st && st.present + st.absent > 0) {
          const total = st.present + st.absent;
          attPct = Math.round((st.present / total) * 100);
          attLabel = `${st.present}/${total} (${attPct}%)`;
        } else {
          attLabel = '0/0 (-)';
        }
      }

      // Injury / RTP
      const rtp = getAthleteRTPStatus(p.id, healthIncidents);
      const hasMedicalFlag = p.history === 'Yes' || !rtp.isEligibleForMatch;
      const injuryLabel = !rtp.isEligibleForMatch
        ? rtp.statusBadgeMr || `RTP Stage ${rtp.currentStage}`
        : p.history === 'Yes'
          ? p.histDetail || p.medical || 'Medical History'
          : 'Fit / Cleared';

      return {
        ...p,
        marathiName,
        ageVal,
        heightNum,
        weightNum,
        bestScore,
        fitScore,
        skillScore,
        attLabel,
        attPct,
        rtp,
        hasMedicalFlag,
        injuryLabel,
      };
    });
  }, [players, refYear, attendanceMap, fitnessMap, sportSkillsMap, healthIncidents, attMode, attDate, attMonth, attYear, sportFilter]);

  const filteredAndSorted = useMemo(() => {
    const catOrder: Record<string, number> = { U14: 1, U17: 2, U19: 3, Underage: 4, Overage: 5, Pending: 6 };

    const list = evaluatedRows.filter((p: any) => {
      if (categoryFilter !== 'All' && p.ageVal?.eligibilityType !== categoryFilter) return false;
      if (genderFilter !== 'All' && p.gender !== genderFilter) return false;
      if (stdFilter !== 'All' && String(p.std) !== stdFilter) return false;
      if (sportFilter !== 'All' && (!p.sports || !p.sports.includes(sportFilter))) return false;

      if (statusScope === 'best') {
        if (p.bestScore < 60 && p.category !== 'athlete') return false;
      } else if (statusScope === 'bad') {
        const lowScore = p.bestScore > 0 && p.bestScore < 60;
        const lowAtt = p.attPct >= 0 && p.attPct < 75;
        const noScore = p.bestScore === 0;
        if (!lowScore && !lowAtt && !noScore) return false;
      } else if (statusScope === 'injured') {
        if (!p.hasMedicalFlag) return false;
      }

      return true;
    });

    list.sort((a: any, b: any) => {
      if (sortMode === 'category') {
        const cA = catOrder[a.ageVal?.eligibilityType || 'Pending'] ?? 6;
        const cB = catOrder[b.ageVal?.eligibilityType || 'Pending'] ?? 6;
        if (cA !== cB) return cA - cB;
        return (a.name || '').localeCompare(b.name || '');
      }
      if (sortMode === 'age_asc') {
        return (a.ageVal?.ageYears ?? 99) - (b.ageVal?.ageYears ?? 99) || (a.ageVal?.ageMonths ?? 0) - (b.ageVal?.ageMonths ?? 0);
      }
      if (sortMode === 'age_desc') {
        return (b.ageVal?.ageYears ?? -1) - (a.ageVal?.ageYears ?? -1) || (b.ageVal?.ageMonths ?? 0) - (a.ageVal?.ageMonths ?? 0);
      }
      if (sortMode === 'height_desc') {
        return b.heightNum - a.heightNum;
      }
      if (sortMode === 'height_asc') {
        return (a.heightNum || 999) - (b.heightNum || 999);
      }
      if (sortMode === 'score_desc') {
        return b.bestScore - a.bestScore;
      }
      if (sortMode === 'score_asc') {
        return a.bestScore - b.bestScore;
      }
      if (sortMode === 'att_desc') {
        return b.attPct - a.attPct;
      }
      if (sortMode === 'att_asc') {
        return (a.attPct < 0 ? 999 : a.attPct) - (b.attPct < 0 ? 999 : b.attPct);
      }
      if (sortMode === 'std') {
        const sA = parseInt(String(a.std || '0').replace(/\D/g, ''), 10) || 0;
        const sB = parseInt(String(b.std || '0').replace(/\D/g, ''), 10) || 0;
        if (sA !== sB) return sA - sB;
        if (a.gender !== b.gender) return a.gender === 'Male' ? -1 : 1;
        return (parseInt(a.serialNumber || '0', 10) || 0) - (parseInt(b.serialNumber || '0', 10) || 0);
      }
      if (a.gender !== b.gender) return a.gender === 'Male' ? -1 : 1;
      return (a.name || '').localeCompare(b.name || '');
    });

    return list;
  }, [evaluatedRows, categoryFilter, genderFilter, stdFilter, sportFilter, statusScope, sortMode]);

  const toggleColumn = (key: ColumnKey) => {
    setColumns((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleExportExcel = () => {
    const rows = filteredAndSorted.map((p: any, idx: number) => {
      const row: Record<string, any> = {
        'Sr No': idx + 1,
        'Player Name': p.marathiName || p.name,
        'English Name': p.name,
      };
      if (columns.gr) row['G.R. No'] = p.generalRegisterNumber || p.serialNumber || '-';
      if (columns.stdGender) {
        row['Std'] = p.std || '-';
        row['Gender'] = p.gender || '-';
      }
      if (columns.dobAge) {
        row['DOB'] = p.dob || '-';
        row[`Age (31/12/${refYear})`] = p.ageVal ? `${p.ageVal.ageYears}y ${p.ageVal.ageMonths}m` : '-';
      }
      if (columns.category) row['Category'] = p.ageVal?.eligibilityType || 'Pending';
      if (columns.body) {
        row['Height (cm)'] = p.height || '-';
        row['Weight (kg)'] = p.weight || '-';
        row['BMI'] = p.bmi || '-';
      }
      if (columns.sport) row['Sports'] = (p.sports || []).join(', ') || '-';
      if (columns.attendance) row['Attendance'] = p.attLabel;
      if (columns.score) row['Fitness / Skill Score'] = p.bestScore > 0 ? `${p.bestScore}%` : '-';
      if (columns.injury) row['Health / RTP'] = p.injuryLabel;
      if (columns.contact) {
        row['Mobile'] = p.mobileNumber || p.parentMobile1 || '-';
        row['Village'] = p.village || '-';
      }
      return row;
    });

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Print Report');
    const safeTitle = reportTitle.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40) || 'Report';
    XLSX.writeFile(wb, `Waghamba_${safeTitle}.xlsx`);
  };

  const handlePrintA4 = () => {
    const schoolProfile = store?.data?.schoolProfile || store?.schoolProfile;
    const schoolName = getOfficialSchoolName(schoolProfile, true);
    const teacherName = getTeacherName(schoolProfile);
    const signatureSrc = schoolProfile?.teacherSignature || TEACHER_SIGN_B64;

    const headerCols = [
      '<th style="width:28px;">अ.क्र.</th>',
      '<th>खेळाडूचे नाव (Name)</th>',
      columns.gr ? '<th>G.R.</th>' : '',
      columns.stdGender ? '<th>इयत्ता / लिंग</th>' : '',
      columns.dobAge ? `<th>जन्म तारीख / वय (${refYear})</th>` : '',
      columns.category ? '<th>गट</th>' : '',
      columns.body ? '<th>उंची / वजन</th>' : '',
      columns.sport ? '<th>खेळ</th>' : '',
      columns.attendance ? '<th>हजेरी</th>' : '',
      columns.score ? '<th>गुण %</th>' : '',
      columns.injury ? '<th>आरोग्य / दुखापत</th>' : '',
      columns.contact ? '<th>मोबाईल / गाव</th>' : '',
    ].filter(Boolean).join('');

    const bodyRows = filteredAndSorted.map((p: any, idx: number) => {
      const cells = [
        `<td style="text-align:center;font-weight:bold;">${idx + 1}</td>`,
        `<td><strong>${p.marathiName}</strong><div style="font-size:8.5px;color:#475569;">${p.name}</div></td>`,
        columns.gr ? `<td style="text-align:center;">${p.generalRegisterNumber || p.serialNumber || '-'}</td>` : '',
        columns.stdGender ? `<td style="text-align:center;">${p.std || '-'} (${p.gender === 'Female' ? 'मुली' : 'मुले'})</td>` : '',
        columns.dobAge ? `<td style="text-align:center;">${p.dob || '-'}<div style="font-size:8.5px;">${p.ageVal ? `${p.ageVal.ageYears}y ${p.ageVal.ageMonths}m` : '-'}</div></td>` : '',
        columns.category ? `<td style="text-align:center;font-weight:800;">${p.ageVal?.eligibilityType || '-'}</td>` : '',
        columns.body ? `<td style="text-align:center;">${p.height || '-'} cm / ${p.weight || '-'} kg</td>` : '',
        columns.sport ? `<td style="text-align:center;">${(p.sports || []).slice(0, 2).join(', ') || '-'}</td>` : '',
        columns.attendance ? `<td style="text-align:center;font-weight:bold;">${p.attLabel}</td>` : '',
        columns.score ? `<td style="text-align:center;font-weight:bold;">${p.bestScore > 0 ? `${p.bestScore}%` : '-'}</td>` : '',
        columns.injury ? `<td style="text-align:center;">${p.injuryLabel}</td>` : '',
        columns.contact ? `<td style="text-align:center;">${p.mobileNumber || p.parentMobile1 || '-'}<div style="font-size:8.5px;">${p.village || ''}</div></td>` : '',
      ].filter(Boolean).join('');
      return `<tr>${cells}</tr>`;
    }).join('');

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${reportTitle}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600;700;800;900&display=swap');
            @media print {
              @page { size: A4 landscape; margin: 0.6cm; }
              .no-print { display: none !important; }
              body { padding-top: 0 !important; background: #fff !important; }
            }
            * { box-sizing: border-box; }
            body { font-family: 'Noto Sans Devanagari', 'Inter', sans-serif; padding: 12px; color: #0f172a; font-size: 10px; background: #f8fafc; }
            .paper { max-width: 1120px; margin: 0 auto; background: #fff; border: 2px solid #1e3a8a; border-radius: 6px; padding: 14px; }
            .banner { background: #1e3a8a; color: #fff; text-align: center; font-weight: 900; font-size: 12px; padding: 6px; border-radius: 4px; margin: 6px 0 10px; text-transform: uppercase; }
            table.data { width: 100%; border-collapse: collapse; font-size: 9.5px; }
            table.data th, table.data td { border: 1px solid #64748b; padding: 4px 5px; }
            table.data th { background: #f1f5f9; color: #1e3a8a; font-weight: 900; text-align: center; }
            .footer-sign { display: flex; justify-content: space-between; margin-top: 24px; padding: 0 24px; font-weight: 800; font-size: 10px; }
            .print-bar { position: fixed; top: 0; left: 0; right: 0; background: #1e3a8a; padding: 8px 16px; display: flex; justify-content: space-between; z-index: 9999; }
            .btn { cursor: pointer; padding: 6px 14px; border-radius: 5px; font-weight: 800; font-size: 11px; border: none; }
          </style>
        </head>
        <body style="padding-top:48px;">
          <div class="no-print print-bar">
            <button onclick="window.close()" class="btn" style="background:rgba(255,255,255,0.2);color:#fff;">&larr; Close</button>
            <button onclick="window.print()" class="btn" style="background:#f59e0b;color:#fff;">🖨️ Print A4 Report</button>
          </div>
          <div class="paper">
            <table style="width:100%;border-collapse:collapse;">
              <tr>
                <td style="width:14%;text-align:center;"><img src="${TRIBAL_DEV_LOGO_B64}" style="height:50px;" /></td>
                <td style="width:72%;text-align:center;">
                  <div style="font-size:15px;font-weight:900;color:#1e3a8a;">${schoolName}</div>
                  <div style="font-size:10.5px;font-weight:700;color:#475569;">तालुका: ${schoolProfile?.taluka || 'बागलाण'}, जिल्हा: ${schoolProfile?.district || 'नाशिक'} &bull; एकूण नोंदी: ${filteredAndSorted.length}</div>
                </td>
                <td style="width:14%;text-align:center;"><img src="${AMRIT_MAHOTSAV_LOGO_B64}" style="height:46px;" /></td>
              </tr>
            </table>
            <div class="banner">${reportTitle}</div>
            <table class="data">
              <thead><tr>${headerCols}</tr></thead>
              <tbody>${bodyRows}</tbody>
            </table>
            <div class="footer-sign">
              <div style="text-align:center;">
                <img src="${signatureSrc}" style="height:36px;object-fit:contain;margin-bottom:2px;" /><br/>
                क्रीडा शिक्षक (${teacherName})
              </div>
              <div style="text-align:center;padding-top:38px;">
                मुख्याध्यापक सही व शिक्का
              </div>
            </div>
          </div>
        </body>
      </html>
    `;
    const win = window.open('', '_blank');
    win?.document.write(html);
    win?.document.close();
  };

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-500">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 p-6 sm:p-8 rounded-[2.5rem] shadow-xl text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-white/15 rounded-2xl flex items-center justify-center border border-white/20 shrink-0">
            <Printer className="w-7 h-7 text-amber-400" />
          </div>
          <div>
            <h2 className="text-xl sm:text-3xl font-black uppercase tracking-tight">
              Universal Print & Report Center
            </h2>
            <p className="text-xs font-bold text-white/75 mt-1">
              Print U14 / U17 Boys, Age-wise, Height-wise, 1-Day / Month / Year Attendance, Best, Weak, or Injured Players
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={handleExportExcel}
            variant="outline"
            className="bg-emerald-600 hover:bg-emerald-700 text-white border-none font-black text-xs h-11 px-4 rounded-xl"
          >
            <FileSpreadsheet className="w-4 h-4 mr-1.5" /> Export Excel
          </Button>
          <Button
            onClick={handlePrintA4}
            className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs h-11 px-5 rounded-xl shadow-lg"
          >
            <Printer className="w-4 h-4 mr-1.5" /> Print A4 ({filteredAndSorted.length})
          </Button>
        </div>
      </div>

      {/* Smart Print Suggestions */}
      <Card className="p-5 sm:p-6 rounded-[2rem] border-2 border-primary/15 bg-white shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-500" />
            <h3 className="text-sm font-black uppercase tracking-wider text-primary">
              Smart Print Suggestions (1-Tap Reports)
            </h3>
          </div>
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={suggestQuery}
              onChange={(e) => setSuggestQuery(e.target.value)}
              placeholder="Search report: u14, u17 boys, tall, month, injured..."
              className="pl-9 h-10 rounded-xl border-2 border-primary/15 text-xs font-bold"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {visibleSuggestions.map((s) => {
            const Icon = s.icon;
            const isActive = activePreset === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => applyPreset(s.id)}
                className={cn(
                  'flex items-center gap-2.5 p-3 rounded-2xl border-2 text-left transition-all',
                  isActive
                    ? 'border-primary bg-primary/5 shadow-sm'
                    : 'border-slate-200 bg-slate-50/60 hover:border-primary/40 hover:bg-white'
                )}
              >
                <div className={cn('w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0', s.badgeColor)}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black text-slate-900 truncate">{s.label}</p>
                  <p className="text-[10px] font-semibold text-muted-foreground truncate">{s.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Custom Filters & Columns */}
      <Card className="p-5 sm:p-6 rounded-[2rem] border-2 border-primary/10 bg-white shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-primary">
          <SlidersHorizontal className="w-4 h-4 text-amber-500" /> Customize Filters, Sorting & Print Columns
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="text-[10px] font-black uppercase text-muted-foreground">Report Title</label>
            <Input
              value={reportTitle}
              onChange={(e) => setReportTitle(e.target.value)}
              className="h-10 rounded-xl font-bold text-xs mt-1"
            />
          </div>

          <div>
            <label className="text-[10px] font-black uppercase text-muted-foreground">Season Cut-Off</label>
            <Select value={refYear.toString()} onValueChange={(v) => setRefYear(parseInt(v, 10))}>
              <SelectTrigger className="h-10 rounded-xl font-bold text-xs mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="2027">2027-28 (31 Dec 2027)</SelectItem>
                <SelectItem value="2026">2026-27 (31 Dec 2026)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-[10px] font-black uppercase text-muted-foreground">Age Category</label>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="h-10 rounded-xl font-bold text-xs mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Categories</SelectItem>
                <SelectItem value="U14">Under 14 (U14)</SelectItem>
                <SelectItem value="U17">Under 17 (U17)</SelectItem>
                <SelectItem value="U19">Under 19 (U19)</SelectItem>
                <SelectItem value="Overage">Overage (&gt;19)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-[10px] font-black uppercase text-muted-foreground">Gender</label>
            <Select value={genderFilter} onValueChange={setGenderFilter}>
              <SelectTrigger className="h-10 rounded-xl font-bold text-xs mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">Boys & Girls (All)</SelectItem>
                <SelectItem value="Male">Boys Only</SelectItem>
                <SelectItem value="Female">Girls Only</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-[10px] font-black uppercase text-muted-foreground">Standard (Class)</label>
            <Select value={stdFilter} onValueChange={setStdFilter}>
              <SelectTrigger className="h-10 rounded-xl font-bold text-xs mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Standards</SelectItem>
                {Array.from({ length: 12 }, (_, i) => String(i + 1)).map((s) => (
                  <SelectItem key={s} value={s}>Std {s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-[10px] font-black uppercase text-muted-foreground">Sport</label>
            <Select value={sportFilter} onValueChange={setSportFilter}>
              <SelectTrigger className="h-10 rounded-xl font-bold text-xs mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SPORTS_LIST.map((sp) => (
                  <SelectItem key={sp} value={sp}>{sp}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-[10px] font-black uppercase text-muted-foreground">Sort By</label>
            <Select value={sortMode} onValueChange={(v) => setSortMode(v as SortMode)}>
              <SelectTrigger className="h-10 rounded-xl font-bold text-xs mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="category">Category (U14 → U17 → U19)</SelectItem>
                <SelectItem value="std">Standard & Roll No</SelectItem>
                <SelectItem value="age_asc">Age (Youngest First)</SelectItem>
                <SelectItem value="age_desc">Age (Oldest First)</SelectItem>
                <SelectItem value="height_desc">Height (Tallest First)</SelectItem>
                <SelectItem value="height_asc">Height (Shortest First)</SelectItem>
                <SelectItem value="score_desc">Best Score (High → Low)</SelectItem>
                <SelectItem value="score_asc">Low Score (Needs Improvement)</SelectItem>
                <SelectItem value="att_desc">Attendance % (High → Low)</SelectItem>
                <SelectItem value="att_asc">Attendance % (Low → High)</SelectItem>
                <SelectItem value="name">Name (A → Z)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-[10px] font-black uppercase text-muted-foreground">Attendance Mode</label>
            <Select value={attMode} onValueChange={(v) => {
              const m = v as AttendanceMode;
              setAttMode(m);
              if (m !== 'none') setColumns((c) => ({ ...c, attendance: true }));
            }}>
              <SelectTrigger className="h-10 rounded-xl font-bold text-xs mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No Attendance Column</SelectItem>
                <SelectItem value="day">1-Day Attendance</SelectItem>
                <SelectItem value="month">Full Month Attendance</SelectItem>
                <SelectItem value="year">Full Year Attendance</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {attMode !== 'none' && (
          <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-blue-50/70 border border-blue-200">
            {attMode === 'day' && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-blue-900">Select Date:</span>
                <Input
                  type="date"
                  value={attDate}
                  onChange={(e) => {
                    setAttDate(e.target.value);
                    setReportTitle(`One-Day Attendance Report (${e.target.value})`);
                  }}
                  className="h-9 w-44 rounded-lg bg-white text-xs font-bold"
                />
              </div>
            )}
            {attMode === 'month' && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-blue-900">Select Month:</span>
                <Input
                  type="month"
                  value={attMonth}
                  onChange={(e) => {
                    setAttMonth(e.target.value);
                    setReportTitle(`Full Month Attendance Report (${e.target.value})`);
                  }}
                  className="h-9 w-44 rounded-lg bg-white text-xs font-bold"
                />
              </div>
            )}
            {attMode === 'year' && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-blue-900">Select Academic Year:</span>
                <Select value={attYear} onValueChange={(v) => {
                  setAttYear(v);
                  setReportTitle(`Full Year Attendance Report (${v})`);
                }}>
                  <SelectTrigger className="h-9 w-36 rounded-lg bg-white text-xs font-bold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2027-28">2027-28</SelectItem>
                    <SelectItem value="2026-27">2026-27</SelectItem>
                    <SelectItem value="2025-26">2025-26</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        )}

        {/* Column Toggles */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <span className="text-[10px] font-black uppercase text-muted-foreground">Columns:</span>
          {([
            ['gr', 'G.R. No'],
            ['stdGender', 'Std & Gender'],
            ['dobAge', 'DOB & Age'],
            ['category', 'Category'],
            ['body', 'Height / Weight'],
            ['sport', 'Sport'],
            ['attendance', 'Attendance'],
            ['score', 'Fitness/Skill %'],
            ['injury', 'Injury / RTP'],
            ['contact', 'Mobile / Village'],
          ] as Array<[ColumnKey, string]>).map(([key, label]) => (
            <label key={key} className="flex items-center gap-1.5 text-xs font-bold cursor-pointer">
              <Checkbox checked={columns[key]} onCheckedChange={() => toggleColumn(key)} />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </Card>

      {/* Live Preview Table */}
      <Card className="rounded-[2rem] border-2 border-primary/10 bg-white shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b bg-slate-50 flex items-center justify-between">
          <div>
            <h4 className="text-sm sm:text-base font-black text-primary">{reportTitle}</h4>
            <p className="text-[11px] font-bold text-muted-foreground">
              Showing {filteredAndSorted.length} players &bull; Ready to print A4 or export Excel
            </p>
          </div>
          <Badge className="bg-primary text-white font-black">{filteredAndSorted.length} Records</Badge>
        </div>

        <div className="overflow-x-auto max-h-[520px]">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-100 sticky top-0 z-10 border-b text-[10px] font-black uppercase text-primary">
              <tr>
                <th className="p-3 text-center w-10">#</th>
                <th className="p-3">Player Name</th>
                {columns.gr && <th className="p-3 text-center">G.R.</th>}
                {columns.stdGender && <th className="p-3 text-center">Std / Gender</th>}
                {columns.dobAge && <th className="p-3 text-center">DOB / Age ({refYear})</th>}
                {columns.category && <th className="p-3 text-center">Category</th>}
                {columns.body && <th className="p-3 text-center">HT / WT</th>}
                {columns.sport && <th className="p-3 text-center">Sport</th>}
                {columns.attendance && <th className="p-3 text-center">Attendance</th>}
                {columns.score && <th className="p-3 text-center">Score</th>}
                {columns.injury && <th className="p-3 text-center">Injury / RTP</th>}
                {columns.contact && <th className="p-3 text-center">Contact</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAndSorted.length === 0 ? (
                <tr>
                  <td colSpan={12} className="p-10 text-center text-muted-foreground font-bold">
                    No players match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredAndSorted.map((p: any, idx: number) => (
                  <tr key={p.id} className="hover:bg-primary/5">
                    <td className="p-3 text-center font-bold text-muted-foreground">{idx + 1}</td>
                    <td className="p-3">
                      <div className="font-black text-slate-900">{p.marathiName}</div>
                      <div className="text-[10px] text-muted-foreground font-semibold">{p.name}</div>
                    </td>
                    {columns.gr && <td className="p-3 text-center font-mono font-bold">{p.generalRegisterNumber || p.serialNumber || '-'}</td>}
                    {columns.stdGender && (
                      <td className="p-3 text-center font-bold">
                        Std {p.std || '-'} &bull; {p.gender === 'Female' ? 'Girls' : 'Boys'}
                      </td>
                    )}
                    {columns.dobAge && (
                      <td className="p-3 text-center">
                        <div className="font-bold">{p.dob || '-'}</div>
                        <div className="text-[10px] text-muted-foreground">
                          {p.ageVal ? `${p.ageVal.ageYears}y ${p.ageVal.ageMonths}m` : '-'}
                        </div>
                      </td>
                    )}
                    {columns.category && (
                      <td className="p-3 text-center">
                        <Badge variant="outline" className="font-black text-[10px]">
                          {p.ageVal?.eligibilityType || 'Pending'}
                        </Badge>
                      </td>
                    )}
                    {columns.body && (
                      <td className="p-3 text-center font-bold">
                        {p.height || '-'} cm / {p.weight || '-'} kg
                      </td>
                    )}
                    {columns.sport && (
                      <td className="p-3 text-center">{(p.sports || []).slice(0, 2).join(', ') || '-'}</td>
                    )}
                    {columns.attendance && (
                      <td className="p-3 text-center font-black">{p.attLabel}</td>
                    )}
                    {columns.score && (
                      <td className="p-3 text-center font-black text-primary">
                        {p.bestScore > 0 ? `${p.bestScore}%` : '-'}
                      </td>
                    )}
                    {columns.injury && (
                      <td className="p-3 text-center">
                        <Badge className={cn('text-[10px] font-bold', p.hasMedicalFlag ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white')}>
                          {p.injuryLabel}
                        </Badge>
                      </td>
                    )}
                    {columns.contact && (
                      <td className="p-3 text-center text-[10px] font-bold">
                        {p.mobileNumber || p.parentMobile1 || '-'}
                        {p.village ? <div className="text-muted-foreground">{p.village}</div> : null}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
