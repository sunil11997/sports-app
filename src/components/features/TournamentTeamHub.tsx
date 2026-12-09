"use client";

import React, { useState } from 'react';
import { ShieldCheck, Users, Medal } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TeamEligibilityRoster } from './TeamEligibilityRoster';
import { Teams } from './Teams';
import { TournamentRosters } from './TournamentRosters';

type HubStep = 'eligibility' | 'teams' | 'rosters';

export function TournamentTeamHub({
  store,
  preselectedSport,
  initialStep = 'eligibility',
}: {
  store: any;
  preselectedSport?: string;
  initialStep?: HubStep;
}) {
  const [step, setStep] = useState<HubStep>(initialStep);

  const steps: Array<{
    id: HubStep;
    stepNum: string;
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'eligibility',
      stepNum: '1',
      title: '2027-28 Eligibility',
      subtitle: 'Age Cut-off & Category Sort',
      icon: ShieldCheck,
    },
    {
      id: 'teams',
      stepNum: '2',
      title: 'Category Squads',
      subtitle: 'U14 / U17 / U19 Boys & Girls',
      icon: Users,
    },
    {
      id: 'rosters',
      stepNum: '3',
      title: 'Official 12-Player Rosters',
      subtitle: 'Form-A Print & Excel Export',
      icon: Medal,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white border-2 border-primary/10 rounded-2xl sm:rounded-[2rem] p-3 sm:p-4 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {steps.map((s) => {
            const Icon = s.icon;
            const active = step === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={cn(
                  'flex items-center gap-3 p-3 sm:p-4 rounded-xl sm:rounded-2xl text-left transition-all border-2',
                  active
                    ? 'bg-primary text-white border-primary shadow-md'
                    : 'bg-slate-50/70 text-slate-700 border-transparent hover:border-primary/20 hover:bg-primary/5'
                )}
              >
                <div
                  className={cn(
                    'w-9 h-9 rounded-xl flex items-center justify-center font-black text-xs shrink-0',
                    active ? 'bg-white/20 text-white' : 'bg-primary/10 text-primary'
                  )}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className={cn('text-xs sm:text-sm font-black uppercase tracking-tight truncate', active ? 'text-white' : 'text-primary')}>
                    {s.stepNum}. {s.title}
                  </p>
                  <p className={cn('text-[10px] font-bold truncate', active ? 'text-white/75' : 'text-muted-foreground')}>
                    {s.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {step === 'eligibility' && <TeamEligibilityRoster store={store} preselectedSport={preselectedSport} />}
      {step === 'teams' && <Teams store={store} preselectedSport={preselectedSport} />}
      {step === 'rosters' && <TournamentRosters store={store} preselectedSport={preselectedSport} />}
    </div>
  );
}
