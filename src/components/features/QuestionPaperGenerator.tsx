"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sparkles,
  Printer,
  FileText,
  Plus,
  Trash2,
  RefreshCw,
  BookOpen,
} from "lucide-react";
import { getOfficialSchoolName } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface QuestionItem {
  id: string;
  text: string;
  marks?: string;
}

interface QuestionSection {
  id: string;
  title: string;
  marks: number;
  questions: QuestionItem[];
}

interface QuestionBankSet {
  q1: string[]; // Fill in blanks / One word
  q2: string[]; // True / False
  q3: string[]; // One sentence answers
  q4: string[]; // Short notes / Rules
  q5: string[]; // Practical / Activity
}

const MARATHI_BANKS: Record<"primary" | "middle" | "high", QuestionBankSet> = {
  primary: {
    q1: [
      "आपल्या राष्ट्रीय खेळाचे नाव ______ हे आहे.",
      "दरवर्षी २१ जून हा दिवस ______ दिन म्हणून साजरा केला जातो.",
      "खेळण्यापूर्वी शरीर गरम करण्यासाठी ______ व्यायाम केला जातो.",
      "दररोज सकाळी लवकर उठून ______ करावे.",
      "स्वच्छ पाण्याने हात धुतल्याने ______ पासून बचाव होतो.",
      "खो-खो खेळात एका संघात ______ खेळाडू मैदानात खेळतात.",
      "सूर्यनमस्कारामध्ये एकूण ______ आसने असतात.",
    ],
    q2: [
      "दररोज व्यायाम केल्याने शरीर निरोगी राहते.",
      "जेवणापूर्वी हात धुणे आवश्यक नसते.",
      "खेळताना खेळाचे नियम पाळणे गरजेचे असते.",
      "मैदानावर कचरा टाकणे ही चांगली सवय आहे.",
      "सूर्यनमस्कारामुळे शरीर लवचिक बनते.",
      "फळे व पालेभाज्या खाल्ल्याने ताकद मिळते.",
    ],
    q3: [
      "तुम्हाला आवडणाऱ्या कोणत्याही दोन मैदानी खेळांची नावे लिहा.",
      "प्राणायाम केल्यामुळे कोणता फायदा होतो?",
      "संतुलित आहार म्हणजे काय?",
      "प्रथमोपचार पेटीत कोणकोणत्या वस्तू असतात?",
      "वैयक्तिक स्वच्छतेच्या दोन चांगल्या सवयी लिहा.",
      "कवायतीचे दोन प्रकार लिहा.",
    ],
    q4: [
      "व्यायामाचे कोणतेही तीन फायदे लिहा.",
      "मैदानावर खेळताना घ्यायची तीन काळजीची तत्त्वे लिहा.",
      "निरोगी आरोग्यासाठी चांगल्या सवयींवर टीप लिहा.",
      "लंगडी किंवा खो-खो खेळाची थोडक्यात माहिती लिहा.",
    ],
    q5: [
      "सूर्यनमस्काराची ५ आसने कृतीसह करून दाखवा.",
      "सावधान - विश्राम व संचलन (March Past) कृती सादर करा.",
      "५० मीटर धावणे व एका पायावर तोल सांभाळणे.",
    ],
  },
  middle: {
    q1: [
      "मेजर ध्यानचंद यांचा जन्मदिवस (२९ ऑगस्ट) ______ दिन म्हणून साजरा केला जातो.",
      "कबड्डी संघात एका वेळी मैदानात ______ खेळाडू खेळतात.",
      "व्हॉलीबॉल खेळाच्या एका संघात ______ मुख्य खेळाडू असतात.",
      "आंतरराष्ट्रीय योग दिन ______ रोजी साजरा केला जातो.",
      "खो-खो खेळात एकूण ______ खांब (Poles) असतात.",
      "पचनसंस्था व श्वसनसंस्था सुधारण्यासाठी ______ अत्यंत उपयुक्त आहे.",
      "धावण्याच्या शर्यतीची सुरुवात ______ या शब्दाने होते.",
    ],
    q2: [
      "कबड्डी हा एक सांघिक खेळ आहे.",
      "तात्काळ ऊर्जेसाठी पाणी व ग्लुकोज उपयुक्त ठरते.",
      "खो-खो खेळात खेळाडू मागे वळून पाहू शकतो.",
      "प्राणायामामुळे एकाग्रता वाढते.",
      "दुखापत झाल्यास त्वरित प्रथमोपचार करणे आवश्यक असते.",
      "जंक फूड दररोज खाणे आरोग्यासाठी चांगले असते.",
    ],
    q3: [
      "कबड्डी खेळातील कोणत्याही दोन कौशल्यांची नावे लिहा.",
      "योगासनांचे दोन प्रमुख फायदे लिहा.",
      "प्रथमोपचार (First Aid) म्हणजे काय?",
      "ऑलिम्पिक ध्वजावरील पाच वर्तुळे कशाचे प्रतीक आहेत?",
      "खो-खो खेळातील दोन नियम लिहा.",
      "शारीरिक तंदुरुस्तीचे (Physical Fitness) दोन घटक लिहा.",
    ],
    q4: [
      "कबड्डी खेळाच्या मैदानाचे माप व नियम थोडक्यात लिहा.",
      "सूर्यनमस्काराचे शारीरिक व मानसिक फायदे स्पष्ट करा.",
      "खेळाडूंच्या आहारात प्रथिने व जीवनसत्त्वांचे महत्त्व लिहा.",
      "शालेय क्रीडा स्पर्धेत शिस्त व संघभावना यांचे महत्त्व लिहा.",
    ],
    q5: [
      "कबड्डीतील चढाई (Raid) किंवा खो-खो मधील खो देण्याचे कौशल्य सादर करा.",
      "१०० मीटर धावणे व लांब उडी प्रात्यक्षिक.",
      "ताडासन, भुजंगासन व पद्मासन सादर करा.",
    ],
  },
  high: {
    q1: [
      "आधुनिक ऑलिम्पिक स्पर्धांची सुरुवात इ.स. ______ मध्ये अथेन्स येथे झाली.",
      "कबड्डी खेळाच्या पुरुष/कुमार मैदानाची लांबी ______ मीटर असते.",
      "मानवी शरीराचा BMI काढण्याचे सूत्र ______ हे आहे.",
      "खो-खो खेळातील एक डाव (Inning) ______ मिनिटांचा असतो.",
      "अॅथलेटिक्स ट्रॅकची प्रमाणित लांबी ______ मीटर असते.",
      "व्हॉलीबॉल नेटची उंची मुलांसाठी ______ मीटर असते.",
      "राष्ट्रीय क्रीडा पुरस्कारांपैकी सर्वोच्च पुरस्कार ______ हा आहे.",
    ],
    q2: [
      "कबड्डीमध्ये बोनस लाईन पार करण्यासाठी किमान ६ खेळाडू मैदानात असावे लागतात.",
      "वॉर्म-अप केल्याने स्नायूंना दुखापत होण्याची शक्यता कमी होते.",
      "व्हॉलीबॉलमध्ये एक खेळाडू सलग दोन वेळा चेंडूला स्पर्श करू शकतो.",
      "योगाभ्यासामुळे मानसिक ताणतणाव कमी होतो.",
      "मुरगळणे (Sprain) झाल्यास RICE पद्धतीने प्रथमोपचार करतात.",
      "क्रीडा मानसशास्त्र खेळाडूचा आत्मविश्वास वाढवण्यास मदत करते.",
    ],
    q3: [
      "BMI (Body Mass Index) म्हणजे काय व त्याचे महत्त्व लिहा.",
      "कबड्डीतील 'लोणा' (Lona) म्हणजे काय? त्याचे किती गुण मिळतात?",
      "RICE प्रथमोपचार पद्धतीचे पूर्ण रूप लिहा.",
      "अॅथलेटिक्समधील दोन मैदानी (Field) व दोन धावण्याच्या (Track) स्पर्धा लिहा.",
      "क्रीडा पोषणात कार्बोहायड्रेट्सची भूमिका काय असते?",
      "अष्टांग योगाची कोणतीही चार अंगे लिहा.",
    ],
    q4: [
      "कबड्डी किंवा खो-खो खेळाचे नियम व कौशल्ये सविस्तर स्पष्ट करा.",
      "खेळाडूंसाठी क्रीडा दुखापती प्रतिबंध व प्रथमोपचार यावर टीप लिहा.",
      "नियमित शारीरिक शिक्षण व योगाभ्यासाचे विद्यार्थ्यांच्या जीवनातील महत्त्व लिहा.",
      "तांत्रिक सराव, वॉर्म-अप आणि कूल-डाऊन यांचे महत्त्व स्पष्ट करा.",
    ],
    q5: [
      "क्रीडा स्पर्धा कौशल्य चाचणी (कबड्डी / खो-खो / व्हॉलीबॉल / गोळाफेक).",
      "शारीरिक क्षमता चाचणी (१०० मी. धावणे, पुश-अप्स, सिट-अप्स, लांब उडी).",
      "प्राणायाम (अनुलोम-विलोम, कपालभाती) व सूर्यनमस्कार प्रात्यक्षिक.",
    ],
  },
};

