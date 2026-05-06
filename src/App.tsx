/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Calendar, Search, GraduationCap, AlertCircle, CheckCircle2, ShieldCheck, Users, Bug } from "lucide-react";
import { testApi, testCheck } from "./api-debug";

interface StudentResult {
  success: boolean;
  name?: string;
  note?: number;
  message?: string;
  error?: string;
}

export default function App() {
  const [dateNaissance, setDateNaissance] = useState("");
  const [fileId, setFileId] = useState("3s1");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<StudentResult | null>(null);
  const [lastFileId, setLastFileId] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dateNaissance) {
      setError("الرجاء اختيار تاريخ ميلادك أولاً");
      return;
    }

    if (!fileId) {
      setError("الرجاء اختيار القسم");
      return;
    }

    setError(null);
    setLoading(true);
    setResult(null);

    try {
      const response = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dateNaissance, fileId }),
      });

      if (!response.ok) {
        let errorMsg = `خطأ من الخادم (Status: ${response.status})`;
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
           const errData = await response.json();
           errorMsg = errData.error || errorMsg;
        } else {
           const errorText = await response.text();
           errorMsg = `خطأ في الاتصال: استجابة غير صالحة من الخادم (${response.status})`;
           console.error("Server error text:", errorText);
        }
        throw new Error(errorMsg);
      }

      let data;
      const contentType = response.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        data = await response.json();
      } else {
        const text = await response.text();
        console.error("Non-JSON response:", text);
        throw new Error("استجابة غير صالحة من الخادم");
      }

      setResult(data);
      if (data.success) {
        setLastFileId(fileId);
      }
    } catch (err) {
      console.error("Fetch error:", err);
      setError(err instanceof Error ? err.message : "حدث خطأ أثناء الاتصال بالخادم. يرجى المحاولة لاحقاً.");
    } finally {
      setLoading(false);
    }
  };

  const getTeacherName = (id: string) => {
    if (id === "3s1") return "الأستاذ عبد الصمد .م";
    if (id === "3s2") return "الأستاذ يوسف أ";
    return "";
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center font-sans p-4 sm:p-8 selection:bg-blue-100" dir="rtl">
      <motion.div 
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-4xl bg-white rounded-[2rem] sm:rounded-[2.5rem] shadow-2xl shadow-slate-200/60 overflow-hidden flex flex-col md:flex-row border border-slate-100"
      >
        {/* Sidebar Panel */}
        <div className="w-full md:w-5/12 bg-blue-700 p-8 sm:p-10 text-white flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/5 rounded-full blur-3xl"></div>
          
          <div className="relative z-10 space-y-6">
            <motion.div 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="mb-12 flex flex-col items-center text-center"
            >
              <img 
                src="/logo.png" 
                alt="ثانوية محمد بوضياف" 
                className="w-32 h-32 object-contain drop-shadow-2xl brightness-0 invert mb-6"
                referrerPolicy="no-referrer"
              />
              <h1 className="text-lg sm:text-2xl lg:text-3xl font-black tracking-tighter text-white drop-shadow-lg leading-tight w-full whitespace-nowrap">
                ثانوية محمد بوضياف
              </h1>
            </motion.div>
            
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <h1 className="text-3xl sm:text-4xl font-black leading-tight mb-3">نتائج البكالوريا التجريبية في الرياضيات 2026</h1>
              <p className="text-blue-100 text-lg opacity-90 font-medium">بوابة الاستعلام الرسمية عن نتائج امتحانات شهادة البكالوريا.</p>
            </motion.div>
          </div>

          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-12 space-y-6 relative z-10"
          >
            <div className="flex items-center gap-3 text-sm font-semibold text-blue-100 bg-blue-800/40 p-3 rounded-xl border border-white/5">
              <ShieldCheck size={18} className="text-green-400" />
              <span>النظام محدث ومؤمن بالكامل</span>
            </div>
            <p className="text-xs text-blue-200/70 leading-relaxed">
              جميع البيانات المستخرجة مأخوذة من السجلات الرقمية الرسمية المعتمدة لعام 2026.
            </p>
          </motion.div>
        </div>

        {/* Content Panel */}
        <div className="w-full md:w-7/12 p-8 sm:p-12 flex flex-col bg-white">
          <div className="mb-10 space-y-2">
            <h2 className="text-2xl font-bold text-slate-800">ابحث عن نتيجتك</h2>
            <p className="text-slate-500 font-medium">يرجى إدخال تاريخ الميلاد المعتمد في ملف التسجيل.</p>
          </div>

          <form onSubmit={handleCheck} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 block mr-1 flex items-center gap-2">
                  <Users size={16} className="text-blue-500" />
                  القسم (الملف)
                </label>
                <select
                  value={fileId}
                  onChange={(e) => setFileId(e.target.value)}
                  className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all outline-none text-slate-800 font-bold appearance-none cursor-pointer"
                >
                  <option value="3s1">3S1</option>
                  <option value="3s2">3S2</option>
                </select>
              </div>

              <div className="space-y-2">
                <label htmlFor="birth-date" className="text-sm font-bold text-slate-700 block mr-1 flex items-center gap-2">
                  <Calendar size={16} className="text-blue-500" />
                  تاريخ الميلاد
                </label>
                <div className="relative group">
                  <input
                    id="birth-date"
                    type="date"
                    value={dateNaissance}
                    onChange={(e) => setDateNaissance(e.target.value)}
                    className="w-full pr-4 pl-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all outline-none text-slate-800 font-bold"
                    dir="ltr"
                  />
                </div>
              </div>
            </div>

            {error && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 p-4 rounded-xl bg-red-50 text-red-700 text-sm font-bold border border-red-100"
              >
                <AlertCircle size={18} />
                <span>{error}</span>
              </motion.div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-black py-4 px-8 rounded-2xl shadow-xl shadow-blue-200 transition-all flex items-center justify-center gap-2 active:scale-95 cursor-pointer disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="h-6 w-6 border-3 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>عرض النتيجة</span>
                  <Search size={22} strokeWidth={2.5} />
                </>
              )}
            </button>
          </form>

          <div className="flex-1 mt-10 min-h-[140px]">
            <AnimatePresence mode="wait">
              {result ? (
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className={`p-6 rounded-3xl border shadow-sm ${
                    result.success 
                      ? "bg-green-50 border-green-100" 
                      : "bg-orange-50 border-orange-100"
                  }`}
                >
                  {result.success ? (
                    <div className="flex flex-col items-center text-center gap-6">
                      <motion.div
                        initial={{ scale: 0.8, rotate: -10 }}
                        animate={{ scale: 1, rotate: 0 }}
                        className={`w-20 h-20 rounded-3xl flex items-center justify-center shrink-0 shadow-sm border ${
                          (result.note || 0) >= 10 
                            ? "bg-green-500/10 border-green-200/50 text-green-600" 
                            : "bg-blue-500/10 border-blue-200/50 text-blue-600"
                        }`}
                      >
                        {(result.note || 0) >= 10 ? <ShieldCheck size={48} /> : <GraduationCap size={48} />}
                      </motion.div>
                      
                      <div className="space-y-1 w-full">
                        <h3 className="text-3xl font-black text-slate-900 leading-tight">
                          {result.name}
                        </h3>
                        <p className="text-slate-500 font-bold bg-slate-100 inline-block px-4 py-1 rounded-full text-sm">
                          القسم: {lastFileId.toUpperCase()}
                        </p>
                      </div>

                      <div className={`w-full py-8 bg-white rounded-[2rem] border-2 shadow-xl relative overflow-hidden group transition-colors duration-500 ${
                        (result.note || 0) >= 10 
                          ? "border-green-100 shadow-green-900/5" 
                          : "border-blue-100 shadow-blue-900/5"
                      }`}>
                        <div className={`absolute top-0 left-0 w-full h-1 ${
                          (result.note || 0) >= 10 ? "bg-green-500" : "bg-blue-500"
                        }`}></div>
                        
                        <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] mb-2">العلامة النهائية</p>
                        <p className={`text-7xl sm:text-8xl font-black tabular-nums tracking-tighter transition-transform group-hover:scale-105 duration-500 ${
                          (result.note || 0) >= 10 ? "text-green-600" : "text-blue-600"
                        }`}>
                          {result.note?.toFixed(2)}
                        </p>
                        <div className="mt-2 text-slate-300 font-bold">/ 20.00</div>
                      </div>

                      <div className={`w-full p-8 rounded-[2.5rem] border relative overflow-hidden ${
                        (result.note || 0) >= 10 
                          ? "bg-gradient-to-br from-green-50/50 to-white border-green-100/50 shadow-inner" 
                          : "bg-gradient-to-br from-blue-50/50 to-white border-blue-100/50 shadow-inner"
                      }`}>
                        <div className="absolute top-2 right-4 text-4xl opacity-10 select-none">"</div>
                        <p className="text-black text-2xl font-black leading-relaxed relative z-10 px-4">
                          {result.message}
                        </p>
                        <div className="absolute bottom-2 left-4 text-4xl opacity-10 select-none">"</div>
                        
                        <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col items-center gap-2">
                           <span className="text-slate-400 text-[10px] font-black uppercase tracking-widest">تحيات الأستاذ المنسق</span>
                           <span className={`font-bold text-2xl ${
                             (result.note || 0) >= 10 ? "text-green-700" : "text-blue-700"
                           }`}>{getTeacherName(lastFileId)}</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-4 py-2 text-red-700">
                      <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center shrink-0">
                        <AlertCircle size={28} />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold mb-0.5">{result.error}</h3>
                        <p className="text-red-600/70 text-sm">يرجى التأكد من اختيار القسم الصحيح وإدخال تاريخ الميلاد كما هو مسجل.</p>
                      </div>
                    </div>
                  )}
                </motion.div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center h-full opacity-30">
                  <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center text-slate-300 mb-4">
                     <Search size={32} />
                  </div>
                  <p className="text-slate-400 text-sm font-bold">أدخل بياناتك لعرض النتيجة</p>
                </div>
              )}
            </AnimatePresence>
          </div>

          {/* Footer Metadata */}
          <div className="mt-8 pt-8 flex flex-col sm:flex-row justify-between items-center border-t border-slate-100 gap-6">
            <div className="flex gap-8">
              <div className="text-center sm:text-right">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">السنة الدراسية</p>
                <p className="text-sm font-black text-slate-600">2026/2025</p>
              </div>
              <div className="h-8 w-px bg-slate-100 hidden sm:block"></div>
              <div className="text-center sm:text-right">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">الجهة المعنية</p>
                <p className="text-sm font-black text-slate-600">ثانوية محمد بوضياف</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <button 
                onClick={async () => {
                  console.log("Testing API...");
                  const health = await testApi();
                  console.log("Health:", health);
                  const check = await testCheck();
                  console.log("Check:", check);
                  alert(`Health: ${JSON.stringify(health)}\nCheck: ${JSON.stringify(check)}`);
                }}
                className="opacity-10 hover:opacity-100 transition-opacity p-2 text-slate-400 hover:text-blue-500"
                title="Debug API"
              >
                <Bug size={16} />
              </button>
              <div className="flex items-center gap-2 opacity-30 grayscale hover:grayscale-0 transition-all">
                 <span className="text-[10px] font-black tracking-tighter text-slate-900">DIGITAL EDUCATION 2026</span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
