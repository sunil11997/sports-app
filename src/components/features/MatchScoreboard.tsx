"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Trophy,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Printer,
  Share2,
  Flame,
  Clock,
  Users,
  ShieldAlert,
  History,
  UserCheck,
  Crown,
  Shield,
  Plus,
  Minus,
  Undo2,
  Download,
  CheckCircle2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { sounds } from '@/lib/soundEffects';

class SoundEffects {
  public enabled: boolean = true;

  public playTick() {
    if (!this.enabled) return;
    sounds.playCountdownTick(false);
  }

  public playWarning() {
    if (!this.enabled) return;
    sounds.playCountdownTick(true);
  }

  public playWhistle() {
    if (!this.enabled) return;
    sounds.playWhistle(0.85);
  }

  public playBuzzer() {
    if (!this.enabled) return;
    sounds.playBuzzer(1.2);
  }
}

const sfx = new SoundEffects();

const SCHOOL_HOUSES = [
  { id: 'shivaji', name: 'Shivaji House (शिवाजी)', short: 'Shivaji', color: '#dc2626', bg: 'bg-red-600', lightBg: 'bg-red-50', border: 'border-red-500', text: 'text-red-600' },
  { id: 'raman', name: 'Raman House (रमण)', short: 'Raman', color: '#2563eb', bg: 'bg-blue-600', lightBg: 'bg-blue-50', border: 'border-blue-500', text: 'text-blue-600' },
  { id: 'tagore', name: 'Tagore House (टागोर)', short: 'Tagore', color: '#16a34a', bg: 'bg-emerald-600', lightBg: 'bg-emerald-50', border: 'border-emerald-500', text: 'text-emerald-600' },
  { id: 'ashoka', name: 'Ashoka House (अशोक)', short: 'Ashoka', color: '#d97706', bg: 'bg-amber-600', lightBg: 'bg-amber-50', border: 'border-amber-500', text: 'text-amber-600' },
  { id: 'custom', name: 'Custom Team / School', short: 'Team', color: '#7c3aed', bg: 'bg-purple-600', lightBg: 'bg-purple-50', border: 'border-purple-500', text: 'text-purple-600' },
];

export interface SquadPlayer {
  id: string;
  name: string;
  nameMarathi?: string;
  jerseyNumber: string;
  std?: string;
  raidPoints: number;
  tacklePoints: number;
  bonusPoints: number;
  totalPoints: number;
  superRaids: number;
  superTackles: number;
  isOut?: boolean;
}

interface MatchScoreboardProps {
  store: any;
  preselectedSport?: string;
}

interface ScoreEvent {
  id: string;
  timestamp: string;
  team: 'A' | 'B';
  teamName: string;
  points: number;
  type: string;
  desc: string;
  playerId?: string;
  playerName?: string;
  jerseyNumber?: string;
  isDoOrDie?: boolean;
}

const DEFAULT_SQUAD_A: SquadPlayer[] = [
  { id: 'p_a1', jerseyNumber: '1', name: 'Rahul Shinde', nameMarathi: 'राहुल शिंदे', raidPoints: 0, tacklePoints: 0, bonusPoints: 0, totalPoints: 0, superRaids: 0, superTackles: 0, isOut: false },
  { id: 'p_a2', jerseyNumber: '2', name: 'Sachin Kale', nameMarathi: 'सचिन काळे', raidPoints: 0, tacklePoints: 0, bonusPoints: 0, totalPoints: 0, superRaids: 0, superTackles: 0, isOut: false },
  { id: 'p_a3', jerseyNumber: '3', name: 'Ajay Pawar', nameMarathi: 'अजय पवार', raidPoints: 0, tacklePoints: 0, bonusPoints: 0, totalPoints: 0, superRaids: 0, superTackles: 0, isOut: false },
  { id: 'p_a4', jerseyNumber: '4', name: 'Vijay Kadam', nameMarathi: 'विजय कदम', raidPoints: 0, tacklePoints: 0, bonusPoints: 0, totalPoints: 0, superRaids: 0, superTackles: 0, isOut: false },
  { id: 'p_a5', jerseyNumber: '5', name: 'Amol Jadhav', nameMarathi: 'अमोल जाधव', raidPoints: 0, tacklePoints: 0, bonusPoints: 0, totalPoints: 0, superRaids: 0, superTackles: 0, isOut: false },
  { id: 'p_a6', jerseyNumber: '6', name: 'Rohan More', nameMarathi: 'रोहन मोरे', raidPoints: 0, tacklePoints: 0, bonusPoints: 0, totalPoints: 0, superRaids: 0, superTackles: 0, isOut: false },
  { id: 'p_a7', jerseyNumber: '7', name: 'Suraj Gavit', nameMarathi: 'सूरज गावित', raidPoints: 0, tacklePoints: 0, bonusPoints: 0, totalPoints: 0, superRaids: 0, superTackles: 0, isOut: false },
];

const DEFAULT_SQUAD_B: SquadPlayer[] = [
  { id: 'p_b1', jerseyNumber: '1', name: 'Kiran Gavit', nameMarathi: 'किरण गावित', raidPoints: 0, tacklePoints: 0, bonusPoints: 0, totalPoints: 0, superRaids: 0, superTackles: 0, isOut: false },
  { id: 'p_b2', jerseyNumber: '2', name: 'Mayur Thakare', nameMarathi: 'मयूर ठाकरे', raidPoints: 0, tacklePoints: 0, bonusPoints: 0, totalPoints: 0, superRaids: 0, superTackles: 0, isOut: false },
  { id: 'p_b3', jerseyNumber: '3', name: 'Akash Chaudhari', nameMarathi: 'आकाश चौधरी', raidPoints: 0, tacklePoints: 0, bonusPoints: 0, totalPoints: 0, superRaids: 0, superTackles: 0, isOut: false },
  { id: 'p_b4', jerseyNumber: '4', name: 'Shubham Bhoye', nameMarathi: 'शुभम भोये', raidPoints: 0, tacklePoints: 0, bonusPoints: 0, totalPoints: 0, superRaids: 0, superTackles: 0, isOut: false },
  { id: 'p_b5', jerseyNumber: '5', name: 'Yogesh Wagh', nameMarathi: 'योगेश वाघ', raidPoints: 0, tacklePoints: 0, bonusPoints: 0, totalPoints: 0, superRaids: 0, superTackles: 0, isOut: false },
  { id: 'p_b6', jerseyNumber: '6', name: 'Vikas Bagul', nameMarathi: 'विकास बागुल', raidPoints: 0, tacklePoints: 0, bonusPoints: 0, totalPoints: 0, superRaids: 0, superTackles: 0, isOut: false },
  { id: 'p_b7', jerseyNumber: '7', name: 'Vishal Gaikwad', nameMarathi: 'विशाल गायकवाड', raidPoints: 0, tacklePoints: 0, bonusPoints: 0, totalPoints: 0, superRaids: 0, superTackles: 0, isOut: false },
];

const STORAGE_KEY = 'wgb_live_match_v2';

function mapRegistryToSquad(players: any[]): SquadPlayer[] {
  return players.map((p: any, idx: number) => ({
    id: p.id || `p_${Date.now()}_${idx}`,
    jerseyNumber: p.jerseyNumber || `${idx + 1}`,
    name: p.name || `Player ${idx + 1}`,
    nameMarathi: p.nameMarathi || p.name || `खेळाडू ${idx + 1}`,
    std: p.std,
    raidPoints: 0,
    tacklePoints: 0,
    bonusPoints: 0,
    totalPoints: 0,
    superRaids: 0,
    superTackles: 0,
    isOut: false,
  }));
}