const ENGLISH_BANKS: Record<"primary" | "middle" | "high", QuestionBankSet> = {
  primary: {
    q1: [
      "International Yoga Day is celebrated every year on ______.",
      "Before starting any sport, we should do ______ exercises.",
      "There are ______ postures in Surya Namaskar.",
      "Washing hands before meals protects us from ______.",
      "Playing outdoor games keeps our body ______ and active.",
    ],
    q2: [
      "Daily exercise keeps our body healthy and strong.",
      "Following rules in a game is not important.",
      "Fruits and green vegetables give us energy.",
      "Surya Namaskar improves body flexibility.",
    ],
    q3: [
      "Write the names of any two outdoor games you like.",
      "What is a balanced diet?",
      "Write two good habits of personal hygiene.",
      "Name two items kept in a First Aid box.",
    ],
    q4: [
      "Write any three benefits of daily exercise.",
      "Write three safety rules to follow on the playground.",
    ],
    q5: [
      "Demonstrate 5 steps of Surya Namaskar.",
      "Perform Attention, Stand-at-Ease and March Past.",
    ],
  },
  middle: {
    q1: [
      "National Sports Day is celebrated on ______ in memory of Major Dhyan Chand.",
      "In Kabaddi, ______ players play on the court for each team.",
      "In Kho-Kho, there are ______ poles on the ground.",
      "A standard Volleyball team has ______ players on the court.",
      "______ helps improve concentration and breathing capacity.",
    ],
    q2: [
      "Kabaddi is an individual indoor sport.",
      "Pranayama helps reduce stress and improve focus.",
      "First Aid should be given immediately after an injury.",
      "Warm-up prevents muscle cramps during play.",
    ],
    q3: [
      "Name any two skills used in Kabaddi.",
      "What is First Aid?",
      "Write two important rules of Kho-Kho.",
      "Name any two components of physical fitness.",
    ],
    q4: [
      "Write a short note on Kabaddi court dimensions and rules.",
      "Explain the importance of proteins and vitamins in a player's diet.",
    ],
    q5: [
      "Demonstrate Kabaddi raid or Kho-Kho chasing skill.",
      "100m sprint and Standing Broad Jump practical.",
    ],
  },
  high: {
    q1: [
      "Modern Olympic Games started in the year ______ at Athens.",
      "A standard Athletics track has a length of ______ meters.",
      "The formula to calculate BMI is ______.",
      "One inning in Kho-Kho lasts for ______ minutes.",
      "The ______ method is used for immediate treatment of sprains.",
    ],
    q2: [
      "Warm-up reduces the risk of sports injuries.",
      "In Volleyball, a player can hit the ball twice consecutively.",
      "A Lona in Kabaddi awards 2 bonus points to the team.",
      "Cool-down exercises help normalize heart rate after practice.",
    ],
    q3: [
      "Define BMI (Body Mass Index) and state its importance.",
      "Write the full form of RICE in First Aid.",
      "Name two Track events and two Field events in Athletics.",
      "What is the role of carbohydrates in sports nutrition?",
    ],
    q4: [
      "Explain the rules and fundamental skills of Kabaddi or Kho-Kho.",
      "Write a detailed note on sports injury prevention and First Aid.",
    ],
    q5: [
      "Sport Skill Assessment (Kabaddi / Kho-Kho / Volleyball / Shot Put).",
      "Physical Fitness Test (100m Run, Sit-ups, Push-ups, Long Jump).",
    ],
  },
};

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function QuestionPaperGenerator({
  store,
  language = "Marathi",
}: {
  store: any;
  language?: string;
}) {
  const { toast } = useToast();
  const [std, setStd] = useState("8");
  const [paperLang, setPaperLang] = useState<"Marathi" | "English">(
    language === "English" ? "English" : "Marathi"
  );
  const [examType, setExamType] = useState("प्रथम सत्र परीक्षा (First Term Exam)");
  const [subject, setSubject] = useState("शारीरिक शिक्षण व आरोग्य (Physical Education & Health)");
  const [totalMarks, setTotalMarks] = useState("50");
  const [duration, setDuration] = useState("२ तास (2 Hours)");
  const [examDate, setExamDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [schoolName, setSchoolName] = useState(() =>
    getOfficialSchoolName(store?.data?.schoolProfile, true)
  );
  const [instructions, setInstructions] = useState(
    "सर्व प्रश्न सोडविणे आवश्यक आहे. उजवीकडील अंक पूर्ण गुण दर्शवितात."
  );
  const [sections, setSections] = useState<QuestionSection[]>([]);

  const generatePaper = (targetStd = std, lang = paperLang, marks = totalMarks) => {
    const stdNum = parseInt(targetStd, 10) || 8;
    const level: "primary" | "middle" | "high" =
      stdNum <= 4 ? "primary" : stdNum <= 7 ? "middle" : "high";
    const bank = lang === "English" ? ENGLISH_BANKS[level] : MARATHI_BANKS[level];
    const total = parseInt(marks, 10) || 50;

    // Distribute marks proportionally
    const m1 = total === 25 ? 5 : total === 100 ? 15 : 10;
    const m2 = total === 25 ? 5 : total === 100 ? 15 : 10;
    const m3 = total === 25 ? 5 : total === 100 ? 20 : 10;
    const m4 = total === 25 ? 5 : total === 100 ? 25 : 10;
    const m5 = total - (m1 + m2 + m3 + m4);

    const count1 = total === 25 ? 5 : 5;
    const count2 = total === 25 ? 5 : 5;
    const count3 = total === 25 ? 3 : 5;
    const count4 = total === 25 ? 2 : 3;
    const count5 = 2;

    const newSections: QuestionSection[] = [
      {
        id: "sec1",
        title:
          lang === "English"
            ? "Q.1 Fill in the blanks."
            : "प्र. १. रिकाम्या जागा भरा.",
        marks: m1,
        questions: shuffleArray(bank.q1)
          .slice(0, count1)
          .map((q, idx) => ({ id: `q1_${idx}_${Date.now()}`, text: q })),
      },
      {
        id: "sec2",
        title:
          lang === "English"
            ? "Q.2 State whether True or False."
            : "प्र. २. चूक की बरोबर ते लिहा.",
        marks: m2,
        questions: shuffleArray(bank.q2)
          .slice(0, count2)
          .map((q, idx) => ({ id: `q2_${idx}_${Date.now()}`, text: q })),
      },
      {
        id: "sec3",
        title:
          lang === "English"
            ? "Q.3 Answer in one sentence."
            : "प्र. ३. एका वाक्यात उत्तरे लिहा.",
        marks: m3,
        questions: shuffleArray(bank.q3)
          .slice(0, count3)
          .map((q, idx) => ({ id: `q3_${idx}_${Date.now()}`, text: q })),
      },
      {
        id: "sec4",
        title:
          lang === "English"
            ? "Q.4 Write short answers / notes."
            : "प्र. ४. थोडक्यात उत्तरे / टीप लिहा.",
        marks: m4,
        questions: shuffleArray(bank.q4)
          .slice(0, count4)
          .map((q, idx) => ({ id: `q4_${idx}_${Date.now()}`, text: q })),
      },
      {
        id: "sec5",
        title:
          lang === "English"
            ? "Q.5 Practical / Ground Activity."
            : "प्र. ५. प्रात्यक्षिक परीक्षा / मैदानी कौशल्य चाचणी.",
        marks: m5,
        questions: shuffleArray(bank.q5)
          .slice(0, count5)
          .map((q, idx) => ({ id: `q5_${idx}_${Date.now()}`, text: q })),
      },
    ];

    setSections(newSections);
    toast({
      title: lang === "English" ? "Question Paper Generated!" : "प्रश्नपत्रिका तयार झाली!",
      description: `Std ${targetStd} • ${marks} Marks`,
      className: "bg-emerald-600 text-white font-bold",
    });
  };

  // Load saved paper or auto-generate on class change
  useEffect(() => {
    try {
      const saved = localStorage.getItem(`wgb_question_paper_std_${std}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.sections) && parsed.sections.length > 0) {
          setSections(parsed.sections);
          if (parsed.examType) setExamType(parsed.examType);
          if (parsed.subject) setSubject(parsed.subject);
          if (parsed.totalMarks) setTotalMarks(parsed.totalMarks);
          if (parsed.duration) setDuration(parsed.duration);
          return;
        }
      }
    } catch {}
    generatePaper(std, paperLang, totalMarks);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [std]);

  // Auto-save edits per class
  useEffect(() => {
    if (sections.length === 0) return;
    try {
      localStorage.setItem(
        `wgb_question_paper_std_${std}`,
        JSON.stringify({ examType, subject, totalMarks, duration, sections })
      );
    } catch {}
  }, [std, examType, subject, totalMarks, duration, sections]);

  const updateSectionTitle = (secId: string, title: string) => {
    setSections((prev) => prev.map((s) => (s.id === secId ? { ...s, title } : s)));
  };

  const updateSectionMarks = (secId: string, marks: number) => {
    setSections((prev) => prev.map((s) => (s.id === secId ? { ...s, marks } : s)));
  };

  const updateQuestionText = (secId: string, qId: string, text: string) => {
    setSections((prev) =>
      prev.map((s) =>
        s.id === secId
          ? {
              ...s,
              questions: s.questions.map((q) => (q.id === qId ? { ...q, text } : q)),
            }
          : s
      )
    );
  };

  const addQuestion = (secId: string) => {
    setSections((prev) =>
      prev.map((s) =>
        s.id === secId
          ? {
              ...s,
              questions: [
                ...s.questions,
                {
                  id: `q_${Date.now()}`,
                  text: paperLang === "English" ? "New question..." : "नवीन प्रश्न येथे लिहा...",
                },
              ],
            }
          : s
      )
    );
  };

  const deleteQuestion = (secId: string, qId: string) => {
    setSections((prev) =>
      prev.map((s) =>
        s.id === secId
          ? { ...s, questions: s.questions.filter((q) => q.id !== qId) }
          : s
      )
    );
  };

  const buildPaperHtml = (forWord: boolean) => {
    const computedTotal = sections.reduce((acc, s) => acc + (Number(s.marks) || 0), 0);
    const sectionsHtml = sections
      .map(
        (sec) => `
      <div class="sec-block">
        <div class="sec-header">
          <span class="sec-title">${sec.title}</span>
          <span class="sec-marks">[${sec.marks} ${paperLang === "English" ? "Marks" : "गुण"}]</span>
        </div>
        <ol class="q-list">
          ${sec.questions.map((q) => `<li>${q.text}</li>`).join("")}
        </ol>
      </div>`
      )
      .join("");

    return `<!DOCTYPE html>
<html lang="${paperLang === "English" ? "en" : "mr"}" ${
      forWord
        ? "xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'"
        : ""
    }>
<head>
  <meta charset="utf-8" />
  <title>Question Paper - Std ${std}</title>
  <style>
    @page { size: A4 portrait; margin: 15mm; }
    body { font-family: 'Noto Sans Devanagari', 'Nirmala UI', Arial, sans-serif; font-size: 11pt; color: #0f172a; line-height: 1.5; margin: 0; padding: ${forWord ? "0" : "20px"}; }
    .no-print { margin-bottom: 14px; text-align: right; }
    .btn-print { background: #1e3a8a; color: #fff; border: none; padding: 9px 18px; border-radius: 8px; font-weight: bold; cursor: pointer; font-size: 13px; }
    .paper-box { border: 2px solid #0f172a; padding: 16px 20px; }
    .school-hdr { text-align: center; font-size: 14pt; font-weight: bold; }
    .exam-hdr { text-align: center; font-size: 12pt; font-weight: bold; color: #1e3a8a; margin-top: 4px; }
    .meta-table { width: 100%; border-collapse: collapse; margin-top: 10px; border-top: 1.5px solid #0f172a; border-bottom: 1.5px solid #0f172a; }
    .meta-table td { padding: 5px 4px; font-size: 10.5pt; font-weight: bold; }
    .instr { font-size: 9.5pt; font-style: italic; margin: 8px 0 14px 0; border-bottom: 1px dashed #64748b; padding-bottom: 6px; }
    .sec-block { margin-bottom: 14px; page-break-inside: avoid; }
    .sec-header { display: flex; justify-content: space-between; font-weight: bold; font-size: 11pt; background: #f1f5f9; padding: 4px 8px; border-left: 4px solid #1e3a8a; }
    .q-list { margin: 6px 0 0 0; padding-left: 24px; }
    .q-list li { margin-bottom: 5px; }
    .footer-sign { margin-top: 28px; display: flex; justify-content: space-between; font-weight: bold; font-size: 10pt; }
    @media print { .no-print { display: none !important; } body { padding: 0; } }
  </style>
</head>
<body>
  ${
    forWord
      ? ""
      : `<div class="no-print"><button class="btn-print" onclick="window.print()">🖨️ प्रिंट / PDF सेव्ह करा (Print / Save PDF)</button></div>`
  }
  <div class="paper-box">
    <div class="school-hdr">${schoolName}</div>
    <div class="exam-hdr">${examType}</div>
    <table class="meta-table">
      <tr>
        <td>${paperLang === "English" ? "Class" : "इयत्ता"}: ${std} ${paperLang === "English" ? "" : "वी"}</td>
        <td>${paperLang === "English" ? "Subject" : "विषय"}: ${subject}</td>
      </tr>
      <tr>
        <td>${paperLang === "English" ? "Date" : "दिनांक"}: ${examDate}</td>
        <td>${paperLang === "English" ? "Time" : "वेळ"}: ${duration} &nbsp;&nbsp;|&nbsp;&nbsp; ${paperLang === "English" ? "Total Marks" : "एकूण गुण"}: ${computedTotal}</td>
      </tr>
    </table>
    <div class="instr">${paperLang === "English" ? "Note:" : "सूचना:"} ${instructions}</div>
    ${sectionsHtml}
    <div class="footer-sign">
      <span>*** Best of Luck / शुभेच्छा ***</span>
      <span>विषय शिक्षक स्वाक्षरी</span>
    </div>
  </div>
</body>
</html>`;
  };

  const handlePrintPdf = () => {
    const win = window.open("", "_blank");
    if (win) {
      win.document.open();
      win.document.write(buildPaperHtml(false));
      win.document.close();
    }
  };

  const handleDownloadWord = () => {
    const html = buildPaperHtml(true);
    const blob = new Blob(["\ufeff", html], {
      type: "application/msword;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Question_Paper_Std_${std}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const computedTotalMarks = sections.reduce((acc, s) => acc + (Number(s.marks) || 0), 0);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <Card className="border-2 border-indigo-200 rounded-[2rem] bg-white shadow-lg overflow-hidden">
        <CardHeader className="bg-indigo-50/70 border-b p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-xl font-black text-indigo-950 uppercase flex items-center gap-2">
                <BookOpen className="w-6 h-6 text-indigo-600" />
                स्वयंचलित प्रश्नपत्रिका जनरेटर (Question Paper Generator)
              </CardTitle>
              <p className="text-xs font-semibold text-muted-foreground mt-1">
                प्रत्येक इयत्तेसाठी स्वयंचलित प्रश्नपत्रिका तयार करा, हवी तशी दुरुस्त (Edit) करा आणि PDF / Word मध्ये डाऊनलोड करा.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                onClick={() => generatePaper(std, paperLang, totalMarks)}
                className="bg-amber-600 hover:bg-amber-700 text-white font-black text-xs rounded-xl h-11 px-4 shadow"
              >
                <RefreshCw className="w-4 h-4 mr-1.5" /> नवीन प्रश्नपत्रिका तयार करा (Auto-Generate)
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleDownloadWord}
                className="border-blue-300 text-blue-800 hover:bg-blue-50 font-black text-xs rounded-xl h-11 px-4"
              >
                <FileText className="w-4 h-4 mr-1.5" /> Word (.doc)
              </Button>
              <Button
                type="button"
                onClick={handlePrintPdf}
                className="bg-indigo-700 hover:bg-indigo-800 text-white font-black text-xs rounded-xl h-11 px-5 shadow"
              >
                <Printer className="w-4 h-4 mr-1.5" /> प्रिंट / PDF
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-6 space-y-6">
          {/* Paper Configuration */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-2xl border">
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-600">
                इयत्ता (Class)
              </label>
              <Select value={std} onValueChange={setStd}>
                <SelectTrigger className="h-10 bg-white font-bold text-xs rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[...Array(12)].map((_, i) => (
                    <SelectItem key={i + 1} value={(i + 1).toString()}>
                      इयत्ता {i + 1} वी (Std {i + 1})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-600">
                माध्यम (Language)
              </label>
              <Select
                value={paperLang}
                onValueChange={(v: "Marathi" | "English") => {
                  setPaperLang(v);
                  generatePaper(std, v, totalMarks);
                }}
              >
                <SelectTrigger className="h-10 bg-white font-bold text-xs rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Marathi">मराठी (Marathi)</SelectItem>
                  <SelectItem value="English">English</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-600">
                एकूण गुण (Marks)
              </label>
              <Select
                value={totalMarks}
                onValueChange={(v) => {
                  setTotalMarks(v);
                  generatePaper(std, paperLang, v);
                }}
              >
                <SelectTrigger className="h-10 bg-white font-bold text-xs rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="25">25 गुण (Unit Test)</SelectItem>
                  <SelectItem value="50">50 गुण (Term Exam)</SelectItem>
                  <SelectItem value="100">100 गुण (Annual)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-600">
                परीक्षेची तारीख (Date)
              </label>
              <Input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="h-10 bg-white font-bold text-xs rounded-xl"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="text-[10px] font-black uppercase text-slate-600">
                शाळेचे नाव (School Name)
              </label>
              <Input
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                className="h-10 bg-white font-bold text-xs rounded-xl"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-600">
                परीक्षेचे नाव (Exam Title)
              </label>
              <Input
                value={examType}
                onChange={(e) => setExamType(e.target.value)}
                className="h-10 bg-white font-bold text-xs rounded-xl"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-600">
                वेळ (Time)
              </label>
              <Input
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="h-10 bg-white font-bold text-xs rounded-xl"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="text-[10px] font-black uppercase text-slate-600">
                विषय (Subject)
              </label>
              <Input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="h-10 bg-white font-bold text-xs rounded-xl"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="text-[10px] font-black uppercase text-slate-600">
                सूचना (Instructions)
              </label>
              <Input
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="h-10 bg-white font-bold text-xs rounded-xl"
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <Badge className="bg-indigo-100 text-indigo-900 border-indigo-200 font-black text-xs px-3 py-1">
              <Sparkles className="w-3.5 h-3.5 mr-1 text-amber-600" />
              एकूण गुण: {computedTotalMarks} (Edited Marks Sum)
            </Badge>
          </div>

          {/* Editable Sections & Questions */}
          <div className="space-y-5">
            {sections.map((sec) => (
              <div
                key={sec.id}
                className="border-2 border-slate-200 rounded-2xl p-4 space-y-3 bg-white"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-xl border">
                  <Input
                    value={sec.title}
                    onChange={(e) => updateSectionTitle(sec.id, e.target.value)}
                    className="h-9 font-black text-xs sm:text-sm text-indigo-950 bg-white flex-1"
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-black uppercase text-slate-500">
                      गुण:
                    </span>
                    <Input
                      type="number"
                      value={sec.marks}
                      onChange={(e) =>
                        updateSectionMarks(sec.id, parseInt(e.target.value, 10) || 0)
                      }
                      className="h-9 w-20 text-center font-black text-xs bg-white"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => addQuestion(sec.id)}
                      className="h-9 text-xs font-bold rounded-lg border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" /> प्रश्न जोडा
                    </Button>
                  </div>
                </div>

                <div className="space-y-2 pl-2">
                  {sec.questions.map((q, qIdx) => (
                    <div key={q.id} className="flex items-start gap-2">
                      <span className="font-black text-xs text-slate-500 pt-2.5 w-6">
                        {qIdx + 1}.
                      </span>
                      <Textarea
                        value={q.text}
                        onChange={(e) =>
                          updateQuestionText(sec.id, q.id, e.target.value)
                        }
                        rows={1}
                        className="min-h-[38px] text-xs font-semibold flex-1 resize-y"
                      />
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => deleteQuestion(sec.id, q.id)}
                        className="h-9 w-9 text-slate-400 hover:text-rose-600 shrink-0"
                        title="Delete question"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
