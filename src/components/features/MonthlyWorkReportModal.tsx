/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Calendar,
  Camera,
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  RotateCcw,
} from "lucide-react";
import { format } from "date-fns";
import * as XLSX from "xlsx";
import { getAllPhotosFromIDB, GeoPhoto } from "@/lib/photo-storage";
import { getOfficialSchoolName, getTeacherName } from "@/lib/utils";
import { TEACHER_SIGN_B64 } from "@/lib/teacherSignature";
import { useToast } from "@/hooks/use-toast";

const MARATHI_MONTHS = [
  "जानेवारी",
  "फेब्रुवारी",
  "मार्च",
  "एप्रिल",
  "मे",
  "जून",
  "जुलै",
  "ऑगस्ट",
  "सप्टेंबर",
  "ऑक्टोबर",
  "नोव्हेंबर",
  "डिसेंबर",
];

const MARATHI_DAYS = [
  "रविवार",
  "सोमवार",
  "मंगळवार",
  "बुधवार",
  "गुरुवार",
  "शुक्रवार",
  "शनिवार",
];

interface MonthlyRow {
  srNo: number;
  dayMarathi: string;
  dateDisplay: string;
  dateIso: string;
  isSunday: boolean;
  details: string;
}

interface MonthlyWorkReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  store: any;
  defaultMonth?: string; // YYYY-MM
}

