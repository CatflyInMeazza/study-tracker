"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface DaySummary {
  date: string; approved: number; pending: number; declined: number;
  points: number; totalTasks: number; bonusClaimed: boolean;
}

export default function HistoryPage() {
  const router = useRouter();
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [days, setDays] = useState<DaySummary[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadMonth(m: string) {
    setLoading(true);
    const res = await fetch(`/api/history?month=${m}`);
    if (res.status === 401) { router.push("/login"); return; }
    setDays((await res.json()).days);
    setLoading(false);
  }

  useEffect(() => { loadMonth(month); }, [month]);

  function changeMonth(delta: number) {
    const [y, m] = month.split("-").map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }

  const monthLabel = new Date(`${month}-01`).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const firstDayOfWeek = new Date(`${month}-01`).getDay();
  const totalPoints = days.reduce((s, d) => s + d.points, 0);
  const totalBonuses = days.filter(d => d.bonusClaimed).length;
  const activeDays = days.filter(d => d.approved > 0).length;
  const isFuture = (date: string) => new Date(date + "T12:00:00") > new Date();

  function dayStatus(d: DaySummary) {
    if (d.totalTasks > 0 && d.approved >= d.totalTasks) return "full";
    if (d.approved > 0 || d.pending > 0) return "partial";
    return "empty";
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-cyan-50">
      <div className="max-w-4xl mx-auto px-6 pb-10">
        {/* Header */}
        <div className="flex items-center gap-3 py-5">
          <button onClick={() => router.back()} className="w-9 h-9 rounded-xl bg-white shadow-sm border border-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-50 font-bold">‹</button>
          <div className="flex-1">
            <h1 className="text-xl font-black text-gray-900">Study History</h1>
            <p className="text-gray-400 text-xs">Your learning journey 📅</p>
          </div>
        </div>

        {/* Month navigator */}
        <div className="flex items-center justify-between bg-white rounded-2xl px-4 py-3 shadow-sm border border-gray-100 mb-5">
          <button onClick={() => changeMonth(-1)} className="w-9 h-9 rounded-xl hover:bg-gray-100 flex items-center justify-center text-gray-600 font-bold transition-colors">‹</button>
          <h2 className="font-black text-gray-900">{monthLabel}</h2>
          <button onClick={() => changeMonth(1)} disabled={month >= new Date().toISOString().slice(0, 7)}
            className="w-9 h-9 rounded-xl hover:bg-gray-100 flex items-center justify-center text-gray-600 font-bold transition-colors disabled:opacity-30">›</button>
        </div>

        {/* Monthly stats */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          {[
            { v: totalPoints, l: "Points earned", c: "text-amber-500", i: "⭐" },
            { v: activeDays, l: "Study days", c: "text-violet-500", i: "📚" },
            { v: totalBonuses, l: "Board game", c: "text-emerald-500", i: "🎲" },
          ].map(s => (
            <div key={s.l} className="bg-white rounded-2xl p-3 shadow-sm border border-gray-100 text-center">
              <p className={`text-2xl font-black ${s.c}`}>{s.v}</p>
              <p className="text-xs text-gray-400 mt-0.5">{s.i} {s.l}</p>
            </div>
          ))}
        </div>

        {/* Legend */}
        <div className="flex gap-4 mb-4 text-xs text-gray-400 px-1">
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-emerald-400 inline-block shadow-sm"/>All done</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-amber-300 inline-block shadow-sm"/>Partial</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-gray-200 inline-block"/>None</span>
          <span className="flex items-center gap-1.5">🎲 Bonus</span>
        </div>

        {/* Calendar */}
        {loading ? (
          <div className="bg-white rounded-3xl p-8 text-center shadow-sm border border-gray-100">
            <div className="text-4xl animate-pulse">📅</div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-4 mb-5">
            <div className="grid grid-cols-7 mb-2">
              {["S","M","T","W","T","F","S"].map((d, i) => (
                <div key={i} className="text-center text-xs font-bold text-gray-300 py-1">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: firstDayOfWeek }).map((_, i) => <div key={i} />)}
              {days.map(day => {
                const d = Number(day.date.slice(8));
                const future = isFuture(day.date);
                const status = future ? "empty" : dayStatus(day);
                const hasActivity = status !== "empty";

                return (
                  <Link key={day.date} href={hasActivity ? `/history/${day.date}` : "#"}
                    className={`relative aspect-square rounded-xl flex flex-col items-center justify-center transition-all ${
                      hasActivity ? "hover:scale-110 cursor-pointer hover:shadow-md" : "cursor-default"
                    } ${
                      status === "full" ? "bg-emerald-400 shadow-sm shadow-emerald-200"
                      : status === "partial" ? "bg-amber-300 shadow-sm shadow-amber-200"
                      : "bg-gray-100"
                    }`}>
                    <span className={`text-sm font-bold leading-none ${
                      status !== "empty" ? "text-white" : future ? "text-gray-300" : "text-gray-400"
                    }`}>{d}</span>
                    {day.bonusClaimed && <span className="text-xs leading-none mt-0.5">🎲</span>}
                    {day.points > 0 && <span className="text-white/80 text-xs leading-none font-semibold" style={{fontSize:"9px"}}>+{day.points}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* List view */}
        <div className="flex flex-col gap-2">
          {days.filter(d => d.approved > 0 || d.pending > 0).reverse().map(day => (
            <Link key={day.date} href={`/history/${day.date}`}
              className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center gap-3 hover:border-violet-200 hover:shadow-md transition-all">
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-sm ${
                dayStatus(day) === "full" ? "bg-gradient-to-br from-emerald-400 to-teal-400 text-white shadow-md shadow-emerald-200"
                : "bg-gradient-to-br from-amber-400 to-yellow-400 text-white shadow-md shadow-amber-200"
              }`}>
                {new Date(day.date + "T12:00:00").getDate()}
              </div>
              <div className="flex-1">
                <p className="font-bold text-gray-900 text-sm">
                  {new Date(day.date + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {day.approved}/{day.totalTasks} tasks · ⭐ {day.points} pts{day.bonusClaimed ? " · 🎲 bonus" : ""}
                </p>
              </div>
              <span className="text-gray-300 font-bold">›</span>
            </Link>
          ))}
          {days.every(d => d.approved === 0 && d.pending === 0) && !loading && (
            <div className="text-center py-10 text-gray-400">
              <div className="text-5xl mb-3">🌱</div>
              <p className="font-semibold">No activity this month yet</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
