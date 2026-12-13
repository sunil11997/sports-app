"use client";

import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

type Pt = [number, number];

interface StickPose {
  label: string;
  head: Pt;
  neck: Pt;
  hip: Pt;
  lShoulder: Pt;
  lElbow: Pt;
  lHand: Pt;
  rShoulder: Pt;
  rElbow: Pt;
  rHand: Pt;
  lKnee: Pt;
  lFoot: Pt;
  rKnee: Pt;
  rFoot: Pt;
  arrow?: 'up' | 'out' | 'down' | 'bend-l' | 'bend-r' | 'turn-l' | 'turn-r' | 'march-l' | 'march-r' | 'salute' | 'breathe';
  facing?: 'front' | 'left' | 'right' | 'back';
  extra?: 'flag' | 'squad';
}

// Base neutral standing pose (Savdhan / Attention) centered at x=120, ground y=175
const ATTENTION: StickPose = {
  label: 'सावधान (Attention)',
  head: [120, 38],
  neck: [120, 54],
  hip: [120, 108],
  lShoulder: [104, 58],
  lElbow: [101, 84],
  lHand: [101, 108],
  rShoulder: [136, 58],
  rElbow: [139, 84],
  rHand: [139, 108],
  lKnee: [115, 140],
  lFoot: [114, 174],
  rKnee: [125, 140],
  rFoot: [126, 174],
};

const STAND_EASE: StickPose = {
  label: 'विश्राम (Stand at Ease)',
  head: [120, 38],
  neck: [120, 54],
  hip: [120, 108],
  lShoulder: [104, 58],
  lElbow: [106, 84],
  lHand: [116, 100],
  rShoulder: [136, 58],
  rElbow: [134, 84],
  rHand: [124, 100],
  lKnee: [106, 140],
  lFoot: [100, 174],
  rKnee: [134, 140],
  rFoot: [140, 174],
  arrow: 'out',
};

const ARMS_FORWARD: StickPose = {
  ...ATTENTION,
  label: '१: हात समोर (Arms Forward)',
  lElbow: [100, 58],
  lHand: [82, 58],
  rElbow: [140, 58],
  rHand: [158, 58],
  arrow: 'out',
};

const ARMS_UP: StickPose = {
  ...ATTENTION,
  label: '२: हात वर सरळ (Arms Up)',
  lElbow: [103, 36],
  lHand: [105, 14],
  rElbow: [137, 36],
  rHand: [135, 14],
  arrow: 'up',
};

const ARMS_SIDE: StickPose = {
  ...ATTENTION,
  label: '२: हात बाजूला (Arms Sideways)',
  lElbow: [84, 58],
  lHand: [62, 58],
  rElbow: [156, 58],
  rHand: [178, 58],
  arrow: 'out',
};

const ARMS_UP_CLAP: StickPose = {
  ...ATTENTION,
  label: 'टाळी / हात वर (Overhead Clap)',
  lElbow: [108, 34],
  lHand: [118, 12],
  rElbow: [132, 34],
  rHand: [122, 12],
  lKnee: [105, 140],
  lFoot: [96, 174],
  rKnee: [135, 140],
  rFoot: [144, 174],
  arrow: 'up',
};

const TOE_RISE: StickPose = {
  ...ARMS_UP,
  label: '२: चवड्यावर उभे (Heels Up & Stretch)',
  head: [120, 32],
  neck: [120, 48],
  hip: [120, 102],
  lShoulder: [104, 52],
  rShoulder: [136, 52],
  lElbow: [104, 30],
  lHand: [106, 10],
  rElbow: [136, 30],
  rHand: [134, 10],
  lKnee: [115, 134],
  lFoot: [114, 168],
  rKnee: [125, 134],
  rFoot: [126, 168],
  arrow: 'up',
};

