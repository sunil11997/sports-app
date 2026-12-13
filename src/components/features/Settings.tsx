
"use client";

import React, { useState, useRef } from 'react';
import Image from 'next/image';
import { useAuth, useUser } from '@/firebase';
import { 
  ChevronRight, 
  Smartphone,
  Database,
  ShieldAlert,
  FileJson,
  Languages,
  LogOut,
  Mail,
  Cloud,
  Globe,
  Info,
  Key,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  UserPlus,
  LogIn,
  Download,
  School,
  UserCheck,
  ChevronLeft,
  Lock,
  Smartphone as Phone,
  UploadCloud,
  History,
  RotateCcw,
  Sparkles,
  BookOpen,
  Wand2,
  Trash2,
  RefreshCw
} from 'lucide-react';
import { MarathiStudentDirectoryModal } from '@/components/features/MarathiStudentDirectoryModal';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useSchoolData } from '@/hooks/use-school-data';
import { usePWA } from '@/components/providers/pwa-provider';
import { initiateSignOut, syncViaEmail } from '@/firebase/non-blocking-login';
import { clearFirestoreIndexedDb } from '@/firebase/services';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { SchoolRegistration } from './SchoolRegistration';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { ForgotPasswordModal } from './ForgotPasswordModal';

export function Settings({ 
  language, 
  setLanguage,
  schoolData: passedSchoolData 
}: { 
  language: 'English' | 'Marathi'; 
  setLanguage: (l: 'English' | 'Marathi') => void;
  schoolData?: any;
}) {
  const auth = useAuth();
  const { user } = useUser();
  const { toast } = useToast();
  const internalSchoolData = useSchoolData(!passedSchoolData);
  const schoolData = passedSchoolData || internalSchoolData;
  const { isOnline, isInstallable, isStandalone, installApp, triggerInstall, setIsInstallModalOpen } = usePWA();
  const restoreFileRef = useRef<HTMLInputElement>(null);
  
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isFixingNames, setIsFixingNames] = useState(false);
  const [authMode, setAuthMode] = useState<'sync' | 'login'>('sync');
  const [showRegistration, setShowRegistration] = useState(false);
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [confirmPinInput, setConfirmPinInput] = useState("");

  const currentPasscode = schoolData.data.schoolProfile?.passcode || (typeof window !== 'undefined' ? localStorage.getItem('wgb_app_pin_lock') : null);

  const handleSavePin = () => {
    if (!/^\d{4}$/.test(pinInput)) {
      toast({
        variant: "destructive",
        title: language === 'Marathi' ? "अवैध पिन!" : "Invalid PIN",
        description: language === 'Marathi' ? "कृपया केवळ ४ अंकी क्रमांक टाका." : "PIN must be exactly 4 digits."
      });
      return;
    }
    if (pinInput !== confirmPinInput) {
      toast({
        variant: "destructive",
        title: language === 'Marathi' ? "पिन जुळत नाही!" : "PIN Mismatch",
        description: language === 'Marathi' ? "दोन्ही पिन सारखे असणे आवश्यक आहे." : "Confirm PIN does not match."
      });
      return;
    }

    schoolData.updatePasscode(pinInput);
    setIsPinModalOpen(false);
    setPinInput("");
    setConfirmPinInput("");
    toast({
      title: language === 'Marathi' ? "सुरक्षा पिन सेट झाला! 🔒" : "Security PIN Set! 🔒",
      description: language === 'Marathi' ? "आता ॲप उघडताना हा ४ अंकी पिन विचारेल." : "App is now protected with your 4-digit PIN.",
      className: "bg-emerald-600 text-white font-bold"
    });
  };

  const handleRemovePin = () => {
    schoolData.updatePasscode("");
    setIsPinModalOpen(false);
    setPinInput("");
    setConfirmPinInput("");
    toast({
      title: language === 'Marathi' ? "पिन लॉक काढला 🔓" : "PIN Lock Removed 🔓",
      description: language === 'Marathi' ? "आता ॲप थेट उघडेल." : "App will now open directly without PIN prompt."
    });
  };
  
  const LOGO_INAPP = "/icon-512.png";

  const handleAutoFixMarathiNames = async () => {
    try {
      setIsFixingNames(true);
      const count = await schoolData.autoFixAllMarathiNames();
      toast({
        title: language === 'Marathi' ? "मराठी नावे अपडेट झाली!" : "Marathi Names Auto-Fixed!",
        description: language === 'Marathi' 
          ? `${count} विद्यार्थ्यांची मराठी नावे यशस्वीरित्या दुरुस्त व जतन केली.` 
          : `Successfully verified and generated Marathi names for ${count} students.`,
        className: "bg-emerald-600 text-white font-black"
      });
    } catch (e) {
      toast({
        title: "Sync Error",
        description: "Could not auto-fix Marathi names.",
        variant: "destructive"
      });
    } finally {
      setIsFixingNames(false);
    }
  };

  const [isRemovingDuplicates, setIsRemovingDuplicates] = useState(false);
  const [isClearingAllData, setIsClearingAllData] = useState(false);

  const handleClearAllData = async () => {
    const firstConfirm = confirm(
      language === 'Marathi'
        ? "चेतावणी: या क्रियेमुळे अ‍ॅपमधील सर्व विद्यार्थी, हजेरी, फिटनेस, आरोग्य व साहित्य डेटा कायमचा हटवला जाईल! पुढे जायचे का?"
        : "WARNING: This will permanently delete ALL students, attendance, fitness, health, and equipment data from your app and database! Continue?"
    );
    if (!firstConfirm) return;
    const secondConfirm = confirm(
      language === 'Marathi'
        ? "अंतिम खात्री: सर्व डेटा कायमचा हटवायचा का? (हा डेटा परत मिळवता येणार नाही)"
        : "FINAL CONFIRMATION: Permanently erase ALL app data? This cannot be undone."
    );
    if (!secondConfirm) return;

    try {
      setIsClearingAllData(true);
      const count = await schoolData.clearAllAppData();
      toast({
        title: language === 'Marathi' ? "सर्व डेटा यशस्वीरित्या हटवला!" : "All App Data Cleared!",
        description: language === 'Marathi'
          ? `सर्व स्थानिक व सर्व्हर नोंदी (${count}) स्वच्छ केल्या आहेत.`
          : `Cleared all local cache and ${count} database records.`,
        className: "bg-rose-600 text-white font-black",
      });
    } catch {
      toast({
        title: "Reset Error",
        description: "Could not clear all data.",
        variant: "destructive",
      });
    } finally {
      setIsClearingAllData(false);
    }
  };

  const handleRemoveDuplicates = async () => {
    try {
      setIsRemovingDuplicates(true);
      const removed = await schoolData.removeDuplicatePlayers();
      toast({
        title: removed > 0
          ? (language === 'Marathi' ? `${removed} डुप्लिकेट नोंदी काढल्या! ✅` : `Removed ${removed} Duplicate Entries! ✅`)
          : (language === 'Marathi' ? "कोणत्याही डुप्लिकेट नोंदी आढळल्या नाहीत." : "No duplicate entries found."),
        className: "bg-emerald-600 text-white font-black",
      });
    } catch {
      toast({
        title: "Cleanup Error",
        description: "Could not remove duplicate entries.",
        variant: "destructive",
      });
    } finally {
      setIsRemovingDuplicates(false);
    }
  };

  const [pendingRestoreData, setPendingRestoreData] = useState<any>(null);
  const [isRestoring, setIsRestoring] = useState(false);

  const handleManualExport = () => {
    schoolData.exportBackupData();
    toast({
      title: language === 'Marathi' ? "डेटा एक्सपोर्ट झाला ✅" : "Consolidated Registry Exported ✅",
      description: language === 'Marathi' ? "तुमच्या शाळेचा संपूर्ण डेटा JSON फाईलमध्ये जतन केला आहे." : "A complete institutional JSON backup has been generated."
    });
  };

  const handleRestoreImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (!json || typeof json !== 'object') throw new Error("Invalid format");
        
        setIsRestoring(true);
        const res = await schoolData.importBackupData(json);
        setIsRestoring(false);

        if (res.success) {
          const countSummary = Object.entries(res.importedCounts)
            .map(([name, count]) => `${name}: ${count}`)
            .join(', ');

          toast({ 
            title: language === 'Marathi' ? "डेटा यशस्वीरित्या रिस्टोअर झाला! 🎉" : "Registry Restored Successfully! 🎉", 
            description: `${language === 'Marathi' ? 'एकूण नोंदी' : 'Total Records'}: ${res.totalRecords} (${countSummary})`,
            className: "bg-emerald-600 text-white font-black"
          });
        } else {
          toast({
            title: language === 'Marathi' ? "रिस्टोअर त्रुटी" : "Restore Error",
            description: res.errors?.join('; ') || "Unknown error",
            variant: "destructive"
          });
        }
      } catch (err: any) {
        setIsRestoring(false);
        toast({ 
          title: "Import Error", 
          description: "The selected file is not a valid WGB Registry backup JSON.", 
          variant: "destructive" 
        });
      }
    };
    reader.readAsText(file);
    if (restoreFileRef.current) restoreFileRef.current.value = "";
  };


  /**
   * toggleRotation - Hardware-Level Orientation Controller
   * Programmatically rotates the application view.
   */
  const toggleRotation = async () => {
    try {
      if (typeof window !== 'undefined' && window.screen?.orientation) {
        const orientation = window.screen.orientation;
        if (orientation.type.startsWith('portrait')) {
          await (orientation as any).lock('landscape').catch(() => {
             orientation.unlock();
             toast({ title: "Rotation Enabled", description: "Turn device to rotate view." });
          });
          toast({ title: "Landscape Active", description: "App locked to wide view." });
        } else {
          await (orientation as any).lock('portrait').catch(() => {
             orientation.unlock();
          });
          toast({ title: "Portrait Active", description: "App locked to tall view." });
        }
      } else {
        throw new Error("API Not Supported");
      }
    } catch (e) {
      toast({ title: "System Restricted", description: "Orientation lock requires Standalone PWA mode.", variant: "destructive" });
    }
  };

  const handleAuthAction = async () => {
    if (!auth) return;
    if (!emailInput.includes('@')) {
      toast({ title: "Invalid Email", variant: "destructive" });
      return;
    }
    if (passwordInput.length < 6) {
      toast({ title: "Short Password", variant: "destructive" });
      return;
    }
    
    try {
      setIsSyncing(true);
      await syncViaEmail(auth, emailInput.trim().toLowerCase(), passwordInput);
      toast({ title: "Identity Verified", className: "bg-primary text-white" });
    } catch (error: any) {
      toast({ title: "Sync Error", variant: "destructive" });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleLogout = async () => {
    if (!auth) return;
    try {
      await initiateSignOut(auth);
      window.location.href = "/";
    } catch (error) {
      toast({ title: "Logout Error", variant: "destructive" });
    }
  };

  const SettingsItem = ({ icon: Icon, color, label, value, onClick, sublabel, disabled, accessory }: any) => (
    <div 
      className={cn(
        "w-full text-left group disabled:opacity-50 p-4 border-b last:border-0 flex items-center justify-between transition-all active:bg-muted/50 cursor-pointer",
        (!onClick || disabled) && "cursor-default active:bg-white"
      )}
      onClick={disabled ? undefined : onClick}
    >
      <div className="flex items-center gap-3">
        <div className={cn("p-2 rounded-xl text-white transition-transform group-active:scale-90 shadow-sm", color)}>
          {Icon ? <Icon className="w-5 h-5" /> : <div className="w-5 h-5" />}
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-bold text-foreground">{label}</span>
          {sublabel && <span className="text-[9px] font-bold text-muted-foreground uppercase leading-none mt-1 tracking-wider">{sublabel}</span>}
        </div>
      </div>
      <div className="flex items-center gap-2">
        {value && <span className="text-xs font-black text-primary uppercase bg-primary/5 px-2 py-1 rounded-md">{value}</span>}
        {accessory && accessory}
        {onClick && !accessory && !disabled && <ChevronRight className="w-4 h-4 text-muted-foreground/40 group-active:translate-x-1 transition-transform" />}
      </div>
    </div>
  );

  if (showRegistration) {
    return (
      <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
        <Button variant="ghost" onClick={() => setShowRegistration(false)} className="font-black uppercase text-xs tracking-widest text-primary mb-2">
          <ChevronLeft className="w-4 h-4 mr-2" /> Back to Settings
        </Button>
        <SchoolRegistration store={schoolData} />
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
      <div className="text-center space-y-3 py-6">
        <div className="w-24 h-24 rounded-3xl shadow-2xl overflow-hidden relative mx-auto mb-4 border-4 border-white bg-white flex items-center justify-center p-1.5">
          <Image src={LOGO_INAPP} alt="Logo" width={96} height={96} unoptimized className="object-contain w-full h-full" />
        </div>
        <h2 className="text-3xl font-black text-primary tracking-tight uppercase">Hub Control v6.0</h2>
        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.4em] opacity-60">Registry Engine v6.0.0 Stable</p>
      </div>

      <div className="space-y-6">
        {!isStandalone && (
          <div className="bg-primary/5 border-2 border-primary/20 p-6 rounded-[2.5rem] shadow-lg animate-in zoom-in-95 duration-500">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center shadow-xl">
                <Download className="text-white w-8 h-8 animate-bounce" />
              </div>
              <div className="space-y-1">
                <h3 className="font-black text-primary uppercase tracking-tight">
                  {language === 'Marathi' ? "मोबाईल / डेस्कटॉप ॲप इन्स्टॉल करा" : "Install App on Device"}
                </h3>
                <p className="text-xs font-medium text-muted-foreground max-w-[250px] mx-auto leading-relaxed">
                  {language === 'Marathi' ? "थेट फोनवर ॲपप्रमाणे चालवण्यासाठी इन्स्टॉल करा." : "Install directly on your phone or PC for instant 1-tap access."}
                </p>
              </div>
              <Button onClick={triggerInstall} className="w-full h-14 bg-primary text-white rounded-2xl font-black uppercase tracking-widest shadow-xl active-scale">
                {language === 'Marathi' ? "आत्ताच इन्स्टॉल करा (Install Now)" : "Install Now"}
              </Button>
            </div>
          </div>
        )}

        {/* 📅 ACADEMIC YEAR SELECTOR */}
        <div className="space-y-2">
          <label className="px-5 text-[10px] font-black text-muted-foreground uppercase tracking-widest flex items-center gap-2">
            <School className="w-3 h-3 text-primary" /> {language === 'Marathi' ? "शैक्षणिक वर्ष (Academic Year)" : "Academic Year"}
          </label>
          <div className="rounded-[2rem] overflow-hidden bg-white border shadow-sm p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-black text-xs">
                📅
              </div>
              <div>
                <p className="font-black text-xs text-slate-800">
                  {language === 'Marathi' ? "सक्रिय शैक्षणिक वर्ष" : "Active Academic Year"}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {language === 'Marathi' ? "हजेरी, फिटनेस व नोंदी या वर्षासाठी दिसतील" : "Records scoped to this session"}
                </p>
              </div>
            </div>
            <select
              value={schoolData.selectedYear}
              onChange={(e) => {
                schoolData.setSelectedYear(e.target.value);
                toast({
                  title: language === 'Marathi' ? "शैक्षणिक वर्ष बदलले" : "Academic Year Changed",
                  description: `${e.target.value} ${language === 'Marathi' ? 'सक्रिय केले आहे.' : 'is now active.'}`
                });
              }}
              aria-label={language === 'Marathi' ? "शैक्षणिक वर्ष निवडा" : "Select Academic Year"}
              className="bg-slate-50 border-2 border-slate-200 text-slate-900 font-black text-xs rounded-xl px-3 py-2 outline-none focus:border-primary"
            >
              {schoolData.availableAcademicYears.map((year: string) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 🏥 DATA HEALTH & SYSTEM STATUS */}
        <div className="space-y-2">
          <label className="px-5 text-[10px] font-black text-muted-foreground uppercase tracking-widest flex items-center gap-2">
            <Database className="w-3 h-3 text-primary" /> {language === 'Marathi' ? "डेटा स्थिती व सिस्टीम स्टेटस" : "Data Health & System Status"}
          </label>
          <div className="rounded-[2.5rem] bg-gradient-to-br from-slate-900 via-slate-950 to-primary/40 text-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <span className={`w-3 h-3 rounded-full ${isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'}`} />
                <span className="font-black text-xs uppercase tracking-wider">
                  {isOnline ? (language === 'Marathi' ? "ऑनलाइन सिंक सक्रिय (Online)" : "Cloud Online") : (language === 'Marathi' ? "ऑफलाइन मोड (Offline)" : "Offline Mode")}
                </span>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={!isOnline || schoolData.isSyncing}
                onClick={() => {
                  schoolData.syncOfflineAttendance();
                  toast({ title: language === 'Marathi' ? "सिंक सुरू आहे..." : "Syncing..." });
                }}
                className="h-8 text-xs font-black bg-white/10 hover:bg-white/20 text-white border-white/20 rounded-xl"
              >
                {schoolData.isSyncing ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <RotateCcw className="w-3 h-3 mr-1" />}
                {language === 'Marathi' ? "आत्ता सिंक करा" : "Sync Now"}
              </Button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-white/5 p-2.5 rounded-2xl border border-white/10">
                <p className="text-base font-black text-emerald-400">{schoolData.data.players.length}</p>
                <p className="text-[9px] text-slate-300 font-bold uppercase">{language === 'Marathi' ? "विद्यार्थी" : "Students"}</p>
              </div>
              <div className="bg-white/5 p-2.5 rounded-2xl border border-white/10">
                <p className="text-base font-black text-amber-400">{Object.keys(schoolData.data.attendance || {}).length}</p>
                <p className="text-[9px] text-slate-300 font-bold uppercase">{language === 'Marathi' ? "हजेरी" : "Attendance"}</p>
              </div>
              <div className="bg-white/5 p-2.5 rounded-2xl border border-white/10">
                <p className="text-base font-black text-blue-400">{schoolData.data.equipmentList?.length || 0}</p>
                <p className="text-[9px] text-slate-300 font-bold uppercase">{language === 'Marathi' ? "साहित्य" : "Equipment"}</p>
              </div>
            </div>

            {schoolData.pendingSyncCount > 0 && (
              <div className="bg-amber-500/20 border border-amber-500/30 p-2.5 rounded-xl flex items-center justify-between text-xs text-amber-200">
                <span>⚠️ {schoolData.pendingSyncCount} {language === 'Marathi' ? "नोंदी ऑफलाइन जतन आहेत (सिंक बाकी)" : "pending offline records"}</span>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <label className="px-5 text-[10px] font-black text-muted-foreground uppercase tracking-widest flex items-center gap-2">
            <UserCheck className="w-3 h-3 text-primary" /> Institutional Profile
          </label>
          <div className="rounded-[2rem] overflow-hidden bg-white border shadow-sm">
            <SettingsItem icon={School} color="bg-primary" label="Teacher & School Profile" sublabel="Configure Instructor Details" onClick={() => setShowRegistration(true)} />
          </div>
        </div>

        <div className="space-y-2">
          <label className="px-5 text-[10px] font-black text-muted-foreground uppercase tracking-widest flex items-center gap-2">
            <ShieldAlert className="w-3 h-3 text-primary" /> Data & Safety
          </label>
          <div className="rounded-[2rem] overflow-hidden bg-white border shadow-sm">
            <SettingsItem 
              icon={ShieldAlert} 
              color="bg-emerald-600" 
              label={language === 'Marathi' ? "डुप्लिकेट विद्यार्थी व नोंदी काढा" : "Remove Duplicate Names & Entries"} 
              sublabel={language === 'Marathi' ? "ॲपमधील सर्व डुप्लिकेट विद्यार्थी कायमचे स्वच्छ करा" : "Scan & delete duplicate student records from database"} 
              onClick={handleRemoveDuplicates}
              disabled={isRemovingDuplicates}
            />
            <SettingsItem 
              icon={Trash2} 
              color="bg-rose-600" 
              label={language === 'Marathi' ? "सर्व डेटा कायमचा हटवा (Factory Reset)" : "Delete All App Data (Factory Reset)"} 
              sublabel={language === 'Marathi' ? "सर्व विद्यार्थी, हजेरी, फिटनेस व कॅशे डेटा कायमचा साफ करा" : "Permanently wipe all Firestore records, local cache & offline data"} 
              onClick={handleClearAllData}
              disabled={isClearingAllData}
            />
            <SettingsItem 
              icon={Sparkles} 
              color="bg-amber-500" 
              label={language === 'Marathi' ? "मराठी नावे आपोआप दुरुस्त करा" : "Auto-Fix & Guess Marathi Names"} 
              sublabel={language === 'Marathi' ? "सर्व विद्यार्थ्यांची मराठी नावे तपासा व अचूक भरा" : "1-Click Devanagari typo-fix & generator"} 
              onClick={handleAutoFixMarathiNames}
              disabled={isFixingNames}
            />
            <SettingsItem 
              icon={Lock} 
              color="bg-rose-500" 
              label={language === 'Marathi' ? "ॲप सुरक्षा पिन लॉक (PIN Lock)" : "App Security PIN Lock"} 
              sublabel={currentPasscode ? (language === 'Marathi' ? "४ अंकी पिन सक्रिय आहे (सुरक्षित)" : "4-digit PIN is active (Protected)") : (language === 'Marathi' ? "ॲप सुरक्षित ठेवण्यासाठी पिन सेट करा" : "Set a 4-digit PIN to lock app")} 
              value={currentPasscode ? (language === 'Marathi' ? "सक्रिय (ON)" : "ACTIVE") : (language === 'Marathi' ? "बंद (OFF)" : "DISABLED")}
              onClick={() => {
                setPinInput("");
                setConfirmPinInput("");
                setIsPinModalOpen(true);
              }} 
            />
            <SettingsItem icon={FileJson} color="bg-indigo-500" label="Export Registry" sublabel="Generate JSON Backup" onClick={handleManualExport} />
            <SettingsItem 
              icon={UploadCloud} 
              color="bg-emerald-500" 
              label="Restore from Backup" 
              sublabel="Upload Institutional JSON" 
              onClick={() => restoreFileRef.current?.click()} 
            />
            <input type="file" ref={restoreFileRef} hidden accept=".json" onChange={handleRestoreImport} />
            <SettingsItem icon={Database} color="bg-blue-500" label="Registry Status" value={isOnline ? "Online" : "Offline"} sublabel="Real-time cloud sync status" />
          </div>
        </div>

        <div className="space-y-2">
          <label className="px-5 text-[10px] font-black text-muted-foreground uppercase tracking-widest flex items-center gap-2">
            <Smartphone className="w-3 h-3 text-primary" /> System Controls
          </label>
          <div className="rounded-[2rem] overflow-hidden bg-white border shadow-sm">
             <SettingsItem icon={RotateCcw} color="bg-orange-600" label="Rotate Application View" sublabel="Toggle Landscape/Portrait" onClick={toggleRotation} />
             <SettingsItem 
               icon={Phone} 
               color="bg-orange-500" 
               label="Native Hub Status" 
               sublabel={isStandalone ? "Installed (Standalone Mode)" : isInstallable ? "Ready to Install" : "Running on Web"} 
               value={isStandalone ? "Installed" : "Install App"} 
               onClick={!isStandalone ? triggerInstall : undefined} 
             />
             <SettingsItem
               icon={RefreshCw}
               color="bg-rose-500"
               label={language === 'Marathi' ? "लोकल डेटाबेस कॅश दुरुस्त करा" : "Repair Local Database Cache"}
               sublabel={language === 'Marathi' ? "IndexedDB कॅश साफ करून ॲप रीलोड करा" : "Purge corrupted IndexedDB cache & reload fresh"}
               onClick={async () => {
                 toast({
                   title: language === 'Marathi' ? "कॅश दुरुस्ती सुरू..." : "Repairing Local Cache...",
                   description: language === 'Marathi' ? "लोकल डेटाबेस साफ करून ॲप रीफ्रेश होत आहे." : "Purging local cache and reloading...",
                 });
                 await clearFirestoreIndexedDb();
                 setTimeout(() => {
                   window.location.reload();
                 }, 400);
               }}
             />
             <SettingsItem icon={CheckCircle2} color="bg-primary" label="App Build Version" value="v6.0.0 (Build 6)" sublabel="Waghamba Sports & Health Hub v6" />
          </div>
        </div>

        {user?.isAnonymous ? (
          <Alert className="bg-amber-50 border-amber-200 rounded-[2rem] p-6 shadow-sm">
            <Info className="h-5 w-5 text-amber-600" />
            <AlertTitle className="text-amber-800 font-black uppercase text-xs tracking-widest">Local Mode Active</AlertTitle>
            <AlertDescription className="text-amber-700/80 text-xs font-medium mt-1 leading-relaxed">
              Records are currently stored only on this device. Link your data to a Cloud Identity below.
            </AlertDescription>
          </Alert>
        ) : (
          <div className="bg-emerald-50 border-2 border-emerald-100 p-6 rounded-[2rem] flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-4">
               <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center shadow-lg"><CheckCircle2 className="text-emerald-600 w-6 h-6" /></div>
                <div>
                  <p className="font-black text-emerald-900 uppercase text-sm">Cloud Identity Linked</p>
                  <p className="text-[10px] font-bold text-emerald-700/80 uppercase truncate max-w-[180px]">
                    {user?.phoneNumber || user?.email || (typeof window !== 'undefined' && localStorage.getItem('wgb_otp_auth_user')) || "Phone Verified"}
                  </p>
                </div>
            </div>
            <button onClick={handleLogout} className="text-emerald-700 hover:text-destructive font-black text-[10px] uppercase">Sign Out</button>
          </div>
        )}

        {user?.isAnonymous && (
          <div className="space-y-2">
            <label className="px-5 text-[10px] font-black text-muted-foreground uppercase tracking-widest flex items-center gap-2">
              <Cloud className="w-3 h-3 text-primary" /> Identity Synchronization
            </label>
            <div className="rounded-[2rem] overflow-hidden bg-white border shadow-sm p-6 space-y-6">
              <div className="flex bg-muted/50 p-1 rounded-xl">
                <button onClick={() => setAuthMode('sync')} className={cn("flex-1 py-2 text-[10px] font-black uppercase rounded-lg transition-all", authMode === 'sync' ? "bg-white text-primary shadow-sm" : "text-muted-foreground")}>Register</button>
                <button onClick={() => setAuthMode('login')} className={cn("flex-1 py-2 text-[10px] font-black uppercase rounded-lg transition-all", authMode === 'login' ? "bg-white text-primary shadow-sm" : "text-muted-foreground")}>Log In</button>
              </div>
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-primary uppercase ml-1">Institutional Email</label>
                  <Input 
                    placeholder="teacher@waghamba.com" 
                    className="h-14 rounded-2xl border-2 font-bold" 
                    value={emailInput} 
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmailInput(e.target.value)} 
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between ml-1">
                    <label className="text-[10px] font-black text-primary uppercase">Password</label>
                    <button
                      type="button"
                      onClick={() => setIsForgotPasswordOpen(true)}
                      className="text-[10px] font-black uppercase text-blue-600 hover:underline tracking-wider"
                    >
                      {language === 'Marathi' ? "पासवर्ड विसरलात?" : "Forgot Password?"}
                    </button>
                  </div>
                  <div className="relative">
                    <Input 
                      type={showPassword ? "text" : "password"} 
                      placeholder="••••••••" 
                      className="h-14 rounded-2xl border-2 font-bold" 
                      value={passwordInput} 
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPasswordInput(e.target.value)} 
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground/40">{showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}</button>
                  </div>
                </div>
                <Button onClick={handleAuthAction} disabled={isSyncing} className="w-full h-14 rounded-2xl bg-primary text-white font-black uppercase text-xs tracking-widest shadow-lg">
                  {isSyncing ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : authMode === 'sync' ? 'Register Institutional Identity' : 'Log In to Hub'}
                </Button>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <label className="px-5 text-[10px] font-black text-muted-foreground uppercase tracking-widest">Interface Settings</label>
          <div className="rounded-[2rem] overflow-hidden bg-white border shadow-sm">
            <SettingsItem icon={Languages} color="bg-purple-500" label="System Language" sublabel="Select primary display language" accessory={
              <div className="flex items-center gap-1 bg-primary/5 p-1 rounded-full border border-primary/10">
                <Button variant={language === 'Marathi' ? "default" : "ghost"} size="sm" onClick={(e: React.MouseEvent) => { e.stopPropagation(); setLanguage('Marathi'); }} className="h-7 rounded-full font-black text-[9px] px-3">मराठी</Button>
                <Button variant={language === 'English' ? "default" : "ghost"} size="sm" onClick={(e: React.MouseEvent) => { e.stopPropagation(); setLanguage('English'); }} className="h-7 rounded-full font-black text-[9px] px-3">EN</Button>
              </div>
            } />
          </div>
        </div>
      </div>

      <ForgotPasswordModal 
        isOpen={isForgotPasswordOpen} 
        onClose={() => setIsForgotPasswordOpen(false)} 
        defaultEmail={emailInput}
        language={language}
      />

      {/* 🔒 App PIN Lock Configuration Modal */}
      <Dialog open={isPinModalOpen} onOpenChange={setIsPinModalOpen}>
        <DialogContent className="sm:max-w-[420px] rounded-[2.5rem] p-0 overflow-hidden border-none shadow-3xl bg-white">
          <DialogHeader className="bg-gradient-to-br from-slate-900 via-primary to-slate-950 p-6 text-white text-left">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center backdrop-blur-md border border-white/20">
                <Lock className="w-6 h-6 text-amber-400" />
              </div>
              <div>
                <DialogTitle className="text-lg font-black uppercase tracking-tight text-white">
                  {language === 'Marathi' ? "ॲप सुरक्षा पिन लॉक" : "App Security PIN Lock"}
                </DialogTitle>
                <p className="text-[10px] font-bold text-white/70 uppercase tracking-widest mt-0.5">
                  {currentPasscode 
                    ? (language === 'Marathi' ? "सध्या पिन सक्रिय आहे" : "PIN Lock Currently Active") 
                    : (language === 'Marathi' ? "नवीन ४ अंकी पिन सेट करा" : "Set New 4-Digit Security PIN")}
                </p>
              </div>
            </div>
          </DialogHeader>

          <div className="p-6 space-y-4 text-left">
            <div className="space-y-1">
              <label className="text-[11px] font-black uppercase text-slate-700 tracking-wider">
                {language === 'Marathi' ? "४ अंकी सुरक्षा पिन (New 4-Digit PIN)" : "New 4-Digit PIN"}
              </label>
              <Input
                type="password"
                maxLength={4}
                placeholder="••••"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                className="h-14 text-center text-2xl tracking-[0.5em] font-black rounded-2xl border-2"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-black uppercase text-slate-700 tracking-wider">
                {language === 'Marathi' ? "पिन पुन्हा टाका (Confirm PIN)" : "Confirm PIN"}
              </label>
              <Input
                type="password"
                maxLength={4}
                placeholder="••••"
                value={confirmPinInput}
                onChange={(e) => setConfirmPinInput(e.target.value.replace(/\D/g, ''))}
                className="h-14 text-center text-2xl tracking-[0.5em] font-black rounded-2xl border-2"
              />
            </div>

            <p className="text-[10px] font-medium text-muted-foreground leading-relaxed">
              {language === 'Marathi'
                ? "हा पिन सेट केल्यावर ॲप उघडताना ४ अंकी पिन विचारला जाईल, ज्यामुळे तुमचा शाळेचा डेटा सुरक्षित राहील."
                : "Setting a PIN protects student attendance, fitness tests, and records when opening the app."}
            </p>
          </div>

          <DialogFooter className="p-4 bg-slate-50 border-t flex flex-col gap-2 sm:flex-col">
            <Button
              onClick={handleSavePin}
              className="w-full h-12 rounded-xl bg-primary text-white font-black uppercase text-xs tracking-wider shadow-md active-scale"
            >
              {language === 'Marathi' ? "पिन जतन करा (Save PIN)" : "Save PIN"}
            </Button>

            {currentPasscode && (
              <Button
                onClick={handleRemovePin}
                variant="destructive"
                className="w-full h-11 rounded-xl font-black uppercase text-xs tracking-wider"
              >
                {language === 'Marathi' ? "पिन लॉक बंद करा (Disable PIN)" : "Disable PIN Lock"}
              </Button>
            )}

            <Button
              onClick={() => setIsPinModalOpen(false)}
              variant="outline"
              className="w-full h-11 rounded-xl font-bold uppercase text-xs text-slate-600"
            >
              {language === 'Marathi' ? "रद्द करा (Cancel)" : "Cancel"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
