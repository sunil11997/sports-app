"use client";

import { useMemo, useState, useEffect, useCallback, useRef } from "react";
import { collection, doc, query, where, onSnapshot, getDocs, deleteDoc, writeBatch } from "firebase/firestore";
import { useFirestore, useDoc, useMemoFirebase, useUser, useCollection } from "@/firebase";
import type {
  Player,
  AttendanceRecord,
  FitnessAssessment,
  SportSkill,
  HealthIncident,
  SchoolProfile,
  ExamLabels,
  PerformanceLabels,
  TacticalEvent,
  GoalRecord,
  EquipmentItem,
  EquipmentIssueRecord,
  IndentItem,
  UserRole,
  SchoolMembership,
} from "@/lib/types";
import {
  setDocumentNonBlocking,
  updateDocumentNonBlocking,
  deleteDocumentNonBlocking,
} from "@/firebase/non-blocking-updates";
import { guessMarathiName } from "@/lib/utils";
import { WAGHAMBA_STUDENTS_DATA } from "@/data/waghambaStudents";
import { correctMarathiFullName, cleanLegacyMarathiText } from "@/lib/marathiNameHelper";
import { deduplicatePlayers } from "@/lib/student-audit-utils";
import {
  getCurrentAcademicYear,
  getAvailableAcademicYears,
  getIndiaLocalDateString,
} from "@/lib/date-utils";
import {
  generateFullBackupData,
  downloadBackupJson,
  executeRestore,
  type RestoreSummary,
} from "@/lib/backup-restore";
import { generateId } from "@/lib/id-generator";
import {
  enqueueMutation,
  processOfflineQueue,
  migrateLegacyLocalStorageQueue,
  getPendingMutationsCount,
  type SyncStatusEvent,
} from "@/lib/offline-queue";

const OFFLINE_ATTENDANCE_KEY = "wgb_offline_attendance_queue";
const OFFLINE_EQUIPMENT_KEY = "wgb_offline_equipment_stock";

function safePersistLocalOverrides(data: Record<string, any>) {
  if (typeof window === "undefined") return;
  try {
    const safeCopy: Record<string, any> = {};
    for (const [k, v] of Object.entries(data)) {
      if (v && typeof v === "object") {
        const { photoUrl, aadharPhotoUrl, ...rest } = v as any;
        safeCopy[k] = {
          ...rest,
          photoUrl: typeof photoUrl === "string" && photoUrl.length > 50000 ? "" : photoUrl,
          aadharPhotoUrl: typeof aadharPhotoUrl === "string" && aadharPhotoUrl.length > 50000 ? "" : aadharPhotoUrl,
        };
      } else {
        safeCopy[k] = v;
      }
    }
    localStorage.setItem("wgb_local_players_overrides", JSON.stringify(safeCopy));
  } catch (e) {
    console.warn("WGB Local storage write notice:", e);
  }
}

/**
 * useSchoolData - Institutional Registry Engine v6.3.0
 * Hardened for dynamic Academic Years (IST), Firestore Equipment collections, complete Backup/Restore,
 * and persistent IndexedDB offline mutation queue with real-time status events.
 */
