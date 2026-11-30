"use client";

import React, { useMemo } from 'react';
import { format } from 'date-fns';
import { Activity, HeartPulse, Users, CheckCircle2 } from 'lucide-react';
import type { Player } from '@/lib/types';

interface AppleHealthSummaryCardProps {
  players: Player[];
  activeCount: number;
  storeData: any;
  section: string;
  isMarathiView: boolean;
}

function RingArc({
  radius,
  strokeWidth,
  progress,
  color,
  trackColor,
}: {
  radius: number;
  strokeWidth: number;
  progress: number;
  color: string;
  trackColor: string;
}) {
  const clamped = Math.max(0, Math.min(100, progress));
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <>
      <circle
        cx="56"
        cy="56"
        r={radius}
        fill="none"
        stroke={trackColor}
        strokeWidth={strokeWidth}
      />
      <circle
        cx="56"
        cy="56"
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
        transform="rotate(-90 56 56)"
        className="transition-all duration-700 ease-out"
      />
    </>
  );
}

export function AppleHealthSummaryCard({
  players,
  activeCount,
  storeData,
  section,
  isMarathiView,
}: AppleHealthSummaryCardProps) {
  const stats = useMemo(() => {
    const todayKey = format(new Date(), 'yyyy-MM-dd');
    const attendanceMap = storeData?.attendance || {};
    const todayRecords = attendanceMap[todayKey] || {};
    const presentToday = Object.values(todayRecords).filter(
      (v: any) => v === 'Present' || v === true || v?.status === 'Present'
    ).length;

    const attendancePct =
      activeCount > 0 ? Math.min(100, Math.round((presentToday / activeCount) * 100)) : 0;

    const fitnessList: any[] = Array.isArray(storeData?.fitness) ? storeData.fitness : [];
    const avgFitness =
      fitnessList.length > 0
        ? Math.min(
            100,
            Math.round(
              fitnessList.reduce(
                (acc, item) => acc + (Number(item?.overallScore ?? item?.score ?? 0) || 0),
                0
              ) / fitnessList.length
            )
          )
        : 0;

    const completeProfiles = players.filter(
      (p) => Boolean(p.dob) && Boolean(p.photoUrl) && Boolean(p.apaarId || p.saralId)
    ).length;
    const profilePct =
      players.length > 0 ? Math.round((completeProfiles / players.length) * 100) : 0;

    const healthIncidents: any[] = Array.isArray(storeData?.health) ? storeData.health : [];
    const activeInjuries = healthIncidents.filter(
      (h) => h?.status !== 'Recovered' && h?.status !== 'Resolved'
    ).length;

    return {
      presentToday,
      attendancePct,
      avgFitness,
      profilePct,
      activeInjuries,
    };
  }, [players, activeCount, storeData]);

  const isSports = section !== 'general';

  return (
    <div className="ios-grouped-card p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
      {/* Concentric Apple Fitness-style Rings */}
      <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 112 112" className="w-28 h-28">
          <RingArc
            radius={46}
            strokeWidth={9}
            progress={stats.attendancePct || (activeCount > 0 ? 12 : 0)}
            color="#FA114F"
            trackColor="rgba(250, 17, 79, 0.14)"
          />
          <RingArc
            radius={34}
            strokeWidth={9}
            progress={stats.avgFitness || (activeCount > 0 ? 18 : 0)}
            color="#92E82A"
            trackColor="rgba(146, 232, 42, 0.16)"
          />
          <RingArc
            radius={22}
            strokeWidth={9}
            progress={stats.profilePct}
            color="#00D4FF"
            trackColor="rgba(0, 212, 255, 0.15)"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-sm font-bold text-foreground leading-none">{activeCount}</span>
          <span className="text-[9px] font-medium text-muted-foreground mt-0.5">
            {isMarathiView ? (isSports ? 'खेळाडू' : 'विद्यार्थी') : isSports ? 'Athletes' : 'Students'}
          </span>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="flex-1 w-full grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="rounded-xl bg-secondary/60 px-3 py-2.5 flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#FA114F]">
            <Users className="w-3.5 h-3.5" />
            <span>{isMarathiView ? 'आजची हजेरी' : 'Attendance'}</span>
          </div>
          <div className="text-lg font-bold text-foreground leading-tight">
            {stats.attendancePct}%
          </div>
          <div className="text-[11px] text-muted-foreground">
            {stats.presentToday}/{activeCount} {isMarathiView ? 'उपस्थित' : 'present'}
          </div>
        </div>

        <div className="rounded-xl bg-secondary/60 px-3 py-2.5 flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
            <Activity className="w-3.5 h-3.5" />
            <span>{isMarathiView ? 'तंदुरुस्ती' : 'Fitness Avg'}</span>
          </div>
          <div className="text-lg font-bold text-foreground leading-tight">
            {stats.avgFitness > 0 ? `${stats.avgFitness}%` : '—'}
          </div>
          <div className="text-[11px] text-muted-foreground">
            {isMarathiView ? 'सरासरी गुण' : 'Score index'}
          </div>
        </div>

        <div className="rounded-xl bg-secondary/60 px-3 py-2.5 flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-600 dark:text-sky-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{isMarathiView ? 'प्रोफाइल पूर्ण' : 'Profiles'}</span>
          </div>
          <div className="text-lg font-bold text-foreground leading-tight">
            {stats.profilePct}%
          </div>
          <div className="text-[11px] text-muted-foreground">
            {isMarathiView ? 'कागदपत्रे पूर्ण' : 'Verified data'}
          </div>
        </div>

        <div className="rounded-xl bg-secondary/60 px-3 py-2.5 flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
            <HeartPulse className="w-3.5 h-3.5" />
            <span>{isMarathiView ? 'आरोग्य नोंदी' : 'Health Alerts'}</span>
          </div>
          <div className="text-lg font-bold text-foreground leading-tight">
            {stats.activeInjuries}
          </div>
          <div className="text-[11px] text-muted-foreground">
            {isMarathiView ? 'सक्रिय निरीक्षणे' : 'Active cases'}
          </div>
        </div>
      </div>
    </div>
  );
}
