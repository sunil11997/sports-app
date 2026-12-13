
"use client";

import React, { useState, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { GraduationCap, ArrowLeft, FileText, Users, Sparkles } from 'lucide-react';
import { StandardRegistry } from './StandardRegistry';
import { QuestionPaperGenerator } from './QuestionPaperGenerator';
import { isPlayerArchived } from '@/lib/student-audit-utils';

export function ExamsHub({ store, language = 'English' }: { store: any, language?: string }) {
  const [selectedStd, setSelectedStd] = useState<string | null>(null);
  const [showHigherStds, setShowHigherStds] = useState(false);
  const [examMode, setExamMode] = useState<'marks' | 'question-paper'>('marks');

  const classSummaries = useMemo(() => {
    const summary: Record<string, number> = {};
    for (let i = 1; i <= 12; i++) {
      summary[i.toString()] = 0;
    }
    // Exam hub shows ALL active students (excluding TC/Left archived)
    (store.data.players || []).forEach((p: any) => {
      if (!isPlayerArchived(p) && summary[p.std] !== undefined) summary[p.std]++;
    });
    return summary;
  }, [store.data.players]);

  const visibleStds = useMemo(() => {
    return Object.entries(classSummaries).filter(([std, count]) => {
      const num = parseInt(std, 10);
      if (num <= 10) return true;
      return showHigherStds || count > 0;
    });
  }, [classSummaries, showHigherStds]);

  const isM = language === 'Marathi';

  if (selectedStd) {
    return (
      <div className="space-y-6">
        <Button 
          variant="ghost" 
          onClick={() => setSelectedStd(null)}
          className="font-black uppercase text-xs tracking-widest text-primary hover:bg-primary/5 rounded-full px-6 h-10 border border-primary/10"
        >
          <ArrowLeft className="w-4 h-4 mr-2" /> {isM ? 'परीक्षा केंद्राकडे परत' : 'Back to Exams Hub'}
        </Button>
        <StandardRegistry store={store} std={selectedStd} language={language} />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="bg-primary/5 p-8 sm:p-10 rounded-[2.5rem] sm:rounded-[3.5rem] border-2 border-primary/10 shadow-lg text-center relative overflow-hidden">
        <div className="relative z-10 space-y-4">
          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-white rounded-[1.5rem] flex items-center justify-center mx-auto shadow-xl border border-primary/10">
            <FileText className="w-8 h-8 sm:w-10 sm:h-10 text-primary" />
          </div>
          <h2 className="text-2xl sm:text-4xl font-black text-primary uppercase tracking-tight">
            {isM ? 'शासकीय परीक्षा, गुणदान व प्रश्नपत्रिका केंद्र' : 'Institutional Exam & Question Paper Hub'}
          </h2>
          <p className="text-sm sm:text-base font-medium text-muted-foreground max-w-2xl mx-auto">
            {isM
              ? 'इयत्ता १ ते १० वी साठी सत्रनिहाय गुणदान, प्रश्नपत्रिका जनरेटर (PDF/Word) व एक्सेल गुणपत्रक.'
              : 'Official term-wise grading, automatic editable Question Paper Generator (PDF/Word), and Excel marks sheets.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button
              type="button"
              onClick={() => setExamMode('marks')}
              className={`h-11 px-5 rounded-xl font-black text-xs uppercase ${examMode === 'marks' ? 'bg-primary text-white shadow-md' : 'bg-white text-primary border-2 border-primary/20 hover:bg-primary/5'}`}
            >
              <GraduationCap className="w-4 h-4 mr-1.5" />
              {isM ? 'गुणदान व निकाल (Marks & Grades)' : 'Marks & Grading'}
            </Button>
            <Button
              type="button"
              onClick={() => setExamMode('question-paper')}
              className={`h-11 px-5 rounded-xl font-black text-xs uppercase ${examMode === 'question-paper' ? 'bg-indigo-700 text-white shadow-md' : 'bg-white text-indigo-800 border-2 border-indigo-200 hover:bg-indigo-50'}`}
            >
              <Sparkles className="w-4 h-4 mr-1.5" />
              {isM ? 'प्रश्नपत्रिका जनरेटर (Question Papers)' : 'Question Paper Generator'}
            </Button>
          </div>
        </div>
      </div>

      {examMode === 'question-paper' ? (
        <QuestionPaperGenerator store={store} language={language} />
      ) : (
        <>

      <div className="flex items-center justify-between px-1">
        <p className="text-xs font-black uppercase tracking-widest text-muted-foreground">
          Showing Std 1 – {showHigherStds ? '12' : '10'}
        </p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setShowHigherStds((prev) => !prev)}
          className="text-xs font-black uppercase text-primary rounded-xl"
        >
          {showHigherStds ? 'Hide Std 11–12' : 'Show Std 11–12'}
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {visibleStds.map(([std, count]) => (
          <Card 
            key={std} 
            onClick={() => setSelectedStd(std)}
            className="border-2 rounded-[2.5rem] p-8 hover:border-primary transition-all cursor-pointer group active:scale-95 shadow-xl bg-white relative overflow-hidden"
          >
            <div className="relative z-10 space-y-6">
              <div className="flex justify-between items-start">
                <div className="bg-primary/10 p-4 rounded-2xl group-hover:bg-primary transition-colors">
                  <GraduationCap className="w-8 h-8 text-primary group-hover:text-white" />
                </div>
                <Badge className="bg-primary text-white font-black text-xl px-4 py-1 rounded-full">Std {std}</Badge>
              </div>
              <div className="space-y-1">
                <div className="flex items-end justify-between border-b border-dashed pb-2">
                  <span className="text-muted-foreground font-black text-[10px] uppercase">Enrolled</span>
                  <span className="text-3xl font-black text-primary">{count}</span>
                </div>
                <p className="text-[9px] font-bold text-muted-foreground uppercase pt-2 tracking-widest flex items-center gap-1">
                  <Users className="w-3 h-3" /> Enter Grades
                </p>
              </div>
            </div>
          </Card>
        ))}
      </div>
        </>
      )}
    </div>
  );
}