export function useSchoolData(isActive: boolean = true, activeTabScope?: string) {
  const db = useFirestore();
  const { user } = useUser();
  const syncLockRef = useRef(false);

  const [selectedYear, setSelectedYear] = useState<string>(() => getCurrentAcademicYear());
  const [isSyncing, setIsSyncing] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  // Optimistic local cache for instant UI feedback on low-RAM & offline devices
  const [localPlayersOverrides, setLocalPlayersOverrides] = useState<Record<string, any>>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("wgb_local_players_overrides");
        if (raw) return JSON.parse(raw);
      } catch (e) {}
    }
    return {};
  });

  const [attendance, setAttendanceData] = useState<AttendanceRecord>({});
  const [fitness, setFitnessData] = useState<Record<string, FitnessAssessment>>({});
  const [fitnessHistory, setFitnessHistory] = useState<Record<string, FitnessAssessment[]>>({});
  const [sportSkills, setSportSkillsData] = useState<Record<string, SportSkill>>({});
  const [skillsHistory, setSkillsHistory] = useState<Record<string, (SportSkill & { sportName: string })[]>>({});
  const [gameRules, setGameRulesData] = useState<Record<string, any>>({});
  const [examConfigs, setExamConfigs] = useState<Record<string, ExamLabels>>({});
  const [performanceConfigs, setPerformanceConfigs] = useState<Record<string, PerformanceLabels>>({});
  const [dailyReadiness, setDailyReadinessData] = useState<Record<string, any>>({});
  const [tacticalEvents, setTacticalEventsData] = useState<TacticalEvent[]>([]);
  const [goals, setGoalsData] = useState<GoalRecord[]>([]);
  const [reportPhotos, setReportPhotosData] = useState<Record<string, any[]>>({});
  const [dailySummaries, setDailySummariesData] = useState<Record<string, { summary: string; weather: string }>>({});
  const [drillCompletions, setDrillCompletionsData] = useState<Record<string, boolean>>({});
  const [teamPlans, setTeamPlans] = useState<Record<string, any>>({});
  const [drillCompletionsRaw, setDrillCompletionsRaw] = useState<any[]>([]);

  // Equipment Collections
  const [equipmentList, setEquipmentListData] = useState<EquipmentItem[]>([]);
  const [equipmentIssues, setEquipmentIssuesData] = useState<EquipmentIssueRecord[]>([]);
  const [equipmentIndents, setEquipmentIndentsData] = useState<IndentItem[]>([]);

  // 1. Server-side Active Membership & Tenant Resolution
  const memberQuery = useMemoFirebase(() => {
    if (!user || !db || !isActive) return null;
    return query(
      collection(db, "school_members"),
      where("userId", "==", user.uid),
      where("status", "==", "active")
    );
  }, [db, user, isActive]);
  const { data: userMemberships } = useCollection<SchoolMembership>(memberQuery);

    const activeMembership = userMemberships?.[0] || null;
  const activeSchoolId = activeMembership?.schoolId || user?.uid || null;
  const currentRole: UserRole = (activeMembership?.role as UserRole) || (activeSchoolId === user?.uid ? "admin" : "viewer");
  const targetSchoolId = activeSchoolId || user?.uid || null;

  // Memoized Firebase References
  const schoolDocRef = useMemoFirebase(
    () => (activeSchoolId && db && isActive ? doc(db, "schools", activeSchoolId) : null),
    [db, activeSchoolId, isActive]
  );
  const { data: schoolProfile, isLoading: schoolsLoading } = useDoc<SchoolProfile>(schoolDocRef);
  const [localSchoolProfile, setLocalSchoolProfile] = useState<Partial<SchoolProfile>>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("wgb_local_school_profile");
        if (saved) return JSON.parse(saved);
      } catch (e) {}
    }
    return {};
  });

  const playersQuery = useMemoFirebase(() => {
    if (!activeSchoolId || !db || !isActive) return null;
    return query(collection(db, "players"), where("schoolId", "==", activeSchoolId));
  }, [db, activeSchoolId, isActive]);
  const { data: allPlayers, isLoading: playersLoading } = useCollection<Player>(playersQuery);

  const incidentsQuery = useMemoFirebase(() => {
    if (!activeSchoolId || !db || !isActive) return null;
    return query(
      collection(db, "all_health_incidents"),
      where("schoolId", "==", activeSchoolId),
      where("academicYear", "==", selectedYear)
    );
  }, [db, activeSchoolId, selectedYear, isActive]);
  const { data: healthIncidents } = useCollection<HealthIncident>(incidentsQuery);

  const activitiesQuery = useMemoFirebase(() => {
    if (!activeSchoolId || !db || !isActive) return null;
    return query(
      collection(db, "school_activities"),
      where("schoolId", "==", activeSchoolId),
      where("academicYear", "==", selectedYear)
    );
  }, [db, activeSchoolId, selectedYear, isActive]);
  const { data: schoolActivities } = useCollection(activitiesQuery);

  // Sync Offline Attendance Queue via IndexedDB
  const syncOfflineAttendance = useCallback(async () => {
    if (!user || !db || !navigator.onLine || syncLockRef.current) return;

    syncLockRef.current = true;
    setIsSyncing(true);

    try {
      // 1. Migrate any legacy localStorage items if found
      await migrateLegacyLocalStorageQueue(targetSchoolId || user.uid, selectedYear);

      // 2. Process persistent IndexedDB queue
      await processOfflineQueue(db, (count) => {
        setPendingCount(count);
      });

      const count = await getPendingMutationsCount();
      setPendingCount(count);
    } catch (error) {
      console.warn("WGB: Offline sync retry needed:", error);
    } finally {
      setIsSyncing(false);
      syncLockRef.current = false;
    }
  }, [db, user, targetSchoolId, selectedYear]);

  // Firestore Real-time Subscriptions
  useEffect(() => {
    if (!user || !db || !isActive || !targetSchoolId) return;

    const handleSync = () => syncOfflineAttendance();
    const handleStatus = (e: any) => {
      if (e?.detail) {
        if (typeof e.detail.pendingCount === "number") setPendingCount(e.detail.pendingCount);
        if (typeof e.detail.isSyncing === "boolean") setIsSyncing(e.detail.isSyncing);
      }
    };
    window.addEventListener("online", handleSync);
    window.addEventListener("wgb-offline-sync-status", handleStatus);
    handleSync();

    const today = getIndiaLocalDateString();
    const unsubs = [
      onSnapshot(
        query(
          collection(db, "attendance_registry"),
          where("schoolId", "==", targetSchoolId),
          where("academicYear", "==", selectedYear)
        ),
        (snapshot) => {
          const newAtt: AttendanceRecord = {};
          snapshot.docs.forEach((doc) => {
            const d = doc.data();
            const sessionSuffix = d.session ? `_${d.session}` : "_Morning";
            newAtt[`${d.playerId}_${d.date}${sessionSuffix}`] = d.status;
          });
          const queueStr = localStorage.getItem(OFFLINE_ATTENDANCE_KEY);
          if (queueStr) {
            const queue = JSON.parse(queueStr);
            setAttendanceData({ ...newAtt, ...queue });
            setPendingCount(Object.keys(queue).length);
          } else {
            setAttendanceData(newAtt);
          }
        }
      ),
      onSnapshot(
        query(
          collection(db, "fitness_registry"),
          where("schoolId", "==", targetSchoolId),
          where("academicYear", "==", selectedYear)
        ),
        (snapshot) => {
          const latestMap: Record<string, FitnessAssessment> = {};
          const historyMap: Record<string, FitnessAssessment[]> = {};
          snapshot.docs.forEach((doc) => {
            const data = doc.data() as FitnessAssessment;
            const pId = data.playerId;
            if (!pId) return;
            if (
              !latestMap[pId] ||
              (data.updatedAt &&
                latestMap[pId].updatedAt &&
                new Date(data.updatedAt) > new Date(latestMap[pId].updatedAt!))
            ) {
              latestMap[pId] = data;
            }
            if (!historyMap[pId]) historyMap[pId] = [];
            historyMap[pId].push({
              ...data,
              date: data.date || data.updatedAt?.split("T")[0],
            });
          });
          setFitnessData(latestMap);
          setFitnessHistory(historyMap);
        }
      ),
      onSnapshot(
        query(
          collection(db, "skills_registry"),
          where("schoolId", "==", targetSchoolId),
          where("academicYear", "==", selectedYear)
        ),
        (snapshot) => {
          const skillsMap: Record<string, SportSkill> = {};
          snapshot.docs.forEach((doc) => {
            const data = doc.data() as SportSkill;
            const pId = data.playerId;
            if (!pId) return;
            const key = `${pId}_${data.sportName}`;
            if (
              !skillsMap[key] ||
              (data.lastUpdated &&
                skillsMap[key].lastUpdated &&
                new Date(data.lastUpdated) > new Date(skillsMap[key].lastUpdated!))
            ) {
              skillsMap[key] = data;
            }
          });
          setSportSkillsData(skillsMap);
        }
      ),
      onSnapshot(
        query(
          collection(db, "readiness_registry"),
          where("schoolId", "==", targetSchoolId),
          where("date", "==", today)
        ),
        (snapshot) => {
          const map: Record<string, any> = {};
          snapshot.docs.forEach((doc) => {
            const d = doc.data();
            map[d.playerId] = d;
          });
          setDailyReadinessData(map);
        }
      ),
      onSnapshot(
        query(
          collection(db, "tactical_registry"),
          where("schoolId", "==", targetSchoolId),
          where("academicYear", "==", selectedYear)
        ),
        (snapshot) => {
          const events: TacticalEvent[] = snapshot.docs.map(
            (doc) => ({ ...doc.data(), id: doc.id } as TacticalEvent)
          );
          setTacticalEventsData(
            events.sort((a, b) => (b.date || "").localeCompare(a.date || ""))
          );
        }
      ),
      onSnapshot(
        query(collection(db, "drill_completions"), where("schoolId", "==", targetSchoolId)),
        (snapshot) => {
          const map: Record<string, boolean> = {};
          const rawList: any[] = [];
          snapshot.docs.forEach((doc) => {
            map[doc.id] = true;
            rawList.push(doc.data());
          });
          setDrillCompletionsData(map);
          setDrillCompletionsRaw(rawList);
        }
      ),
      onSnapshot(
        query(collection(db, "game_rules_registry"), where("schoolId", "==", targetSchoolId)),
        (snapshot) => {
          const rulesMap: Record<string, any> = {};
          snapshot.docs.forEach((doc) => (rulesMap[doc.id] = doc.data()));
          setGameRulesData(rulesMap);
        }
      ),
      onSnapshot(
        query(collection(db, "exam_configs"), where("schoolId", "==", targetSchoolId)),
        (snapshot) => {
          const configMap: Record<string, ExamLabels> = {};
          snapshot.docs.forEach((doc) => (configMap[doc.id] = doc.data().labels as ExamLabels));
          setExamConfigs(configMap);
        }
      ),
      onSnapshot(
        query(collection(db, "performance_configs"), where("schoolId", "==", targetSchoolId)),
        (snapshot) => {
          const configMap: Record<string, PerformanceLabels> = {};
          snapshot.docs.forEach(
            (doc) => (configMap[doc.id] = doc.data().labels as PerformanceLabels)
          );
          setPerformanceConfigs(configMap);
        }
      ),
      onSnapshot(
        query(
          collection(db, "team_plans"),
          where("schoolId", "==", targetSchoolId),
          where("academicYear", "==", selectedYear)
        ),
        (snapshot) => {
          const plansMap: Record<string, any> = {};
          snapshot.docs.forEach((doc) => {
            plansMap[doc.id] = doc.data();
          });
          setTeamPlans(plansMap);
        }
      ),
      onSnapshot(
        query(
          collection(db, "goal_registry"),
          where("schoolId", "==", targetSchoolId),
          where("academicYear", "==", selectedYear)
        ),
        (snapshot) => {
          const goalsList: GoalRecord[] = snapshot.docs.map(
            (doc) => ({ ...doc.data(), id: doc.id } as GoalRecord)
          );
          setGoalsData(goalsList);
        }
      ),
      onSnapshot(
        query(collection(db, "report_photos"), where("schoolId", "==", targetSchoolId)),
        (snapshot) => {
          const photosMap: Record<string, any[]> = {};
          snapshot.docs.forEach((doc) => {
            const p = doc.data();
            const date = p.date;
            if (!date) return;
            if (!photosMap[date]) photosMap[date] = [];
            photosMap[date].push({ ...p, id: doc.id });
          });
          setReportPhotosData(photosMap);
        }
      ),
      onSnapshot(
        query(collection(db, "daily_summaries"), where("schoolId", "==", targetSchoolId)),
        (snapshot) => {
          const summariesMap: Record<string, { summary: string; weather: string }> = {};
          snapshot.docs.forEach((doc) => {
            const d = doc.data();
            if (d.date) summariesMap[d.date] = { summary: d.summary || "", weather: d.weather || "Sunny" };
          });
          setDailySummariesData(summariesMap);
        }
      ),
      // Equipment Inventory Listeners
      onSnapshot(
        query(collection(db, "equipment_inventory"), where("schoolId", "==", targetSchoolId)),
        (snapshot) => {
          const items: EquipmentItem[] = snapshot.docs.map(
            (doc) => ({ ...doc.data(), id: doc.id } as EquipmentItem)
          );
          setEquipmentListData(items);
          if (typeof window !== "undefined") {
            localStorage.setItem(OFFLINE_EQUIPMENT_KEY, JSON.stringify(items));
          }
        }
      ),
      onSnapshot(
        query(
          collection(db, "equipment_issues"),
          where("schoolId", "==", targetSchoolId),
          where("academicYear", "==", selectedYear)
        ),
        (snapshot) => {
          const issues: EquipmentIssueRecord[] = snapshot.docs.map(
            (doc) => ({ ...doc.data(), id: doc.id } as EquipmentIssueRecord)
          );
          setEquipmentIssuesData(issues);
        }
      ),
      onSnapshot(
        query(
          collection(db, "equipment_indents"),
          where("schoolId", "==", targetSchoolId),
          where("academicYear", "==", selectedYear)
        ),
        (snapshot) => {
          const indents: IndentItem[] = snapshot.docs.map(
            (doc) => ({ ...doc.data(), id: doc.id } as IndentItem)
          );
          setEquipmentIndentsData(indents);
        }
      ),
    ];

    return () => {
      window.removeEventListener("online", handleSync);
      window.removeEventListener("wgb-offline-sync-status", handleStatus);
      unsubs.forEach((unsub) => unsub());
    };
  }, [db, user, targetSchoolId, selectedYear, syncOfflineAttendance, isActive, activeTabScope]);

  const excelSeedDoneRef = useRef(false);
  useEffect(() => {
    if (!user || !db || !isActive || playersLoading || allPlayers === null || excelSeedDoneRef.current) return;
    if (WAGHAMBA_STUDENTS_DATA.length === 0) return;

    const seedKey = `wgb_excel_students_seeded_v2_${targetSchoolId || user.uid}`;
    if (typeof window !== 'undefined' && localStorage.getItem(seedKey) === 'done') {
      excelSeedDoneRef.current = true;
      return;
    }

    excelSeedDoneRef.current = true;
    const currentPlayers = allPlayers || [];
    const batch = writeBatch(db);
    let opCount = 0;

    for (const st of WAGHAMBA_STUDENTS_DATA) {
      const existing = currentPlayers.find(
        (pl) =>
          (pl.std === st.std && pl.serialNumber === st.rollNo) ||
          (st.apaarId && pl.apaarId === st.apaarId) ||
          (pl.std === st.std && pl.nameMarathi && pl.nameMarathi === st.nameMarathi)
      );

      const targetId = existing
        ? existing.id
        : `${targetSchoolId || user.uid}_std${st.std}_${st.rollNo.padStart(2, '0')}`;

      const payload: Partial<Player> = {
        ...(existing || {}),
        id: targetId,
        std: existing?.std || st.std,
        serialNumber: existing?.serialNumber || st.rollNo,
        name: st.name || existing?.name || '',
        nameMarathi: st.nameMarathi || existing?.nameMarathi || '',
        motherName: st.motherName || existing?.motherName || '',
        fatherName: st.fatherName || existing?.fatherName || '',
        dob: st.dob || existing?.dob || '',
        age: st.age || existing?.age || 0,
        gender: existing?.gender || st.gender,
        bloodGroup:
          existing?.bloodGroup && existing.bloodGroup !== 'None'
            ? existing.bloodGroup
            : st.bloodGroup || 'None',
        apaarId: st.apaarId || existing?.apaarId || '',
        saralId: (existing?.saralId && existing.saralId !== st.apaarId && existing.saralId !== st.rollNo) ? existing.saralId : '',
        generalRegisterNumber: (existing?.generalRegisterNumber && existing.generalRegisterNumber !== st.apaarId) ? existing.generalRegisterNumber : '',
        village: st.village || existing?.village || '',
        taluka: st.taluka || existing?.taluka || 'बागलाण',
        district: st.district || existing?.district || 'नाशिक',
        pincode: st.pincode || existing?.pincode || '423302',
        address: st.address || existing?.address || '',
        parentName: st.parentName || existing?.parentName || '',
        mobileNumber: st.mobileNumber || existing?.mobileNumber || '',
        parentMobile1: st.parentMobile1 || existing?.parentMobile1 || '',
        category: existing?.category || 'student',
        sports: existing?.sports && existing.sports.length > 0 ? existing.sports : [],
        history: existing?.history || 'No',
        ownerId: user.uid,
        schoolId: targetSchoolId || user.uid,
        academicYear: selectedYear,
        updatedAt: new Date().toISOString(),
      };

      batch.set(doc(db, 'players', targetId), payload, { merge: true });
      opCount++;
    }

    if (opCount > 0) {
      batch.commit().catch((err) => {
        console.warn('WGB: Excel student batch sync notice:', err);
      });
    }

    if (typeof window !== 'undefined') {
      localStorage.setItem(seedKey, 'done');
    }
  }, [user, db, isActive, playersLoading, allPlayers, targetSchoolId, selectedYear]);

  // Aggregated Data Object
  const aggregatedData = useMemo(() => {
    const rawPlayers = allPlayers || [];
    const dbPlayers = rawPlayers.map((p) => {
      const override = localPlayersOverrides[p.id];
      return override ? { ...p, ...override } : p;
    });

    const existingIds = new Set(rawPlayers.map((p) => p.id));
    const extraLocalPlayers = Object.values(localPlayersOverrides).filter(
      (p: any) => p && p.id && !existingIds.has(p.id)
    );
    const { uniquePlayers: finalPlayers } = deduplicatePlayers([...dbPlayers, ...extraLocalPlayers]);

    return {
      players: finalPlayers,
      attendance,
      fitness,
      fitnessHistory,
      sportSkills,
      skillsHistory,
      drillCompletions,
      drillCompletionsRaw,
      gameRules,
      examConfigs,
      performanceConfigs,
      dailyReadiness,
      tacticalEvents,
      goals,
      reportPhotos,
      dailySummaries,
      schoolActivities: schoolActivities || [],
      activities: schoolActivities || [],
      healthIncidents: healthIncidents || [],
      teamPlans,
      equipmentList,
      equipmentIssues,
      equipmentIndents,
      schoolProfile: {
        name: "शासकीय माध्यमिक आश्रम शाळा, वाघंबा",
        nameMarathi: "शासकीय माध्यमिक आश्रम शाळा, वाघंबा",
        schoolName: "शासकीय माध्यमिक आश्रम शाळा, वाघंबा",
        teacherName: "श्री. सुनील पंडित",
        taluka: "बागलाण",
        district: "नाशिक",
        id: user?.uid || "default",
        qualification: "B.P.Ed / M.P.Ed",
        role: "Physical Education Director",
        updatedAt: new Date().toISOString(),
        passcode: "",
        adminEmail: "",
        ...((schoolProfile as any) || {}),
        ...localSchoolProfile,
      } as SchoolProfile,
    };
  }, [
    allPlayers,
    localPlayersOverrides,
    healthIncidents,
    attendance,
    fitness,
    fitnessHistory,
    sportSkills,
    skillsHistory,
    gameRules,
    examConfigs,
    performanceConfigs,
    schoolProfile,
    localSchoolProfile,
    dailyReadiness,
    tacticalEvents,
    goals,
    reportPhotos,
    dailySummaries,
    drillCompletions,
    drillCompletionsRaw,
    schoolActivities,
    teamPlans,
    equipmentList,
    equipmentIssues,
    equipmentIndents,
    user,
  ]);

  return {
    data: aggregatedData,
    isLoaded: !!db && !playersLoading && !schoolsLoading,
    selectedYear,
    setSelectedYear,
    availableAcademicYears: getAvailableAcademicYears(2023, 7),
    pendingSyncCount: pendingCount,
    isSyncing,
    activeSchoolId,
    currentRole,
    activeMembership,

    saveSchoolProfile: (profile: any) => {
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("wgb_local_school_profile", JSON.stringify(profile));
        } catch (e) {}
      }
      setLocalSchoolProfile((prev) => ({ ...(prev || {}), ...profile }));

      if (user && db) {
        setDocumentNonBlocking(
          doc(db, "schools", targetSchoolId || user.uid),
          { ...profile, id: user.uid, ownerId: user.uid, updatedAt: new Date().toISOString() },
          { merge: true }
        );
      }
    },

    updatePasscode: (passcode: string) => {
      if (typeof window !== "undefined") {
        if (passcode) {
          localStorage.setItem("wgb_app_pin_lock", passcode);
        } else {
          localStorage.removeItem("wgb_app_pin_lock");
        }
      }
      if (!user || !db) return;
      updateDocumentNonBlocking(doc(db, "schools", targetSchoolId || user.uid), { passcode });
    },

    addPlayer: (playerData: any) => {
      if (!playerData?.id) return;
      setLocalPlayersOverrides((prev) => {
        const next = { ...prev, [playerData.id]: { ...(prev[playerData.id] || {}), ...playerData } };
        safePersistLocalOverrides(next);
        return next;
      });

      if (!user || !db) return;
      setDocumentNonBlocking(
        doc(db, "players", playerData.id),
        {
          ...playerData,
          ownerId: user.uid,
          schoolId: targetSchoolId || user.uid,
          academicYear: selectedYear,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    },

    updatePlayer: (player: any) => {
      if (!player?.id) return;
      // 1. Immediately reflect in optimistic local state & localStorage (0ms delay for low-RAM devices)
      setLocalPlayersOverrides((prev) => {
        const next = { ...prev, [player.id]: { ...(prev[player.id] || {}), ...player } };
        safePersistLocalOverrides(next);
        return next;
      });

      // 2. Persist to Firestore if user & db available
      if (db && user) {
        setDocumentNonBlocking(
          doc(db, "players", player.id),
          {
            ...player,
            ownerId: user.uid,
            schoolId: targetSchoolId || user.uid,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
      }
    },

    deletePlayer: (playerId: string) => {
      if (!playerId) return;
      setLocalPlayersOverrides((prev) => {
        const next = { ...prev };
        delete next[playerId];
        safePersistLocalOverrides(next);
        return next;
      });
      if (db) {
        if ((allPlayers || []).some((p) => p.id === playerId)) {
          deleteDocumentNonBlocking(doc(db, "players", playerId));
        }
      }
    },

    setTeamPlan: (sport: string, date: string, plan: any) => {
      if (!user || !db) return;
      const id = `${targetSchoolId || user.uid}_${sport}_${date}`;
      setDocumentNonBlocking(
        doc(db, "team_plans", id),
        {
          ...plan,
          id,
          sport,
          date,
          schoolId: targetSchoolId || user.uid,
          academicYear: selectedYear,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    },

    addActivity: (act: any) => {
      if (!user || !db) return;
      setDocumentNonBlocking(
        doc(db, "school_activities", act.id),
        { ...act, schoolId: targetSchoolId || user.uid, academicYear: selectedYear, updatedAt: new Date().toISOString() },
        { merge: true }
      );
    },

    deleteActivity: (id: string) => {
      if (!db) return;
      deleteDocumentNonBlocking(doc(db, "school_activities", id));
    },

    recordDrillActivity: (params: {
      sport: string;
      drill?: string;
      drillName?: string;
      date?: string;
      session?: string;
      boysCount?: number;
      girlsCount?: number;
      notes?: string;
    }) => {
      if (!user || !db) return;
      const actualDrill = params.drillName || params.drill || 'Drill';
      const actualDate = params.date || getIndiaLocalDateString();
      const actualSession = params.session || 'Morning';
      const safeSport = (params.sport || 'Sports').replace(/\s+/g, '_');
      const safeDrill = actualDrill.replace(/\s+/g, '_');
      const id = `drill_act_${safeSport}_${safeDrill}_${actualDate}_${actualSession}`;

      const act = {
        id,
        date: actualDate,
        type: params.sport,
        sport: params.sport,
        session: actualSession,
        drillName: actualDrill,
        summary: actualDrill + (params.notes ? ` - ${params.notes}` : ''),
        boysCount: (params.boysCount ?? 0).toString(),
        girlsCount: (params.girlsCount ?? 0).toString(),
        totalCount: ((params.boysCount ?? 0) + (params.girlsCount ?? 0)).toString(),
        category: 'athlete',
        schoolId: targetSchoolId || user.uid,
        academicYear: selectedYear,
        updatedAt: new Date().toISOString()
      };

      setDocumentNonBlocking(
        doc(db, "school_activities", id),
        act,
        { merge: true }
      );
    },

    setAttendance: (newAttendance: AttendanceRecord) => {
      if (!user || !db) return;
      setAttendanceData((prev) => ({ ...prev, ...newAttendance }));
      Object.entries(newAttendance).forEach(async ([key, status]) => {
        const parts = key.split("_");
        if (parts.length < 3) return;
        const session = parts.pop()!;
        const date = parts.pop()!;
        const playerId = parts.join("_");
        const docId = `${playerId}_${date}_${session}`;
        const attRef = doc(db, "attendance_registry", docId);
        if (!navigator.onLine) {
          await enqueueMutation({
            collectionName: "attendance_registry",
            docId,
            action: status ? "set" : "delete",
            payload: status
              ? {
                  status,
                  playerId,
                  date,
                  session,
                  schoolId: targetSchoolId || user.uid,
                  academicYear: selectedYear,
                  updatedAt: new Date().toISOString(),
                }
              : undefined,
            options: { merge: true },
            schoolId: targetSchoolId || user.uid,
            academicYear: selectedYear,
          });
          const count = await getPendingMutationsCount();
          setPendingCount(count);
        } else {
          if (!status) deleteDocumentNonBlocking(attRef);
          else
            setDocumentNonBlocking(
              attRef,
              {
                status,
                playerId,
                date,
                session,
                schoolId: targetSchoolId || user.uid,
                academicYear: selectedYear,
              },
              { merge: true }
            );
        }
      });
    },

    setFitness: (playerId: string, assessment: FitnessAssessment) => {
      if (!user || !db) return;
      const dateId = assessment.month || getIndiaLocalDateString();
      setDocumentNonBlocking(
        doc(db, "fitness_registry", `${playerId}_${dateId}`),
        {
          ...assessment,
          playerId,
          schoolId: targetSchoolId || user.uid,
          date: dateId,
          updatedAt: new Date().toISOString(),
          academicYear: selectedYear,
        },
        { merge: true }
      );
    },

    setReadiness: (playerId: string, d: any) => {
      if (!user || !db) return;
      const dateId = getIndiaLocalDateString();
      setDocumentNonBlocking(
        doc(db, "readiness_registry", `${playerId}_${dateId}`),
        {
          ...d,
          playerId,
          schoolId: targetSchoolId || user.uid,
          date: dateId,
          timestamp: new Date().toISOString(),
          academicYear: selectedYear,
        },
        { merge: true }
      );
    },

    addTacticalEvent: (e: any) => {
      if (!user || !db) return;
      const id = e.id || generateId("tac");
      setDocumentNonBlocking(
        doc(db, "tactical_registry", id),
        { ...e, id, schoolId: targetSchoolId || user.uid, academicYear: selectedYear, updatedAt: new Date().toISOString() },
        { merge: true }
      );
    },

    deleteTacticalEvent: (id: string) => {
      if (!db) return;
      deleteDocumentNonBlocking(doc(db, "tactical_registry", id));
    },

    setGoal: (g: any) => {
      if (!user || !db) return;
      const id = `${g.playerId}_${g.month}_${g.metric.replace(/\s+/g, "_")}`;
      setDocumentNonBlocking(
        doc(db, "goal_registry", id),
        { ...g, id, schoolId: targetSchoolId || user.uid, academicYear: selectedYear, updatedAt: new Date().toISOString() },
        { merge: true }
      );
    },

    deleteGoal: (id: string) => {
      if (!db) return;
      deleteDocumentNonBlocking(doc(db, "goal_registry", id));
    },

    saveDailySummary: (date: string, summary: string, weather: string) => {
      if (!user || !db) return;
      setDocumentNonBlocking(
        doc(db, "daily_summaries", `${targetSchoolId || user.uid}_${date}`),
        {
          schoolId: targetSchoolId || user.uid,
          date,
          summary,
          weather,
          academicYear: selectedYear,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    },

    saveReportPhoto: (photo: any) => {
      if (!user || !db) return;
      setDocumentNonBlocking(
        doc(db, "report_photos", photo.id),
        {
          ...photo,
          schoolId: targetSchoolId || user.uid,
          academicYear: selectedYear,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    },

    deleteReportPhoto: (photoId: string) => {
      if (!db) return;
      deleteDocumentNonBlocking(doc(db, "report_photos", photoId));
    },

    setExamLabels: (std: string, term: string, labels: ExamLabels) => {
      if (!user || !db) return;
      setDocumentNonBlocking(
        doc(db, "exam_configs", `${std}_${term}`),
        { labels, std, term, schoolId: targetSchoolId || user.uid, updatedAt: new Date().toISOString() },
        { merge: true }
      );
    },

    setPerformanceLabels: (std: string, month: string, labels: PerformanceLabels) => {
      if (!user || !db) return;
      setDocumentNonBlocking(
        doc(db, "performance_configs", `${std}_${month}`),
        { labels, std, month, schoolId: targetSchoolId || user.uid, updatedAt: new Date().toISOString() },
        { merge: true }
      );
    },

    setSportSkill: (pId: string, sport: string, skill: SportSkill) => {
      if (!user || !db) return;
      const timeId = new Date().getTime().toString();
      setDocumentNonBlocking(
        doc(db, "skills_registry", `${pId}_${sport}_${timeId}`),
        {
          ...skill,
          playerId: pId,
          sportName: sport,
          schoolId: targetSchoolId || user.uid,
          lastUpdated: new Date().toISOString(),
          academicYear: selectedYear,
        },
        { merge: true }
      );
    },

    setDrillCompletion: (
      dId: string,
      pId: string,
      comp: boolean,
      meta?: { sportName?: string; drillName?: string; gender?: string; std?: string }
    ) => {
      if (!user || !db) return;
      const refId = `${pId}_${dId}`;
      if (comp) {
        setDocumentNonBlocking(
          doc(db, "drill_completions", refId),
          {
            id: refId,
            schoolId: targetSchoolId || user.uid,
            playerId: pId,
            drillId: dId,
            sportName: meta?.sportName || dId.split("_")[0] || "",
            drillName: meta?.drillName || dId.split("_")[1] || "",
            gender: meta?.gender || "",
            std: meta?.std || "",
            timestamp: new Date().toISOString(),
          },
          { merge: true }
        );
      } else {
        deleteDocumentNonBlocking(doc(db, "drill_completions", refId));
      }
    },

    setGameRule: (s: string, pdf: string | null) => {
      if (!user || !db) return;
      if (!pdf) deleteDocumentNonBlocking(doc(db, "game_rules_registry", s));
      else
        setDocumentNonBlocking(
          doc(db, "game_rules_registry", s),
          { sportName: s, pdfData: pdf, schoolId: targetSchoolId || user.uid, updatedAt: new Date().toISOString() },
          { merge: true }
        );
    },

    addHealthIncident: (i: HealthIncident) => {
      if (!user || !db) return;
      setDocumentNonBlocking(
        doc(db, "all_health_incidents", i.id),
        { ...i, schoolId: targetSchoolId || user.uid, academicYear: selectedYear, updatedAt: new Date().toISOString() },
        { merge: true }
      );
    },

    deleteHealthIncident: (id: string) => {
      if (!db) return;
      deleteDocumentNonBlocking(doc(db, "all_health_incidents", id));
    },

    // ==========================================
    // EQUIPMENT INVENTORY OPERATIONS (FIRESTORE)
    // ==========================================
    addEquipmentItem: (item: EquipmentItem) => {
      if (!user || !db) return;
      const now = new Date().toISOString();
      const safeTotal = Math.max(0, item.totalQty || 0);
      const safeAvailable = Math.min(safeTotal, Math.max(0, item.availableQty ?? safeTotal));
      const safeDamaged = Math.min(safeTotal - safeAvailable, Math.max(0, item.damagedQty || 0));

      const payload: EquipmentItem = {
        ...item,
        schoolId: targetSchoolId || user.uid,
        academicYear: selectedYear,
        totalQty: safeTotal,
        availableQty: safeAvailable,
        damagedQty: safeDamaged,
        createdAt: item.createdAt || now,
        updatedAt: now,
      };

      setDocumentNonBlocking(doc(db, "equipment_inventory", item.id), payload, { merge: true });
    },

    updateEquipmentItem: (item: EquipmentItem) => {
      if (!user || !db) return;
      const now = new Date().toISOString();
      const safeTotal = Math.max(0, item.totalQty || 0);
      const safeAvailable = Math.min(safeTotal, Math.max(0, item.availableQty ?? safeTotal));
      const safeDamaged = Math.min(safeTotal - safeAvailable, Math.max(0, item.damagedQty || 0));

      const payload: EquipmentItem = {
        ...item,
        schoolId: targetSchoolId || user.uid,
        totalQty: safeTotal,
        availableQty: safeAvailable,
        damagedQty: safeDamaged,
        updatedAt: now,
      };

      setDocumentNonBlocking(doc(db, "equipment_inventory", item.id), payload, { merge: true });
    },

    deleteEquipmentItem: (itemId: string) => {
      if (!db) return;
      deleteDocumentNonBlocking(doc(db, "equipment_inventory", itemId));
    },

    issueEquipment: (issue: EquipmentIssueRecord) => {
      if (!user || !db) return false;
      const item = equipmentList.find((e) => e.id === issue.itemId);
      if (!item || item.availableQty < issue.quantity) {
        return false;
      }

      const now = new Date().toISOString();
      // Deduct from available quantity
      const newAvailable = Math.max(0, item.availableQty - issue.quantity);
      setDocumentNonBlocking(
        doc(db, "equipment_inventory", item.id),
        { availableQty: newAvailable, updatedAt: now },
        { merge: true }
      );

      // Record issue
      const issuePayload: EquipmentIssueRecord = {
        ...issue,
        schoolId: targetSchoolId || user.uid,
        academicYear: selectedYear,
        status: "Issued",
        createdAt: now,
        updatedAt: now,
      };
      setDocumentNonBlocking(doc(db, "equipment_issues", issue.id), issuePayload, { merge: true });
      return true;
    },

    returnEquipment: (
      issueId: string,
      returnDate: string,
      status: "Returned" | "Damaged",
      remarks = "",
      damagedCount = 0
    ) => {
      if (!user || !db) return;
      const issue = equipmentIssues.find((i) => i.id === issueId);
      if (!issue) return;

      const now = new Date().toISOString();
      setDocumentNonBlocking(
        doc(db, "equipment_issues", issueId),
        {
          returnDate: returnDate || getIndiaLocalDateString(),
          status,
          remarks: remarks || issue.remarks,
          updatedAt: now,
        },
        { merge: true }
      );

      const item = equipmentList.find((e) => e.id === issue.itemId);
      if (item) {
        const returnedQty = issue.quantity;
        const validDamaged = Math.min(returnedQty, Math.max(0, damagedCount));
        const returnedToStock = Math.max(0, returnedQty - validDamaged);

        const newAvailable = Math.min(item.totalQty, item.availableQty + returnedToStock);
        const newDamaged = item.damagedQty + validDamaged;

        setDocumentNonBlocking(
          doc(db, "equipment_inventory", item.id),
          {
            availableQty: newAvailable,
            damagedQty: newDamaged,
            updatedAt: now,
          },
          { merge: true }
        );
      }
    },

    addIndentItem: (indent: IndentItem) => {
      if (!user || !db) return;
      const now = new Date().toISOString();
      const payload: IndentItem = {
        ...indent,
        schoolId: targetSchoolId || user.uid,
        academicYear: selectedYear,
        createdAt: indent.createdAt || now,
        updatedAt: now,
      };
      setDocumentNonBlocking(doc(db, "equipment_indents", indent.id), payload, { merge: true });
    },

    updateIndentItem: (indent: IndentItem) => {
      if (!user || !db) return;
      setDocumentNonBlocking(
        doc(db, "equipment_indents", indent.id),
        { ...indent, schoolId: targetSchoolId || user.uid, updatedAt: new Date().toISOString() },
        { merge: true }
      );
    },

    deleteIndentItem: (indentId: string) => {
      if (!db) return;
      deleteDocumentNonBlocking(doc(db, "equipment_indents", indentId));
    },

    // ==========================================
    // BACKUP & RESTORE OPERATIONS
    // ==========================================
    exportBackupData: () => {
      if (!user) return;
      const fullBackup = generateFullBackupData(aggregatedData, targetSchoolId || user.uid, selectedYear);
      downloadBackupJson(fullBackup, aggregatedData.schoolProfile?.schoolName || aggregatedData.schoolProfile?.name);
    },

    importBackupData: async (backupPayload: any): Promise<RestoreSummary> => {
      if (!user || !db) {
        return {
          success: false,
          totalRecords: 0,
          importedCounts: {},
          skippedCounts: {},
          errors: ["User or database not connected."],
        };
      }
      return executeRestore(backupPayload, db, targetSchoolId || user.uid, selectedYear);
    },

    importSchoolStudentsDatabase: async (targetStandard?: string, options?: { addMissing?: boolean }): Promise<{ added: number; updated: number }> => {
      if (!user || !db) return { added: 0, updated: 0 };
      const currentPlayers = aggregatedData.players || [];
      const studentsToSync = targetStandard && targetStandard !== 'all'
        ? WAGHAMBA_STUDENTS_DATA.filter((s) => s.std === targetStandard)
        : WAGHAMBA_STUDENTS_DATA;

      const addMissing = Boolean(options?.addMissing);
      let added = 0;
      let updated = 0;

      for (const st of studentsToSync) {
        // Match existing student by rollNo & std, or apaarId, or exact marathi name
        const existing = currentPlayers.find(
          (p) =>
            (p.std === st.std && p.serialNumber === st.rollNo) ||
            (st.apaarId && p.apaarId === st.apaarId) ||
            (p.std === st.std && p.nameMarathi && p.nameMarathi === st.nameMarathi)
        );

        const targetId = existing ? existing.id : `${targetSchoolId || user.uid}_std${st.std}_${st.rollNo.padStart(2, '0')}`;
        if (!existing && !addMissing) {
          continue;
        }
        const cleanMarathi = correctMarathiFullName(st.nameMarathi);

        const payload: Partial<Player> = {
          ...(existing || {}),
          id: targetId,
          std: existing?.std || st.std,
          serialNumber: existing?.serialNumber || st.rollNo,
          name: existing?.name || st.name,
          nameMarathi: cleanMarathi,
          motherName: existing?.motherName || st.motherName,
          fatherName: existing?.fatherName || st.fatherName,
          dob: existing?.dob || st.dob,
          age: existing?.age || st.age,
          gender: existing?.gender || st.gender,
          apaarId: st.apaarId || existing?.apaarId || '',
          saralId: (existing?.saralId && existing.saralId !== st.apaarId && existing.saralId !== st.rollNo) ? existing.saralId : '',
          village: st.village || existing?.village || '',
          taluka: st.taluka || existing?.taluka || 'बागलाण',
          district: st.district || existing?.district || 'नाशिक',
          pincode: st.pincode || existing?.pincode || '423302',
          address: existing?.address || st.address,
          parentName: st.parentName || existing?.parentName || '',
          mobileNumber: existing?.mobileNumber || st.mobileNumber,
          parentMobile1: st.parentMobile1 || existing?.parentMobile1 || st.mobileNumber,
          category: existing?.category || 'student',
          sports: existing?.sports && existing.sports.length > 0 ? existing.sports : st.sports,
          history: existing?.history || 'No',
          ownerId: user.uid,
          schoolId: targetSchoolId || user.uid,
          academicYear: selectedYear,
          updatedAt: new Date().toISOString(),
        };

        setDocumentNonBlocking(doc(db, 'players', targetId), payload, { merge: true });
        if (existing) updated++;
        else added++;
      }

      return { added, updated };
    },

    autoFixAllMarathiNames: async (): Promise<number> => {
      if (!user || !db) return 0;
      let updatedCount = 0;
      const players = aggregatedData.players || [];
      for (const player of players) {
        const rawMarathi = player.nameMarathi || player.name || '';
        const cleanedMarathi = cleanLegacyMarathiText(rawMarathi);
        const correctedMarathi = correctMarathiFullName(cleanedMarathi) || guessMarathiName(player.name);

        const currentMarathi = (player.nameMarathi || '').trim();
        if (!currentMarathi || currentMarathi !== correctedMarathi) {
          if (correctedMarathi && correctedMarathi.trim()) {
            setDocumentNonBlocking(
              doc(db, 'players', player.id),
              {
                ...player,
                nameMarathi: correctedMarathi,
                ownerId: user.uid,
                schoolId: targetSchoolId || user.uid
              },
              { merge: true }
            );
            updatedCount++;
          }
        }
      }
      return updatedCount;
    },

    removeDuplicatePlayers: async (): Promise<number> => {
      const rawPlayers = allPlayers || [];
      const dbPlayers = rawPlayers.map((p) => {
        const override = localPlayersOverrides[p.id];
        return override ? { ...p, ...override } : p;
      });
      const existingIds = new Set(rawPlayers.map((p) => p.id));
      const extraLocalPlayers = Object.values(localPlayersOverrides).filter(
        (p: any) => p && p.id && !existingIds.has(p.id)
      );

      const { uniquePlayers, duplicateIds } = deduplicatePlayers([...dbPlayers, ...extraLocalPlayers]);
      if (duplicateIds.length === 0) return 0;

      const dupSet = new Set(duplicateIds);
      setLocalPlayersOverrides((prev) => {
        const next = { ...prev };
        for (const id of dupSet) {
          delete next[id];
        }
        safePersistLocalOverrides(next);
        return next;
      });

      if (db && user) {
        for (const kept of uniquePlayers) {
          if (kept?.id) {
            setDocumentNonBlocking(
              doc(db, 'players', kept.id),
              { ...kept, ownerId: user.uid, schoolId: targetSchoolId || user.uid, updatedAt: new Date().toISOString() },
              { merge: true }
            );
          }
        }
        for (const dupId of duplicateIds) {
          deleteDocumentNonBlocking(doc(db, 'players', dupId));
        }
      }

      return duplicateIds.length;
    },

    clearAllAppData: async (): Promise<number> => {
      let deletedCount = 0;

      // 1. Clear all local React state & localStorage caches
      setLocalPlayersOverrides({});
      setLocalSchoolProfile({});
      setAttendanceData({});
      setFitnessData({});
      setFitnessHistory({});
      setSportSkillsData({});
      setSkillsHistory({});
      setGameRulesData({});
      setExamConfigs({});
      setPerformanceConfigs({});
      setDailyReadinessData({});
      setTacticalEventsData([]);
      setGoalsData([]);
      setReportPhotosData({});
      setDailySummariesData({});
      setDrillCompletionsData({});
      setTeamPlans({});
      setDrillCompletionsRaw([]);
      setEquipmentListData([]);
      setEquipmentIssuesData([]);
      setEquipmentIndentsData([]);

      if (typeof window !== 'undefined') {
        try {
          Object.keys(localStorage)
            .filter((k) => k.startsWith('wgb_'))
            .forEach((k) => localStorage.removeItem(k));
        } catch (e) {}
        try {
          window.indexedDB?.deleteDatabase('wgb_offline_db');
        } catch (e) {}
      }

      // 2. Delete all Firestore records for this school
      if (db && user) {
        const schoolId = targetSchoolId || user.uid;
        const collectionsToWipe = [
          'players',
          'attendance_registry',
          'fitness_registry',
          'skills_registry',
          'all_health_incidents',
          'readiness_registry',
          'goal_registry',
          'drill_completions',
          'report_photos',
          'daily_summaries',
          'team_plans',
          'equipment_inventory',
          'equipment_issues',
          'equipment_indents',
          'exam_configs',
          'performance_configs',
          'school_activities',
          'teacher_attendance',
          'master_auto_plans',
        ];

        for (const colName of collectionsToWipe) {
          try {
            const snap = await getDocs(query(collection(db, colName), where('schoolId', '==', schoolId)));
            for (const d of snap.docs) {
              await deleteDoc(d.ref);
              deletedCount++;
            }
          } catch (e) {
            console.warn(`Clear collection notice (${colName}):`, e);
          }
        }
      }

      return deletedCount;
    },

    syncOfflineAttendance,
  };
}