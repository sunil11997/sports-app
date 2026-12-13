/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Camera,
  MapPin,
  CheckCircle2,
  RefreshCw,
  Trash2,
  Printer,
  Clock,
  ExternalLink,
  Video,
  X,
} from "lucide-react";
import { format } from "date-fns";
import { getOfficialSchoolName, getTeacherName } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export interface TeacherAttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  time: string;
  teacherName: string;
  status: string;
  note: string;
  photoUrl: string;
  lat: number | null;
  lng: number | null;
  accuracy?: number | null;
}

const STORAGE_KEY = "wgb_teacher_attendance_logs";

export function TeacherAttendance({
  store,
  language = "Marathi",
}: {
  store: any;
  language?: string;
}) {
  const { toast } = useToast();
  const isM = language === "Marathi";
  const schoolName = getOfficialSchoolName(store?.data?.schoolProfile, true);
  const teacherName = getTeacherName(store?.data?.schoolProfile);

  const [records, setRecords] = useState<TeacherAttendanceRecord[]>([]);
  const [statusType, setStatusType] = useState("सकाळ हजेरी (Check-In)");
  const [note, setNote] = useState("");
  const [filterMonth, setFilterMonth] = useState(() =>
    format(new Date(), "yyyy-MM")
  );

  // GPS State
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [isLocating, setIsLocating] = useState(false);

  // Camera State
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setRecords(parsed);
      }
    } catch {}
    fetchGpsLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [stream]);

  const fetchGpsLocation = () => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) return;
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(parseFloat(pos.coords.latitude.toFixed(6)));
        setLng(parseFloat(pos.coords.longitude.toFixed(6)));
        setAccuracy(Math.round(pos.coords.accuracy));
        setIsLocating(false);
      },
      () => {
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const startCamera = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        fileInputRef.current?.click();
        return;
      }
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 960 }, height: { ideal: 720 } },
        audio: false,
      });
      setStream(mediaStream);
      setIsCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          videoRef.current.play().catch(() => {});
        }
      }, 100);
    } catch {
      // Fallback to native camera file input if permission/browser blocks getUserMedia
      fileInputRef.current?.click();
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      setStream(null);
    }
    setIsCameraOpen(false);
  };

  const stampAndSaveImage = (sourceImage: HTMLImageElement | HTMLVideoElement, w: number, h: number) => {
    const canvas = document.createElement("canvas");
    const maxW = 900;
    const scale = w > maxW ? maxW / w : 1;
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(sourceImage, 0, 0, canvas.width, canvas.height);

    // GPS & Timestamp watermark banner at bottom
    const bannerH = Math.max(76, Math.round(canvas.height * 0.17));
    const startY = canvas.height - bannerH;
    ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
    ctx.fillRect(0, startY, canvas.width, bannerH);

    const now = new Date();
    const dateIso = format(now, "yyyy-MM-dd");
    const timeStr = format(now, "hh:mm:ss a");
    const gpsText =
      lat && lng
        ? `GPS: ${lat}° N, ${lng}° E${accuracy ? ` (±${accuracy}m)` : ""}`
        : "GPS: Location Pending / Unavailable";

    ctx.fillStyle = "#fbbf24";
    ctx.font = `bold ${Math.max(13, Math.round(canvas.width * 0.022))}px sans-serif`;
    ctx.fillText(`${teacherName} • ${statusType}`, 14, startY + bannerH * 0.34);

    ctx.fillStyle = "#ffffff";
    ctx.font = `bold ${Math.max(11, Math.round(canvas.width * 0.018))}px sans-serif`;
    ctx.fillText(`📅 ${format(now, "dd/MM/yyyy")}  🕒 ${timeStr}`, 14, startY + bannerH * 0.62);

    ctx.fillStyle = "#34d399";
    ctx.font = `bold ${Math.max(11, Math.round(canvas.width * 0.017))}px monospace`;
    ctx.fillText(`📍 ${gpsText}`, 14, startY + bannerH * 0.87);

    const stampedUrl = canvas.toDataURL("image/jpeg", 0.82);

    const newRecord: TeacherAttendanceRecord = {
      id: `tatt_${Date.now()}`,
      date: dateIso,
      time: timeStr,
      teacherName,
      status: statusType,
      note: note.trim(),
      photoUrl: stampedUrl,
      lat,
      lng,
      accuracy,
    };

    const updated = [newRecord, ...records];
    setRecords(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {}

    setNote("");
    stopCamera();
    toast({
      title: isM ? "शिक्षक हजेरी नोंदवली!" : "Teacher Attendance Marked!",
      description: `${format(now, "dd/MM/yyyy")} • ${timeStr}`,
      className: "bg-emerald-600 text-white font-bold",
    });
  };

  const captureFromLiveCamera = () => {
    const vid = videoRef.current;
    if (!vid) return;
    stampAndSaveImage(vid, vid.videoWidth || 640, vid.videoHeight || 480);
  };

  const handleFileCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        stampAndSaveImage(img, img.width, img.height);
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const deleteRecord = (id: string) => {
    const updated = records.filter((r) => r.id !== id);
    setRecords(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {}
  };

  const filteredRecords = useMemo(
    () =>
      records.filter((r) =>
        filterMonth ? r.date.startsWith(filterMonth) : true
      ),
    [records, filterMonth]
  );

  const handlePrint = () => {
    const rowsHtml = filteredRecords
      .map(
        (r, i) => `
      <tr>
        <td style="text-align:center;">${i + 1}</td>
        <td style="text-align:center;">${r.date.split("-").reverse().join("/")}<br/>${r.time}</td>
        <td><strong>${r.status}</strong>${r.note ? `<br/><small>${r.note}</small>` : ""}</td>
        <td style="font-family:monospace;font-size:9pt;">${
          r.lat && r.lng ? `${r.lat}, ${r.lng}` : "-"
        }</td>
        <td style="text-align:center;">
          <img src="${r.photoUrl}" style="width:90px;height:70px;object-fit:cover;border-radius:6px;border:1px solid #94a3b8;" />
        </td>
      </tr>`
      )
      .join("");

    const html = `<!DOCTYPE html>
<html lang="mr">
<head>
  <meta charset="utf-8" />
  <title>Teacher GPS Attendance - ${filterMonth}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    body { font-family: 'Noto Sans Devanagari', Arial, sans-serif; font-size: 10pt; color: #0f172a; }
    h2, h3 { text-align: center; margin: 4px 0; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th, td { border: 1px solid #0f172a; padding: 6px; vertical-align: middle; }
    th { background: #e2e8f0; }
    .sign-row { margin-top: 30px; display: flex; justify-content: space-between; font-weight: bold; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="no-print" style="text-align:right;margin-bottom:10px;">
    <button onclick="window.print()" style="padding:8px 16px;background:#1e3a8a;color:#fff;border:none;border-radius:6px;font-weight:bold;cursor:pointer;">🖨️ प्रिंट / PDF</button>
  </div>
  <h2>${schoolName}</h2>
  <h3>क्रीडा शिक्षक GPS फोटो हजेरी अहवाल — माहे: ${filterMonth}</h3>
  <p style="text-align:center;font-weight:bold;">शिक्षकाचे नाव: ${teacherName}</p>
  <table>
    <thead>
      <tr>
        <th>अ.नं</th>
        <th>दिनांक व वेळ</th>
        <th>हजेरी प्रकार / शेरा</th>
        <th>GPS लोकेशन</th>
        <th>सेल्फी फोटो</th>
      </tr>
    </thead>
    <tbody>${rowsHtml || '<tr><td colspan="5" style="text-align:center;">नोंदी उपलब्ध नाहीत</td></tr>'}</tbody>
  </table>
  <div class="sign-row">
    <span>क्रीडा शिक्षकाची स्वाक्षरी</span>
    <span>मुख्याध्यापकांची स्वाक्षरी व शिक्का</span>
  </div>
</body>
</html>`;

    const win = window.open("", "_blank");
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
    }
  };

  return (
    <div className="space-y-6 pb-24 animate-in fade-in duration-500">
      <Card className="border-2 border-emerald-200 rounded-[2rem] bg-white shadow-lg overflow-hidden">
        <CardHeader className="bg-emerald-50/70 border-b p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-xl sm:text-2xl font-black text-emerald-950 uppercase flex items-center gap-2">
                <Camera className="w-6 h-6 text-emerald-600" />
                {isM
                  ? "शिक्षक GPS फोटो हजेरी (Teacher Attendance)"
                  : "Teacher GPS Selfie Attendance"}
              </CardTitle>
              <p className="text-xs font-semibold text-muted-foreground mt-1">
                {teacherName} &bull; {schoolName}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge
                className={`font-bold text-xs px-3 py-1.5 ${
                  lat && lng
                    ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                    : "bg-amber-100 text-amber-800 border-amber-300"
                }`}
              >
                <MapPin className="w-3.5 h-3.5 mr-1" />
                {lat && lng
                  ? `GPS: ${lat}, ${lng}`
                  : isLocating
                  ? "GPS शोधत आहे..."
                  : "GPS उपलब्ध नाही"}
              </Badge>
              <Button
                type="button"
                size="icon"
                variant="outline"
                onClick={fetchGpsLocation}
                className="h-9 w-9 rounded-xl"
                title="Refresh GPS"
              >
                <RefreshCw className={`w-4 h-4 ${isLocating ? "animate-spin" : ""}`} />
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-600">
                हजेरी प्रकार (Session / Type)
              </label>
              <Select value={statusType} onValueChange={setStatusType}>
                <SelectTrigger className="h-11 font-bold text-xs rounded-xl border-2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="सकाळ हजेरी (Check-In)">
                    सकाळ हजेरी (Check-In)
                  </SelectItem>
                  <SelectItem value="दुपार / संध्याकाळ (Check-Out)">
                    दुपार / संध्याकाळ (Check-Out)
                  </SelectItem>
                  <SelectItem value="क्रीडा स्पर्धा / ड्युटी (On-Duty)">
                    क्रीडा स्पर्धा / ड्युटी (On-Duty)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-600">
                शेरा / कामकाज (Optional Note)
              </label>
              <Input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="उदा. शाळा मैदान हजेरी / तालुका स्पर्धा..."
                className="h-11 font-bold text-xs rounded-xl border-2"
              />
            </div>
          </div>

          {isCameraOpen ? (
            <div className="space-y-3 bg-slate-900 p-4 rounded-2xl text-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full max-w-md mx-auto rounded-xl border-2 border-emerald-400"
              />
              <div className="flex justify-center gap-3">
                <Button
                  type="button"
                  onClick={captureFromLiveCamera}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs h-11 px-6 rounded-xl"
                >
                  <CheckCircle2 className="w-4 h-4 mr-1.5" /> सेल्फी फोटो जतन करा (Capture & Save)
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={stopCamera}
                  className="font-black text-xs h-11 px-4 rounded-xl"
                >
                  <X className="w-4 h-4 mr-1" /> बंद करा
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                onClick={startCamera}
                className="h-12 px-6 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase rounded-xl shadow-lg"
              >
                <Video className="w-4 h-4 mr-2" />
                {isM
                  ? "सेल्फी कॅमेरा सुरू करा (Take GPS Selfie)"
                  : "Open Camera & Mark GPS Attendance"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                className="h-12 px-5 font-black text-xs uppercase rounded-xl border-2"
              >
                <Camera className="w-4 h-4 mr-2" />
                {isM ? "फोटो अपलोड / मोबाईल कॅमेरा" : "Upload / Mobile Camera"}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="user"
                onChange={handleFileCapture}
                className="hidden"
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Monthly Attendance History */}
      <Card className="border-2 rounded-[2rem] bg-white shadow-md overflow-hidden">
        <CardHeader className="bg-slate-50 border-b p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <CardTitle className="text-base font-black text-slate-800 uppercase flex items-center gap-2">
            <Clock className="w-5 h-5 text-indigo-600" />
            शिक्षक हजेरी नोंदी ({filteredRecords.length})
          </CardTitle>
          <div className="flex items-center gap-2">
            <Input
              type="month"
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
              className="h-9 w-40 font-bold text-xs rounded-xl bg-white"
            />
            <Button
              type="button"
              onClick={handlePrint}
              className="h-9 px-4 bg-indigo-700 hover:bg-indigo-800 text-white font-black text-xs rounded-xl"
            >
              <Printer className="w-3.5 h-3.5 mr-1.5" /> प्रिंट / PDF
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-5">
          {filteredRecords.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-8 font-semibold">
              या महिन्यात अद्याप शिक्षक GPS सेल्फी हजेरी नोंदवलेली नाही.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="border-2 rounded-2xl overflow-hidden bg-slate-50 shadow-sm flex flex-col"
                >
                  <img
                    src={rec.photoUrl}
                    alt={rec.status}
                    className="w-full h-48 object-cover"
                  />
                  <div className="p-3 space-y-1.5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <Badge className="bg-emerald-600 text-white text-[10px] font-bold">
                          {rec.status}
                        </Badge>
                        <span className="text-[11px] font-bold text-slate-600">
                          {rec.date.split("-").reverse().join("/")} • {rec.time}
                        </span>
                      </div>
                      {rec.note && (
                        <p className="text-xs font-semibold text-slate-700 mt-1.5">
                          {rec.note}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t mt-2">
                      {rec.lat && rec.lng ? (
                        <a
                          href={`https://maps.google.com/?q=${rec.lat},${rec.lng}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] font-bold text-indigo-700 hover:underline flex items-center gap-1"
                        >
                          <MapPin className="w-3 h-3" />
                          {rec.lat}, {rec.lng}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          No GPS
                        </span>
                      )}
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => deleteRecord(rec.id)}
                        className="h-7 w-7 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
