"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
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
  MATH: "from-blue-500 to-indigo-500",
  ENGLISH: "from-emerald-500 to-teal-500",
  FLUTE: "from-pink-500 to-rose-500",
  CHINESE: "from-red-500 to-orange-500",
  HEALTH: "from-cyan-500 to-sky-500",
  HOMEWORK: "from-violet-500 to-purple-500",
  OTHER: "from-amber-500 to-yellow-500",
};

interface Completion {
  id: string;
  reviewStatus: "PENDING_REVIEW" | "APPROVED" | "DECLINED";
  startTime: string;
  endTime: string;
  description: string;
  reviewNote?: string;
}
interface Task {
  id: string; title: string; subject: string; points: number;
  completions: Completion[];
}
interface Points { totalPoints: number; usedPoints: number; availablePoints: number; }
interface SubmitForm { taskId: string; taskTitle: string; taskSubject: string; startTime: string; endTime: string; description: string; }
interface BonusStatus { earned: boolean; alreadyClaimed: boolean; minutesEarned: number; totalApproved: number; nextMilestone: number; tasksNeeded: number; }
interface SwitchData { weekAvailableMinutes: number; weekPoints: number; weekSwitchEarned: number; }

export default function ChildPage() {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [points, setPoints] = useState<Points>({ totalPoints: 0, usedPoints: 0, availablePoints: 0 });
  const [bonus, setBonus] = useState<BonusStatus>({ earned: false, alreadyClaimed: false, minutesEarned: 30, totalApproved: 0, nextMilestone: 1, tasksNeeded: 50 });
  const [switchData, setSwitchData] = useState<SwitchData>({ weekAvailableMinutes: 0, weekPoints: 0, weekSwitchEarned: 0 });
  const [loading, setLoading] = useState(true);
  const [bonusCelebrating, setBonusCelebrating] = useState(false);
  const [newTask, setNewTask] = useState({ title: "", subject: "MATH" });
  const [showAddTask, setShowAddTask] = useState(false);
  const [submitForm, setSubmitForm] = useState<SubmitForm | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  async function loadData() {
    const [tasksRes, pointsRes, bonusRes, switchRes] = await Promise.all([
      fetch("/api/tasks"), fetch("/api/points"), fetch("/api/bonus"), fetch("/api/switch"),
    ]);
    if (tasksRes.status === 401) { router.push("/login"); return; }
    setTasks(await tasksRes.json());
    setPoints(await pointsRes.json());
    setBonus(await bonusRes.json());
    setSwitchData(await switchRes.json());
    setLoading(false);
  }

  useEffect(() => { loadData(); }, []);

  function openSubmitForm(task: Task) {
    const now = new Date().toTimeString().slice(0, 5);
    setSubmitError("");
    setSubmitForm({ taskId: task.id, taskTitle: task.title, taskSubject: task.subject, startTime: "", endTime: now, description: "" });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!submitForm) return;
    setSubmitting(true); setSubmitError("");
    const res = await fetch(`/api/tasks/${submitForm.taskId}/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ startTime: submitForm.startTime, endTime: submitForm.endTime, description: submitForm.description }),
    });
    setSubmitting(false);
    if (res.ok) { setSubmitForm(null); loadData(); }
    else { const d = await res.json(); setSubmitError(d.error || "Failed to submit"); }
  }

  async function withdrawSubmission(taskId: string) {
    await fetch(`/api/tasks/${taskId}/complete`, { method: "DELETE" });
    loadData();
  }

  async function claimBonus() {
    const res = await fetch("/api/bonus", { method: "POST" });
    if (res.ok) { setBonusCelebrating(true); loadData(); }
  }

  async function submitNewTask(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/tasks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(newTask) });
    setNewTask({ title: "", subject: "MATH" }); setShowAddTask(false); loadData();
  }

  async function logout() {
    await fetch("/api/auth/login", { method: "DELETE" }); router.push("/login");
  }

  const SUBJECT_PRIORITY: Record<string, number> = { ENGLISH: 0, FLUTE: 1, HEALTH: 2, MATH: 3, CHINESE: 4, HOMEWORK: 5, OTHER: 6 };
  const TASK_TITLE_ORDER: Record<string, number> = {
    "Debating Book": 0, "Great Writing": 1, "Reading Explorer": 2, "General Reading (30min)": 3, "Wordly Wise": 4,
  };
  const sortedTasks = [...tasks].sort((a, b) => {
    const sp = (SUBJECT_PRIORITY[a.subject] ?? 99) - (SUBJECT_PRIORITY[b.subject] ?? 99);
    if (sp !== 0) return sp;
    return (TASK_TITLE_ORDER[a.title] ?? 99) - (TASK_TITLE_ORDER[b.title] ?? 99);
  });

  const approvedCount = tasks.filter(t => t.completions.some(c => c.reviewStatus === "APPROVED")).length;
  const progress = tasks.length > 0 ? Math.round((approvedCount / tasks.length) * 100) : 0;
  const switchMinutes = switchData.weekAvailableMinutes;
  const isSunday = new Date().getDay() === 0;
  const tasksUntilBonus = Math.max(0, bonus.tasksNeeded - bonus.totalApproved);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="text-6xl animate-bounce mb-4">📚</div>
        <p className="text-gray-400 font-medium">Loading your tasks...</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-cyan-50">
      {/* Bonus celebration overlay */}
      {bonusCelebrating && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-8 text-center shadow-2xl max-w-sm w-full pop-in">
            <div className="text-7xl mb-3 animate-bounce">🎲</div>
            <div className="inline-block bg-gradient-to-r from-emerald-400 to-teal-400 text-white text-xs font-bold px-3 py-1 rounded-full mb-3">
              BONUS UNLOCKED
            </div>
            <h2 className="text-2xl font-black text-gray-900 mb-1">All tasks done!</h2>
            <p className="text-gray-500 mb-5">You earned a special reward today 🏆</p>
            <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-200 rounded-2xl p-5 mb-6">
              <p className="text-5xl font-black text-emerald-600">{bonus.minutesEarned}<span className="text-2xl">min</span></p>
              <p className="text-emerald-700 font-semibold mt-1">🎲 Board Game Time!</p>
            </div>
            <Button onClick={() => setBonusCelebrating(false)} variant="success" size="lg" className="w-full">
              Awesome! 🎉
            </Button>
          </div>
        </div>
      )}

      {/* Submit modal */}
      {submitForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-40 p-4">
          <div className="bg-white rounded-3xl p-8 w-full max-w-lg shadow-2xl pop-in">
            <div className={`inline-flex items-center gap-2 bg-gradient-to-r ${SUBJECT_COLOR[submitForm.taskSubject]} text-white px-3 py-1.5 rounded-full text-sm font-semibold mb-3`}>
              {SUBJECT_EMOJI[submitForm.taskSubject]} {submitForm.taskTitle}
            </div>
            <h2 className="text-xl font-black text-gray-900 mb-4">What did you do? 📝</h2>

            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="text-xs font-bold text-gray-500 mb-1 block uppercase tracking-wide">Start</label>
                  <input type="time" value={submitForm.startTime}
                    onChange={e => setSubmitForm({ ...submitForm, startTime: e.target.value })}
                    className="w-full border-2 border-gray-100 bg-gray-50 rounded-xl px-3 py-2.5 focus:outline-none focus:border-violet-400 focus:bg-white transition-colors font-mono" required />
                </div>
                <div className="flex-1">
                  <label className="text-xs font-bold text-gray-500 mb-1 block uppercase tracking-wide">End</label>
                  <input type="time" value={submitForm.endTime}
                    onChange={e => setSubmitForm({ ...submitForm, endTime: e.target.value })}
                    className="w-full border-2 border-gray-100 bg-gray-50 rounded-xl px-3 py-2.5 focus:outline-none focus:border-violet-400 focus:bg-white transition-colors font-mono" required />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 mb-1 block uppercase tracking-wide">What exactly did you do?</label>
                <textarea placeholder="e.g. I finished pages 12–15 of the math workbook and completed all 20 problems..."
                  value={submitForm.description}
                  onChange={e => setSubmitForm({ ...submitForm, description: e.target.value })}
                  className="w-full border-2 border-gray-100 bg-gray-50 rounded-xl px-3 py-3 focus:outline-none focus:border-violet-400 focus:bg-white transition-colors resize-none h-44 text-sm leading-relaxed" required />
              </div>
              {submitError && <p className="text-red-500 text-sm bg-red-50 rounded-xl px-3 py-2">{submitError}</p>}
              <div className="flex gap-2 pt-1">
                <Button type="submit" disabled={submitting} variant="gradient" className="flex-1">
                  {submitting ? "Submitting..." : "Submit for Review ✉️"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setSubmitForm(null)}>Cancel</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="max-w-4xl mx-auto px-6 pb-10">
        {/* Header */}
        <div className="flex items-center justify-between py-5">
          <div>
            <h1 className="text-2xl font-black text-gray-900">My Study Day</h1>
            <p className="text-gray-400 text-sm">{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/history" className="text-sm font-semibold text-violet-500 hover:text-violet-700">📅 History</Link>
            <button onClick={logout} className="text-sm text-gray-400 hover:text-gray-600">Logout</button>
          </div>
        </div>

        {/* Sunday expiry warning */}
        {isSunday && switchMinutes > 0 && (
          <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl px-4 py-3 mb-4 flex items-center gap-3">
            <span className="text-2xl">⚠️</span>
            <p className="text-amber-700 font-semibold text-sm">Switch time expires tonight at 11:59 PM — use it before Monday!</p>
          </div>
        )}

        {/* Points + Switch banner */}
        <div className="bg-gradient-to-r from-violet-600 to-cyan-500 rounded-3xl p-5 mb-5 shadow-xl shadow-violet-200">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-violet-200 text-sm font-medium mb-0.5">Total Points</p>
              <p className="text-5xl font-black text-white leading-none">{points.availablePoints}</p>
              <p className="text-violet-200 text-xs mt-1">⭐ available to spend</p>
            </div>
            <div className="bg-white/15 backdrop-blur-sm rounded-2xl px-4 py-3 text-right border border-white/20">
              <p className="text-white text-2xl font-black">🎮 {switchMinutes}</p>
              <p className="text-violet-200 text-xs">minutes of Switch</p>
            </div>
          </div>
        </div>

        {/* Progress */}
        {tasks.length > 0 && (
          <div className="bg-white rounded-2xl p-4 mb-5 shadow-sm border border-gray-100">
            <div className="flex justify-between items-center mb-2.5">
              <span className="font-bold text-gray-700 text-sm">Today&apos;s Progress</span>
              <span className="text-sm font-bold text-violet-600">{approvedCount}/{tasks.length}</span>
            </div>
            <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-700"
                style={{ width: `${progress}%` }} />
            </div>
            {progress === 100 && (
              <p className="text-center text-emerald-600 font-bold text-sm mt-2.5">🏆 Perfect day! All tasks approved!</p>
            )}
          </div>
        )}

        {/* Board game milestone banner */}
        {bonus.earned ? (
          <div className="bg-gradient-to-r from-emerald-500 to-teal-500 rounded-2xl p-4 mb-5 border-transparent flex items-center gap-4">
            <span className="text-4xl">🎲</span>
            <div className="flex-1">
              <p className="font-black text-white text-lg">Milestone {bonus.nextMilestone} reached!</p>
              <p className="text-emerald-100 text-sm">Claim your {bonus.minutesEarned} min board game time</p>
            </div>
            <Button onClick={claimBonus} className="bg-white text-emerald-600 hover:bg-emerald-50 font-black shadow-md" size="sm">
              Claim 🎲
            </Button>
          </div>
        ) : tasksUntilBonus <= 10 && tasksUntilBonus > 0 ? (
          <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-4 mb-5 flex items-center gap-3">
            <span className="text-3xl">🎲</span>
            <div>
              <p className="font-bold text-amber-700">Almost there!</p>
              <p className="text-amber-600 text-sm">{tasksUntilBonus} more approved tasks for 30 min board game time</p>
            </div>
          </div>
        ) : null}

        {/* Task list */}
        <div className="flex flex-col gap-3 mb-5">
          {tasks.length === 0 && (
            <div className="text-center py-14">
              <div className="text-6xl mb-3">😴</div>
              <p className="text-gray-400 font-medium">No tasks yet!</p>
              <p className="text-gray-300 text-sm">Suggest one below or wait for your parent.</p>
            </div>
          )}

          {sortedTasks.map(task => {
            const approved = task.completions.find(c => c.reviewStatus === "APPROVED");
            const pending = task.completions.find(c => c.reviewStatus === "PENDING_REVIEW");
            const declined = task.completions.find(c => c.reviewStatus === "DECLINED");
            const gradient = SUBJECT_COLOR[task.subject] || "from-gray-400 to-gray-500";

            return (
              <div key={task.id} className={`bg-white rounded-2xl border-2 overflow-hidden shadow-sm transition-all duration-200 ${
                approved ? "border-emerald-200" : pending ? "border-amber-200" : declined ? "border-red-200" : "border-gray-100 hover:border-violet-200"
              }`}>
                <div className="flex items-center gap-3 p-4">
                  <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center text-2xl shadow-md flex-shrink-0`}>
                    {SUBJECT_EMOJI[task.subject]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`font-bold text-base ${approved ? "line-through text-gray-400" : "text-gray-900"}`}>{task.title}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-gray-400">{SUBJECT_LABEL[task.subject]}</span>
                      <span className="text-xs font-bold text-amber-500">+{task.points}⭐</span>
                    </div>
                  </div>
                  {approved && <Badge variant="success">✅ Done</Badge>}
                  {pending && <Badge variant="warning">⏳ Review</Badge>}
                  {declined && <Badge variant="danger">❌</Badge>}
                  {!approved && !pending && (
                    <Button onClick={() => openSubmitForm(task)} size="sm" variant="gradient">Done ✓</Button>
                  )}
                </div>

                {pending && (
                  <div className="border-t border-amber-100 bg-amber-50 px-4 py-3">
                    <p className="text-amber-700 text-sm font-semibold">⏳ Waiting for parent review</p>
                    <p className="text-amber-600 text-xs mt-0.5 truncate">{pending.startTime}–{pending.endTime} · {pending.description}</p>
                    <button onClick={() => withdrawSubmission(task.id)} className="text-xs text-amber-500 underline mt-1.5 hover:text-amber-700">
                      Withdraw &amp; resubmit
                    </button>
                  </div>
                )}
                {approved && (
                  <div className="border-t border-emerald-100 bg-emerald-50 px-4 py-3">
                    <p className="text-emerald-700 text-sm font-semibold">✅ Approved · +{task.points} points earned</p>
                    <p className="text-emerald-600 text-xs mt-0.5">{approved.startTime}–{approved.endTime} · {approved.description}</p>
                  </div>
                )}
                {declined && (
                  <div className="border-t border-red-100 bg-red-50 px-4 py-3">
                    <p className="text-red-600 text-sm font-semibold">❌ Not approved — try again!</p>
                    {declined.reviewNote && <p className="text-red-500 text-xs mt-0.5">💬 &quot;{declined.reviewNote}&quot;</p>}
                    <Button onClick={() => openSubmitForm(task)} size="sm" variant="destructive" className="mt-2">Resubmit ↩</Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Add task */}
        {showAddTask ? (
          <form onSubmit={submitNewTask} className="bg-white rounded-2xl border-2 border-violet-200 p-4 shadow-sm slide-up">
            <p className="font-bold text-gray-800 mb-3">💡 Suggest a Task</p>
            <input type="text" placeholder="What do you want to study?" value={newTask.title}
              onChange={e => setNewTask({ ...newTask, title: e.target.value })}
              className="w-full border-2 border-gray-100 bg-gray-50 rounded-xl px-3 py-2.5 mb-3 text-sm focus:outline-none focus:border-violet-400 focus:bg-white transition-colors" required />
            <select value={newTask.subject} onChange={e => setNewTask({ ...newTask, subject: e.target.value })}
              className="w-full border-2 border-gray-100 bg-gray-50 rounded-xl px-3 py-2.5 mb-3 text-sm focus:outline-none focus:border-violet-400 focus:bg-white transition-colors">
              {Object.entries(SUBJECT_LABEL).map(([v, l]) => (
                <option key={v} value={v}>{SUBJECT_EMOJI[v]} {l}</option>
              ))}
            </select>
            <div className="flex gap-2">
              <Button type="submit" variant="gradient" className="flex-1">Send to Parent ✉️</Button>
              <Button type="button" variant="outline" onClick={() => setShowAddTask(false)}>Cancel</Button>
            </div>
          </form>
        ) : (
          <button onClick={() => setShowAddTask(true)}
            className="w-full py-4 rounded-2xl border-2 border-dashed border-violet-200 text-violet-400 font-semibold hover:bg-violet-50 hover:border-violet-300 transition-all text-sm">
            + Suggest a new task
          </button>
        )}
      </div>
    </div>
  );
}
