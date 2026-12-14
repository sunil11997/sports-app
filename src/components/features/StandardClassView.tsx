"use client";

import React, { useState, useMemo, useRef, useEffect, useDeferredValue } from 'react';
import Image from 'next/image';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { 
  Users, 
  Zap, 
  Printer, 
  Edit, 
  Hash, 
  Ruler, 
  Activity,
  Trash2,
  Calendar,
  Contact,
  HeartPulse,
  UserCheck,
  Baby,
  MapPin,
  Medal,
  ScanFace,
  Camera,
  Upload,
  CircleX,
  Type,
  Search,
  Weight,
  Eye,
  Download,
  FolderOpen,
  FileImage,
  FileText,
  UserPlus,
  Plus,
  Save,
  Cake,
  Trophy,
  User,
  Loader2,
  CheckCircle2,
  Archive,
  RotateCcw,
  FileSpreadsheet,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { cn, getAgeValidation, getLocalizedAgeCategory, calculateBMI, transliterateEnglishToMarathi, getOfficialSchoolName, getPrintSignatureBlockHtml, isBirthdayToday } from '@/lib/utils';
import type { Player } from '@/lib/types';
import { PlayerIdentityModal } from '@/components/features/PlayerIdentityModal';
import { StudentPdfAutoSuggest } from '@/components/features/StudentPdfAutoSuggest';
import { StudentExcelModal } from '@/components/features/StudentExcelModal';
import {
  type StudentAuditFilter,
  matchesAuditFilter,
  getAuditCounts,
  findDuplicateStudentIds,
  isPlayerArchived,
} from '@/lib/student-audit-utils';
import { correctMarathiFullName, formatFullNameWithoutMother } from '@/lib/marathiNameHelper';
import type { SchoolStudent } from '@/data/waghambaStudents';
import { generateId } from '@/lib/id-generator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { format } from 'date-fns';

const BLOOD_GROUPS = ['None', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
const SPORTS_LIST = [
  'Kabaddi',
  'Volleyball',
  'Kho Kho',
  'Handball',
  'Running',
  'Shot Put',
  'Javelin Throw',
  'Disc Throw',
  'Long Jump',
  'High Jump',
  'Athletics',
  'Yoga',
  'PT Mass'
];

const SPORT_MARATHI_LABELS: Record<string, string> = {
  'Kabaddi': 'कबड्डी',
  'Volleyball': 'व्हॉलीबॉल',
  'Kho Kho': 'खो खो',
  'Handball': 'हॅन्डबॉल',
  'Running': 'धावणे',
  'Shot Put': 'गोळाफेक',
  'Javelin Throw': 'भालाफेक',
  'Disc Throw': 'थाळीफेक',
  'Long Jump': 'लांब उडी',
  'High Jump': 'उंच उडी',
  'Athletics': 'मैदानी स्पर्धा (ऍथलेटिक्स)',
  'Yoga': 'योगासने',
  'PT Mass': 'पी.टी. कवायत'
};

export function StandardClassView({ store, std, language = 'English' }: { store: any, std: string, language?: string }) {
  const { toast } = useToast();
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [isUpdatingPlayer, setIsUpdatingPlayer] = useState(false);
  const [selectedIdentityPlayer, setSelectedIdentityPlayer] = useState<Player | null>(null);
  const [isMarathiView, setIsMarathiView] = useState(language === 'Marathi');
  const [searchTerm, setSearchTerm] = useState("");
  const deferredSearchTerm = useDeferredValue(searchTerm);
  const [auditFilter, setAuditFilter] = useState<StudentAuditFilter>('all');
  const [isExcelOpen, setIsExcelOpen] = useState(false);

  // Direct Add & Quick Entry Modal States
  const [isDirectAddOpen, setIsDirectAddOpen] = useState(false);
  const [isBatchWeightOpen, setIsBatchWeightOpen] = useState(false);
  const [quickWeightPlayer, setQuickWeightPlayer] = useState<Player | null>(null);

  const [newStudentData, setNewStudentData] = useState({
    name: '',
    nameMarathi: '',
    motherName: '',
    fatherName: '',
    saralId: '',
    gender: 'Male' as 'Male' | 'Female',
    dob: '',
    weight: '',
    height: '',
    sittingHeight: '',
    serialNumber: '',
    generalRegisterNumber: '',
    category: 'student' as 'student' | 'athlete',
    sports: [] as string[],
    bloodGroup: 'None'
  });

  const [batchWeightMap, setBatchWeightMap] = useState<Record<string, { name: string; nameMarathi: string; std: string; gender: 'Male' | 'Female'; serialNumber: string; generalRegisterNumber: string; weight: string; height: string; dob: string; isNew?: boolean }>>({});

  const editingAgeValidation = useMemo(() => getAgeValidation(editingPlayer?.dob), [editingPlayer?.dob]);
  const newStudentAgeValidation = useMemo(() => getAgeValidation(newStudentData.dob), [newStudentData.dob]);

  const [activeCam, setActiveCam] = useState<'profile' | 'aadhar' | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const [stream, setStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const aadharUploadRef = useRef<HTMLInputElement>(null);
  const profileUploadRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setIsMarathiView(language === 'Marathi');
  }, [language]);

  const stdPlayers = useMemo(() => {
    return (store.data.players || []).filter((p: any) => p.std === std);
  }, [store.data.players, std]);

  const auditCounts = useMemo(() => getAuditCounts(stdPlayers), [stdPlayers]);

  const students = useMemo(() => {
    return [...stdPlayers]
      .filter((p: any) => matchesAuditFilter(p, auditFilter))
      .filter((p: any) => {
        const query = deferredSearchTerm.toLowerCase();
        return (p.name || "").toLowerCase().includes(query) || 
               (p.nameMarathi || "").includes(deferredSearchTerm) ||
               (p.generalRegisterNumber || "").includes(deferredSearchTerm) ||
               (p.saralId || "").toLowerCase().includes(query) ||
               (p.apaarId || "").toLowerCase().includes(query);
      })
      .sort((a: any, b: any) => {
        if (a.gender !== b.gender) return a.gender === 'Male' ? -1 : 1;
        return (parseInt(a.serialNumber) || 0) - (parseInt(b.serialNumber) || 0);
      });
  }, [stdPlayers, auditFilter, deferredSearchTerm]);

  const getBmiStatus = (bmi: number) => {
    if (bmi < 18.5) return { en: "Underweight", mr: "कमी वजन" };
    if (bmi < 25) return { en: "Normal", mr: "योग्य वजन" };
    if (bmi < 30) return { en: "Overweight", mr: "जास्त वजन" };
    return { en: "Obese", mr: "अति वजन" };
  };

  const startCamera = async (type: 'profile' | 'aadhar', mode: 'user' | 'environment' = 'environment') => {
    if (stream) stream.getTracks().forEach(track => track.stop());
    try {
      const constraints = { video: { facingMode: mode }, audio: false };
      const newStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(newStream);
      setActiveCam(type);
      setFacingMode(mode);
    } catch (error: any) {
      if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        try {
          const fallbackStream = await navigator.mediaDevices.getUserMedia({ video: true });
          setStream(fallbackStream);
          setActiveCam(type);
          setFacingMode('user');
        } catch (inner) {
          toast({ variant: 'destructive', title: 'Device Not Found' });
        }
      } else {
        toast({ variant: 'destructive', title: 'Camera Access Denied' });
      }
    }
  };

  const stopCamera = () => {
    if (stream) stream.getTracks().forEach(track => track.stop());
    setStream(null);
    setActiveCam(null);
  };

  const takePhoto = () => {
    if (videoRef.current && canvasRef.current && activeCam && editingPlayer) {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        if (facingMode === 'user') {
          ctx.translate(canvas.width, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(video, 0, 0);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        if (activeCam === 'profile') setEditingPlayer({ ...editingPlayer, photoUrl: dataUrl });
        else setEditingPlayer({ ...editingPlayer, aadharPhotoUrl: dataUrl });
        stopCamera();
      }
    }
  };

  const handleUpdatePlayer = async () => {
    if (!editingPlayer) return;

    const finalName = (editingPlayer.name || '').trim();
    const finalNameMarathi = (editingPlayer.nameMarathi || '').trim() || transliterateEnglishToMarathi(finalName);

    if (!finalName && !finalNameMarathi) {
      toast({
        title: isMarathiView ? "नाव आवश्यक आहे" : "Name Required",
        description: isMarathiView ? "कृपया विद्यार्थ्यांचे नाव प्रविष्ट करा." : "Please enter the student's name.",
        variant: "destructive"
      });
      return;
    }

    try {
      setIsUpdatingPlayer(true);
      const ageValidation = getAgeValidation(editingPlayer.dob);
      const computedBmi = calculateBMI(editingPlayer.height, editingPlayer.weight, editingPlayer.bmi);
      const resolvedId = editingPlayer.id || generateId(`std${editingPlayer.std || std}`);

      const updatedPlayer: Player = {
        ...editingPlayer,
        id: resolvedId,
        std: editingPlayer.std || std,
        name: finalName || finalNameMarathi,
        nameMarathi: finalNameMarathi || finalName,
        motherName: editingPlayer.motherName?.trim() || '',
        fatherName: editingPlayer.fatherName?.trim() || '',
        saralId: editingPlayer.saralId?.trim() || '',
        bmi: computedBmi,
        age: ageValidation ? ageValidation.ageYears : (editingPlayer.age || 0),
        ageCategory: ageValidation ? ageValidation.category : "None",
        ageDetailed: ageValidation ? ageValidation.ageString : "",
      };

      const duplicates = findDuplicateStudentIds(store?.data?.players || [], updatedPlayer, updatedPlayer.id);
      if (duplicates.length > 0) {
        const first = duplicates[0];
        toast({
          title: isMarathiView ? `दुहेरी ${first.field} आढळला` : `Duplicate ${first.field} Detected`,
          description: `${first.value} is already assigned to ${first.existingName} (Std ${first.existingStd}).`,
          variant: "destructive"
        });
        setIsUpdatingPlayer(false);
        return;
      }

      if (store?.updatePlayer) {
        await store.updatePlayer(updatedPlayer);
      }

      setEditingPlayer(null);
      stopCamera();
      toast({
        title: isMarathiView ? "माहिती यशस्वीरित्या जतन झाली!" : "Information Saved Successfully!",
        description: isMarathiView
          ? `${updatedPlayer.nameMarathi || updatedPlayer.name} ची संस्थात्मक माहिती यशस्वीरित्या अद्ययावत केली.`
          : `${updatedPlayer.name}'s institutional profile has been successfully saved.`,
        className: "bg-emerald-600 text-white font-bold"
      });
    } catch (err: any) {
      console.error("Error saving institutional profile in StandardClassView:", err);
      toast({
        title: isMarathiView ? "जतन करताना त्रुटी आली" : "Save Error",
        description: isMarathiView ? "माहिती जतन करताना त्रुटी आली. कृपया पुन्हा प्रयत्न करा." : "Failed to save profile. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsUpdatingPlayer(false);
    }
  };

  const handleArchivePlayer = (player: Player) => {
    const archived = isPlayerArchived(player);
    if (archived) {
      store.updatePlayer({ ...player, status: 'active', tcDate: '', tcReason: '' });
      toast({ title: isMarathiView ? "विद्यार्थी पुन्हा सक्रिय केला" : "Student Restored", className: "bg-emerald-600 text-white font-bold" });
      return;
    }
    const msg = isMarathiView
      ? `${player.nameMarathi || player.name} ला "शाळा सोडली / TC" म्हणून संग्रहित करायचे का?`
      : `Archive ${player.name} as Left School / TC Issued? (Preserves G.R. history)`;
    if (confirm(msg)) {
      store.updatePlayer({ ...player, status: 'tc_issued', tcDate: new Date().toISOString().slice(0, 10) });
      toast({ title: isMarathiView ? "TC / शाळा सोडली नोंद झाली" : "Student Archived (TC Issued)" });
    }
  };

  const handleDeletePlayer = (playerId: string) => {
    if (confirm("Are you sure you want to PERMANENTLY DELETE this student from the institutional registry?")) {
      store.deletePlayer(playerId);
      toast({ title: "Registry Purged", variant: "destructive" });
    }
  };

  const handleDirectAddStudent = async () => {
    if (!newStudentData.name && !newStudentData.nameMarathi) {
      toast({ title: isMarathiView ? "नाव टाका" : "Name Required", description: "कृपया विद्यार्थ्यांचे नाव टाका.", variant: "destructive" });
      return;
    }
    const duplicates = findDuplicateStudentIds(store?.data?.players || [], newStudentData);
    if (duplicates.length > 0) {
      const first = duplicates[0];
      toast({
        title: isMarathiView ? `दुहेरी ${first.field} आढळला` : `Duplicate ${first.field} Detected`,
        description: `${first.value} is already assigned to ${first.existingName} (Std ${first.existingStd}).`,
        variant: "destructive"
      });
      return;
    }
    const ageVal = getAgeValidation(newStudentData.dob);
    const calculatedAge = ageVal ? ageVal.ageYears : 0;
    const ageCategory = ageVal ? ageVal.category : "None";
    const ageDetailed = ageVal ? ageVal.ageString : "";

    const finalName = (newStudentData.name || '').trim() || (newStudentData.nameMarathi || '').trim();
    const finalNameMarathi = (newStudentData.nameMarathi || '').trim() || transliterateEnglishToMarathi(finalName);
    const bmi = calculateBMI(newStudentData.height, newStudentData.weight);

    const id = generateId(`std${std}`);
    await store.addPlayer({
      ...newStudentData,
      id,
      std,
      age: calculatedAge,
      ageCategory,
      ageDetailed,
      bmi,
      name: finalName,
      nameMarathi: finalNameMarathi,
      motherName: newStudentData.motherName?.trim() || '',
      fatherName: newStudentData.fatherName?.trim() || '',
      saralId: newStudentData.saralId?.trim() || '',
    });

    toast({
      title: isMarathiView ? "विद्यार्थी नोंदवला!" : "Student Added!",
      description: `${finalNameMarathi || finalName} registered to Standard ${std}.`,
      className: "bg-emerald-600 text-white font-bold"
    });
    setIsDirectAddOpen(false);
    setNewStudentData({
      name: '', nameMarathi: '', motherName: '', fatherName: '', saralId: '', gender: 'Male', dob: '', weight: '', height: '', sittingHeight: '', serialNumber: '', generalRegisterNumber: '', category: 'student', sports: [], bloodGroup: 'None'
    });
  };

  const handleSelectStudentForAdd = (st: SchoolStudent) => {
    setNewStudentData(prev => ({
      ...prev,
      name: st.name,
      nameMarathi: correctMarathiFullName(st.nameMarathi),
      motherName: st.motherName || '',
      fatherName: st.fatherName || '',
      saralId: st.saralId || '',
      gender: st.gender,
      dob: st.dob,
      serialNumber: st.rollNo,
      generalRegisterNumber: prev.generalRegisterNumber
    }));

    toast({
      title: isMarathiView ? "विद्यार्थी माहिती आपोआप भरली! ✨" : "Student Auto-filled from PDF!",
      description: `${correctMarathiFullName(st.nameMarathi)} (${st.name}) - इयत्ता ${st.std} वी, रोल नं. ${st.rollNo}`,
      className: "bg-emerald-600 text-white font-black"
    });
  };

  const handleSelectStudentForEdit = (st: SchoolStudent) => {
    setEditingPlayer(prev => prev ? ({
      ...prev,
      name: st.name,
      nameMarathi: correctMarathiFullName(st.nameMarathi),
      motherName: st.motherName || prev.motherName || '',
      fatherName: st.fatherName || prev.fatherName || '',
      saralId: st.saralId || prev.saralId || '',
      gender: st.gender,
      dob: st.dob,
      serialNumber: st.rollNo,
      generalRegisterNumber: prev.generalRegisterNumber,
      address: st.address || prev.address,
      mobileNumber: st.mobileNumber || prev.mobileNumber,
      std: st.std || prev.std
    }) : null);

    toast({
      title: isMarathiView ? "विद्यार्थी माहिती आपोआप भरली! ✨" : "Student Auto-filled from PDF!",
      description: `${correctMarathiFullName(st.nameMarathi)} (${st.name}) - इयत्ता ${st.std} वी, रोल नं. ${st.rollNo}`,
      className: "bg-emerald-600 text-white font-black"
    });
  };

  const handleBatchWeightSave = () => {
    let count = 0;
    Object.entries(batchWeightMap).forEach(([playerId, data]) => {
      const player = students.find((p: any) => p.id === playerId);
      const nameStr = (data.name || '').trim();
      const nameMarathiStr = (data.nameMarathi || '').trim();

      if (data.isNew) {
        if (!nameStr && !nameMarathiStr) return;
        const genderVal: 'Male' | 'Female' = data.gender === 'Female' ? 'Female' : 'Male';
        const hStr = data.height || '';
        const wStr = data.weight || '';
        const rollStr = data.serialNumber || '';
        const grStr = data.generalRegisterNumber || '';
        const dobStr = data.dob || '';
        const targetStd = data.std || std;

        let bmi = "---";
        if (hStr && wStr) {
          const h = parseFloat(hStr) / 100;
          const w = parseFloat(wStr);
          if (h > 0) bmi = (w / (h * h)).toFixed(1);
        }

        const ageValidation = getAgeValidation(dobStr);
        const calculatedAge = ageValidation ? ageValidation.ageYears : 0;
        const ageCategory = ageValidation ? ageValidation.category : "None";
        const ageDetailed = ageValidation ? ageValidation.ageString : "";
        const finalEn = nameStr || nameMarathiStr;
        const finalMr = nameMarathiStr || transliterateEnglishToMarathi(finalEn) || finalEn;

        store.addPlayer({
          id: `std${targetStd}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: finalEn,
          nameMarathi: finalMr,
          std: targetStd,
          gender: genderVal,
          serialNumber: rollStr,
          generalRegisterNumber: grStr,
          weight: wStr,
          height: hStr,
          dob: dobStr,
          age: calculatedAge,
          ageCategory,
          ageDetailed,
          bmi,
          category: 'student',
          sports: [],
          history: 'No',
          status: 'active',
        });
        count++;
        return;
      }

      if (player && (data.name !== undefined || data.nameMarathi !== undefined || data.std !== undefined || data.gender !== undefined || data.weight !== undefined || data.height !== undefined || data.serialNumber !== undefined || data.generalRegisterNumber !== undefined || data.dob !== undefined)) {
        const cleanNameStr = data.name !== undefined ? data.name.trim() : (player.name || '');
        const cleanMarathiStr = data.nameMarathi !== undefined ? data.nameMarathi.trim() : (player.nameMarathi || '');
        const targetStd = data.std || player.std || std;
        const genderVal: 'Male' | 'Female' = data.gender === 'Female' ? 'Female' : (data.gender === 'Male' ? 'Male' : (player.gender === 'Female' ? 'Female' : 'Male'));
        const hStr = data.height !== undefined ? data.height : (player.height || '');
        const wStr = data.weight !== undefined ? data.weight : (player.weight || '');
        const rollStr = data.serialNumber !== undefined ? data.serialNumber : (player.serialNumber || '');
        const grStr = data.generalRegisterNumber !== undefined ? data.generalRegisterNumber : (player.generalRegisterNumber || '');
        const dobStr = data.dob !== undefined ? data.dob : (player.dob || '');
        
        let bmi = "---";
        if (hStr && wStr) {
          const h = parseFloat(hStr) / 100;
          const w = parseFloat(wStr);
          if (h > 0) bmi = (w / (h * h)).toFixed(1);
        }

        const ageValidation = getAgeValidation(dobStr);
        const calculatedAge = ageValidation ? ageValidation.ageYears : player.age;
        const ageCategory = ageValidation ? ageValidation.category : (player.ageCategory || "None");
        const ageDetailed = ageValidation ? ageValidation.ageString : (player.ageDetailed || "");

        store.updatePlayer({
          ...player,
          name: cleanNameStr || cleanMarathiStr || player.name,
          nameMarathi: cleanMarathiStr || cleanNameStr || player.nameMarathi,
          std: targetStd,
          gender: genderVal,
          serialNumber: rollStr,
          generalRegisterNumber: grStr,
          weight: wStr,
          height: hStr,
          dob: dobStr,
          age: calculatedAge,
          ageCategory,
          ageDetailed,
          bmi
        });
        count++;
      }
    });
    toast({
      title: isMarathiView ? "माहिती अद्ययावत केली!" : "Batch Update Saved!",
      description: isMarathiView 
        ? `${count} विद्यार्थ्यांचे नाव, G.R. No., हजेरी क्र., जन्मतारीख, वजन व उंची अद्ययावत केले.`
        : `Updated Names, G.R. No, Roll No, DOB, weight & height records for ${count} students.`,
      className: "bg-emerald-600 text-white font-bold"
    });
    setIsBatchWeightOpen(false);
  };

  const handleQuickWeightSave = () => {
    if (quickWeightPlayer) {
      let bmi = "---";
      if (quickWeightPlayer.height && quickWeightPlayer.weight) {
        const h = parseFloat(quickWeightPlayer.height) / 100;
        const w = parseFloat(quickWeightPlayer.weight);
        if (h > 0) bmi = (w / (h * h)).toFixed(1);
      }
      store.updatePlayer({
        ...quickWeightPlayer,
        bmi
      });
      toast({
        title: isMarathiView ? "वजन व माहिती अद्ययावत झाली!" : "Measurements Saved!",
        description: `${quickWeightPlayer.name} updated successfully.`,
        className: "bg-emerald-600 text-white font-bold"
      });
      setQuickWeightPlayer(null);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'profile' | 'aadhar') => {
    const file = e.target.files?.[0];
    if (file && editingPlayer) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result as string;
        if (type === 'profile') setEditingPlayer({ ...editingPlayer, photoUrl: dataUrl });
        else setEditingPlayer({ ...editingPlayer, aadharPhotoUrl: dataUrl });
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePrint = () => {
    const printStudents = [...students].sort((a: any, b: any) => {
      if (a.gender !== b.gender) return a.gender === 'Male' ? -1 : 1;
      return (parseInt(a.serialNumber, 10) || 0) - (parseInt(b.serialNumber, 10) || 0);
    });
    const isM = isMarathiView;
    const schoolProfile = store?.data?.schoolProfile || store?.schoolProfile;
    const schoolName = getOfficialSchoolName(schoolProfile, isM);
    const reportTitle = isM 
      ? `विद्यार्थी आरोग्य आणि शारीरिक नोंदणी - इयत्ता ${std} वी` 
      : `Student Health & Physical Registry - Standard ${std}`;
    const signatureBlockHtml = getPrintSignatureBlockHtml(schoolProfile, isM);

    const printContent = `
      <html>
        <head>
          <title>Institutional Registry - Std ${std}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&display=swap');
            @media print { 
              @page { size: A4 landscape; margin: 1cm; } 
              .no-print { display: none !important; }
              body { padding-top: 0 !important; }
            }
            body { font-family: 'Inter', sans-serif; padding: 20px; color: #111; line-height: 1.2; font-size: 10px; }
            .header { text-align: center; border-bottom: 4px double #1e3a8a; padding-bottom: 10px; margin-bottom: 20px; }
            .school-name { font-size: 20px; font-weight: 900; color: #1e3a8a; text-transform: uppercase; }
            .report-type { font-weight: 800; text-align: center; text-transform: uppercase; margin-top: 5px; text-decoration: underline; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; }
            th, td { border: 1px solid #000; padding: 6px; text-align: center; }
            th { background-color: #f2f2f2; font-weight: 900; text-transform: uppercase; font-size: 8px; }
            .name-cell { text-align: left; font-weight: 900; min-width: 150px; text-transform: uppercase; }
            .status-normal { color: #059669; }
            .status-warning { color: #d97706; font-weight: 900; }
            .status-danger { color: #dc2626; font-weight: 900; }
            
            .print-controls { position: fixed; top: 0; left: 0; right: 0; background: #1e3a8a; padding: 12px 20px; display: flex; justify-content: space-between; align-items: center; z-index: 1000; box-shadow: 0 4px 10px rgba(0,0,0,0.2); }
            .btn { cursor: pointer; padding: 10px 20px; border-radius: 8px; font-weight: 900; text-transform: uppercase; font-size: 12px; border: none; }
            .btn-back { background: rgba(255,255,255,0.1); color: white; border: 1px solid rgba(255,255,255,0.2); }
            .btn-print { background: #f59e0b; color: white; }
          </style>
        </head>
        <body style="padding-top: 80px;">
          <div class="no-print print-controls">
            <button onclick="window.close()" class="btn btn-back">&larr; GO BACK</button>
            <button onclick="window.print()" class="btn btn-print">CONFIRM PRINT</button>
          </div>
          <div class="header">
            <div class="school-name">${schoolName}</div>
            <div class="report-type">${reportTitle}</div>
            <div style="font-size: 10px; font-weight: 700; margin-top: 5px;">Date: ${format(new Date(), 'dd MMMM yyyy')} | Registry v5.0 Stable</div>
          </div>
          <table>
            <thead>
              <tr>
                <th>SR</th>
                <th>STUDENT NAME</th>
                <th>GEN</th>
                <th>AGE</th>
                <th>HT (cm)</th>
                <th>SIT HT</th>
                <th>WT (kg)</th>
                <th>BMI</th>
                <th>WEIGHT STATUS / वजन स्थिती</th>
                <th>GR NO.</th>
                <th>BLOOD</th>
              </tr>
            </thead>
            <tbody>
              ${printStudents.map((p: any, i: number) => {
                const bmiVal = calculateBMI(p.height, p.weight, p.bmi);
                const bmiNum = parseFloat(bmiVal) || 0;
                const status = getBmiStatus(bmiNum);
                const statusClass = bmiNum >= 25 ? 'status-danger' : (bmiNum < 18.5 ? 'status-warning' : 'status-normal');
                const displayName = isM ? (p.nameMarathi || p.name) : p.name;
                return `
                  <tr>
                    <td>${p.serialNumber || i+1}</td>
                    <td class="name-cell">${displayName}</td>
                    <td>${p.gender[0]}</td>
                    <td>${p.age}</td>
                    <td>${p.height || '-'}</td>
                    <td>${p.sittingHeight || '-'}</td>
                    <td>${p.weight || '-'}</td>
                    <td><strong>${bmiVal}</strong></td>
                    <td class="${statusClass}"><strong>${status.en} / ${status.mr}</strong></td>
                    <td>${p.generalRegisterNumber || '-'}</td>
                    <td>${p.bloodGroup || '-'}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
          ${signatureBlockHtml}
        </body>
      </html>
    `;
    const win = window.open('', '_blank');
    win?.document.write(printContent);
    win?.document.close();
  };

  React.useEffect(() => {
    if (videoRef.current && stream && activeCam) { videoRef.current.srcObject = stream; }
  }, [stream, activeCam]);

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border-2 border-primary/10 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <div className="flex bg-muted/40 p-1 rounded-xl border">
            <Button variant={!isMarathiView ? "default" : "ghost"} onClick={() => setIsMarathiView(false)} className="h-9 px-4 text-[10px] font-black uppercase rounded-lg">English</Button>
            <Button variant={isMarathiView ? "default" : "ghost"} onClick={() => setIsMarathiView(true)} className="h-9 px-4 text-[10px] font-black uppercase rounded-lg">मराठी</Button>
          </div>
          <div>
            <h2 className="text-3xl font-black text-primary uppercase tracking-tight">{isMarathiView ? `इयत्ता ${std} वी - रजिस्टर` : `Standard ${std} Registry`}</h2>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-1">
              {students.length} {isMarathiView ? 'विद्यार्थी' : 'Enrolled Students'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
           <div className="relative flex-1 md:w-56">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                placeholder={isMarathiView ? "नाव किंवा GR ने शोधा..." : "Find by Name/GR..."} 
                className="pl-9 h-11 rounded-full bg-muted/30 border-none shadow-inner text-xs"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
           </div>
           <Button onClick={() => setIsDirectAddOpen(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl h-11 px-4 font-black uppercase text-[11px] shadow-lg active-scale flex items-center gap-1.5">
             <UserPlus className="w-4 h-4" /> {isMarathiView ? 'थेट नाव नोंदवा' : 'Direct Add Student'}
           </Button>
           <Button onClick={() => {
             const initialMap: Record<string, { name: string; nameMarathi: string; std: string; gender: 'Male' | 'Female'; serialNumber: string; generalRegisterNumber: string; weight: string; height: string; dob: string; isNew?: boolean }> = {};
             students.forEach((s: any) => {
               const cleanEn = formatFullNameWithoutMother(s.name, s.motherName);
               const cleanMr = formatFullNameWithoutMother(s.nameMarathi || transliterateEnglishToMarathi(cleanEn) || '', s.motherName);
               initialMap[s.id] = { 
                 name: cleanEn,
                 nameMarathi: cleanMr,
                 std: s.std || std,
                 gender: s.gender === 'Female' ? 'Female' : 'Male',
                 serialNumber: s.serialNumber || '', 
                 generalRegisterNumber: s.generalRegisterNumber || '',
                 weight: s.weight || '', 
                 height: s.height || '',
                 dob: s.dob || ''
               };
             });
             setBatchWeightMap(initialMap);
             setIsBatchWeightOpen(true);
           }} className="bg-amber-600 hover:bg-amber-700 text-white rounded-xl h-11 px-4 font-black uppercase text-[11px] shadow-lg active-scale flex items-center gap-1.5">
             <Weight className="w-4 h-4" /> {isMarathiView ? 'नाव, हजेरी क्र., जन्मतारीख व वजन भरणा' : 'Batch Edit (Names/Roll/DOB/Weight)'}
           </Button>
           <Button onClick={handlePrint} className="bg-primary hover:bg-primary/90 text-white rounded-xl h-11 px-5 font-black uppercase text-[11px] shadow-lg active-scale flex items-center gap-1.5">
             <Printer className="w-4 h-4" /> {isMarathiView ? 'प्रिंट' : 'Print Roster'}
           </Button>
           <Button onClick={() => setIsExcelOpen(true)} variant="outline" className="border-2 border-emerald-600/30 text-emerald-800 hover:bg-emerald-50 rounded-xl h-11 px-4 font-black uppercase text-[11px] shadow-sm active-scale flex items-center gap-1.5">
             <FileSpreadsheet className="w-4 h-4 text-emerald-600" /> Excel / CSV
           </Button>
        </div>
      </div>

      {/* Data Completeness & Audit Filter Chips */}
      <div className="flex flex-wrap items-center gap-2 px-1">
        {([
          { id: 'all', label: isMarathiView ? 'सर्व सक्रिय' : 'All Active', count: auditCounts.active },
          { id: 'boys', label: isMarathiView ? 'मुले' : 'Boys', count: auditCounts.boys },
          { id: 'girls', label: isMarathiView ? 'मुली' : 'Girls', count: auditCounts.girls },
          { id: 'missing-apaar', label: 'Missing APAAR', count: auditCounts.missingApaar, alert: auditCounts.missingApaar > 0 },
          { id: 'missing-pen-saral', label: 'Missing PEN/Saral', count: auditCounts.missingPenSaral, alert: auditCounts.missingPenSaral > 0 },
          { id: 'missing-photo', label: 'Missing Photo', count: auditCounts.missingPhoto, alert: auditCounts.missingPhoto > 0 },
          { id: 'missing-dob', label: 'Missing DOB', count: auditCounts.missingDob, alert: auditCounts.missingDob > 0 },
          { id: 'archived', label: 'TC / Left', count: auditCounts.archived },
        ] as Array<{ id: StudentAuditFilter; label: string; count: number; alert?: boolean }>).map((chip) => {
          const active = auditFilter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => setAuditFilter(chip.id)}
              className={cn(
                'px-3 py-1.5 rounded-full text-[11px] font-black uppercase tracking-wider border transition-all flex items-center gap-1.5',
                active
                  ? 'bg-primary text-white border-primary shadow-sm'
                  : chip.alert
                    ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-primary/40'
              )}
            >
              <span>{chip.label}</span>
              <span className={cn('px-1.5 py-0.5 rounded-full text-[10px]', active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700')}>
                {chip.count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="border-2 rounded-[2.5rem] overflow-hidden bg-white shadow-xl overflow-x-auto scrollbar-hide">
          <Table className="min-w-max border-collapse">
            <TableHeader className="bg-muted/10">
              <TableRow>
                <TableHead className="font-black text-[10px] uppercase pl-8 w-[100px]">{isMarathiView ? 'अनु. क्र.' : 'Roll (Sr)'}</TableHead>
                <TableHead className="font-black text-[10px] uppercase">{isMarathiView ? 'विद्यार्थी नाव' : 'Student Name'}</TableHead>
                <TableHead className="text-center font-black text-[10px] uppercase">{isMarathiView ? 'जी.आर. नंबर' : 'GR Number'}</TableHead>
                <TableHead className="text-center font-black text-[10px] uppercase">BMI / Status</TableHead>
                <TableHead className="text-center font-black text-[10px] uppercase">{isMarathiView ? 'लिंग' : 'Gender'}</TableHead>
                <TableHead className="text-right font-black text-[10px] uppercase pr-8">{isMarathiView ? 'बदला' : 'Actions'}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {students.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-20 opacity-20 font-black uppercase">No entries found.</TableCell></TableRow>
              ) : students.map((student: any) => {
                const bmiVal = calculateBMI(student.height, student.weight, student.bmi);
                const bmi = parseFloat(bmiVal) || 0;
                const status = getBmiStatus(bmi);
                const cleanEnName = formatFullNameWithoutMother(student.name, student.motherName);
                const displayMarathiName = formatFullNameWithoutMother(
                  student.nameMarathi || transliterateEnglishToMarathi(cleanEnName) || cleanEnName,
                  student.motherName
                );
                return (
                  <TableRow key={student.id} className="hover:bg-primary/5 h-16 smooth-row">
                    <TableCell className="pl-8">
                      <Badge variant="secondary" className="font-black text-xs h-9 w-9 flex items-center justify-center rounded-lg bg-primary/5 text-primary border-primary/10">
                        {student.serialNumber || '0'}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-bold text-xs uppercase text-primary">
                      <div className="flex items-center gap-3">
                        <Avatar className="w-8 h-8 border shadow-sm">
                          <AvatarImage src={student.photoUrl} className="object-cover" />
                          <AvatarFallback className="bg-primary/5 text-primary font-black uppercase text-[10px]">{(student.name || "?")[0]}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-bold text-xs uppercase text-primary flex items-center gap-1">
                            <span>{isMarathiView ? displayMarathiName : cleanEnName}</span>
                            {isBirthdayToday(student.dob) && (
                              <Badge className="bg-rose-500 text-white font-black text-[8px] px-1.5 py-0.5 rounded-full ml-1 shadow-sm animate-pulse">
                                🎂 {isMarathiView ? 'वाढदिवस!' : 'Birthday!'}
                              </Badge>
                            )}
                          </p>
                          {(() => {
                            const ageVal = getAgeValidation(student.dob);
                            const age = ageVal ? ageVal.ageYears : (parseInt(student.age as any) || 0);
                            const displayAge = (!age || age <= 0 || isNaN(age)) 
                              ? (isMarathiView ? "वय: अपूर्ण" : "Age: Pending") 
                              : `${isMarathiView ? "वय" : "Age"} ${age}`;
                            const category = ageVal ? ageVal.category : (student.ageCategory || "None");
                            return (
                              <p className="text-[9px] font-bold text-muted-foreground uppercase">
                                {displayAge}
                                {category && category !== "None" && age > 0 && (
                                  <> &bull; {getLocalizedAgeCategory(category, isMarathiView)}</>
                                )}
                              </p>
                            );
                          })()}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <span className="font-black text-[10px] text-primary/70 bg-muted/50 px-3 py-1 rounded-md border">
                        {student.generalRegisterNumber || '---'}
                      </span>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex flex-col items-center">
                        <span className="font-black text-xs text-primary">{bmiVal}</span>
                        <span className={cn(
                          "text-[8px] font-black uppercase",
                          bmi >= 25 ? "text-destructive" : (bmi < 18.5 ? "text-amber-600" : "text-emerald-600")
                        )}>{isMarathiView ? status.mr : status.en}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline" className="text-[9px] font-black uppercase border-primary/10 text-primary">
                        {isMarathiView ? (student.gender === 'Male' ? 'मुलगा' : 'मुलगी') : student.gender}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right pr-8">
                      <div className="flex justify-end items-center gap-2">
                        <Button 
                          type="button"
                          variant="outline" 
                          size="sm" 
                          onClick={() => setQuickWeightPlayer(student)}
                          className="h-9 px-3 rounded-xl border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-black text-[9.5px] uppercase flex items-center gap-1 shadow-sm active-scale"
                          title="वजन व शारीरिक माहिती जलद बदला"
                        >
                          <Weight className="w-3.5 h-3.5 text-emerald-600" />
                          {isMarathiView ? "वजन/उंची" : "Weight/Ht"}
                        </Button>
                        <Button 
                          type="button"
                          variant="outline" 
                          size="sm" 
                          onClick={() => setSelectedIdentityPlayer(student)}
                          className="h-9 px-3 rounded-xl border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-black text-[9.5px] uppercase flex items-center gap-1.5 shadow-sm active-scale"
                          title="खेळाडू ओळखपत्र (Official Player Identity Card)"
                        >
                          <FileText className="w-3.5 h-3.5 text-amber-600" />
                          {isMarathiView ? "ओळखपत्र" : "ID Card"}
                        </Button>
                        <Button variant="ghost" size="icon" className="rounded-full text-primary h-9 w-9" onClick={() => setEditingPlayer(student)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="rounded-full text-amber-600 hover:bg-amber-50 h-9 w-9"
                          onClick={() => handleArchivePlayer(student)}
                          title={isPlayerArchived(student) ? "Restore Student" : "Archive (TC / Left School)"}
                        >
                          {isPlayerArchived(student) ? <RotateCcw className="w-4 h-4" /> : <Archive className="w-4 h-4" />}
                        </Button>
                        <Button variant="ghost" size="icon" className="rounded-full text-destructive h-9 w-9" onClick={() => handleDeletePlayer(student.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
      </div>

      <Dialog open={!!editingPlayer} onOpenChange={() => { setEditingPlayer(null); stopCamera(); }}>
        <DialogContent className="sm:max-w-[850px] rounded-[3rem] p-0 overflow-hidden border-none shadow-3xl flex flex-col h-[85vh] max-h-[90vh]">
          <DialogHeader className="bg-primary p-8 text-white shrink-0 relative overflow-hidden">
             <div className="relative z-10 flex items-center gap-4">
                <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md">
                   <UserCheck className="w-8 h-8 text-white" />
                </div>
                <div>
                   <DialogTitle className="text-2xl font-black uppercase tracking-tight">Institutional Profile Editor</DialogTitle>
                   <p className="text-[10px] font-bold text-white/60 uppercase tracking-widest mt-1">Registry Update Cycle v5.0 Stable</p>
                </div>
             </div>
             <div className="absolute top-0 right-0 w-64 h-64 bg-accent/20 rounded-full translate-x-1/3 -translate-y-1/3 blur-3xl opacity-50" />
          </DialogHeader>

          <div className="flex-1 min-h-0 overflow-auto overscroll-contain">
            <div className="p-6 sm:p-10 space-y-10">
              {editingPlayer && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                   <div className="lg:col-span-4 space-y-8">
                      <div className="space-y-4">
                        <Label className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><Camera className="w-3 h-3" /> Profile Photo</Label>
                        <div className="relative aspect-[3/4] rounded-[2rem] overflow-hidden border-4 border-primary/5 bg-muted/20 shadow-inner">
                          {activeCam === 'profile' ? (
                            <video ref={videoRef} autoPlay playsInline muted className={cn("w-full h-full object-cover", facingMode === 'user' && "-scale-x-100")} />
                          ) : editingPlayer.photoUrl ? (
                            <div className="relative w-full h-full"><Image src={editingPlayer.photoUrl} alt="Profile" fill unoptimized className="object-cover" /></div>
                          ) : (
                            <div className="w-full h-full flex items-center justify-center"><UserCheck className="w-12 h-12 opacity-10" /></div>
                          )}
                          {activeCam === 'profile' && (
                            <div className="absolute bottom-4 inset-x-4 flex gap-2">
                              <Button size="sm" onClick={takePhoto} className="flex-1 h-10 bg-accent text-white font-black text-[9px] rounded-xl">CAPTURE</Button>
                              <Button size="sm" variant="destructive" onClick={stopCamera} className="h-10 w-10 p-0 rounded-xl"><CircleX className="w-4 h-4" /></Button>
                            </div>
                          )}
                        </div>
                        {!activeCam && (
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" className="flex-1 rounded-xl h-10 font-black text-[9px]" onClick={() => startCamera('profile', 'environment')}><Camera className="w-3 h-3 mr-2" /> BACK CAM</Button>
                            <Button size="sm" variant="ghost" onClick={() => profileUploadRef.current?.click()} className="h-10 w-10 p-0 rounded-xl border"><Upload className="w-3 h-3" /></Button>
                            <input type="file" ref={profileUploadRef} hidden accept="image/*" onChange={(e) => handleFileUpload(e, 'profile')} />
                          </div>
                        )}
                      </div>

                      <div className="space-y-4">
                        <Label className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><ScanFace className="w-3 h-3" /> Identity Scan</Label>
                        <div className="relative aspect-[1.6/1] rounded-2xl overflow-hidden border-2 border-dashed border-primary/10 bg-muted/10">
                          {activeCam === 'aadhar' ? (
                            <video ref={videoRef} autoPlay playsInline muted className={cn("w-full h-full object-cover")} />
                          ) : editingPlayer.aadharPhotoUrl ? (
                            <div className="relative w-full h-full"><Image src={editingPlayer.aadharPhotoUrl} alt="Aadhar" fill unoptimized className="object-cover" /></div>
                          ) : (
                            <div className="w-full h-full flex items-center justify-center opacity-10"><ScanFace className="w-8 h-8" /></div>
                          )}
                          {activeCam === 'aadhar' && (
                             <div className="absolute bottom-2 inset-x-2 flex gap-2">
                                <Button size="sm" onClick={takePhoto} className="flex-1 h-8 bg-accent text-white font-black text-[8px] rounded-lg">SCAN</Button>
                                <Button size="sm" variant="destructive" onClick={stopCamera} className="h-8 w-8 p-0 rounded-lg"><CircleX className="w-3 h-3" /></Button>
                             </div>
                          )}
                        </div>
                        {!activeCam && (
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" className="flex-1 rounded-xl h-10 font-black text-[9px]" onClick={() => startCamera('aadhar', 'environment')}>BACK SCAN</Button>
                            <Button size="sm" variant="ghost" onClick={() => aadharUploadRef.current?.click()} className="h-10 w-10 p-0 rounded-xl border"><Upload className="w-3 h-3" /></Button>
                            <input type="file" ref={aadharUploadRef} hidden accept="image/*" onChange={(e) => handleFileUpload(e, 'aadhar')} />
                          </div>
                        )}
                      </div>

                      <div className="space-y-4 pt-4 border-t-2 border-primary/5">
                        <Label className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-2"><FolderOpen className="w-3 h-3" /> Documents</Label>
                        <div className="space-y-3">
                          <div className="flex items-center justify-between p-3 rounded-2xl border-2 bg-muted/5">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-primary/5 flex items-center justify-center text-primary">
                                <FileImage className="w-5 h-5" />
                              </div>
                              <div>
                                <p className="text-xs font-bold text-primary uppercase leading-tight">Profile Photo</p>
                                <p className="text-[8px] font-bold text-muted-foreground uppercase mt-0.5">
                                  {editingPlayer.photoUrl ? "Available" : "No Document"}
                                </p>
                              </div>
                            </div>
                            <div className="flex gap-1.5">
                              {editingPlayer.photoUrl && (
                                <>
                                  <Button 
                                    size="sm" 
                                    variant="ghost" 
                                    className="h-8 w-8 p-0 rounded-xl border-2 text-primary hover:bg-primary/5"
                                    onClick={() => {
                                      const link = document.createElement('a');
                                      link.href = editingPlayer.photoUrl || '';
                                      link.download = `${editingPlayer.name || 'student'}_profile.jpg`;
                                      link.click();
                                    }}
                                    title="Download Profile Photo"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                  </Button>
                                  <Button 
                                    size="sm" 
                                    variant="ghost" 
                                    className="h-8 w-8 p-0 rounded-xl border-2 text-primary hover:bg-primary/5"
                                    onClick={() => {
                                      const w = window.open();
                                      w?.document.write(`<img src="${editingPlayer.photoUrl}" style="max-width:100%; max-height:100vh; display:block; margin:auto;" />`);
                                    }}
                                    title="View Profile Photo"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </Button>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between p-3 rounded-2xl border-2 bg-muted/5">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-primary/5 flex items-center justify-center text-primary">
                                <FileText className="w-5 h-5" />
                              </div>
                              <div>
                                <p className="text-xs font-bold text-primary uppercase leading-tight">Aadhaar Card</p>
                                <p className="text-[8px] font-bold text-muted-foreground uppercase mt-0.5">
                                  {editingPlayer.aadharPhotoUrl ? "Available" : "No Document"}
                                </p>
                              </div>
                            </div>
                            <div className="flex gap-1.5">
                              {editingPlayer.aadharPhotoUrl && (
                                <>
                                  <Button 
                                    size="sm" 
                                    variant="ghost" 
                                    className="h-8 w-8 p-0 rounded-xl border-2 text-primary hover:bg-primary/5"
                                    onClick={() => {
                                      const link = document.createElement('a');
                                      link.href = editingPlayer.aadharPhotoUrl || '';
                                      link.download = `${editingPlayer.name || 'student'}_aadhar.jpg`;
                                      link.click();
                                    }}
                                    title="Download Aadhaar Card"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                  </Button>
                                  <Button 
                                    size="sm" 
                                    variant="ghost" 
                                    className="h-8 w-8 p-0 rounded-xl border-2 text-primary hover:bg-primary/5"
                                    onClick={() => {
                                      const w = window.open();
                                      w?.document.write(`<img src="${editingPlayer.aadharPhotoUrl}" style="max-width:100%; max-height:100vh; display:block; margin:auto;" />`);
                                    }}
                                    title="View Aadhaar Card"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </Button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                   </div>

                   <div className="lg:col-span-8 space-y-10">
                    <div className="space-y-6">
                      <div className="flex items-center gap-3 text-primary border-b-2 border-primary/5 pb-2">
                        <Hash className="w-4 h-4" />
                        <h3 className="font-black uppercase text-xs tracking-widest">Identity</h3>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <StudentPdfAutoSuggest
                            label={isMarathiView ? "पूर्ण नाव (English)" : "Full Name (English)"}
                            value={editingPlayer.name}
                            onChange={(val) => {
                              const mar = transliterateEnglishToMarathi(val);
                              setEditingPlayer(prev => prev ? ({
                                ...prev,
                                name: val,
                                nameMarathi: (!prev.nameMarathi || prev.nameMarathi === transliterateEnglishToMarathi(prev.name)) ? mar : prev.nameMarathi
                              }) : null);
                            }}
                            onSelectStudent={handleSelectStudentForEdit}
                            placeholder="Full name in English"
                            currentStd={editingPlayer.std || std}
                            mode="english"
                            inputClassName="h-12 border-2 rounded-xl font-bold"
                          />
                        </div>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between ml-2 mb-1.5">
                            <Label className="text-[10px] font-black uppercase text-primary flex items-center gap-2"><Type className="w-3 h-3" />नाव (मराठी)</Label>
                            {editingPlayer.name && (
                              <button 
                                type="button" 
                                onClick={() => setEditingPlayer(prev => prev ? ({ ...prev, nameMarathi: transliterateEnglishToMarathi(prev.name) }) : null)}
                                className="text-[9px] font-extrabold text-accent hover:underline flex items-center gap-1"
                              >
                                💡 सुचवलेले: {transliterateEnglishToMarathi(editingPlayer.name)}
                              </button>
                            )}
                          </div>
                          <StudentPdfAutoSuggest
                            value={editingPlayer.nameMarathi || ""}
                            onChange={(val) => setEditingPlayer(prev => prev ? ({ ...prev, nameMarathi: val }) : null)}
                            onSelectStudent={handleSelectStudentForEdit}
                            placeholder="मराठीत पूर्ण नाव"
                            currentStd={editingPlayer.std || std}
                            mode="marathi"
                            inputClassName="h-12 border-2 rounded-xl font-bold"
                          />
                        </div>
                        <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-primary ml-2">GR Number</Label><Input value={editingPlayer.generalRegisterNumber || ""} onChange={(e) => setEditingPlayer({...editingPlayer, generalRegisterNumber: e.target.value})} className="h-12 border-2 rounded-xl font-bold" /></div>
                        <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-primary ml-2">Roll No</Label><Input value={editingPlayer.serialNumber || ""} onChange={(e) => setEditingPlayer({...editingPlayer, serialNumber: e.target.value})} className="h-12 border-2 rounded-xl font-bold" /></div>
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase text-primary ml-2 flex items-center justify-between">
                            <span>Father&apos;s Name (वडिलांचे नाव)</span>
                            <span className="text-[9px] text-muted-foreground font-semibold">ऐच्छिक</span>
                          </Label>
                          <Input 
                            value={editingPlayer.fatherName || ""} 
                            onChange={(e) => setEditingPlayer({...editingPlayer, fatherName: e.target.value})} 
                            placeholder="वडिलांचे नाव / Father's Name"
                            className="h-12 border-2 rounded-xl font-bold" 
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase text-primary ml-2 flex items-center justify-between">
                            <span>Saral ID No (सरल आयडी क्र.)</span>
                            <span className="text-[9px] text-muted-foreground font-semibold">ऐच्छिक</span>
                          </Label>
                          <Input 
                            value={editingPlayer.saralId || ""} 
                            onChange={(e) => setEditingPlayer({...editingPlayer, saralId: e.target.value})} 
                            placeholder="19-digit Saral ID Number"
                            className="h-12 border-2 rounded-xl font-bold font-mono" 
                          />
                        </div>
                        <div className="space-y-2">
                           <Label className="text-[10px] font-black uppercase text-primary ml-2">Standard</Label>
                           <Select value={editingPlayer.std} onValueChange={(val) => setEditingPlayer({...editingPlayer, std: val})}>
                             <SelectTrigger className="h-12 border-2 rounded-xl font-bold"><SelectValue /></SelectTrigger>
                             <SelectContent>{[...Array(12)].map((_, i) => (<SelectItem key={i+1} value={(i+1).toString()}>{i+1}</SelectItem>))}</SelectContent>
                           </Select>
                        </div>
                        <div className="space-y-2">
                           <Label className="text-[10px] font-black uppercase text-primary ml-2 flex items-center gap-1.5">
                             <Trophy className="w-3.5 h-3.5 text-amber-500" /> Category / प्रवर्ग
                           </Label>
                           <Select value={editingPlayer.category || 'student'} onValueChange={(val: any) => setEditingPlayer({...editingPlayer, category: val})}>
                             <SelectTrigger className="h-12 border-2 rounded-xl font-bold"><SelectValue /></SelectTrigger>
                             <SelectContent>
                               <SelectItem value="student">📚 General Student (सामान्य विद्यार्थी)</SelectItem>
                               <SelectItem value="athlete">🏆 Active Athlete (खेळाडू - Add in Athlete)</SelectItem>
                             </SelectContent>
                           </Select>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="flex items-center gap-3 text-primary border-b-2 border-primary/5 pb-2">
                        <Calendar className="w-4 h-4" />
                        <h3 className="font-black uppercase text-xs tracking-widest">Demographics</h3>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-primary ml-2">Gender</Label><Select value={editingPlayer.gender} onValueChange={(val: any) => setEditingPlayer({...editingPlayer, gender: val})}><SelectTrigger className="h-12 border-2 rounded-xl font-bold"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Male">Male</SelectItem><SelectItem value="Female">Female</SelectItem></SelectContent></Select></div>
                        <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-primary ml-2">Date of Birth</Label><Input type="date" value={editingPlayer.dob || ""} onChange={(e) => setEditingPlayer({...editingPlayer, dob: e.target.value})} className="h-12 border-2 rounded-xl font-bold" /></div>
                        <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-primary ml-2">Blood Group</Label><Select value={editingPlayer.bloodGroup || "None"} onValueChange={(val) => setEditingPlayer({...editingPlayer, bloodGroup: val})}><SelectTrigger className="h-12 border-2 rounded-xl font-bold"><SelectValue /></SelectTrigger><SelectContent>{BLOOD_GROUPS.map(bg => <SelectItem key={bg} value={bg}>{bg}</SelectItem>)}</SelectContent></Select></div>
                      </div>

                      {editingAgeValidation && (
                        <div className="p-6 bg-slate-50 rounded-[2rem] border-2 border-primary/5 space-y-4 shadow-inner">
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                            <div className="space-y-1">
                              <span className="text-[10px] font-black uppercase text-muted-foreground tracking-wider">
                                {isMarathiView ? "जन्म तारीख" : "Date of Birth"}
                              </span>
                              <p className="text-sm font-black text-primary">{editingPlayer.dob}</p>
                            </div>
                            <div className="space-y-1">
                              <span className="text-[10px] font-black uppercase text-muted-foreground tracking-wider">
                                {isMarathiView ? "वय (३१ डिसेंबर २०२६ रोजी)" : "Age (as of 31 Dec 2026)"}
                              </span>
                              <p className="text-sm font-black text-primary">
                                {isMarathiView ? (
                                  editingAgeValidation.ageString
                                    .replace(/Years/g, "वर्षे")
                                    .replace(/Months/g, "महिने")
                                    .replace(/Days/g, "दिवस")
                                ) : (
                                  editingAgeValidation.ageString
                                )}
                              </p>
                            </div>
                            <div className="space-y-1">
                              <span className="text-[10px] font-black uppercase text-muted-foreground tracking-wider">
                                {isMarathiView ? "नियुक्त गट" : "Assigned Category"}
                              </span>
                              <p className={cn("text-sm font-black uppercase", editingAgeValidation.eligible ? "text-primary" : "text-destructive")}>
                                {getLocalizedAgeCategory(editingAgeValidation.category, isMarathiView)}
                              </p>
                            </div>
                            <div className="space-y-1">
                              <span className="text-[10px] font-black uppercase text-muted-foreground tracking-wider">
                                {isMarathiView ? "पात्रता स्थिती" : "Eligibility Status"}
                              </span>
                              <div>
                                <span className={cn("inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider", 
                                  editingAgeValidation.eligible ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-destructive/5 text-destructive border border-destructive/20"
                                )}>
                                  {editingAgeValidation.eligible ? (isMarathiView ? "पात्र" : "Eligible") : (isMarathiView ? "अपात्र" : "Not eligible")}
                                </span>
                              </div>
                            </div>
                          </div>
                          {!editingAgeValidation.eligible && (
                            <p className="text-xs font-black text-destructive uppercase tracking-wide bg-destructive/5 p-3 rounded-xl border border-destructive/10">
                              {isMarathiView ? "उपलब्ध वयोगटासाठी पात्र नाही." : "Not eligible for available age categories."}
                            </p>
                          )}
                        </div>
                      )}
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                        <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-primary ml-2">Ht (cm)</Label><Input type="number" value={editingPlayer.height || ""} onChange={(e) => setEditingPlayer({...editingPlayer, height: e.target.value})} className="h-12 border-2 rounded-xl font-bold" /></div>
                        <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-primary ml-2">Sit Ht</Label><Input type="number" value={editingPlayer.sittingHeight || ""} onChange={(e) => setEditingPlayer({...editingPlayer, sittingHeight: e.target.value})} className="h-12 border-2 rounded-xl font-bold" /></div>
                        <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-primary ml-2">Wt (kg)</Label><Input type="number" value={editingPlayer.weight || ""} onChange={(e) => setEditingPlayer({...editingPlayer, weight: e.target.value})} className="h-12 border-2 rounded-xl font-bold" /></div>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="flex items-center gap-3 text-primary border-b-2 border-primary/5 pb-2">
                        <Contact className="w-4 h-4" />
                        <h3 className="font-black uppercase text-xs tracking-widest">Contact</h3>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-primary ml-2">Aadhar</Label><Input maxLength={12} value={editingPlayer.aadharNumber || ""} onChange={(e) => setEditingPlayer({...editingPlayer, aadharNumber: e.target.value})} className="h-12 border-2 rounded-xl font-bold" /></div>
                        <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-primary ml-2">Mobile</Label><Input value={editingPlayer.mobileNumber || ""} onChange={(e) => setEditingPlayer({...editingPlayer, mobileNumber: e.target.value})} className="h-12 border-2 rounded-xl font-bold" /></div>
                      </div>
                      <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-primary ml-2"><MapPin className="w-3 h-3 mr-2" />Address</Label><Input value={editingPlayer.address || ""} onChange={(e) => setEditingPlayer({...editingPlayer, address: e.target.value})} className="h-12 border-2 rounded-xl font-bold" /></div>
                    </div>

                    <div className="space-y-6">
                      <div className="flex items-center gap-3 text-accent border-b-2 border-accent/5 pb-2">
                        <Medal className="w-4 h-4" />
                        <h3 className="font-black uppercase text-xs tracking-widest">Sports</h3>
                      </div>
                      <div className="bg-accent/5 p-6 rounded-2xl border-2 border-dashed border-accent/10">
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                          {SPORTS_LIST.map(sport => (
                            <div key={sport} className="flex items-center space-x-2">
                              <Checkbox 
                                checked={editingPlayer.sports?.includes(sport)} 
                                onCheckedChange={(checked) => {
                                  const curr = editingPlayer.sports || [];
                                  const next = checked ? [...curr, sport] : curr.filter(s => s !== sport);
                                  setEditingPlayer({...editingPlayer, sports: next});
                                }}
                                className="w-5 h-5 rounded-md border-2 border-accent/30 data-[state=checked]:bg-accent"
                              />
                              <Label className="text-[10px] font-black uppercase text-foreground/70">
                                {SPORT_MARATHI_LABELS[sport] ? `${SPORT_MARATHI_LABELS[sport]} (${sport})` : sport}
                              </Label>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase text-primary ml-2">Sports History?</Label>
                          <Select value={editingPlayer.history} onValueChange={(val: any) => setEditingPlayer({...editingPlayer, history: val})}>
                            <SelectTrigger className="h-12 border-2 rounded-xl font-bold"><SelectValue /></SelectTrigger>
                            <SelectContent><SelectItem value="Yes">Yes</SelectItem><SelectItem value="No">No</SelectItem></SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase text-primary ml-2">History Details</Label>
                          <Input value={editingPlayer.histDetail || ""} onChange={(e) => setEditingPlayer({...editingPlayer, histDetail: e.target.value})} className="h-12 border-2 rounded-xl font-bold" />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="flex items-center gap-3 text-primary border-b-2 border-primary/5 pb-2">
                        <HeartPulse className="w-4 h-4" />
                        <h3 className="font-black uppercase text-xs tracking-widest">Medical</h3>
                      </div>
                      <div className="space-y-2"><Label className="text-[10px] font-black uppercase text-primary ml-2">Medical Conditions</Label><Input value={editingPlayer.medical || ""} onChange={(e) => setEditingPlayer({...editingPlayer, medical: e.target.value})} className="h-12 border-2 rounded-xl font-bold" /></div>
                    </div>
                   </div>
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="p-6 sm:p-8 border-t bg-muted/10 shrink-0 flex items-center justify-between gap-4">
             <Button
               type="button"
               variant="ghost"
               onClick={() => { setEditingPlayer(null); stopCamera(); }}
               className="h-14 rounded-2xl font-bold text-xs"
             >
               {isMarathiView ? "रद्द करा (Cancel)" : "Cancel"}
             </Button>
             <Button 
               type="button"
               onClick={handleUpdatePlayer} 
               disabled={isUpdatingPlayer}
               className="flex-1 h-14 bg-primary hover:bg-primary/90 text-white rounded-2xl font-black uppercase tracking-widest shadow-lg active-scale cursor-pointer flex items-center justify-center gap-2"
             >
               {isUpdatingPlayer ? (
                 <>
                   <Loader2 className="w-5 h-5 animate-spin mr-1" />
                   {isMarathiView ? "जतन करत आहे..." : "Saving Changes..."}
                 </>
               ) : (
                 <>
                   <CheckCircle2 className="w-5 h-5 text-emerald-400 mr-1" />
                   {isMarathiView ? "बदल जतन करा (Save Changes)" : "Save Changes (बदल जतन करा)"}
                 </>
               )}
             </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <canvas ref={canvasRef} className="hidden" />

      {/* 1. DIRECT ADD STUDENT DIALOG */}
      <Dialog open={isDirectAddOpen} onOpenChange={setIsDirectAddOpen}>
        <DialogContent className="sm:max-w-[700px] rounded-[2.5rem] p-0 overflow-hidden border-none shadow-3xl flex flex-col max-h-[90vh]">
          <DialogHeader className="bg-emerald-700 p-6 text-white shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md">
                <UserPlus className="w-6 h-6 text-white" />
              </div>
              <div>
                <DialogTitle className="text-xl font-black uppercase tracking-tight">
                  {isMarathiView ? `इयत्ता ${std} वी - थेट नवीन विद्यार्थी नोंदणी` : `Standard ${std} - Direct Student Add`}
                </DialogTitle>
                <p className="text-[10px] font-bold text-white/70 uppercase tracking-widest mt-0.5">
                  {isMarathiView ? "नवीन विद्यार्थी थेट वर्गात जोडा" : "Register new student directly into this standard"}
                </p>
              </div>
            </div>
          </DialogHeader>

          <div className="flex-1 min-h-0 overflow-auto overscroll-contain p-4 sm:p-6">
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <StudentPdfAutoSuggest
                    label={isMarathiView ? "विद्यार्थ्याचे नाव (English Name)" : "Student Name (English)"}
                    value={newStudentData.name}
                    onChange={(val) => {
                      const mar = transliterateEnglishToMarathi(val);
                      setNewStudentData(prev => ({
                        ...prev,
                        name: val,
                        nameMarathi: (!prev.nameMarathi || prev.nameMarathi === transliterateEnglishToMarathi(prev.name)) ? mar : prev.nameMarathi
                      }));
                    }}
                    onSelectStudent={handleSelectStudentForAdd}
                    placeholder="e.g. Rahul Ramesh Pawar"
                    currentStd={std}
                    mode="english"
                    inputClassName="h-11 border-2 rounded-xl font-bold text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between mb-1.5">
                    <Label className="text-[10px] font-black uppercase text-primary">विद्यार्थ्याचे नाव (मराठी)</Label>
                    {newStudentData.name && (
                      <button 
                        type="button" 
                        onClick={() => setNewStudentData(prev => ({ ...prev, nameMarathi: transliterateEnglishToMarathi(prev.name) }))}
                        className="text-[9px] font-extrabold text-emerald-700 hover:underline flex items-center gap-1"
                      >
                        💡 {transliterateEnglishToMarathi(newStudentData.name)}
                      </button>
                    )}
                  </div>
                  <StudentPdfAutoSuggest
                    value={newStudentData.nameMarathi}
                    onChange={(val) => setNewStudentData(prev => ({ ...prev, nameMarathi: val }))}
                    onSelectStudent={handleSelectStudentForAdd}
                    placeholder="उदा. राहुल रमेश पवार"
                    currentStd={std}
                    mode="marathi"
                    inputClassName="h-11 border-2 rounded-xl font-bold text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <div className="flex items-center justify-between mb-1">
                    <Label className="text-[10px] font-black uppercase text-primary">वडिलांचे नाव (Father&apos;s Name)</Label>
                    <span className="text-[9px] text-muted-foreground font-semibold">ऐच्छिक (Optional)</span>
                  </div>
                  <Input 
                    placeholder="उदा. राजाराम / Father's Name" 
                    value={newStudentData.fatherName} 
                    onChange={e => setNewStudentData({...newStudentData, fatherName: e.target.value})} 
                    className="h-11 border-2 rounded-xl font-bold text-xs" 
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between mb-1">
                    <Label className="text-[10px] font-black uppercase text-primary">सरल आयडी क्र. (Saral ID No.)</Label>
                    <span className="text-[9px] text-muted-foreground font-semibold">ऐच्छिक (Optional)</span>
                  </div>
                  <Input 
                    placeholder="19-digit Saral ID Number" 
                    value={newStudentData.saralId} 
                    onChange={e => setNewStudentData({...newStudentData, saralId: e.target.value})} 
                    className="h-11 border-2 rounded-xl font-bold text-xs font-mono" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-[10px] font-black uppercase text-primary">लिंग (Gender)</Label>
                  <Select value={newStudentData.gender} onValueChange={(val: any) => setNewStudentData({...newStudentData, gender: val})}>
                    <SelectTrigger className="h-11 border-2 rounded-xl font-bold text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Male">मुलगा (Male)</SelectItem>
                      <SelectItem value="Female">मुलगी (Female)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] font-black uppercase text-primary">जन्म तारीख (Date of Birth)</Label>
                  <Input 
                    type="date" 
                    value={newStudentData.dob} 
                    onChange={e => setNewStudentData({...newStudentData, dob: e.target.value})} 
                    className="h-11 border-2 rounded-xl font-bold text-xs" 
                  />
                </div>
              </div>

              {newStudentAgeValidation && (
                <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs flex justify-between items-center">
                  <div>
                    <span className="font-bold text-emerald-900">वय / Age: </span>
                    <span className="font-black text-emerald-800">{newStudentAgeValidation.ageString}</span>
                  </div>
                  <Badge className="bg-emerald-600 text-white font-black">
                    {getLocalizedAgeCategory(newStudentAgeValidation.category, isMarathiView)}
                  </Badge>
                </div>
              )}

              <div className="p-4 bg-muted/20 rounded-2xl border-2 space-y-3">
                <Label className="text-[10px] font-black uppercase text-primary flex items-center gap-1.5">
                  <Weight className="w-4 h-4 text-emerald-600" /> शारीरिक वजने व उंची (Physical Parameters)
                </Label>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label className="text-[9px] font-black text-muted-foreground">वजन / Weight (kg)</Label>
                    <Input 
                      type="number" 
                      placeholder="e.g. 42" 
                      value={newStudentData.weight} 
                      onChange={e => setNewStudentData({...newStudentData, weight: e.target.value})} 
                      className="h-11 border-2 rounded-xl font-black text-xs text-center" 
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[9px] font-black text-muted-foreground">उंची / Height (cm)</Label>
                    <Input 
                      type="number" 
                      placeholder="e.g. 152" 
                      value={newStudentData.height} 
                      onChange={e => setNewStudentData({...newStudentData, height: e.target.value})} 
                      className="h-11 border-2 rounded-xl font-black text-xs text-center" 
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[9px] font-black text-muted-foreground">बसून उंची / Sit Ht</Label>
                    <Input 
                      type="number" 
                      placeholder="e.g. 75" 
                      value={newStudentData.sittingHeight} 
                      onChange={e => setNewStudentData({...newStudentData, sittingHeight: e.target.value})} 
                      className="h-11 border-2 rounded-xl font-black text-xs text-center" 
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-[10px] font-black uppercase text-primary">रोल नंबर / Roll No</Label>
                  <Input 
                    placeholder="e.g. 15"
                    value={newStudentData.serialNumber} 
                    onChange={e => setNewStudentData({...newStudentData, serialNumber: e.target.value})} 
                    className="h-11 border-2 rounded-xl font-bold text-xs" 
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] font-black uppercase text-primary">जी.आर. नंबर / GR No</Label>
                  <Input 
                    placeholder="e.g. 1048"
                    value={newStudentData.generalRegisterNumber} 
                    onChange={e => setNewStudentData({...newStudentData, generalRegisterNumber: e.target.value})} 
                    className="h-11 border-2 rounded-xl font-bold text-xs" 
                  />
                </div>
              </div>

              {/* Category / Athlete Selection */}
              <div className={cn(
                "p-4 rounded-2xl border-2 transition-all space-y-2.5",
                newStudentData.category === 'athlete'
                  ? "bg-amber-50/70 border-amber-300"
                  : "bg-muted/10 border"
              )}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-600" />
                    <Label className="text-[10px] font-black uppercase text-primary">
                      {isMarathiView ? "प्रवर्ग / Athlete Status" : "Category / Athlete Status"}
                    </Label>
                  </div>
                  <Badge className={cn(
                    "text-[10px] font-black",
                    newStudentData.category === 'athlete' ? "bg-amber-600 text-white" : "bg-slate-200 text-slate-700"
                  )}>
                    {newStudentData.category === 'athlete' ? "🏆 Active Athlete (खेळाडू)" : "Student (विद्यार्थी)"}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Button
                    type="button"
                    variant={newStudentData.category === 'athlete' ? "default" : "outline"}
                    onClick={() => setNewStudentData({ ...newStudentData, category: 'athlete' })}
                    className={cn(
                      "h-10 rounded-xl font-black text-[11px] uppercase tracking-wide gap-1.5 transition-all",
                      newStudentData.category === 'athlete'
                        ? "bg-amber-600 hover:bg-amber-700 text-white shadow-md"
                        : "border-2 hover:border-amber-300"
                    )}
                  >
                    <Trophy className="w-3.5 h-3.5" /> {isMarathiView ? "खेळाडू (Add as Athlete)" : "Add as Athlete"}
                  </Button>
                  <Button
                    type="button"
                    variant={newStudentData.category !== 'athlete' ? "default" : "outline"}
                    onClick={() => setNewStudentData({ ...newStudentData, category: 'student' })}
                    className={cn(
                      "h-10 rounded-xl font-black text-[11px] uppercase tracking-wide gap-1.5 transition-all",
                      newStudentData.category !== 'athlete'
                        ? "bg-primary text-white shadow-md"
                        : "border-2 hover:border-primary/40"
                    )}
                  >
                    <User className="w-3.5 h-3.5" /> {isMarathiView ? "सामान्य विद्यार्थी (Student)" : "General Student"}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase text-primary">खेळ / Sports Selection</Label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 bg-muted/10 p-3 rounded-2xl border">
                  {SPORTS_LIST.map(sport => (
                    <div key={sport} className="flex items-center space-x-2">
                      <Checkbox 
                        checked={newStudentData.sports.includes(sport)} 
                        onCheckedChange={(checked) => {
                          const curr = newStudentData.sports;
                          const next = checked ? [...curr, sport] : curr.filter(s => s !== sport);
                          setNewStudentData({...newStudentData, sports: next});
                        }}
                        className="w-4 h-4 rounded"
                      />
                      <span className="text-[10px] font-bold text-foreground/80">
                        {SPORT_MARATHI_LABELS[sport] ? `${SPORT_MARATHI_LABELS[sport]} (${sport})` : sport}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="p-4 border-t bg-muted/10 shrink-0">
            <Button onClick={handleDirectAddStudent} className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black uppercase tracking-wider text-xs shadow-lg active-scale">
              <Save className="w-4 h-4 mr-2" /> {isMarathiView ? `इयत्ता ${std} वी मध्ये विद्यार्थी जोडा` : `Add Student to Class ${std}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 2. BATCH EDIT (G.R. NO, ROLL, DOB, WEIGHT, HEIGHT) DIALOG */}
      <Dialog open={isBatchWeightOpen} onOpenChange={setIsBatchWeightOpen}>
        <DialogContent className="sm:max-w-[1020px] rounded-[2.5rem] p-0 overflow-hidden border-none shadow-3xl flex flex-col h-[85vh]">
          <DialogHeader className="bg-amber-600 p-6 text-white shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md">
                <Weight className="w-6 h-6 text-white" />
              </div>
              <div>
                <DialogTitle className="text-xl font-black uppercase tracking-tight">
                  {isMarathiView ? `इयत्ता ${std} वी - नाव, G.R. No., हजेरी क्र., जन्मतारीख, वजन व उंची जलद बदल` : `Standard ${std} - Batch Names, G.R. No, Roll No, DOB, Weight & Height Edit`}
                </DialogTitle>
                <p className="text-[10px] font-bold text-white/70 uppercase tracking-widest mt-0.5">
                  {isMarathiView ? `एकाच वेळी सर्व ${students.length} विद्यार्थ्यांचे पूर्ण नाव, जनरल रजिस्टर नंबर (G.R.), हजेरी नंबर, जन्मतारीख, वजन व उंची नोंदवा` : `Quickly update full names, G.R. Numbers, Roll Numbers, Date of Birth, weights and heights for all ${students.length} students`}
                </p>
              </div>
            </div>
          </DialogHeader>

          <div className="flex-1 min-h-0 overflow-auto overscroll-contain p-4 sm:p-6">
            <Table className="min-w-[1140px]">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[90px] font-black text-xs text-center">{isMarathiView ? 'हजेरी क्र.' : 'Roll No'}</TableHead>
                  <TableHead className="w-[100px] font-black text-xs text-center">{isMarathiView ? 'इयत्ता' : 'Class / Std'}</TableHead>
                  <TableHead className="w-[120px] font-black text-xs text-center">{isMarathiView ? 'G.R. No.' : 'G.R. Number'}</TableHead>
                  <TableHead className="font-black text-xs min-w-[230px]">{isMarathiView ? 'विद्यार्थ्याचे पूर्ण नाव (नाव वडील आडनाव)' : 'Student Full Name'}</TableHead>
                  <TableHead className="w-[120px] text-center font-black text-xs">{isMarathiView ? 'लिंग (मुलगा/मुलगी)' : 'Gender'}</TableHead>
                  <TableHead className="w-[150px] text-center font-black text-xs">{isMarathiView ? 'जन्मतारीख (DOB)' : 'Date of Birth (DOB)'}</TableHead>
                  <TableHead className="w-[100px] text-center font-black text-xs">{isMarathiView ? 'वजन (kg)' : 'Weight (kg)'}</TableHead>
                  <TableHead className="w-[100px] text-center font-black text-xs">{isMarathiView ? 'उंची (cm)' : 'Height (cm)'}</TableHead>
                  <TableHead className="w-[70px] text-center font-black text-xs">{isMarathiView ? 'काढा' : 'Delete'}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[
                  ...students.map((student: any) => ({ id: student.id, student, isNew: false })),
                  ...Object.entries(batchWeightMap)
                    .filter(([, val]) => val.isNew)
                    .map(([id]) => ({ id, student: { id, std, gender: 'Male' }, isNew: true })),
                ].map(({ id, student, isNew }) => {
                  const currentVals = batchWeightMap[id] || { 
                    name: student.name || '',
                    nameMarathi: student.nameMarathi || transliterateEnglishToMarathi(student.name) || '',
                    std: student.std || std,
                    gender: student.gender === 'Female' ? 'Female' : 'Male',
                    serialNumber: student.serialNumber || '', 
                    generalRegisterNumber: student.generalRegisterNumber || '',
                    weight: student.weight || '', 
                    height: student.height || '', 
                    dob: student.dob || '',
                    isNew,
                  };
                  return (
                    <TableRow key={id} className={isNew ? 'bg-emerald-50/50' : undefined}>
                      <TableCell className="text-center">
                        <Input 
                          type="text"
                          placeholder="Roll No"
                          value={currentVals.serialNumber}
                          onChange={(e) => setBatchWeightMap({
                            ...batchWeightMap,
                            [id]: { ...currentVals, serialNumber: e.target.value }
                          })}
                          className="h-10 w-16 font-black text-xs rounded-lg border-2 border-amber-300 focus:border-amber-500 bg-amber-50/50 text-center mx-auto"
                        />
                      </TableCell>
                      <TableCell className="text-center">
                        <Select
                          value={currentVals.std || std}
                          onValueChange={(val) =>
                            setBatchWeightMap({
                              ...batchWeightMap,
                              [id]: { ...currentVals, std: val },
                            })
                          }
                        >
                          <SelectTrigger className="h-10 w-[88px] font-black text-xs rounded-lg border-2 border-primary/20 bg-background mx-auto">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {['1','2','3','4','5','6','7','8','9','10','11','12'].map((s) => (
                              <SelectItem key={s} value={s}>Std {s}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="text-center">
                        <Input 
                          type="text"
                          placeholder="G.R. No"
                          value={currentVals.generalRegisterNumber}
                          onChange={(e) => setBatchWeightMap({
                            ...batchWeightMap,
                            [student.id]: { ...currentVals, generalRegisterNumber: e.target.value }
                          })}
                          className="h-10 w-24 font-black text-xs rounded-lg border-2 border-indigo-300 focus:border-indigo-500 bg-indigo-50/40 text-center mx-auto"
                        />
                      </TableCell>
                      <TableCell className="min-w-[230px]">
                        <div className="space-y-1.5">
                          <Input
                            type="text"
                            placeholder="मराठी पूर्ण नाव (नाव वडील आडनाव)"
                            value={currentVals.nameMarathi}
                            onChange={(e) => setBatchWeightMap({
                              ...batchWeightMap,
                              [student.id]: { ...currentVals, nameMarathi: e.target.value }
                            })}
                            className="h-9 font-bold text-xs rounded-lg border-2 border-primary/20 focus:border-primary"
                          />
                          <Input
                            type="text"
                            placeholder="English Full Name (Student Father Surname)"
                            value={currentVals.name}
                            onChange={(e) => setBatchWeightMap({
                              ...batchWeightMap,
                              [student.id]: { ...currentVals, name: e.target.value }
                            })}
                            className="h-8 font-semibold text-[11px] rounded-lg border border-primary/15 text-muted-foreground focus:text-foreground focus:border-primary"
                          />
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Select
                          value={currentVals.gender}
                          onValueChange={(val: 'Male' | 'Female') =>
                            setBatchWeightMap({
                              ...batchWeightMap,
                              [student.id]: { ...currentVals, gender: val },
                            })
                          }
                        >
                          <SelectTrigger className="h-10 w-[115px] font-bold text-xs rounded-lg border-2 border-primary/20 bg-background mx-auto">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Male">{isMarathiView ? 'मुलगा (Male)' : 'Male'}</SelectItem>
                            <SelectItem value="Female">{isMarathiView ? 'मुलगी (Female)' : 'Female'}</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="text-center">
                        <Input 
                          type="date"
                          value={currentVals.dob || ''}
                          onChange={(e) => setBatchWeightMap({
                            ...batchWeightMap,
                            [student.id]: { ...currentVals, dob: e.target.value }
                          })}
                          className="h-10 text-center font-bold text-xs rounded-lg border-2 border-primary/20 bg-background px-2"
                        />
                      </TableCell>
                      <TableCell className="text-center">
                        <Input 
                          type="number"
                          placeholder="42"
                          value={currentVals.weight}
                          onChange={(e) => setBatchWeightMap({
                            ...batchWeightMap,
                            [student.id]: { ...currentVals, weight: e.target.value }
                          })}
                          className="h-10 text-center font-black text-xs rounded-lg border-2 border-primary/20 w-20 mx-auto"
                        />
                      </TableCell>
                      <TableCell className="text-center">
                        <Input 
                          type="number"
                          placeholder="150"
                          value={currentVals.height}
                          onChange={(e) => setBatchWeightMap({
                            ...batchWeightMap,
                            [student.id]: { ...currentVals, height: e.target.value }
                          })}
                          className="h-10 text-center font-black text-xs rounded-lg border-2 border-primary/20 w-20 mx-auto"
                        />
                      </TableCell>
                      <TableCell className="text-center">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            if (isNew) {
                              setBatchWeightMap((prev) => {
                                const next = { ...prev };
                                delete next[student.id];
                                return next;
                              });
                              return;
                            }
                            if (confirm(isMarathiView ? `${student.nameMarathi || student.name} या विद्यार्थ्याला कायमचे काढून टाकायचे का?` : `Are you sure you want to PERMANENTLY DELETE ${student.name}?`)) {
                              store.deletePlayer(student.id);
                              setBatchWeightMap((prev) => {
                                const next = { ...prev };
                                delete next[student.id];
                                return next;
                              });
                              toast({ title: isMarathiView ? "विद्यार्थी काढला" : "Student Deleted", variant: "destructive" });
                            }
                          }}
                          className="h-9 w-9 rounded-full text-destructive hover:bg-destructive/10 mx-auto"
                          title={isMarathiView ? "विद्यार्थी काढून टाका" : "Delete Student"}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <DialogFooter className="p-4 border-t bg-muted/10 shrink-0 flex flex-col sm:flex-row gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                const newId = `new_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
                setBatchWeightMap((prev) => ({
                  ...prev,
                  [newId]: {
                    name: '',
                    nameMarathi: '',
                    std,
                    gender: 'Male',
                    serialNumber: String(students.length + Object.values(prev).filter((v) => v.isNew).length + 1),
                    generalRegisterNumber: '',
                    weight: '',
                    height: '',
                    dob: '',
                    isNew: true,
                  },
                }));
              }}
              className="h-12 px-5 border-2 border-emerald-600 text-emerald-700 hover:bg-emerald-50 rounded-xl font-black uppercase tracking-wider text-xs shrink-0"
            >
              <UserPlus className="w-4 h-4 mr-2" /> {isMarathiView ? "+ विद्यार्थी जोडा" : "+ Add Student"}
            </Button>
            <Button onClick={handleBatchWeightSave} className="w-full h-12 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-black uppercase tracking-wider text-xs shadow-lg active-scale">
              <Save className="w-4 h-4 mr-2" /> {isMarathiView ? "सर्व माहिती जतन करा" : "Save All Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 3. QUICK WEIGHT EDIT DIALOG */}
      <Dialog open={!!quickWeightPlayer} onOpenChange={() => setQuickWeightPlayer(null)}>
        <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-auto rounded-[2.5rem] p-6 space-y-6">
          {quickWeightPlayer && (
            <>
              <DialogHeader>
                <DialogTitle className="text-lg font-black uppercase text-primary flex items-center gap-2">
                  <Weight className="w-5 h-5 text-emerald-600" />
                  {isMarathiView ? "वजन व माहिती बदला" : "Update Weight & Physical Params"}
                </DialogTitle>
                <p className="text-xs font-bold text-muted-foreground uppercase">
                  {isMarathiView ? (quickWeightPlayer.nameMarathi || transliterateEnglishToMarathi(quickWeightPlayer.name) || quickWeightPlayer.name) : quickWeightPlayer.name} (Std {std})
                </p>
              </DialogHeader>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label className="text-[10px] font-black uppercase text-primary">वजन (kg)</Label>
                    <Input 
                      type="number"
                      value={quickWeightPlayer.weight || ''} 
                      onChange={e => setQuickWeightPlayer({...quickWeightPlayer, weight: e.target.value})} 
                      className="h-12 border-2 rounded-xl font-black text-sm text-center border-emerald-400" 
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px] font-black uppercase text-primary">उंची (cm)</Label>
                    <Input 
                      type="number"
                      value={quickWeightPlayer.height || ''} 
                      onChange={e => setQuickWeightPlayer({...quickWeightPlayer, height: e.target.value})} 
                      className="h-12 border-2 rounded-xl font-black text-sm text-center" 
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label className="text-[10px] font-black uppercase text-primary">बसून उंची (Sit Ht)</Label>
                    <Input 
                      type="number"
                      value={quickWeightPlayer.sittingHeight || ''} 
                      onChange={e => setQuickWeightPlayer({...quickWeightPlayer, sittingHeight: e.target.value})} 
                      className="h-12 border-2 rounded-xl font-bold text-xs" 
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px] font-black uppercase text-primary">रक्तगट (Blood Group)</Label>
                    <Select value={quickWeightPlayer.bloodGroup || 'None'} onValueChange={val => setQuickWeightPlayer({...quickWeightPlayer, bloodGroup: val})}>
                      <SelectTrigger className="h-12 border-2 rounded-xl font-bold text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>{BLOOD_GROUPS.map(bg => <SelectItem key={bg} value={bg}>{bg}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-primary">खेळ / Sports Selection</Label>
                  <div className="grid grid-cols-2 gap-2 bg-muted/10 p-3 rounded-2xl border">
                    {SPORTS_LIST.map(sport => (
                      <div key={sport} className="flex items-center space-x-2">
                        <Checkbox 
                          checked={quickWeightPlayer.sports?.includes(sport)} 
                          onCheckedChange={(checked) => {
                            const curr = quickWeightPlayer.sports || [];
                            const next = checked ? [...curr, sport] : curr.filter(s => s !== sport);
                            setQuickWeightPlayer({...quickWeightPlayer, sports: next});
                          }}
                          className="w-4 h-4 rounded"
                        />
                        <span className="text-[10px] font-bold text-foreground/80">
                          {SPORT_MARATHI_LABELS[sport] ? `${SPORT_MARATHI_LABELS[sport]} (${sport})` : sport}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button onClick={handleQuickWeightSave} className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black uppercase tracking-wider text-xs shadow-lg active-scale">
                  <Save className="w-4 h-4 mr-2" /> {isMarathiView ? "अद्ययावत माहिती जतन करा" : "Save Physical Updates"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {selectedIdentityPlayer && (
        <PlayerIdentityModal
          player={selectedIdentityPlayer}
          schoolProfile={store?.data?.schoolProfile}
          store={store}
          onClose={() => setSelectedIdentityPlayer(null)}
        />
      )}

      <StudentExcelModal
        isOpen={isExcelOpen}
        onClose={() => setIsExcelOpen(false)}
        store={store}
        defaultStd={std}
      />
    </div>
  );
}
