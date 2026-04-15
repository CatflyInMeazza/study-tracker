"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Badge } from "@/components/ui/badge";

const SUBJECT_EMOJI: Record<string, string> = {
  MATH: "🔢", ENGLISH: "📖", FLUTE: "🎵", CHINESE: "🀄",
  HEALTH: "💪", HOMEWORK: "✏️", OTHER: "⭐",
};
const SUBJECT_LABEL: Record<string, string> = {
  MATH: "Math", ENGLISH: "English", FLUTE: "Flute", CHINESE: "Chinese",
  HEALTH: "Health", HOMEWORK: "Homework", OTHER: "Other",
};
const SUBJECT_COLOR: Record<string, string> = {
  MATH: "from-blue-500 to-indigo-500", ENGLISH: "from-emerald-500 to-teal-500",
  FLUTE: "from-pink-500 to-rose-500", CHINESE: "from-red-500 to-orange-500",
  HEALTH: "from-cyan-500 to-sky-500", HOMEWORK: "from-violet-500 to-purple-500", OTHER: "from-amber-500 to-yellow-500",
};

interface Completion {
  id: string; startTime: string; endTime: string; description: string;
  reviewStatus: "PENDING_REVIEW" | "APPROVED" | "DECLINED";
  reviewNote?: string; completedAt: string;
  task: { id: string; title: string; subject: string; points: number };
  user: { username: string };
}
interface DayDetail {
  date: string; completions: Completion[];
  bonus: { minutesEarned: number; earnedAt: string } | null;
  totalPoints: number;
}