const TOUCH_TOES: StickPose = {
  label: '२: पुढे वाकून अंगठ्याला स्पर्श (Bend Forward)',
  head: [135, 92],
  neck: [126, 86],
  hip: [112, 108],
  lShoulder: [122, 92],
  lElbow: [124, 128],
  lHand: [122, 166],
  rShoulder: [130, 92],
  rElbow: [132, 128],
  rHand: [130, 166],
  lKnee: [114, 142],
  lFoot: [114, 174],
  rKnee: [126, 142],
  rFoot: [126, 174],
  arrow: 'down',
};

const BEND_LEFT: StickPose = {
  label: '२: डावीकडे वाकणे (Bend Left)',
  head: [98, 44],
  neck: [106, 58],
  hip: [120, 108],
  lShoulder: [92, 64],
  lElbow: [84, 88],
  lHand: [80, 114],
  rShoulder: [120, 56],
  rElbow: [106, 30],
  rHand: [84, 24],
  lKnee: [108, 140],
  lFoot: [102, 174],
  rKnee: [132, 140],
  rFoot: [138, 174],
  arrow: 'bend-l',
};

const BEND_RIGHT: StickPose = {
  label: '४: उजवीकडे वाकणे (Bend Right)',
  head: [142, 44],
  neck: [134, 58],
  hip: [120, 108],
  lShoulder: [120, 56],
  lElbow: [134, 30],
  lHand: [156, 24],
  rShoulder: [148, 64],
  rElbow: [156, 88],
  rHand: [160, 114],
  lKnee: [108, 140],
  lFoot: [102, 174],
  rKnee: [132, 140],
  rFoot: [138, 174],
  arrow: 'bend-r',
};

const MARCH_LEFT: StickPose = {
  label: 'लेफ्ट! डावा पाय वर, उजवा हात पुढे (Left Up)',
  head: [120, 38],
  neck: [120, 54],
  hip: [120, 108],
  lShoulder: [104, 58],
  lElbow: [96, 82],
  lHand: [88, 98],
  rShoulder: [136, 58],
  rElbow: [144, 72],
  rHand: [154, 58],
  lKnee: [96, 120],
  lFoot: [96, 152],
  rKnee: [126, 140],
  rFoot: [126, 174],
  arrow: 'march-l',
};

const MARCH_RIGHT: StickPose = {
  label: 'राइट! उजवा पाय वर, डावा हात पुढे (Right Up)',
  head: [120, 38],
  neck: [120, 54],
  hip: [120, 108],
  lShoulder: [104, 58],
  lElbow: [96, 72],
  lHand: [86, 58],
  rShoulder: [136, 58],
  rElbow: [144, 82],
  rHand: [152, 98],
  lKnee: [114, 140],
  lFoot: [114, 174],
  rKnee: [144, 120],
  rFoot: [144, 152],
  arrow: 'march-r',
};

const TURN_LEFT: StickPose = {
  ...ATTENTION,
  label: 'डावे वळ (Left Turn - 90°)',
  facing: 'left',
  lShoulder: [116, 58],
  lElbow: [116, 84],
  lHand: [116, 108],
  rShoulder: [124, 58],
  rElbow: [124, 84],
  rHand: [124, 108],
  lKnee: [116, 140],
  lFoot: [110, 174],
  rKnee: [124, 140],
  rFoot: [124, 174],
  arrow: 'turn-l',
};

const TURN_RIGHT: StickPose = {
  ...ATTENTION,
  label: 'उजवे वळ (Right Turn - 90°)',
  facing: 'right',
  lShoulder: [116, 58],
  lElbow: [116, 84],
  lHand: [116, 108],
  rShoulder: [124, 58],
  rElbow: [124, 84],
  rHand: [124, 108],
  lKnee: [116, 140],
  lFoot: [116, 174],
  rKnee: [124, 140],
  rFoot: [130, 174],
  arrow: 'turn-r',
};