export function MatchScoreboard({ store, preselectedSport = 'Kabaddi' }: MatchScoreboardProps) {
  const { toast } = useToast();
  const allPlayers = useMemo(() => store?.data?.players || [], [store]);

  const [activeTab, setActiveTab] = useState<'arena' | 'player_stats' | 'squad_setup'>('arena');

  const [sport, setSport] = useState<string>(() => {
    if (preselectedSport.includes('Kabaddi')) return 'Kabaddi';
    if (preselectedSport.includes('Kho')) return 'Kho Kho';
    if (preselectedSport.includes('Volley')) return 'Volleyball';
    if (preselectedSport.includes('Handball')) return 'General';
    return preselectedSport || 'Kabaddi';
  });

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [soundMuted, setSoundMuted] = useState(false);

  // Teams Configuration
  const [teamAHouse, setTeamAHouse] = useState('shivaji');
  const [teamBHouse, setTeamBHouse] = useState('raman');
  const [teamACustomName, setTeamACustomName] = useState('Shivaji House');
  const [teamBCustomName, setTeamBCustomName] = useState('Raman House');

  // Player Squads
  const [squadA, setSquadA] = useState<SquadPlayer[]>(() =>
    allPlayers.length >= 7 ? mapRegistryToSquad(allPlayers.slice(0, 7)) : DEFAULT_SQUAD_A
  );
  const [squadB, setSquadB] = useState<SquadPlayer[]>(() =>
    allPlayers.length >= 14 ? mapRegistryToSquad(allPlayers.slice(7, 14)) : DEFAULT_SQUAD_B
  );

  const [selectedPlayerIdA, setSelectedPlayerIdA] = useState<string>(() => squadA[0]?.id || 'p_a1');
  const [selectedPlayerIdB, setSelectedPlayerIdB] = useState<string>(() => squadB[0]?.id || 'p_b1');

  // Match Half/Period & Match Clock
  const [halfDurationMins, setHalfDurationMins] = useState<number>(20);
  const [matchHalf, setMatchHalf] = useState<number>(1);
  const [matchSecondsRemaining, setMatchSecondsRemaining] = useState<number>(1200);
  const [isMatchClockRunning, setIsMatchClockRunning] = useState<boolean>(false);

  // Points & Statistics
  const [scoreA, setScoreA] = useState<number>(0);
  const [scoreB, setScoreB] = useState<number>(0);
  const [eventsLog, setEventsLog] = useState<ScoreEvent[]>([]);

  // Kabaddi States
  const [raidSeconds, setRaidSeconds] = useState<number>(30);
  const [isRaidRunning, setIsRaidRunning] = useState<boolean>(false);
  const [raidingTeam, setRaidingTeam] = useState<'A' | 'B'>('A');
  const [emptyRaidsA, setEmptyRaidsA] = useState<number>(0);
  const [emptyRaidsB, setEmptyRaidsB] = useState<number>(0);
  const [defendersA, setDefendersA] = useState<number>(7);
  const [defendersB, setDefendersB] = useState<number>(7);
  const [timeoutsA, setTimeoutsA] = useState<number>(2);
  const [timeoutsB, setTimeoutsB] = useState<number>(2);
  const [timeoutClock, setTimeoutClock] = useState<number | null>(null);

  // Kho-Kho States
  const [khoTurn, setKhoTurn] = useState<number>(1);
  const [khoInningSeconds, setKhoInningSeconds] = useState<number>(540);
  const [isKhoRunning, setIsKhoRunning] = useState<boolean>(false);
  const [chasingTeam, setChasingTeam] = useState<'A' | 'B'>('A');
  const [activeBatch, setActiveBatch] = useState<number>(1);
  const [batchDismissedCount, setBatchDismissedCount] = useState<number>(0);

  // Volleyball States
  const [volleySet, setVolleySet] = useState<number>(1);
  const [volleyBestOf, setVolleyBestOf] = useState<3 | 5>(3);
  const [setsWonA, setSetsWonA] = useState<number>(0);
  const [setsWonB, setSetsWonB] = useState<number>(0);
  const [servingTeam, setServingTeam] = useState<'A' | 'B'>('A');
  const [setHistory, setSetHistory] = useState<{ set: number; a: number; b: number }[]>([]);

  // Squad Roster Filter State (in Squad Setup Tab)
  const [rosterStdFilter, setRosterStdFilter] = useState<string>('ALL');
  const [rosterSportFilter, setRosterSportFilter] = useState<string>('ALL');

  // Hydrate saved match state from localStorage on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved && typeof saved === 'object') {
        if (saved.sport) setSport(saved.sport);
        if (saved.teamAHouse) setTeamAHouse(saved.teamAHouse);
        if (saved.teamBHouse) setTeamBHouse(saved.teamBHouse);
        if (saved.teamACustomName) setTeamACustomName(saved.teamACustomName);
        if (saved.teamBCustomName) setTeamBCustomName(saved.teamBCustomName);
        if (typeof saved.scoreA === 'number') setScoreA(saved.scoreA);
        if (typeof saved.scoreB === 'number') setScoreB(saved.scoreB);
        if (typeof saved.matchHalf === 'number') setMatchHalf(saved.matchHalf);
        if (typeof saved.matchSecondsRemaining === 'number') setMatchSecondsRemaining(saved.matchSecondsRemaining);
        if (Array.isArray(saved.eventsLog)) setEventsLog(saved.eventsLog);
        if (Array.isArray(saved.squadA) && saved.squadA.length > 0) setSquadA(saved.squadA);
        if (Array.isArray(saved.squadB) && saved.squadB.length > 0) setSquadB(saved.squadB);
        if (typeof saved.defendersA === 'number') setDefendersA(saved.defendersA);
        if (typeof saved.defendersB === 'number') setDefendersB(saved.defendersB);
        if (typeof saved.emptyRaidsA === 'number') setEmptyRaidsA(saved.emptyRaidsA);
        if (typeof saved.emptyRaidsB === 'number') setEmptyRaidsB(saved.emptyRaidsB);
        if (saved.raidingTeam === 'A' || saved.raidingTeam === 'B') setRaidingTeam(saved.raidingTeam);
        if (typeof saved.setsWonA === 'number') setSetsWonA(saved.setsWonA);
        if (typeof saved.setsWonB === 'number') setSetsWonB(saved.setsWonB);
        if (typeof saved.volleySet === 'number') setVolleySet(saved.volleySet);
        if (Array.isArray(saved.setHistory)) setSetHistory(saved.setHistory);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Persist live match state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          sport,
          teamAHouse,
          teamBHouse,
          teamACustomName,
          teamBCustomName,
          scoreA,
          scoreB,
          matchHalf,
          matchSecondsRemaining,
          eventsLog: eventsLog.slice(0, 60),
          squadA,
          squadB,
          defendersA,
          defendersB,
          emptyRaidsA,
          emptyRaidsB,
          raidingTeam,
          setsWonA,
          setsWonB,
          volleySet,
          setHistory,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [
    sport,
    teamAHouse,
    teamBHouse,
    teamACustomName,
    teamBCustomName,
    scoreA,
    scoreB,
    matchHalf,
    matchSecondsRemaining,
    eventsLog,
    squadA,
    squadB,
    defendersA,
    defendersB,
    emptyRaidsA,
    emptyRaidsB,
    raidingTeam,
    setsWonA,
    setsWonB,
    volleySet,
    setHistory,
  ]);

  // Audio Mute sync
  useEffect(() => {
    sfx.enabled = !soundMuted;
  }, [soundMuted]);

  const getActivePlayer = useCallback(
    (team: 'A' | 'B'): SquadPlayer | undefined => {
      const list = team === 'A' ? squadA : squadB;
      const targetId = team === 'A' ? selectedPlayerIdA : selectedPlayerIdB;
      return list.find((p) => p.id === targetId) || list[0];
    },
    [squadA, squadB, selectedPlayerIdA, selectedPlayerIdB]
  );

  const isCurrentRaidDoOrDie =
    sport === 'Kabaddi' &&
    ((raidingTeam === 'A' && emptyRaidsA === 2) || (raidingTeam === 'B' && emptyRaidsB === 2));

  const resetRaidClock = useCallback((nextTeam?: 'A' | 'B') => {
    setIsRaidRunning(false);
    setRaidSeconds(30);
    if (nextTeam) setRaidingTeam(nextTeam);
  }, []);

  const handleDoOrDieFailure = useCallback(
    (defendingTeam: 'A' | 'B') => {
      const failedRaidingTeam = defendingTeam === 'A' ? 'B' : 'A';
      const failedTeamName = failedRaidingTeam === 'A' ? teamACustomName : teamBCustomName;
      const defendingTeamName = defendingTeam === 'A' ? teamACustomName : teamBCustomName;
      const raiderPlayer = getActivePlayer(failedRaidingTeam);
      const tacklerPlayer = getActivePlayer(defendingTeam);

      if (defendingTeam === 'A') setScoreA((prev) => prev + 1);
      else setScoreB((prev) => prev + 1);

      if (tacklerPlayer) {
        const updateSquad = (prevSquad: SquadPlayer[]) =>
          prevSquad.map((p) =>
            p.id === tacklerPlayer.id
              ? { ...p, tacklePoints: p.tacklePoints + 1, totalPoints: p.totalPoints + 1 }
              : p
          );
        if (defendingTeam === 'A') setSquadA(updateSquad);
        else setSquadB(updateSquad);
      }

      if (failedRaidingTeam === 'A') {
        setEmptyRaidsA(0);
        setDefendersA((prev) => Math.max(1, prev - 1));
      } else {
        setEmptyRaidsB(0);
        setDefendersB((prev) => Math.max(1, prev - 1));
      }

      const newEvent: ScoreEvent = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toLocaleTimeString('en-US', { hour12: false, minute: '2-digit', second: '2-digit' }),
        team: defendingTeam,
        teamName: defendingTeamName,
        points: 1,
        type: 'Do-Or-Die Out',
        isDoOrDie: true,
        playerId: tacklerPlayer?.id,
        playerName: tacklerPlayer?.nameMarathi || tacklerPlayer?.name,
        jerseyNumber: tacklerPlayer?.jerseyNumber,
        desc: `🚨 डू-ऑर-डाय बाद! ${failedTeamName} [${raiderPlayer?.nameMarathi || raiderPlayer?.name || 'रेडर'}] ➔ ${defendingTeamName} +1`,
      };
      setEventsLog((prev) => [newEvent, ...prev]);

      sfx.playBuzzer();
      toast({
        title: '🚨 डू-ऑर-डाय रेड निष्फळ! (Do-or-Die Out)',
        description: `${failedTeamName} ची ३री रेड निष्फळ — ${defendingTeamName} ला +1 गुण.`,
        variant: 'destructive',
      });

      resetRaidClock(defendingTeam);
    },
    [teamACustomName, teamBCustomName, getActivePlayer, resetRaidClock, toast]
  );

  // 30-SEC RAID CLOCK TIMER
  useEffect(() => {
    if (!isRaidRunning) return;
    const interval = setInterval(() => {
      setRaidSeconds((prev) => {
        if (prev <= 1) {
          setIsRaidRunning(false);
          sfx.playBuzzer();
          if (sport === 'Kabaddi') {
            const isDod =
              (raidingTeam === 'A' && emptyRaidsA === 2) ||
              (raidingTeam === 'B' && emptyRaidsB === 2);
            if (isDod) {
              handleDoOrDieFailure(raidingTeam === 'A' ? 'B' : 'A');
            } else {
              toast({
                title: '⏱️ ३० सेकंद संपले! (Raid Time Over)',
                description: 'रेडर वेळेत परत आला नाही — प्रतिस्पर्धी संघाला गुण द्या किंवा रिकामी रेड नोंदवा.',
                variant: 'destructive',
              });
            }
          }
          return 0;
        }
        if (prev <= 6) sfx.playWarning();
        else if (prev <= 11) sfx.playTick();
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isRaidRunning, sport, raidingTeam, emptyRaidsA, emptyRaidsB, handleDoOrDieFailure, toast]);

  // MATCH HALF CLOCK TIMER
  useEffect(() => {
    if (!isMatchClockRunning) return;
    const interval = setInterval(() => {
      setMatchSecondsRemaining((prev) => {
        if (prev <= 1) {
          setIsMatchClockRunning(false);
          sfx.playWhistle();
          toast({
            title: `🔔 हाफ ${matchHalf} समाप्त! (Half Time / Full Time)`,
            description: 'पुढील हाफसाठी वेळ सुरू करा किंवा सामना पूर्ण करा.',
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isMatchClockRunning, matchHalf, toast]);

  // KHO-KHO INNING CLOCK
  useEffect(() => {
    if (!isKhoRunning) return;
    const interval = setInterval(() => {
      setKhoInningSeconds((prev) => {
        if (prev <= 1) {
          setIsKhoRunning(false);
          sfx.playWhistle();
          toast({
            title: `🔔 खो-खो टर्न ${khoTurn} समाप्त!`,
            description: 'पुढील टर्नसाठी संघ बदला.',
          });
          return 0;
        }
        if (prev <= 11) sfx.playTick();
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isKhoRunning, khoTurn, toast]);

  // TIMEOUT CLOCK
  useEffect(() => {
    if (timeoutClock === null) return;
    const interval = setInterval(() => {
      setTimeoutClock((prev) => {
        if (prev === null || prev <= 1) {
          sfx.playWhistle();
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timeoutClock]);

  const startRaidClock = () => {
    if (raidSeconds <= 0) setRaidSeconds(30);
    setIsRaidRunning(true);
    sfx.playWhistle();
  };

  const pauseRaidClock = () => setIsRaidRunning(false);

  const addScore = (team: 'A' | 'B', points: number, type: string = 'Point') => {
    const teamName = team === 'A' ? teamACustomName : teamBCustomName;
    const opponent: 'A' | 'B' = team === 'A' ? 'B' : 'A';

    const activePlayer = getActivePlayer(team);
    const playerName = activePlayer?.nameMarathi || activePlayer?.name || 'Team';
    const jerseyNumber = activePlayer?.jerseyNumber || '';

    if (team === 'A') setScoreA((prev) => Math.max(0, prev + points));
    else setScoreB((prev) => Math.max(0, prev + points));

    if (activePlayer && points > 0) {
      const updateSquad = (prevSquad: SquadPlayer[]) =>
        prevSquad.map((p) => {
          if (p.id !== activePlayer.id) return p;
          const isBonus = type.includes('Bonus');
          const isTackle = type.includes('Tackle');
          const isSuperRaid = type.includes('Super Raid') || (points >= 3 && !isTackle);
          const isSuperTackle = type.includes('Super Tackle');

          return {
            ...p,
            totalPoints: p.totalPoints + points,
            bonusPoints: isBonus ? p.bonusPoints + points : p.bonusPoints,
            tacklePoints: isTackle ? p.tacklePoints + points : p.tacklePoints,
            raidPoints: !isTackle && !isBonus ? p.raidPoints + points : p.raidPoints,
            superRaids: isSuperRaid ? p.superRaids + 1 : p.superRaids,
            superTackles: isSuperTackle ? p.superTackles + 1 : p.superTackles,
          };
        });

      if (team === 'A') setSquadA(updateSquad);
      else setSquadB(updateSquad);
    }

    const playerBadgeText = jerseyNumber ? `#${jerseyNumber} ${playerName}` : playerName;
    const newEvent: ScoreEvent = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toLocaleTimeString('en-US', { hour12: false, minute: '2-digit', second: '2-digit' }),
      team,
      teamName,
      points,
      type,
      playerId: activePlayer?.id,
      playerName,
      jerseyNumber,
      isDoOrDie: isCurrentRaidDoOrDie,
      desc: `${teamName}: [${playerBadgeText}] ${points > 0 ? `+${points}` : points} (${type})`,
    };
    setEventsLog((prev) => [newEvent, ...prev]);

    if (sport === 'Kabaddi' && points > 0) {
      if (type.includes('Raid') || type.includes('Touch') || type.includes('Bonus')) {
        if (team === 'A') {
          setEmptyRaidsA(0);
          const taken = type.includes('Bonus') ? Math.max(0, points - 1) : points;
          if (taken > 0) setDefendersB((prev) => Math.max(0, prev - taken));
        } else {
          setEmptyRaidsB(0);
          const taken = type.includes('Bonus') ? Math.max(0, points - 1) : points;
          if (taken > 0) setDefendersA((prev) => Math.max(0, prev - taken));
        }
      } else if (type.includes('Tackle')) {
        if (team === 'A') {
          setEmptyRaidsB(0);
          setDefendersB((prev) => Math.max(0, prev - 1));
        } else {
          setEmptyRaidsA(0);
          setDefendersA((prev) => Math.max(0, prev - 1));
        }
      } else if (type === 'All-Out') {
        if (opponent === 'A') setDefendersA(7);
        else setDefendersB(7);
        sfx.playWhistle();
      }
      resetRaidClock(opponent);
    }

    if (sport === 'Kho Kho' && points > 0) {
      setBatchDismissedCount((prev) => {
        const next = prev + 1;
        if (next >= 3) {
          setActiveBatch((b) => (b % 3) + 1);
          toast({
            title: `🛡️ तुकडी ${activeBatch} ऑल-आउट!`,
            description: 'पुढील ३ खेळाडूंची तुकडी मैदानात येत आहे.',
          });
          return 0;
        }
        return next;
      });
    }

    if (sport === 'Volleyball' && points > 0) {
      setServingTeam(team);
      const currentScoreA = team === 'A' ? scoreA + points : scoreA;
      const currentScoreB = team === 'B' ? scoreB + points : scoreB;
      const isDecidingSet = volleySet === volleyBestOf;
      const targetPoints = isDecidingSet ? 15 : 25;

      if (
        (currentScoreA >= targetPoints || currentScoreB >= targetPoints) &&
        Math.abs(currentScoreA - currentScoreB) >= 2
      ) {
        const setWinner = currentScoreA > currentScoreB ? 'A' : 'B';
        const winnerName = setWinner === 'A' ? teamACustomName : teamBCustomName;
        sfx.playWhistle();
        if (setWinner === 'A') setSetsWonA((prev) => prev + 1);
        else setSetsWonB((prev) => prev + 1);

        setSetHistory((prev) => [...prev, { set: volleySet, a: currentScoreA, b: currentScoreB }]);
        setScoreA(0);
        setScoreB(0);
        setVolleySet((prev) => prev + 1);

        toast({
          title: `🏆 सेट ${volleySet} विजयी: ${winnerName}!`,
          description: `अंतिम सेट गुण: ${currentScoreA} - ${currentScoreB}`,
        });
      }
    }
  };

  const handleEmptyRaid = () => {
    if (raidingTeam === 'A') {
      if (emptyRaidsA === 0) {
        setEmptyRaidsA(1);
        toast({ title: '⚪ १ली रिकामी रेड (Empty 1)', description: `${teamACustomName} — १ रिकामी रेड.` });
        resetRaidClock('B');
      } else if (emptyRaidsA === 1) {
        setEmptyRaidsA(2);
        sfx.playWarning();
        toast({
          title: '⚠️ २री रिकामी रेड! पुढील रेड DO-OR-DIE!',
          description: `${teamACustomName} ची पुढील ३री रेड करो किंवा मरो असेल!`,
          variant: 'destructive',
        });
        resetRaidClock('B');
      } else {
        handleDoOrDieFailure('B');
      }
    } else {
      if (emptyRaidsB === 0) {
        setEmptyRaidsB(1);
        toast({ title: '⚪ १ली रिकामी रेड (Empty 1)', description: `${teamBCustomName} — १ रिकामी रेड.` });
        resetRaidClock('A');
      } else if (emptyRaidsB === 1) {
        setEmptyRaidsB(2);
        sfx.playWarning();
        toast({
          title: '⚠️ २री रिकामी रेड! पुढील रेड DO-OR-DIE!',
          description: `${teamBCustomName} ची पुढील ३री रेड करो किंवा मरो असेल!`,
          variant: 'destructive',
        });
        resetRaidClock('A');
      } else {
        handleDoOrDieFailure('A');
      }
    }
  };

  const undoLastEvent = () => {
    if (eventsLog.length === 0) return;
    const last = eventsLog[0];
    if (last.team === 'A') setScoreA((prev) => Math.max(0, prev - last.points));
    else setScoreB((prev) => Math.max(0, prev - last.points));

    if (last.playerId && last.points > 0) {
      const rollbackSquad = (prevSquad: SquadPlayer[]) =>
        prevSquad.map((p) => {
          if (p.id !== last.playerId) return p;
          const isBonus = last.type.includes('Bonus');
          const isTackle = last.type.includes('Tackle');
          return {
            ...p,
            totalPoints: Math.max(0, p.totalPoints - last.points),
            bonusPoints: isBonus ? Math.max(0, p.bonusPoints - last.points) : p.bonusPoints,
            tacklePoints: isTackle ? Math.max(0, p.tacklePoints - last.points) : p.tacklePoints,
            raidPoints: !isTackle && !isBonus ? Math.max(0, p.raidPoints - last.points) : p.raidPoints,
          };
        });

      if (last.team === 'A') setSquadA(rollbackSquad);
      else setSquadB(rollbackSquad);
    }

    setEventsLog((prev) => prev.slice(1));
    toast({ title: '↩️ नोंद रद्द केली (Undone)', description: last.desc });
  };

  const triggerTimeout = (team: 'A' | 'B') => {
    if (team === 'A' && timeoutsA <= 0) return;
    if (team === 'B' && timeoutsB <= 0) return;

    if (team === 'A') setTimeoutsA((prev) => prev - 1);
    else setTimeoutsB((prev) => prev - 1);

    setIsRaidRunning(false);
    setIsMatchClockRunning(false);
    setIsKhoRunning(false);
    setTimeoutClock(30);
    sfx.playBuzzer();

    toast({
      title: '⏸️ अधिकृत टाइम-आऊट (३० सेकंद)',
      description: `${team === 'A' ? teamACustomName : teamBCustomName} ने टाइम-आऊट घेतला.`,
    });
  };

  const resetEntireMatch = () => {
    if (!window.confirm('तुम्हाला संपूर्ण सामना रिसेट करायचा आहे का? (Reset all scores & stats?)')) return;
    setScoreA(0);
    setScoreB(0);
    setEventsLog([]);
    setRaidSeconds(30);
    setIsRaidRunning(false);
    setEmptyRaidsA(0);
    setEmptyRaidsB(0);
    setDefendersA(7);
    setDefendersB(7);
    setTimeoutsA(2);
    setTimeoutsB(2);
    setMatchHalf(1);
    setMatchSecondsRemaining(halfDurationMins * 60);
    setIsMatchClockRunning(false);
    setKhoTurn(1);
    setKhoInningSeconds(540);
    setIsKhoRunning(false);
    setActiveBatch(1);
    setBatchDismissedCount(0);
    setVolleySet(1);
    setSetsWonA(0);
    setSetsWonB(0);
    setSetHistory([]);
    setTimeoutClock(null);

    setSquadA((prev) =>
      prev.map((p) => ({ ...p, raidPoints: 0, tacklePoints: 0, bonusPoints: 0, totalPoints: 0, superRaids: 0, superTackles: 0 }))
    );
    setSquadB((prev) =>
      prev.map((p) => ({ ...p, raidPoints: 0, tacklePoints: 0, bonusPoints: 0, totalPoints: 0, superRaids: 0, superTackles: 0 }))
    );

    toast({ title: 'सामना रिसेट झाला (Match Reset)' });
  };

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const houseAObj = SCHOOL_HOUSES.find((h) => h.id === teamAHouse) || SCHOOL_HOUSES[0];
  const houseBObj = SCHOOL_HOUSES.find((h) => h.id === teamBHouse) || SCHOOL_HOUSES[1];

  const allSquadPlayers = useMemo(
    () => [
      ...squadA.map((p) => ({ ...p, team: 'A', teamName: teamACustomName })),
      ...squadB.map((p) => ({ ...p, team: 'B', teamName: teamBCustomName })),
    ],
    [squadA, squadB, teamACustomName, teamBCustomName]
  );

  const topRaider = useMemo(() => [...allSquadPlayers].sort((a, b) => b.raidPoints - a.raidPoints)[0], [allSquadPlayers]);
  const topDefender = useMemo(() => [...allSquadPlayers].sort((a, b) => b.tacklePoints - a.tacklePoints)[0], [allSquadPlayers]);
  const topScorer = useMemo(() => [...allSquadPlayers].sort((a, b) => b.totalPoints - a.totalPoints)[0], [allSquadPlayers]);

  // Filtered school players for Squad Loader
  const availableStandards = useMemo(() => {
    const set = new Set<string>();
    allPlayers.forEach((p: any) => {
      if (p.std) set.add(String(p.std));
    });
    return Array.from(set).sort((a, b) => Number(a) - Number(b));
  }, [allPlayers]);

  const filteredRegistryPlayers = useMemo(() => {
    return allPlayers.filter((p: any) => {
      const stdOk = rosterStdFilter === 'ALL' || String(p.std) === rosterStdFilter;
      const sportOk =
        rosterSportFilter === 'ALL' ||
        (p.sport && String(p.sport).toLowerCase().includes(rosterSportFilter.toLowerCase()));
      return stdOk && sportOk;
    });
  }, [allPlayers, rosterStdFilter, rosterSportFilter]);

  const loadPlayersToTeam = (team: 'A' | 'B', count: number = 7) => {
    if (filteredRegistryPlayers.length === 0) {
      toast({ title: 'खेळाडू आढळले नाहीत', description: 'फिल्टर बदलून पहा.', variant: 'destructive' });
      return;
    }
    const slice =
      team === 'A'
        ? filteredRegistryPlayers.slice(0, count)
        : filteredRegistryPlayers.slice(count, count * 2).length > 0
        ? filteredRegistryPlayers.slice(count, count * 2)
        : filteredRegistryPlayers.slice(0, count);

    const mapped = mapRegistryToSquad(slice);
    if (team === 'A') {
      setSquadA(mapped);
      if (mapped[0]) setSelectedPlayerIdA(mapped[0].id);
    } else {
      setSquadB(mapped);
      if (mapped[0]) setSelectedPlayerIdB(mapped[0].id);
    }
    toast({
      title: `✅ ${mapped.length} खेळाडू लोड झाले!`,
      description: `${team === 'A' ? teamACustomName : teamBCustomName} संघ अद्ययावत झाला.`,
    });
  };

  const shareMatchOnWhatsApp = () => {
    const leaderText =
      scoreA > scoreB
        ? `${teamACustomName} आघाडीवर (+${scoreA - scoreB})`
        : scoreB > scoreA
        ? `${teamBCustomName} आघाडीवर (+${scoreB - scoreA})`
        : 'सामना बरोबरीत (Tie)';

    const topScorersA = squadA
      .filter((p) => p.totalPoints > 0)
      .sort((a, b) => b.totalPoints - a.totalPoints)
      .map((p) => `• #${p.jerseyNumber} ${p.nameMarathi || p.name}: ${p.totalPoints} pts (R:${p.raidPoints}, T:${p.tacklePoints})`)
      .join('\n');
    const topScorersB = squadB
      .filter((p) => p.totalPoints > 0)
      .sort((a, b) => b.totalPoints - a.totalPoints)
      .map((p) => `• #${p.jerseyNumber} ${p.nameMarathi || p.name}: ${p.totalPoints} pts (R:${p.raidPoints}, T:${p.tacklePoints})`)
      .join('\n');

    const text =
      `🏆 *शासकीय माध्यमिक आश्रम शाळा वाघंबा - क्रीडा निकाल* 🏆\n` +
      `🏅 *खेळ:* ${sport}\n` +
      `⚔️ *सामना:* ${teamACustomName} vs ${teamBCustomName}\n` +
      `📊 *गुणफलक:* ${teamACustomName} *${scoreA}* - *${scoreB}* ${teamBCustomName}\n` +
      (sport === 'Volleyball' ? `🏐 *सेट्स:* ${setsWonA} - ${setsWonB}\n` : '') +
      `🎯 *स्थिती:* ${leaderText}\n\n` +
      (topScorer && topScorer.totalPoints > 0
        ? `🌟 *सर्वोत्कृष्ट खेळाडू:* #${topScorer.jerseyNumber} ${topScorer.nameMarathi || topScorer.name} (${topScorer.totalPoints} गुण)\n\n`
        : '') +
      (topScorersA ? `🎖️ *${teamACustomName}:*\n${topScorersA}\n\n` : '') +
      (topScorersB ? `🎖️ *${teamBCustomName}:*\n${topScorersB}\n\n` : '') +
      `📅 ${new Date().toLocaleDateString('mr-IN')} • वाघंबा क्रीडा संकुल`;

    if (navigator.share) {
      navigator.share({ title: `${sport} Match Result`, text });
    } else {
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
    }
  };

  // Compact Player Pill Strip for Ground Use
  const renderPlayerStrip = (team: 'A' | 'B') => {
    const list = team === 'A' ? squadA : squadB;
    const activeId = team === 'A' ? selectedPlayerIdA : selectedPlayerIdB;
    const setActiveId = team === 'A' ? setSelectedPlayerIdA : setSelectedPlayerIdB;
    const activePlayer = getActivePlayer(team);

    return (
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[10px] font-black uppercase text-muted-foreground px-0.5">
          <span className="flex items-center gap-1 truncate">
            <UserCheck className="w-3 h-3 shrink-0 text-primary" />
            <span className="truncate">
              #{activePlayer?.jerseyNumber} {activePlayer?.nameMarathi || activePlayer?.name}
            </span>
          </span>
          <span className="shrink-0 text-primary font-black">{activePlayer?.totalPoints || 0} pts</span>
        </div>
        <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-hide">
          {list.map((p) => {
            const isSel = p.id === activeId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setActiveId(p.id)}
                className={cn(
                  'shrink-0 h-8 min-w-[2.25rem] px-2 rounded-lg font-mono font-black text-xs border transition-all active:scale-95 flex items-center justify-center gap-1',
                  isSel
                    ? 'bg-primary text-white border-primary shadow-sm'
                    : 'bg-muted/50 text-foreground border-border hover:bg-muted'
                )}
                title={`${p.nameMarathi || p.name} (${p.totalPoints} pts)`}
              >
                <span>#{p.jerseyNumber}</span>
                {p.totalPoints > 0 && (
                  <span className={cn('text-[9px] px-1 rounded', isSel ? 'bg-white/20 text-white' : 'bg-amber-500/20 text-amber-700')}>
                    {p.totalPoints}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  // Team Scoring Keypad
  const renderTeamKeypad = (team: 'A' | 'B') => {
    const houseObj = team === 'A' ? houseAObj : houseBObj;
    const customName = team === 'A' ? teamACustomName : teamBCustomName;
    const timeouts = team === 'A' ? timeoutsA : timeoutsB;
    const defenders = team === 'A' ? defendersA : defendersB;
    const setDefenders = team === 'A' ? setDefendersA : setDefendersB;
    const isRaiding = sport === 'Kabaddi' && raidingTeam === team;
    const isServing = sport === 'Volleyball' && servingTeam === team;
    const isChasing = sport === 'Kho Kho' && chasingTeam === team;
    const emptyCount = team === 'A' ? emptyRaidsA : emptyRaidsB;

    return (
      <Card
        className={cn(
          'p-2.5 sm:p-4 rounded-2xl sm:rounded-3xl border-2 flex flex-col justify-between gap-2.5 transition-all shadow-md',
          isFullscreen ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200',
          isRaiding && 'ring-2 ring-orange-500 border-orange-500',
          isServing && 'ring-2 ring-blue-500 border-blue-500',
          isChasing && 'ring-2 ring-purple-500 border-purple-500'
        )}
      >
        {/* Team Header + Status */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className={cn('w-3 h-3 rounded-full shrink-0', houseObj.bg)} />
              <span className="font-black text-xs sm:text-sm uppercase truncate">{customName}</span>
            </div>
            {isRaiding && (
              <Badge className={cn('text-[9px] font-black px-1.5 py-0.5 shrink-0', emptyCount === 2 ? 'bg-red-600 animate-pulse' : 'bg-orange-600')}>
                {emptyCount === 2 ? 'D.O.D' : 'RAID'}
              </Badge>
            )}
            {isServing && <Badge className="bg-blue-600 text-[9px] font-black px-1.5 py-0.5 shrink-0">🏐 SERVE</Badge>}
            {isChasing && <Badge className="bg-purple-600 text-[9px] font-black px-1.5 py-0.5 shrink-0">⚡ CHASE</Badge>}
          </div>

          {/* Kabaddi Court Defenders & Raid Dots */}
          {sport === 'Kabaddi' && (
            <div className="flex items-center justify-between gap-1 bg-muted/40 rounded-xl px-2 py-1.5 text-[10px] font-black">
              <div className="flex items-center gap-1">
                <span className="text-muted-foreground">कोर्ट:</span>
                <button
                  type="button"
                  onClick={() => setDefenders((d) => Math.max(0, d - 1))}
                  className="w-5 h-5 rounded bg-background border flex items-center justify-center active:scale-90"
                  aria-label="Decrease defenders"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className={cn('px-1 font-mono text-xs', defenders <= 3 ? 'text-purple-600' : 'text-primary')}>
                  {defenders}/7
                </span>
                <button
                  type="button"
                  onClick={() => setDefenders((d) => Math.min(7, d + 1))}
                  className="w-5 h-5 rounded bg-background border flex items-center justify-center active:scale-90"
                  aria-label="Increase defenders"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              <div className="flex items-center gap-1" title="Empty Raids">
                {[1, 2, 3].map((dot) => (
                  <span
                    key={dot}
                    className={cn(
                      'w-3.5 h-3.5 rounded-full text-[8px] flex items-center justify-center font-black border',
                      dot <= emptyCount
                        ? emptyCount === 2
                          ? 'bg-red-600 text-white border-red-700 animate-pulse'
                          : 'bg-amber-500 text-white border-amber-600'
                        : dot === 3 && emptyCount === 2
                        ? 'bg-red-600 text-white border-red-700 animate-pulse'
                        : 'bg-background text-muted-foreground'
                    )}
                  >
                    {dot}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Quick Player Chip Selector */}
          {renderPlayerStrip(team)}
        </div>

        {/* BIG THUMB-FRIENDLY SCORING BUTTONS */}
        <div className="space-y-1.5">
          {sport === 'Kabaddi' && (
            <>
              <div className="grid grid-cols-2 gap-1.5">
                <Button
                  onClick={() => addScore(team, 1, 'Touch Point')}
                  className="h-12 sm:h-14 font-black text-sm sm:text-base rounded-xl bg-primary hover:bg-primary/90 text-white shadow active:scale-95"
                >
                  +1 टच
                </Button>
                <Button
                  onClick={() => addScore(team, 2, '2 Raid Points')}
                  className="h-12 sm:h-14 font-black text-sm sm:text-base rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow active:scale-95"
                >
                  +2 रेड
                </Button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <Button
                  onClick={() => addScore(team, 1, 'Bonus Point')}
                  variant="outline"
                  className="h-10 font-black text-[11px] rounded-xl border-amber-500/50 text-amber-700 hover:bg-amber-50 px-1"
                >
                  ⭐ बोनस +1
                </Button>
                <Button
                  onClick={() => addScore(team, defenders <= 3 ? 2 : 1, defenders <= 3 ? 'Super Tackle (+2)' : 'Tackle (+1)')}
                  variant="outline"
                  className="h-10 font-black text-[11px] rounded-xl border-purple-500/50 text-purple-700 hover:bg-purple-50 px-1"
                >
                  🛡️ {defenders <= 3 ? 'सुपर +2' : 'टॅकल +1'}
                </Button>
                <Button
                  onClick={() => addScore(team, 3, 'Super Raid (+3)')}
                  variant="outline"
                  className="h-10 font-black text-[11px] rounded-xl border-orange-500/50 text-orange-700 hover:bg-orange-50 px-1"
                >
                  🔥 +3 रेड
                </Button>
              </div>
              <Button
                onClick={() => addScore(team, 2, 'All-Out')}
                variant="outline"
                className="w-full h-9 font-black text-[11px] rounded-xl border-red-500/50 text-red-700 hover:bg-red-50"
              >
                💥 ऑल-आउट (+2 गुण व ७ खेळाडू पुन्हा)
              </Button>
            </>
          )}

          {sport === 'Kho Kho' && (
            <>
              <div className="grid grid-cols-2 gap-1.5">
                <Button
                  onClick={() => addScore(team, 1, 'Kho-Kho Out')}
                  className="h-12 sm:h-14 font-black text-sm rounded-xl bg-purple-600 hover:bg-purple-700 text-white shadow active:scale-95"
                >
                  +1 बाद (Out)
                </Button>
                <Button
                  onClick={() => addScore(team, 1, 'Pole / Sky Dive')}
                  className="h-12 sm:h-14 font-black text-sm rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow active:scale-95"
                >
                  +1 पोल डाइव्ह
                </Button>
              </div>
              <Button
                onClick={() => setChasingTeam(team)}
                variant="outline"
                className="w-full h-9 font-black text-[11px] rounded-xl border-purple-400 text-purple-700"
              >
                ⚡ चेसिंग संघ बनवा (Set Chaser)
              </Button>
            </>
          )}

          {sport === 'Volleyball' && (
            <>
              <div className="grid grid-cols-2 gap-1.5">
                <Button
                  onClick={() => addScore(team, 1, 'Point')}
                  className="h-12 sm:h-14 font-black text-base rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow active:scale-95"
                >
                  +1 गुण
                </Button>
                <Button
                  onClick={() => addScore(team, 1, 'Ace / Block')}
                  className="h-12 sm:h-14 font-black text-xs sm:text-sm rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow active:scale-95"
                >
                  +1 ऐस / ब्लॉक
                </Button>
              </div>
              <Button
                onClick={() => setServingTeam(team)}
                variant="outline"
                className="w-full h-9 font-black text-[11px] rounded-xl border-blue-400 text-blue-700"
              >
                🏐 सर्व्हिस द्या (Set Serve)
              </Button>
            </>
          )}

          {sport === 'General' && (
            <div className="grid grid-cols-3 gap-1.5">
              <Button
                onClick={() => addScore(team, 1, 'Goal / Point')}
                className="h-12 sm:h-14 font-black text-base rounded-xl bg-primary hover:bg-primary/90 text-white shadow active:scale-95"
              >
                +1
              </Button>
              <Button
                onClick={() => addScore(team, 2, '+2 Points')}
                className="h-12 sm:h-14 font-black text-base rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow active:scale-95"
              >
                +2
              </Button>
              <Button
                onClick={() => addScore(team, 3, '+3 Points')}
                className="h-12 sm:h-14 font-black text-base rounded-xl bg-amber-600 hover:bg-amber-700 text-white shadow active:scale-95"
              >
                +3
              </Button>
            </div>
          )}

          {/* Footer quick controls: -1 fix, Timeout, Set Raider */}
          <div className="flex items-center justify-between gap-1 pt-1 border-t border-border/50">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                if ((team === 'A' ? scoreA : scoreB) > 0) {
                  addScore(team, -1, 'Score Correction');
                }
              }}
              className="h-8 px-2 text-[11px] font-black text-rose-600 hover:bg-rose-50 rounded-lg"
            >
              -1 दुरुस्ती
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => triggerTimeout(team)}
              disabled={timeouts <= 0}
              className="h-8 px-2 text-[11px] font-bold text-muted-foreground rounded-lg"
            >
              ⏱️ T.O ({timeouts})
            </Button>
            {sport === 'Kabaddi' && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setRaidingTeam(team)}
                className="h-8 px-2 text-[11px] font-black text-orange-600 rounded-lg"
              >
                रेडर
              </Button>
            )}
          </div>
        </div>
      </Card>
    );
  };

  return (
    <div
      className={cn(
        'space-y-3 sm:space-y-4 transition-all duration-300',
        isFullscreen && 'fixed inset-0 z-50 bg-slate-950 text-white p-2.5 sm:p-6 overflow-y-auto'
      )}
    >
      {/* ----------------- COMPACT ON-GROUND TOP BAR ----------------- */}
      <div
        className={cn(
          'flex flex-col gap-2.5 p-3 sm:p-4 rounded-2xl sm:rounded-3xl border shadow-sm',
          isFullscreen ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200'
        )}
      >
        {/* Row 1: Title + Quick Utility Icons */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-amber-500/15 flex items-center justify-center text-amber-600 border border-amber-500/30 shrink-0">
              <Trophy className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h2 className={cn('font-black text-sm sm:text-base uppercase tracking-tight truncate', isFullscreen ? 'text-white' : 'text-primary')}>
                {sport} लाईव्ह गुणफलक
              </h2>
              <p className="text-[9px] sm:text-[10px] font-bold text-muted-foreground uppercase tracking-wider truncate">
                मैदान वापर (On-Ground Live Match)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              size="sm"
              variant="outline"
              onClick={() => sfx.playWhistle()}
              className="rounded-xl h-8 px-2.5 text-xs font-black"
              title="शिट्टी (Whistle)"
            >
              🔊
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setSoundMuted(!soundMuted)}
              className="rounded-xl h-8 w-8 p-0"
              title={soundMuted ? 'Unmute' : 'Mute'}
            >
              {soundMuted ? <VolumeX className="w-4 h-4 text-red-500" /> : <Volume2 className="w-4 h-4 text-emerald-600" />}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={shareMatchOnWhatsApp}
              className="rounded-xl h-8 px-2.5 text-xs font-bold text-emerald-700 bg-emerald-50 border-emerald-200"
              title="WhatsApp Share"
            >
              <Share2 className="w-3.5 h-3.5 sm:mr-1" />
              <span className="hidden sm:inline">Share</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => window.print()}
              className="rounded-xl h-8 px-2.5 text-xs font-bold hidden xs:inline-flex"
              title="Print A4 Scorecard"
            >
              <Printer className="w-3.5 h-3.5 sm:mr-1" />
              <span className="hidden sm:inline">Print</span>
            </Button>
            <Button
              size="sm"
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="rounded-xl h-8 px-2.5 text-xs font-black bg-primary text-white"
              title="Stadium Fullscreen"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </Button>
          </div>
        </div>

        {/* Row 2: 3 Clear Tabs + Sport Mode Pills */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="grid grid-cols-3 bg-muted/60 p-1 rounded-xl border gap-1">
            <button
              onClick={() => setActiveTab('arena')}
              className={cn(
                'px-2 py-1.5 rounded-lg text-[11px] sm:text-xs font-black uppercase tracking-wide transition-all text-center',
                activeTab === 'arena' ? 'bg-primary text-white shadow-sm' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              🏟️ लाईव्ह (Live)
            </button>
            <button
              onClick={() => setActiveTab('player_stats')}
              className={cn(
                'px-2 py-1.5 rounded-lg text-[11px] sm:text-xs font-black uppercase tracking-wide transition-all text-center',
                activeTab === 'player_stats' ? 'bg-primary text-white shadow-sm' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              📊 आकडेवारी ({eventsLog.length})
            </button>
            <button
              onClick={() => setActiveTab('squad_setup')}
              className={cn(
                'px-2 py-1.5 rounded-lg text-[11px] sm:text-xs font-black uppercase tracking-wide transition-all text-center',
                activeTab === 'squad_setup' ? 'bg-primary text-white shadow-sm' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              👥 संघ (Squad)
            </button>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide bg-muted/60 p-1 rounded-xl border">
            {['Kabaddi', 'Kho Kho', 'Volleyball', 'General'].map((s) => (
              <button
                key={s}
                onClick={() => {
                  setSport(s);
                  resetRaidClock();
                }}
                className={cn(
                  'shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wide transition-all',
                  sport === s ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ----------------- TIMEOUT ALERT BANNER ----------------- */}
      {timeoutClock !== null && (
        <div className="bg-amber-500 text-slate-950 p-3 sm:p-4 rounded-2xl shadow-xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Clock className="w-6 h-6 animate-spin shrink-0" />
            <div>
              <h3 className="text-sm sm:text-base font-black uppercase">अधिकृत टाइम-आऊट (30s TIMEOUT)</h3>
              <p className="text-[11px] font-bold">विश्रांती व पाणी पिण्यासाठी वेळ.</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="text-2xl sm:text-3xl font-black font-mono bg-slate-950 text-amber-400 px-3 py-1 rounded-xl">
              00:{timeoutClock.toString().padStart(2, '0')}
            </span>
            <Button size="sm" onClick={() => setTimeoutClock(null)} className="bg-slate-950 text-white font-black rounded-xl">
              पुढे सुरू
            </Button>
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* TAB 1: LIVE ON-GROUND MATCH ARENA                                        */}
      {/* ======================================================================== */}
      {activeTab === 'arena' && (
        <div className="space-y-3 sm:space-y-4">
          {/* DO-OR-DIE ALERT BANNER */}
          {sport === 'Kabaddi' && isCurrentRaidDoOrDie && (
            <div className="bg-gradient-to-r from-red-600 via-orange-600 to-red-600 text-white px-4 py-2.5 rounded-2xl shadow-lg flex items-center justify-between gap-2 border-2 border-amber-300 animate-pulse">
              <div className="flex items-center gap-2">
                <Flame className="w-5 h-5 text-amber-300 fill-amber-300 shrink-0" />
                <span className="text-xs sm:text-sm font-black uppercase">
                  🚨 {raidingTeam === 'A' ? teamACustomName : teamBCustomName} — डू-ऑर-डाय (DO-OR-DIE) रेड! गुण आवश्यक!
                </span>
              </div>
              <Badge className="bg-white text-red-700 font-black text-[10px] shrink-0">3RD RAID</Badge>
            </div>
          )}

          {/* 1. UNIFIED STICKY SCOREBOARD + MATCH CLOCK HUD (ALWAYS VISIBLE TOGETHER!) */}
          <Card
            className={cn(
              'p-3 sm:p-4 rounded-2xl sm:rounded-3xl border-2 shadow-lg',
              isFullscreen ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-primary/20'
            )}
          >
            <div className="grid grid-cols-3 gap-2 items-center text-center">
              {/* TEAM A SCORE */}
              <div className={cn('p-2 sm:p-3 rounded-2xl border-2 transition-all', houseAObj.border, isFullscreen ? 'bg-slate-950' : houseAObj.lightBg)}>
                <p className={cn('text-[10px] sm:text-xs font-black uppercase truncate', houseAObj.text)}>{teamACustomName}</p>
                <div className="text-4xl sm:text-6xl font-black font-mono tracking-tighter leading-none my-1 text-slate-900 dark:text-white">
                  {scoreA}
                </div>
                {sport === 'Volleyball' && (
                  <Badge variant="outline" className="text-[10px] font-black border-blue-500 text-blue-700">
                    सेट्स: {setsWonA}
                  </Badge>
                )}
              </div>

              {/* CENTER MATCH CLOCK */}
              <div className="flex flex-col items-center justify-center gap-1.5">
                <div className="flex items-center gap-1">
                  <Badge variant="outline" className="text-[10px] font-black uppercase">
                    {sport === 'Kabaddi' || sport === 'General'
                      ? `हाफ ${matchHalf}`
                      : sport === 'Kho Kho'
                      ? `टर्न ${khoTurn}/4`
                      : `सेट ${volleySet}`}
                  </Badge>
                  {sport !== 'Volleyball' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (sport === 'Kho Kho') setKhoTurn((t) => (t % 4) + 1);
                        else setMatchHalf((h) => (h === 1 ? 2 : h === 2 ? 3 : 1));
                      }}
                      className="text-[10px] font-black text-primary underline px-1"
                    >
                      बदला
                    </button>
                  )}
                </div>

                {sport === 'Volleyball' ? (
                  <div className="space-y-1">
                    <div className="text-lg sm:text-2xl font-black font-mono text-primary">
                      {setsWonA} - {setsWonB}
                    </div>
                    <p className="text-[9px] font-bold text-muted-foreground uppercase">Best of {volleyBestOf}</p>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setVolleyBestOf((b) => (b === 3 ? 5 : 3))}
                      className="h-6 text-[10px] font-black px-2 rounded-lg"
                    >
                      {volleyBestOf === 3 ? '3 सेट' : '5 सेट'}
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="text-2xl sm:text-4xl font-black font-mono tracking-tighter">
                      {sport === 'Kho Kho' ? formatTime(khoInningSeconds) : formatTime(matchSecondsRemaining)}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        onClick={() =>
                          sport === 'Kho Kho'
                            ? setIsKhoRunning(!isKhoRunning)
                            : setIsMatchClockRunning(!isMatchClockRunning)
                        }
                        className={cn(
                          'h-8 px-2.5 sm:px-3 rounded-xl font-black text-[11px] text-white',
                          (sport === 'Kho Kho' ? isKhoRunning : isMatchClockRunning)
                            ? 'bg-amber-600 hover:bg-amber-700'
                            : 'bg-emerald-600 hover:bg-emerald-700'
                        )}
                      >
                        {(sport === 'Kho Kho' ? isKhoRunning : isMatchClockRunning) ? (
                          <Pause className="w-3.5 h-3.5 sm:mr-1" />
                        ) : (
                          <Play className="w-3.5 h-3.5 sm:mr-1" />
                        )}
                        <span className="hidden sm:inline">
                          {(sport === 'Kho Kho' ? isKhoRunning : isMatchClockRunning) ? 'थांबवा' : 'सुरू'}
                        </span>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          if (sport === 'Kho Kho') {
                            setIsKhoRunning(false);
                            setKhoInningSeconds(540);
                          } else {
                            setIsMatchClockRunning(false);
                            setMatchSecondsRemaining(halfDurationMins * 60);
                          }
                        }}
                        className="h-8 w-8 p-0 rounded-xl"
                        title="Reset Clock"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </>
                )}
              </div>

              {/* TEAM B SCORE */}
              <div className={cn('p-2 sm:p-3 rounded-2xl border-2 transition-all', houseBObj.border, isFullscreen ? 'bg-slate-950' : houseBObj.lightBg)}>
                <p className={cn('text-[10px] sm:text-xs font-black uppercase truncate', houseBObj.text)}>{teamBCustomName}</p>
                <div className="text-4xl sm:text-6xl font-black font-mono tracking-tighter leading-none my-1 text-slate-900 dark:text-white">
                  {scoreB}
                </div>
                {sport === 'Volleyball' && (
                  <Badge variant="outline" className="text-[10px] font-black border-blue-500 text-blue-700">
                    सेट्स: {setsWonB}
                  </Badge>
                )}
              </div>
            </div>

            {/* VOLLEYBALL SET HISTORY STRIP */}
            {sport === 'Volleyball' && setHistory.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-1.5 mt-2.5 pt-2 border-t">
                {setHistory.map((s) => (
                  <Badge key={s.set} variant="secondary" className="font-mono font-black text-[10px]">
                    Set {s.set}: {s.a}-{s.b}
                  </Badge>
                ))}
              </div>
            )}
          </Card>

          {/* 2. SPORT-SPECIFIC ACTIVE TIMER BAR (KABADDI 30s RAID / KHO-KHO BATCH) */}
          {sport === 'Kabaddi' && (
            <Card
              className={cn(
                'p-2.5 sm:p-3.5 rounded-2xl border-2 shadow-md',
                isCurrentRaidDoOrDie
                  ? 'border-red-600 bg-red-50/70 dark:bg-red-950/30'
                  : raidSeconds <= 5
                  ? 'border-red-500 bg-red-50/40'
                  : 'border-orange-400/50',
                isFullscreen && 'bg-slate-900 text-white'
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className={cn(
                      'text-3xl sm:text-5xl font-black font-mono tracking-tighter px-3 py-1 rounded-xl border-2 min-w-[4.5rem] text-center',
                      isCurrentRaidDoOrDie || raidSeconds <= 5
                        ? 'text-red-600 border-red-500 bg-white animate-pulse'
                        : raidSeconds <= 10
                        ? 'text-amber-600 border-amber-400 bg-white'
                        : 'text-primary border-primary/20 bg-white'
                    )}
                  >
                    {raidSeconds.toString().padStart(2, '0')}s
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase text-orange-600 flex items-center gap-1">
                      <Flame className="w-3 h-3" /> {raidingTeam === 'A' ? teamACustomName : teamBCustomName} रेड
                    </p>
                    <p className="text-xs font-black truncate max-w-[140px] sm:max-w-[220px]">
                      #{getActivePlayer(raidingTeam)?.jerseyNumber} {getActivePlayer(raidingTeam)?.nameMarathi || getActivePlayer(raidingTeam)?.name}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-1 sm:flex-none justify-end">
                  <Button
                    onClick={isRaidRunning ? pauseRaidClock : startRaidClock}
                    className={cn(
                      'h-10 sm:h-11 px-3 sm:px-4 rounded-xl font-black text-xs text-white shadow',
                      isRaidRunning ? 'bg-amber-600 hover:bg-amber-700' : 'bg-emerald-600 hover:bg-emerald-700'
                    )}
                  >
                    {isRaidRunning ? <Pause className="w-4 h-4 mr-1" /> : <Play className="w-4 h-4 mr-1" />}
                    {isRaidRunning ? 'थांबवा' : 'रेड सुरू'}
                  </Button>
                  <Button
                    onClick={() => resetRaidClock(raidingTeam === 'A' ? 'B' : 'A')}
                    variant="outline"
                    className="h-10 sm:h-11 px-3 rounded-xl font-black text-xs"
                    title="Reset 30s & Switch Raider"
                  >
                    <RotateCcw className="w-4 h-4 mr-1" /> 30s
                  </Button>
                  <Button
                    onClick={handleEmptyRaid}
                    variant={isCurrentRaidDoOrDie ? 'destructive' : 'outline'}
                    className="h-10 sm:h-11 px-3 rounded-xl font-black text-xs"
                  >
                    {isCurrentRaidDoOrDie ? '❌ D.O.D आउट' : 'रिकामी रेड'}
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {sport === 'Kho Kho' && (
            <Card className="p-2.5 sm:p-3 rounded-2xl border-2 border-purple-300 bg-purple-50/50 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-black text-purple-800">
                <Badge className="bg-purple-600 text-white">तुकडी {activeBatch}/3</Badge>
                <span>बाद खेळाडू: {batchDismissedCount}/3</span>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setIsKhoRunning(false);
                  setKhoInningSeconds(540);
                  setChasingTeam((prev) => (prev === 'A' ? 'B' : 'A'));
                  setKhoTurn((t) => (t % 4) + 1);
                }}
                className="h-8 rounded-xl font-black text-xs border-purple-400 text-purple-700"
              >
                पुढील टर्न व संघ बदला
              </Button>
            </Card>
          )}

          {/* 3. SIDE-BY-SIDE TEAM A | TEAM B SCORING KEYPADS (ALWAYS 2 COLUMNS!) */}
          <div className="grid grid-cols-2 gap-2 sm:gap-4 items-stretch">
            {renderTeamKeypad('A')}
            {renderTeamKeypad('B')}
          </div>

          {/* 4. QUICK UNDO & MATCH ACTIONS BAR */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-muted/40 p-2.5 rounded-2xl border">
            <Button
              size="sm"
              variant="outline"
              onClick={undoLastEvent}
              disabled={eventsLog.length === 0}
              className="rounded-xl h-10 px-4 text-xs font-black uppercase bg-white"
            >
              <Undo2 className="w-4 h-4 mr-1.5 text-amber-600" />
              शेवटची नोंद रद्द (Undo)
            </Button>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="ghost" onClick={() => sfx.playBuzzer()} className="h-10 px-3 rounded-xl text-xs font-bold">
                📢 बजर
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={resetEntireMatch}
                className="rounded-xl h-10 px-3 text-xs font-black uppercase text-red-600 hover:bg-red-50"
              >
                <RotateCcw className="w-3.5 h-3.5 mr-1" /> रिसेट
              </Button>
            </div>
          </div>

          {/* 5. COMPACT LIVE TIMELINE */}
          <Card className="p-3 sm:p-4 rounded-2xl border shadow-sm bg-white">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-black text-xs sm:text-sm uppercase text-primary flex items-center gap-1.5">
                <History className="w-4 h-4" /> लाईव्ह नोंदी (Match Log)
              </h3>
              <Badge variant="secondary" className="text-[10px] font-black">{eventsLog.length} नोंदी</Badge>
            </div>
            {eventsLog.length === 0 ? (
              <p className="text-center py-4 text-muted-foreground text-xs font-bold">
                सामन्याची गुण नोंदणी सुरू करा. सर्व नोंदी वेळेसह येथे दिसतील.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                {eventsLog.slice(0, 15).map((event) => (
                  <div
                    key={event.id}
                    className={cn(
                      'flex items-center justify-between p-2 rounded-xl border text-xs',
                      event.isDoOrDie ? 'bg-red-50 border-red-200' : 'bg-muted/30'
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono font-bold text-[10px] text-muted-foreground shrink-0">{event.timestamp}</span>
                      <span className="font-medium text-foreground truncate">{event.desc}</span>
                    </div>
                    <Badge className={cn('text-white font-black text-[10px] shrink-0 ml-2', event.isDoOrDie ? 'bg-red-600' : 'bg-primary')}>
                      {event.points > 0 ? `+${event.points}` : event.points}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ======================================================================== */}
      {/* TAB 2: PLAYER PERFORMANCE SCORECARD & LEADERBOARD                        */}
      {/* ======================================================================== */}
      {activeTab === 'player_stats' && (
        <div className="space-y-4 sm:space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
            <Card className="p-4 rounded-2xl border bg-gradient-to-br from-amber-500/10 to-transparent border-amber-500/30">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black uppercase text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-full">
                  🌟 सर्वोच्च गुणपटू (Top Scorer)
                </span>
                <Crown className="w-5 h-5 text-amber-500" />
              </div>
              {topScorer && topScorer.totalPoints > 0 ? (
                <div>
                  <h4 className="text-lg font-black">#{topScorer.jerseyNumber} {topScorer.nameMarathi || topScorer.name}</h4>
                  <p className="text-xs font-bold text-muted-foreground">{topScorer.teamName}</p>
                  <p className="text-2xl font-black text-amber-600 mt-2">{topScorer.totalPoints} गुण</p>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground italic py-3">अद्याप गुण नोंदवले नाहीत.</p>
              )}
            </Card>

            <Card className="p-4 rounded-2xl border bg-gradient-to-br from-orange-500/10 to-transparent border-orange-500/30">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black uppercase text-orange-700 bg-orange-100 px-2.5 py-0.5 rounded-full">
                  ⚡ सर्वोत्कृष्ट रेडर (Top Raider)
                </span>
                <Flame className="w-5 h-5 text-orange-500" />
              </div>
              {topRaider && topRaider.raidPoints > 0 ? (
                <div>
                  <h4 className="text-lg font-black">#{topRaider.jerseyNumber} {topRaider.nameMarathi || topRaider.name}</h4>
                  <p className="text-xs font-bold text-muted-foreground">{topRaider.teamName}</p>
                  <p className="text-2xl font-black text-orange-600 mt-2">{topRaider.raidPoints} रेड गुण</p>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground italic py-3">अद्याप रेड गुण नाहीत.</p>
              )}
            </Card>

            <Card className="p-4 rounded-2xl border bg-gradient-to-br from-purple-500/10 to-transparent border-purple-500/30">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black uppercase text-purple-700 bg-purple-100 px-2.5 py-0.5 rounded-full">
                  🛡️ सर्वोत्कृष्ट पकडपटू (Top Defender)
                </span>
                <Shield className="w-5 h-5 text-purple-500" />
              </div>
              {topDefender && topDefender.tacklePoints > 0 ? (
                <div>
                  <h4 className="text-lg font-black">#{topDefender.jerseyNumber} {topDefender.nameMarathi || topDefender.name}</h4>
                  <p className="text-xs font-bold text-muted-foreground">{topDefender.teamName}</p>
                  <p className="text-2xl font-black text-purple-600 mt-2">{topDefender.tacklePoints} टॅकल गुण</p>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground italic py-3">अद्याप टॅकल गुण नाहीत.</p>
              )}
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {[
              { name: teamACustomName, score: scoreA, squad: squadA, house: houseAObj },
              { name: teamBCustomName, score: scoreB, squad: squadB, house: houseBObj },
            ].map((t, i) => (
              <Card key={i} className="p-4 rounded-2xl border shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className={cn('w-3 h-3 rounded-full', t.house.bg)} />
                    <h3 className="font-black text-sm uppercase text-primary">{t.name}</h3>
                  </div>
                  <Badge className="bg-primary text-white font-black text-xs">एकूण: {t.score}</Badge>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b text-muted-foreground font-black text-[10px] uppercase">
                        <th className="py-2 px-1">#</th>
                        <th className="py-2 px-2">खेळाडू</th>
                        <th className="py-2 px-1 text-center">रेड</th>
                        <th className="py-2 px-1 text-center">बोनस</th>
                        <th className="py-2 px-1 text-center">टॅकल</th>
                        <th className="py-2 px-1 text-right">एकूण</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y font-bold">
                      {t.squad.map((p) => (
                        <tr key={p.id} className={cn(p.totalPoints > 0 && 'bg-amber-50/50')}>
                          <td className="py-2 px-1 font-mono font-black text-primary">#{p.jerseyNumber}</td>
                          <td className="py-2 px-2">{p.nameMarathi || p.name}</td>
                          <td className="py-2 px-1 text-center text-orange-600">{p.raidPoints}</td>
                          <td className="py-2 px-1 text-center text-amber-600">{p.bonusPoints}</td>
                          <td className="py-2 px-1 text-center text-purple-600">{p.tacklePoints}</td>
                          <td className="py-2 px-1 text-right font-black text-primary">{p.totalPoints}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* TAB 3: SQUAD ROSTER, SCHOOL ROSTER LOADER & MATCH SETTINGS               */}
      {/* ======================================================================== */}
      {activeTab === 'squad_setup' && (
        <div className="space-y-4">
          {/* Match Settings & School Roster Loader */}
          <Card className="p-4 rounded-2xl border-2 border-primary/15 bg-primary/5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-black text-sm uppercase text-primary flex items-center gap-2">
                <Users className="w-4 h-4" /> शाळेतील विद्यार्थी संघात लोड करा (Load From School Roster)
              </h3>
              <div className="flex items-center gap-2 text-xs font-bold">
                <span>हाफ वेळ (मिनिटे):</span>
                {[10, 15, 20].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setHalfDurationMins(m);
                      setMatchSecondsRemaining(m * 60);
                      setIsMatchClockRunning(false);
                    }}
                    className={cn(
                      'px-2.5 py-1 rounded-lg font-black border text-xs',
                      halfDurationMins === m ? 'bg-primary text-white border-primary' : 'bg-white text-foreground'
                    )}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={rosterStdFilter}
                onChange={(e) => setRosterStdFilter(e.target.value)}
                className="h-9 rounded-xl border px-3 text-xs font-bold bg-white"
              >
                <option value="ALL">सर्व इयत्ता (All Classes)</option>
                {availableStandards.map((s) => (
                  <option key={s} value={s}>
                    इयत्ता {s} वी
                  </option>
                ))}
              </select>

              <select
                value={rosterSportFilter}
                onChange={(e) => setRosterSportFilter(e.target.value)}
                className="h-9 rounded-xl border px-3 text-xs font-bold bg-white"
              >
                <option value="ALL">सर्व खेळ (All Sports)</option>
                <option value="Kabaddi">Kabaddi</option>
                <option value="Kho">Kho Kho</option>
                <option value="Volley">Volleyball</option>
                <option value="Handball">Handball</option>
              </select>

              <Badge variant="outline" className="bg-white font-bold text-xs h-9 px-3">
                {filteredRegistryPlayers.length} खेळाडू उपलब्ध
              </Badge>

              <Button size="sm" onClick={() => loadPlayersToTeam('A', 7)} className="h-9 rounded-xl font-black text-xs bg-red-600 hover:bg-red-700 text-white">
                <Download className="w-3.5 h-3.5 mr-1" /> संघ अ मध्ये भरा
              </Button>
              <Button size="sm" onClick={() => loadPlayersToTeam('B', 7)} className="h-9 rounded-xl font-black text-xs bg-blue-600 hover:bg-blue-700 text-white">
                <Download className="w-3.5 h-3.5 mr-1" /> संघ ब मध्ये भरा
              </Button>
            </div>
          </Card>

          {/* Team A & Team B House + Player Editors */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {[
              {
                label: 'संघ अ (Team A)',
                house: teamAHouse,
                setHouse: setTeamAHouse,
                customName: teamACustomName,
                setCustomName: setTeamACustomName,
                squad: squadA,
                setSquad: setSquadA,
                prefix: 'a',
              },
              {
                label: 'संघ ब (Team B)',
                house: teamBHouse,
                setHouse: setTeamBHouse,
                customName: teamBCustomName,
                setCustomName: setTeamBCustomName,
                squad: squadB,
                setSquad: setSquadB,
                prefix: 'b',
              },
            ].map((teamCfg) => (
              <Card key={teamCfg.prefix} className="p-4 rounded-2xl border shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-black text-sm uppercase text-primary">{teamCfg.label}</h3>
                  <select
                    value={teamCfg.house}
                    onChange={(e) => {
                      teamCfg.setHouse(e.target.value);
                      const found = SCHOOL_HOUSES.find((h) => h.id === e.target.value);
                      if (found && found.id !== 'custom') teamCfg.setCustomName(found.short + ' House');
                    }}
                    className="h-8 rounded-xl border px-2 text-xs font-bold bg-muted/40"
                  >
                    {SCHOOL_HOUSES.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                </div>

                <Input
                  value={teamCfg.customName}
                  onChange={(e) => teamCfg.setCustomName(e.target.value)}
                  className="font-black text-sm uppercase rounded-xl"
                  placeholder="संघ नाव"
                />

                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {teamCfg.squad.map((p, idx) => (
                    <div key={p.id} className="flex items-center gap-2 p-1.5 rounded-xl bg-muted/30 border">
                      <Input
                        value={p.jerseyNumber}
                        onChange={(e) => {
                          const val = e.target.value;
                          teamCfg.setSquad((prev) => prev.map((pl, i) => (i === idx ? { ...pl, jerseyNumber: val } : pl)));
                        }}
                        className="w-14 font-mono font-black text-center h-8 text-xs"
                        placeholder="#"
                      />
                      <Input
                        value={p.nameMarathi || p.name}
                        onChange={(e) => {
                          const val = e.target.value;
                          teamCfg.setSquad((prev) => prev.map((pl, i) => (i === idx ? { ...pl, nameMarathi: val, name: val } : pl)));
                        }}
                        className="flex-1 font-bold h-8 text-xs"
                        placeholder="खेळाडूचे नाव"
                      />
                    </div>
                  ))}
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    teamCfg.setSquad((prev) => [
                      ...prev,
                      {
                        id: `p_${teamCfg.prefix}_${Date.now()}`,
                        jerseyNumber: `${prev.length + 1}`,
                        name: `Player ${prev.length + 1}`,
                        nameMarathi: `खेळाडू ${prev.length + 1}`,
                        raidPoints: 0,
                        tacklePoints: 0,
                        bonusPoints: 0,
                        totalPoints: 0,
                        superRaids: 0,
                        superTackles: 0,
                      },
                    ])
                  }
                  className="w-full h-9 rounded-xl font-black text-xs"
                >
                  <Plus className="w-3.5 h-3.5 mr-1" /> नवीन खेळाडू जोडा
                </Button>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* ----------------- PRINT-ONLY OFFICIAL A4 SCORECARD ----------------- */}
      <div className="hidden print:block fixed inset-0 bg-white p-8 z-[9999] text-black">
        <div className="text-center border-b-2 border-black pb-4 mb-6">
          <h1 className="text-2xl font-black uppercase">शासकीय माध्यमिक आश्रम शाळा वाघंबा</h1>
          <p className="text-sm font-bold">तालुका - सुरगाणा, जिल्हा - नाशिक &bull; क्रीडा व शारीरिक शिक्षण विभाग</p>
          <h2 className="text-lg font-black uppercase tracking-wider mt-2 bg-black text-white py-1 px-4 inline-block">
            अधिकृत सामना गुणपत्रिका (OFFICIAL MATCH SCORECARD)
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-4 text-xs font-bold border border-black p-4 mb-4">
          <div><strong>खेळ:</strong> {sport}</div>
          <div><strong>दिनांक:</strong> {new Date().toLocaleDateString('mr-IN')}</div>
          <div><strong>संघ अ:</strong> {teamACustomName}</div>
          <div><strong>संघ ब:</strong> {teamBCustomName}</div>
          <div>
            <strong>अंतिम निकाल:</strong>{' '}
            {scoreA > scoreB
              ? `${teamACustomName} विजयी (+${scoreA - scoreB} गुण)`
              : scoreB > scoreA
              ? `${teamBCustomName} विजयी (+${scoreB - scoreA} गुण)`
              : 'सामना बरोबरीत (Tie)'}
          </div>
          <div><strong>अंतिम गुण:</strong> {teamACustomName} ({scoreA}) - {teamBCustomName} ({scoreB})</div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6">
          {[
            { name: teamACustomName, score: scoreA, squad: squadA },
            { name: teamBCustomName, score: scoreB, squad: squadB },
          ].map((t, idx) => (
            <div key={idx}>
              <h4 className="font-bold text-[11px] mb-1">{t.name} ({t.score} गुण)</h4>
              <table className="w-full text-[10px] border-collapse border border-black">
                <thead>
                  <tr className="bg-gray-100 border-b border-black">
                    <th className="border border-black p-1">#</th>
                    <th className="border border-black p-1 text-left">खेळाडू नाव</th>
                    <th className="border border-black p-1 text-center">रेड</th>
                    <th className="border border-black p-1 text-center">टॅकल</th>
                    <th className="border border-black p-1 text-right">एकूण</th>
                  </tr>
                </thead>
                <tbody>
                  {t.squad.map((p) => (
                    <tr key={p.id}>
                      <td className="border border-black p-1 text-center">#{p.jerseyNumber}</td>
                      <td className="border border-black p-1">{p.nameMarathi || p.name}</td>
                      <td className="border border-black p-1 text-center">{p.raidPoints}</td>
                      <td className="border border-black p-1 text-center">{p.tacklePoints}</td>
                      <td className="border border-black p-1 text-right font-bold">{p.totalPoints}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-8 text-center text-xs font-bold pt-12">
          <div className="border-t border-black pt-2">पंच / मुख्य रेफरी स्वाक्षरी</div>
          <div className="border-t border-black pt-2">क्रीडा शिक्षक स्वाक्षरी</div>
          <div className="border-t border-black pt-2">मुख्याध्यापक / शाळा शिक्का</div>
        </div>
      </div>
    </div>
  );
}