function escapeHtml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function MonthlyWorkReportModal({
  isOpen,
  onClose,
  store,
  defaultMonth,
}: MonthlyWorkReportModalProps) {
  const { toast } = useToast();
  const [selectedMonth, setSelectedMonth] = useState(
    () => defaultMonth || format(new Date(), "yyyy-MM")
  );
  const [includePhotos, setIncludePhotos] = useState(true);
  const [includeTeacherSign, setIncludeTeacherSign] = useState(true);
  const [allIdbPhotos, setAllIdbPhotos] = useState<GeoPhoto[]>([]);
  const [editedDetails, setEditedDetails] = useState<Record<string, string>>({});

  useEffect(() => {
    if (defaultMonth) setSelectedMonth(defaultMonth);
  }, [defaultMonth]);

  useEffect(() => {
    if (!isOpen) return;
    getAllPhotosFromIDB()
      .then((photos) => setAllIdbPhotos(photos))
      .catch((err) => console.warn("Failed to load IDB photos for monthly report:", err));
  }, [isOpen]);

  const schoolProfile = store?.data?.schoolProfile;
  const schoolName = getOfficialSchoolName(schoolProfile, true);
  const teacherName = getTeacherName(schoolProfile);
  const teacherSignature = schoolProfile?.teacherSignature || TEACHER_SIGN_B64;

  const [yearStr, monthStr] = selectedMonth.split("-");
  const yearNum = parseInt(yearStr || String(new Date().getFullYear()), 10);
  const monthNum = parseInt(monthStr || String(new Date().getMonth() + 1), 10);
  const marathiMonthName = MARATHI_MONTHS[(monthNum - 1 + 12) % 12] || "";

  // Merge cloud + IDB photos for the selected month
  const monthPhotos = useMemo(() => {
    const map = new Map<string, GeoPhoto>();
    const cloudPhotosObj = store?.data?.reportPhotos || {};
    Object.entries(cloudPhotosObj).forEach(([dateKey, list]: [string, any]) => {
      if (dateKey.startsWith(selectedMonth) && Array.isArray(list)) {
        list.forEach((p: GeoPhoto) => map.set(p.id, p));
      }
    });
    allIdbPhotos.forEach((p) => {
      if (p.date && p.date.startsWith(selectedMonth) && !map.has(p.id)) {
        map.set(p.id, p);
      }
    });
    return Array.from(map.values()).sort((a, b) =>
      (a.date || "").localeCompare(b.date || "")
    );
  }, [store?.data?.reportPhotos, allIdbPhotos, selectedMonth]);

  // Build daily rows for every day of the selected month from store.data
  const generatedRows: MonthlyRow[] = useMemo(() => {
    if (!yearNum || !monthNum) return [];
    const daysInMonth = new Date(yearNum, monthNum, 0).getDate();
    const dailySummaries = store?.data?.dailySummaries || {};
    const schoolActivities: any[] = store?.data?.schoolActivities || [];
    const attendance = store?.data?.attendance || {};
    const incidents: any[] = store?.data?.incidents || [];

    const rows: MonthlyRow[] = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const dateObj = new Date(yearNum, monthNum - 1, day);
      const dayOfWeek = dateObj.getDay();
      const isSunday = dayOfWeek === 0;
      const mm = String(monthNum).padStart(2, "0");
      const dd = String(day).padStart(2, "0");
      const dateIso = `${yearNum}-${mm}-${dd}`;
      const dateDisplay = `${dd}/${mm}/${yearNum}`;

      const parts: string[] = [];

      // 1. Daily summary notes saved in Daily Report
      const summaryEntry = dailySummaries[dateIso]?.summary?.trim();
      if (summaryEntry) {
        parts.push(summaryEntry);
      }

      // 2. Activities logged on that date (Yoga, PT Mass, Sports Drills)
      const dayActivities = schoolActivities.filter((a) => a.date === dateIso);
      if (dayActivities.length > 0) {
        const actTexts = dayActivities.map((a) => {
          const boys = parseInt(a.boysCount || "0", 10) || 0;
          const girls = parseInt(a.girlsCount || "0", 10) || 0;
          const total = boys + girls;
          const label = a.summary || a.type || "क्रीडा सराव";
          return total > 0 ? `${label} (मुले ${boys}, मुली ${girls})` : label;
        });
        parts.push(actTexts.join(", "));
      }

      // 3. Attendance summary for that date
      let presentCount = 0;
      Object.entries(attendance).forEach(([k, status]) => {
        if (status === "P" && k.includes(dateIso)) {
          presentCount++;
        }
      });
      if (presentCount > 0 && !summaryEntry && dayActivities.length === 0) {
        parts.push(`दैनिक क्रीडा उपस्थिती नोंद (${presentCount} नोंदी)`);
      }

      // 4. Photos logged on that date
      const dayPhotos = monthPhotos.filter((p) => p.date === dateIso);
      if (dayPhotos.length > 0 && parts.length === 0) {
        const captions = dayPhotos
          .map((p) => p.caption || `${p.sport} ${p.drill || ""}`.trim())
          .filter(Boolean);
        if (captions.length > 0) {
          parts.push(captions.join(", "));
        }
      }

      // 5. Health incidents on that date
      const dayIncidents = incidents.filter((inc) => inc.date === dateIso);
      if (dayIncidents.length > 0) {
        parts.push(`आरोग्य तपासणी / प्रथमोपचार (${dayIncidents.length} विद्यार्थी)`);
      }

      let details = parts.join(" | ");
      if (!details && isSunday) {
        details = "सुट्टी";
      }

      rows.push({
        srNo: day,
        dayMarathi: MARATHI_DAYS[dayOfWeek],
        dateDisplay,
        dateIso,
        isSunday,
        details,
      });
    }
    return rows;
  }, [
    yearNum,
    monthNum,
    store?.data?.dailySummaries,
    store?.data?.schoolActivities,
    store?.data?.attendance,
    store?.data?.incidents,
    monthPhotos,
  ]);

  // Load saved monthly overrides from localStorage for selectedMonth
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = localStorage.getItem(`wgb_monthly_report_overrides_${selectedMonth}`);
      setEditedDetails(saved ? JSON.parse(saved) : {});
    } catch {
      setEditedDetails({});
    }
  }, [selectedMonth]);

  // Auto-save edited details to localStorage + store.saveDailySummary
  const handleDetailChange = (dateIso: string, val: string) => {
    setEditedDetails((prev) => {
      const next = { ...prev, [dateIso]: val };
      try {
        localStorage.setItem(`wgb_monthly_report_overrides_${selectedMonth}`, JSON.stringify(next));
      } catch {}
      return next;
    });
    if (store?.saveDailySummary) {
      store.saveDailySummary(dateIso, val, "Sunny");
    }
  };

  const effectiveRows = useMemo(
    () =>
      generatedRows.map((r) => ({
        ...r,
        details:
          editedDetails[r.dateIso] !== undefined
            ? editedDetails[r.dateIso]
            : r.details,
      })),
    [generatedRows, editedDetails]
  );

  const filledDaysCount = effectiveRows.filter(
    (r) => r.details.trim() !== "" && r.details.trim() !== "सुट्टी"
  ).length;

  const buildMonthlyHtml = (forWord: boolean) => {
    const tableRowsHtml = effectiveRows
      .map(
        (r) => `
      <tr class="${r.isSunday ? "sunday-row" : ""}">
        <td class="col-sr">${r.srNo}</td>
        <td class="col-day">${escapeHtml(r.dayMarathi)}</td>
        <td class="col-date">${r.dateDisplay}</td>
        <td class="col-details">${r.details ? escapeHtml(r.details) : "&nbsp;"}</td>
      </tr>`
      )
      .join("");

    let photosSectionHtml = "";
    if (includePhotos && monthPhotos.length > 0) {
      const photoCards = monthPhotos
        .map((p) => {
          const [py, pm, pd] = (p.date || "").split("-");
          const dispDate = pd && pm && py ? `${pd}/${pm}/${py}` : p.date || "";
          const caption = escapeHtml(p.caption || `${p.sport} ${p.drill || ""}`.trim());
          const gps =
            p.lat && p.lng
              ? `GPS: ${p.lat}°, ${p.lng}°`
              : p.locationName
              ? escapeHtml(p.locationName)
              : "";
          return `
            <td class="photo-cell">
              <div class="photo-box">
                <img src="${p.url}" alt="${caption}" class="photo-img" />
                <div class="photo-meta">
                  <div><strong>${dispDate}</strong> &bull; ${escapeHtml(p.sport || "")}</div>
                  <div>${caption}</div>
                  ${gps ? `<div class="photo-gps">${gps}</div>` : ""}
                </div>
              </div>
            </td>`;
        });

      const photoRows: string[] = [];
      for (let i = 0; i < photoCards.length; i += 2) {
        const second = photoCards[i + 1] || `<td class="photo-cell"></td>`;
        photoRows.push(`<tr>${photoCards[i]}${second}</tr>`);
      }

      photosSectionHtml = `
        <div class="page-break"></div>
        <div class="hdr-block">
          <div class="school-title">${escapeHtml(schoolName)}</div>
          <div class="sub-title">मासिक क्रीडा उपक्रम छायाचित्रे (Monthly Activity Photographs) — माहे: ${marathiMonthName} ${yearNum}</div>
          <div class="teacher-line">क्रीडा शिक्षकाचे नाव - ${escapeHtml(teacherName)}</div>
        </div>
        <table class="photo-grid-table">
          ${photoRows.join("")}
        </table>
      `;
    }

    const signatureBlock = `
      <table class="sign-table">
        <tr>
          <td class="sign-left">
            ${
              includeTeacherSign && teacherSignature
                ? `<img src="${teacherSignature}" alt="Signature" class="sign-img" /><br/>`
                : `<div class="sign-space"></div>`
            }
            <strong>क्रीडा शिक्षकाची स्वाक्षरी</strong><br/>
            <span>(${escapeHtml(teacherName)})</span>
          </td>
          <td class="sign-right">
            <div class="sign-space"></div>
            <strong>मुख्याध्यापकांची स्वाक्षरी व शिक्का</strong><br/>
            <span>${escapeHtml(schoolName)}</span>
          </td>
        </tr>
      </table>
    `;

    return `<!DOCTYPE html>
<html lang="mr" ${forWord ? "xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'" : ""}>
<head>
  <meta charset="utf-8" />
  <title>मासिक क्रीडा कामकाज अहवाल - ${marathiMonthName} ${yearNum}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    body { font-family: 'Noto Sans Devanagari', 'Nirmala UI', Arial, sans-serif; font-size: 10.5pt; color: #0f172a; margin: 0; padding: ${forWord ? "0" : "16px"}; }
    .no-print { margin-bottom: 14px; display: flex; gap: 10px; justify-content: flex-end; }
    .btn-print { background: #1e3a8a; color: #fff; border: none; padding: 8px 18px; border-radius: 8px; font-weight: bold; cursor: pointer; font-size: 13px; }
    .hdr-block { text-align: center; border: 1.5px solid #0f172a; border-bottom: none; padding: 8px 10px; background: #f8fafc; }
    .school-title { font-size: 13pt; font-weight: bold; color: #0f172a; }
    .sub-title { font-size: 11.5pt; font-weight: bold; margin-top: 4px; color: #1e3a8a; }
    .teacher-line { font-size: 10.5pt; font-weight: bold; margin-top: 4px; }
    table.report-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    table.report-table th, table.report-table td { border: 1px solid #0f172a; padding: 4px 6px; font-size: 9.5pt; vertical-align: middle; }
    table.report-table th { background: #e2e8f0; font-weight: bold; text-align: center; }
    .col-sr { width: 42px; text-align: center; font-weight: bold; }
    .col-day { width: 78px; text-align: center; }
    .col-date { width: 88px; text-align: center; }
    .col-details { text-align: left; word-wrap: break-word; }
    .sunday-row { background-color: #fef2f2; color: #991b1b; }
    .sign-table { width: 100%; border-collapse: collapse; margin-top: 22px; page-break-inside: avoid; }
    .sign-table td { width: 50%; vertical-align: bottom; padding: 10px 16px; font-size: 10pt; }
    .sign-left { text-align: left; }
    .sign-right { text-align: right; }
    .sign-img { height: 42px; max-width: 150px; object-fit: contain; }
    .sign-space { height: 44px; }
    .page-break { page-break-before: always; margin-top: 20px; }
    table.photo-grid-table { width: 100%; border-collapse: collapse; border: 1.5px solid #0f172a; }
    .photo-cell { width: 50%; padding: 8px; border: 1px solid #cbd5e1; vertical-align: top; }
    .photo-box { text-align: center; }
    .photo-img { width: 100%; max-height: 210px; object-fit: cover; border-radius: 6px; border: 1px solid #94a3b8; }
    .photo-meta { font-size: 8.5pt; margin-top: 5px; text-align: left; color: #1e293b; }
    .photo-gps { font-size: 7.5pt; color: #475569; margin-top: 2px; }
    @media print {
      .no-print { display: none !important; }
      body { padding: 0; }
    }
  </style>
</head>
<body>
  ${
    forWord
      ? ""
      : `<div class="no-print"><button class="btn-print" onclick="window.print()">🖨️ प्रिंट / PDF सेव्ह करा (Print / Save PDF)</button></div>`
  }
  <div class="hdr-block">
    <div class="school-title">${escapeHtml(schoolName)}</div>
    <div class="sub-title">क्रीडा शिक्षक दैनंदिन कामकाज अहवाल &nbsp;&nbsp;&nbsp; माहे - ${marathiMonthName} ${yearNum}</div>
    <div class="teacher-line">क्रीडा शिक्षकाचे नाव - ${escapeHtml(teacherName)}</div>
  </div>
  <table class="report-table">
    <thead>
      <tr>
        <th class="col-sr">अ.नं</th>
        <th class="col-day">वार</th>
        <th class="col-date">दिनांक</th>
        <th class="col-details">तपशील</th>
      </tr>
    </thead>
    <tbody>
      ${tableRowsHtml}
    </tbody>
  </table>
  ${signatureBlock}
  ${photosSectionHtml ? photosSectionHtml + signatureBlock : ""}
</body>
</html>`;
  };

  const handlePrintPdf = () => {
    const html = buildMonthlyHtml(false);
    const win = window.open("", "_blank");
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
    } else {
      toast({
        title: "पॉप-अप ब्लॉक झाले (Popup Blocked)",
        description: "कृपया ब्राउझरमध्ये Pop-ups allow करा.",
        variant: "destructive",
      });
    }
  };

  const handleDownloadWord = () => {
    const htmlDoc = buildMonthlyHtml(true);
    const blob = new Blob(["\ufeff", htmlDoc], {
      type: "application/msword;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `मासिक_क्रीडा_कामकाज_अहवाल_${marathiMonthName}_${yearNum}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast({
      title: "Word फाईल डाऊनलोड झाली!",
      description: `${marathiMonthName} ${yearNum} चा फोटोसह अहवाल डाऊनलोड झाला आहे.`,
      className: "bg-emerald-600 text-white font-bold",
    });
  };

  const handleDownloadExcel = () => {
    const aoa: any[][] = [
      [schoolName, "", "", ""],
      [`क्रीडा शिक्षक दैनंदिन कामकाज अहवाल      माहे - ${marathiMonthName} ${yearNum}`, "", "", ""],
      [`क्रीडा शिक्षकाचे नाव - ${teacherName}`, "", "", ""],
      ["अ.नं", "वार", "दिनांक", "तपशील"],
      ...effectiveRows.map((r) => [r.srNo, r.dayMarathi, r.dateDisplay, r.details]),
      [],
      [],
      ["क्रीडा शिक्षकाची स्वाक्षरी", "", "", "मुख्याध्यापकांची स्वाक्षरी व शिक्का"],
    ];

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const signRowIdx = 4 + effectiveRows.length + 2;
    ws["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 3 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 3 } },
      { s: { r: 2, c: 0 }, e: { r: 2, c: 3 } },
      { s: { r: signRowIdx, c: 0 }, e: { r: signRowIdx, c: 2 } },
    ];
    ws["!cols"] = [{ wch: 8 }, { wch: 14 }, { wch: 14 }, { wch: 80 }];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `${marathiMonthName} ${yearNum}`);
    XLSX.writeFile(wb, `मासिक_कामकाज_अहवाल_${marathiMonthName}_${yearNum}.xlsx`);
    toast({
      title: "Excel फाईल डाऊनलोड झाली!",
      description: `${marathiMonthName} ${yearNum} Excel तक्ता तयार झाला.`,
      className: "bg-emerald-600 text-white font-bold",
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[1050px] rounded-[2rem] p-0 overflow-hidden border-none shadow-2xl flex flex-col h-[90vh]">
        <DialogHeader className="bg-indigo-800 p-5 sm:p-6 text-white shrink-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <DialogTitle className="text-lg sm:text-xl font-black uppercase tracking-tight flex items-center gap-2">
                <Calendar className="w-5 h-5 text-amber-300" />
                मासिक क्रीडा कामकाज अहवाल (Monthly Work Report)
              </DialogTitle>
              <p className="text-xs text-indigo-100 mt-1 font-medium">
                {schoolName} &bull; {teacherName}
              </p>
            </div>
            <div className="flex items-center gap-2 bg-white/10 p-2 rounded-xl">
              <label className="text-[10px] font-black uppercase tracking-wider text-amber-200 px-1">
                महिना निवडा:
              </label>
              <Input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="h-9 w-44 bg-white text-slate-900 font-bold text-xs rounded-lg border-none"
              />
            </div>
          </div>
        </DialogHeader>

        {/* Controls & Summary Bar */}
        <div className="px-6 py-3 bg-slate-50 border-b flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-indigo-100 text-indigo-900 border border-indigo-200 font-bold">
              माहे: {marathiMonthName} {yearNum}
            </Badge>
            <Badge className="bg-emerald-100 text-emerald-900 border border-emerald-200 font-bold">
              कामकाज नोंदी: {filledDaysCount} दिवस
            </Badge>
            <Badge className="bg-amber-100 text-amber-900 border border-amber-200 font-bold flex items-center gap-1">
              <Camera className="w-3 h-3" /> फोटो: {monthPhotos.length}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-slate-700">
            <label className="flex items-center gap-2 cursor-pointer">
              <Switch checked={includePhotos} onCheckedChange={setIncludePhotos} />
              <span>फोटो जोडा (Include Pics)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <Switch
                checked={includeTeacherSign}
                onCheckedChange={setIncludeTeacherSign}
              />
              <span>शिक्षक स्वाक्षरी</span>
            </label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setEditedDetails({});
                try {
                  localStorage.removeItem(`wgb_monthly_report_overrides_${selectedMonth}`);
                } catch {}
              }}
              className="h-8 text-xs font-bold rounded-lg"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1" /> Auto-Sync Daily Logs
            </Button>
          </div>
        </div>

        {/* Editable Monthly Table + Photos Preview */}
        <ScrollArea className="flex-1 p-4 sm:p-6 bg-white">
          <div className="space-y-6">
            <div className="border-2 border-slate-200 rounded-2xl overflow-hidden">
              <table className="w-full text-xs border-collapse">
                <thead className="bg-slate-100 border-b-2 border-slate-200">
                  <tr>
                    <th className="p-2.5 text-center w-14 font-black text-slate-700 border-r">
                      अ.नं
                    </th>
                    <th className="p-2.5 text-center w-24 font-black text-slate-700 border-r">
                      वार
                    </th>
                    <th className="p-2.5 text-center w-28 font-black text-slate-700 border-r">
                      दिनांक
                    </th>
                    <th className="p-2.5 text-left font-black text-slate-700">
                      तपशील (येथे आवश्यक असल्यास बदल करू शकता)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {effectiveRows.map((row) => (
                    <tr
                      key={row.dateIso}
                      className={`border-b border-slate-100 ${
                        row.isSunday ? "bg-rose-50/60" : "hover:bg-slate-50/70"
                      }`}
                    >
                      <td className="p-2 text-center font-bold text-slate-700 border-r">
                        {row.srNo}
                      </td>
                      <td
                        className={`p-2 text-center font-bold border-r ${
                          row.isSunday ? "text-rose-700" : "text-slate-700"
                        }`}
                      >
                        {row.dayMarathi}
                      </td>
                      <td className="p-2 text-center font-mono font-semibold text-slate-600 border-r">
                        {row.dateDisplay}
                      </td>
                      <td className="p-1.5">
                        <Input
                          value={row.details}
                          onChange={(e) => handleDetailChange(row.dateIso, e.target.value)}
                          placeholder="या दिवसाचे कामकाज लिहा..."
                          className="h-8 text-xs font-medium border-slate-200 focus:border-indigo-500 bg-white"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Monthly Photos Preview */}
            {includePhotos && (
              <div className="space-y-3">
                <h4 className="text-xs font-black uppercase text-indigo-900 flex items-center gap-2">
                  <Camera className="w-4 h-4 text-amber-600" />
                  या महिन्यातील छायाचित्रे ({monthPhotos.length} Photos)
                </h4>
                {monthPhotos.length === 0 ? (
                  <p className="text-xs text-muted-foreground bg-slate-50 border rounded-xl p-4">
                    {marathiMonthName} {yearNum} मध्ये कोणतेही फोटो आढळले नाहीत. दैनिक अहवालात फोटो अपलोड केल्यास ते येथे आपोआप येतील.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {monthPhotos.map((p) => (
                      <div
                        key={p.id}
                        className="border rounded-xl overflow-hidden bg-slate-50 shadow-sm"
                      >
                        <img
                          src={p.url}
                          alt={p.caption}
                          className="w-full h-36 object-cover"
                        />
                        <div className="p-2 text-[11px]">
                          <p className="font-bold text-slate-800">
                            {p.date} &bull; {p.sport}
                          </p>
                          <p className="text-slate-600 truncate">{p.caption}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Action Footer */}
        <div className="p-4 border-t bg-slate-50 flex flex-wrap items-center justify-end gap-2.5 shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={handleDownloadExcel}
            className="h-11 rounded-xl font-black text-xs border-emerald-300 text-emerald-800 hover:bg-emerald-50"
          >
            <FileSpreadsheet className="w-4 h-4 mr-1.5 text-emerald-600" />
            Excel (.xlsx)
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleDownloadWord}
            className="h-11 rounded-xl font-black text-xs border-blue-300 text-blue-800 hover:bg-blue-50"
          >
            <FileText className="w-4 h-4 mr-1.5 text-blue-600" />
            Word (.doc) फोटोसह
          </Button>
          <Button
            type="button"
            onClick={handlePrintPdf}
            className="h-11 rounded-xl font-black text-xs bg-indigo-700 hover:bg-indigo-800 text-white px-5 shadow-md"
          >
            <Printer className="w-4 h-4 mr-1.5" />
            प्रिंट / PDF डाऊनलोड (Principal Sign)
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