const SALUTE_POSE: StickPose = {
  ...ATTENTION,
  label: 'सलामी! उजवा हात भुवईजवळ (Salute)',
  rElbow: [158, 56],
  rHand: [132, 34],
  arrow: 'salute',
  extra: 'flag',
};

const BREATHE_IN: StickPose = {
  ...ARMS_SIDE,
  label: '१-४: दीर्घ श्वास घ्या, हात वर (Inhale & Arms Up)',
  lElbow: [96, 40],
  lHand: [108, 16],
  rElbow: [144, 40],
  rHand: [132, 16],
  arrow: 'breathe',
};

const SQUAD_DRESSING: StickPose = {
  ...ATTENTION,
  label: 'सज्ज! उजवा हात सरळ रेषेत (Squad Dressing)',
  rElbow: [158, 58],
  rHand: [180, 58],
  extra: 'squad',
  arrow: 'out',
};

function getPosesForDrill(drillName: string): StickPose[] {
  const key = (drillName || '').toLowerCase();

  if (key.includes('exercise no 1')) {
    return [ATTENTION, ARMS_FORWARD, ARMS_UP, ATTENTION];
  }
  if (key.includes('exercise no 2')) {
    return [ATTENTION, ARMS_SIDE, ARMS_UP, ATTENTION];
  }
  if (key.includes('exercise no 3')) {
    return [ATTENTION, TOE_RISE, ARMS_SIDE, ATTENTION];
  }
  if (key.includes('exercise no 4')) {
    return [ATTENTION, ARMS_UP, TOUCH_TOES, ATTENTION];
  }
  if (key.includes('exercise no 5')) {
    return [ATTENTION, BEND_LEFT, ATTENTION, BEND_RIGHT];
  }
  if (key.includes('jumping jacks')) {
    return [ATTENTION, ARMS_UP_CLAP, ATTENTION, ARMS_UP_CLAP];
  }
  if (key.includes('arm swings')) {
    return [ATTENTION, ARMS_FORWARD, ARMS_UP, ARMS_SIDE];
  }
  if (key.includes('trunk bending')) {
    return [ATTENTION, BEND_LEFT, TOUCH_TOES, BEND_RIGHT];
  }
  if (key.includes('marching') || key.includes('kadam tal')) {
    return [ATTENTION, MARCH_LEFT, MARCH_RIGHT, MARCH_LEFT];
  }
  if (key.includes('tej chal') || key.includes('quick march')) {
    return [ATTENTION, MARCH_LEFT, MARCH_RIGHT, SALUTE_POSE];
  }
  if (key.includes('savdhan') || key.includes('vishram')) {
    return [STAND_EASE, ATTENTION, STAND_EASE, ATTENTION];
  }
  if (key.includes('turn') || key.includes('वळ')) {
    return [ATTENTION, TURN_LEFT, ATTENTION, TURN_RIGHT];
  }
  if (key.includes('salute') || key.includes('सलामी') || key.includes('flag')) {
    return [ATTENTION, SALUTE_POSE, MARCH_LEFT, SALUTE_POSE];
  }
  if (key.includes('squad') || key.includes('dressing') || key.includes('ओळ')) {
    return [STAND_EASE, SQUAD_DRESSING, ATTENTION, SQUAD_DRESSING];
  }
  if (key.includes('deep breathing') || key.includes('cool-down') || key.includes('pranayama') || key.includes('anulom')) {
    return [ATTENTION, BREATHE_IN, ARMS_SIDE, ATTENTION];
  }
  if (key.includes('warm-up') || key.includes('freehand')) {
    return [ATTENTION, ARMS_SIDE, ARMS_UP_CLAP, TOUCH_TOES];
  }
  // Default athletic drill cycle
  return [ATTENTION, ARMS_FORWARD, ARMS_UP, ATTENTION];
}

