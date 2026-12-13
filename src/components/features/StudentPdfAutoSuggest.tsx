"use client";

import React from 'react';
import { SchoolStudent } from '@/data/waghambaStudents';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface StudentPdfAutoSuggestProps {
  value: string;
  onChange: (value: string) => void;
  onSelectStudent?: (student: SchoolStudent) => void;
  placeholder?: string;
  currentStd?: string;
  className?: string;
  inputClassName?: string;
  label?: React.ReactNode;
  hintText?: string;
  mode?: 'english' | 'marathi';
  autoFocus?: boolean;
}

/**
 * Clean student name input (PDF name suggestions removed).
 */
export function StudentPdfAutoSuggest({
  value,
  onChange,
  placeholder,
  className,
  inputClassName,
  label,
  hintText,
  mode = 'english',
  autoFocus = false,
}: StudentPdfAutoSuggestProps) {
  return (
    <div className={cn("relative w-full", className)}>
      {label && (
        <div className="flex items-center justify-between mb-1.5">
          <div className="font-black text-primary uppercase text-[10px] tracking-widest flex items-center gap-1.5">
            {label}
          </div>
        </div>
      )}

      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder || (mode === 'marathi' ? "मराठी नाव टाका..." : "Type student name...")}
        autoFocus={autoFocus}
        className={cn(
          "h-11 rounded-xl border-2 font-bold focus-visible:ring-primary/30",
          inputClassName
        )}
      />

      {hintText && (
        <p className="text-[10px] font-medium text-muted-foreground mt-1 ml-1">
          {hintText}
        </p>
      )}
    </div>
  );
}