function duration(start: string, end: string) {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  const mins = (eh * 60 + em) - (sh * 60 + sm);
  if (mins <= 0) return "";
  return mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins}m`;
}

export default function DayDetailPage() {
  const router = useRouter();
  const { date } = useParams() as { date: string };
  const [detail, setDetail] = useState<DayDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/history/${date}`)
      .then(r => { if (r.status === 401) router.push("/login"); return r.json(); })
      .then(d => { setDetail(d); setLoading(false); });
  }, [date]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-6xl animate-pulse">📖</div>
    </div>
  );
  if (!detail) return null;

  const dateLabel = new Date(date + "T12:00:00").toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric", year: "numeric",
  });
  const approved = detail.completions.filter(c => c.reviewStatus === "APPROVED");
  const pending = detail.completions.filter(c => c.reviewStatus === "PENDING_REVIEW");
  const declined = detail.completions.filter(c => c.reviewStatus === "DECLINED");
  const totalMins = detail.completions.reduce((sum, c) => {
    const [sh, sm] = c.startTime.split(":").map(Number);
    const [eh, em] = c.endTime.split(":").map(Number);
    return sum + Math.max(0, (eh * 60 + em) - (sh * 60 + sm));
  }, 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-cyan-50">
      <div className="max-w-4xl mx-auto px-6 pb-10">
        {/* Header */}
        <div className="flex items-center gap-3 py-5">
          <button onClick={() => router.back()} className="w-9 h-9 rounded-xl bg-white shadow-sm border border-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-50 font-bold">‹</button>
          <div>
            <h1 className="font-black text-gray-900">{dateLabel}</h1>
            <p className="text-gray-400 text-xs">Daily study report</p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          {[
            { v: detail.totalPoints, l: "Points", c: "text-amber-500", i: "⭐" },
            { v: approved.length, l: "Approved", c: "text-emerald-500", i: "✅" },
            { v: `${totalMins}m`, l: "Study time", c: "text-violet-500", i: "⏱" },
          ].map(s => (
            <div key={s.l} className="bg-white rounded-2xl p-3 shadow-sm border border-gray-100 text-center">
              <p className={`text-2xl font-black ${s.c}`}>{s.v}</p>
              <p className="text-xs text-gray-400 mt-0.5">{s.i} {s.l}</p>
            </div>
          ))}
        </div>

        {/* Bonus */}
        {detail.bonus && (
          <div className="bg-gradient-to-r from-emerald-500 to-teal-500 rounded-2xl p-4 mb-5 flex items-center gap-3 shadow-lg shadow-emerald-200">
            <span className="text-4xl">🎲</span>
            <div>
              <p className="font-black text-white">Board Game Bonus Claimed!</p>
              <p className="text-emerald-100 text-sm">{detail.bonus.minutesEarned} minutes earned · All tasks completed 🏆</p>
            </div>
          </div>
        )}

        {/* Completions */}
        {detail.completions.length === 0 ? (
          <div className="text-center py-14">
            <div className="text-6xl mb-3">😴</div>
            <p className="text-gray-400 font-semibold">No study activity on this day.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {detail.completions.map(c => {
              const dur = duration(c.startTime, c.endTime);
              return (
                <div key={c.id} className={`bg-white rounded-2xl border-2 overflow-hidden shadow-sm ${
                  c.reviewStatus === "APPROVED" ? "border-emerald-200"
                  : c.reviewStatus === "PENDING_REVIEW" ? "border-amber-200"
                  : "border-red-200"
                }`}>
                  <div className="p-4">
                    <div className="flex items-start gap-3 mb-3">
                      <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${SUBJECT_COLOR[c.task.subject]} flex items-center justify-center text-xl shadow-md flex-shrink-0`}>
                        {SUBJECT_EMOJI[c.task.subject]}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-bold text-gray-900">{c.task.title}</p>
                          <Badge variant={c.reviewStatus === "APPROVED" ? "success" : c.reviewStatus === "PENDING_REVIEW" ? "warning" : "danger"}>
                            {c.reviewStatus === "APPROVED" ? "✅ Approved" : c.reviewStatus === "PENDING_REVIEW" ? "⏳ Pending" : "❌ Declined"}
                          </Badge>
                        </div>
                        <p className="text-xs text-gray-400">{SUBJECT_LABEL[c.task.subject]} · ⭐ {c.task.points} pts</p>
                      </div>
                    </div>

                    {/* Time chips */}
                    <div className="flex items-center gap-2 mb-3 flex-wrap">
                      <span className="inline-flex items-center gap-1 bg-gray-100 rounded-lg px-2.5 py-1 text-xs font-mono font-semibold text-gray-600">
                        🕐 {c.startTime} – {c.endTime}
                      </span>
                      {dur && <span className="inline-flex items-center gap-1 bg-violet-100 rounded-lg px-2.5 py-1 text-xs font-semibold text-violet-600">⏱ {dur}</span>}
                      {c.reviewStatus === "APPROVED" && (
                        <span className="inline-flex items-center gap-1 bg-amber-100 rounded-lg px-2.5 py-1 text-xs font-bold text-amber-600">+{c.task.points}⭐</span>
                      )}
                    </div>

                    {/* Description */}
                    <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                      <p className="text-sm text-gray-700 leading-relaxed">{c.description}</p>
                    </div>

                    {/* Decline note */}
                    {c.reviewStatus === "DECLINED" && c.reviewNote && (
                      <div className="mt-2 bg-red-50 border border-red-100 rounded-xl p-2.5">
                        <p className="text-xs text-red-600">💬 Parent feedback: &quot;{c.reviewNote}&quot;</p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Summary footer */}
        {detail.completions.length > 0 && (
          <div className="mt-5 bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
            <p className="font-black text-gray-800 mb-3 text-sm">Day Summary</p>
            <div className="grid grid-cols-2 gap-2 text-sm">
              {approved.length > 0 && <div className="flex items-center gap-2 text-emerald-600"><span>✅</span> {approved.length} approved</div>}
              {pending.length > 0 && <div className="flex items-center gap-2 text-amber-600"><span>⏳</span> {pending.length} pending</div>}
              {declined.length > 0 && <div className="flex items-center gap-2 text-red-500"><span>❌</span> {declined.length} declined</div>}
              <div className="flex items-center gap-2 text-amber-600"><span>⭐</span> {detail.totalPoints} points</div>
              {detail.bonus && <div className="flex items-center gap-2 text-emerald-600"><span>🎲</span> {detail.bonus.minutesEarned}min bonus</div>}
              <div className="flex items-center gap-2 text-violet-600"><span>⏱</span> {totalMins}m studied</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