export function PtParadeSketch({
  drillName,
  category,
}: {
  drillName: string;
  category?: 'Yoga' | 'PT Mass' | 'Parade' | string;
}) {
  const poses = getPosesForDrill(drillName);
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    setStepIdx(0);
    setIsPlaying(true);
  }, [drillName]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setStepIdx((prev) => (prev + 1) % poses.length);
    }, 1100);
    return () => clearInterval(timer);
  }, [isPlaying, poses.length]);

  const pose = poses[stepIdx % poses.length];

  return (
    <div className="bg-slate-900 rounded-[2rem] p-4 sm:p-5 border-2 border-slate-700 shadow-xl text-white flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Badge className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[9px] font-black uppercase tracking-wider shrink-0">
            {category === 'Parade' ? 'Parade Sketch' : 'Drill Sketch'}
          </Badge>
          <span className="text-[11px] font-black text-amber-300 truncate">
            {pose.label}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={() => setIsPlaying((p) => !p)}
            className="h-7 w-7 rounded-lg bg-white/10 hover:bg-white/20 text-white"
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={() => setStepIdx(0)}
            className="h-7 w-7 rounded-lg bg-white/10 hover:bg-white/20 text-white"
            title="Restart"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* SVG Sketch Canvas */}
      <div className="bg-slate-950/90 rounded-2xl border border-slate-800 p-2 flex items-center justify-center relative overflow-hidden">
        <svg
          viewBox="0 0 240 190"
          className="w-full max-w-[260px] h-[175px]"
          role="img"
          aria-label={`Animated sketch for ${drillName}`}
        >
          {/* Subtle Coaching Grid */}
          <line x1="16" y1="176" x2="224" y2="176" stroke="#334155" strokeWidth="2" strokeDasharray="4 4" />
          <line x1="120" y1="12" x2="120" y2="176" stroke="#1e293b" strokeWidth="1" strokeDasharray="3 3" />

          {/* Optional Flagpole for Salute / Flag March */}
          {pose.extra === 'flag' && (
            <g>
              <line x1="36" y1="20" x2="36" y2="176" stroke="#cbd5e1" strokeWidth="2.5" />
              <rect x="37" y="22" width="28" height="6" fill="#f97316" />
              <rect x="37" y="28" width="28" height="6" fill="#ffffff" />
              <rect x="37" y="34" width="28" height="6" fill="#16a34a" />
            </g>
          )}

          {/* Optional Squad Silhouette for Dressing */}
          {pose.extra === 'squad' && (
            <g opacity="0.35">
              <circle cx="58" cy="46" r="10" fill="none" stroke="#38bdf8" strokeWidth="2" />
              <line x1="58" y1="56" x2="58" y2="112" stroke="#38bdf8" strokeWidth="2.5" />
              <line x1="58" y1="112" x2="52" y2="174" stroke="#38bdf8" strokeWidth="2.5" />
              <line x1="58" y1="112" x2="64" y2="174" stroke="#38bdf8" strokeWidth="2.5" />

              <circle cx="192" cy="46" r="10" fill="none" stroke="#38bdf8" strokeWidth="2" />
              <line x1="192" y1="56" x2="192" y2="112" stroke="#38bdf8" strokeWidth="2.5" />
              <line x1="192" y1="112" x2="186" y2="174" stroke="#38bdf8" strokeWidth="2.5" />
              <line x1="192" y1="112" x2="198" y2="174" stroke="#38bdf8" strokeWidth="2.5" />
            </g>
          )}

          {/* Motion Arrow Hints */}
          {pose.arrow === 'up' && (
            <g stroke="#fbbf24" strokeWidth="2" fill="none">
              <line x1="68" y1="55" x2="68" y2="25" />
              <polyline points="63,31 68,24 73,31" />
              <line x1="172" y1="55" x2="172" y2="25" />
              <polyline points="167,31 172,24 177,31" />
            </g>
          )}
          {pose.arrow === 'down' && (
            <g stroke="#fbbf24" strokeWidth="2" fill="none">
              <line x1="168" y1="88" x2="168" y2="148" />
              <polyline points="163,141 168,149 173,141" />
            </g>
          )}
          {pose.arrow === 'turn-l' && (
            <g stroke="#38bdf8" strokeWidth="2" fill="none">
              <path d="M 92 26 Q 72 34 78 52" />
              <polyline points="73,47 78,53 84,46" />
            </g>
          )}
          {pose.arrow === 'turn-r' && (
            <g stroke="#38bdf8" strokeWidth="2" fill="none">
              <path d="M 148 26 Q 168 34 162 52" />
              <polyline points="156,46 162,53 167,47" />
            </g>
          )}

          {/* Stick Figure Athlete */}
          <g className="transition-all duration-300" strokeLinecap="round" strokeLinejoin="round">
            {/* Torso */}
            <line
              x1={pose.neck[0]}
              y1={pose.neck[1]}
              x2={pose.hip[0]}
              y2={pose.hip[1]}
              stroke="#34d399"
              strokeWidth="4.5"
            />
            {/* Shoulders bar */}
            <line
              x1={pose.lShoulder[0]}
              y1={pose.lShoulder[1]}
              x2={pose.rShoulder[0]}
              y2={pose.rShoulder[1]}
              stroke="#34d399"
              strokeWidth="4"
            />
            {/* Head */}
            <circle
              cx={pose.head[0]}
              cy={pose.head[1]}
              r="12"
              fill="#0f172a"
              stroke="#f8fafc"
              strokeWidth="3.5"
            />
            {/* Facing eye/visor cue for turns */}
            {pose.facing === 'left' && <circle cx={pose.head[0] - 6} cy={pose.head[1] - 2} r="2" fill="#fbbf24" />}
            {pose.facing === 'right' && <circle cx={pose.head[0] + 6} cy={pose.head[1] - 2} r="2" fill="#fbbf24" />}

            {/* Left Arm */}
            <polyline
              points={`${pose.lShoulder[0]},${pose.lShoulder[1]} ${pose.lElbow[0]},${pose.lElbow[1]} ${pose.lHand[0]},${pose.lHand[1]}`}
              fill="none"
              stroke="#38bdf8"
              strokeWidth="3.8"
            />
            <circle cx={pose.lHand[0]} cy={pose.lHand[1]} r="3" fill="#fbbf24" />

            {/* Right Arm */}
            <polyline
              points={`${pose.rShoulder[0]},${pose.rShoulder[1]} ${pose.rElbow[0]},${pose.rElbow[1]} ${pose.rHand[0]},${pose.rHand[1]}`}
              fill="none"
              stroke="#38bdf8"
              strokeWidth="3.8"
            />
            <circle cx={pose.rHand[0]} cy={pose.rHand[1]} r="3" fill="#fbbf24" />

            {/* Left Leg */}
            <polyline
              points={`${pose.hip[0] - 4},${pose.hip[1]} ${pose.lKnee[0]},${pose.lKnee[1]} ${pose.lFoot[0]},${pose.lFoot[1]}`}
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="4"
            />
            <circle cx={pose.lFoot[0]} cy={pose.lFoot[1]} r="3" fill="#34d399" />

            {/* Right Leg */}
            <polyline
              points={`${pose.hip[0] + 4},${pose.hip[1]} ${pose.rKnee[0]},${pose.rKnee[1]} ${pose.rFoot[0]},${pose.rFoot[1]}`}
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="4"
            />
            <circle cx={pose.rFoot[0]} cy={pose.rFoot[1]} r="3" fill="#34d399" />
          </g>
        </svg>
      </div>

      {/* Step / Count Selector */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
          Count / Step:
        </span>
        <div className="flex items-center gap-1.5">
          {poses.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setStepIdx(idx);
              }}
              className={cn(
                'w-7 h-7 rounded-lg font-black text-xs transition-all',
                stepIdx === idx
                  ? 'bg-amber-400 text-slate-950 shadow-sm scale-105'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              )}
            >
              {idx + 1}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
