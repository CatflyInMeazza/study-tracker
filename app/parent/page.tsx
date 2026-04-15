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
  MATH: "from-blue-500 to-indigo-500", ENGLISH: "from-emerald-500 to-teal-500",
  FLUTE: "from-pink-500 to-rose-500", CHINESE: "from-red-500 to-orange-500",
  HEALTH: "from-cyan-500 to-sky-500", HOMEWORK: "from-violet-500 to-purple-500", OTHER: "from-amber-500 to-yellow-500",
};

interface Task {
  id: string; title: string; subject: string; points: number; status: string;
  completions: { id: string; reviewStatus: string }[];
  createdBy: { username: string; role: string };
}
interface PendingCompletion {
  id: string; startTime: string; endTime: string; description: string; completedAt: string;
  task: { title: string; subject: string; points: number };
  user: { username: string };
}
interface Points { totalPoints: number; usedPoints: number; availablePoints: number; }

export default function ParentPage() {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [pendingReviews, setPendingReviews] = useState<PendingCompletion[]>([]);
  const [points, setPoints] = useState<Points>({ totalPoints: 0, usedPoints: 0, availablePoints: 0 });
  const [loading, setLoading] = useState(true);
  const [newTask, setNewTask] = useState({ title: "", subject: "MATH", points: 10 });
  const [showAddTask, setShowAddTask] = useState(false);
  const [childUserId, setChildUserId] = useState("");
  const [switchMsg, setSwitchMsg] = useState("");
  const [switchData, setSwitchData] = useState({ weekAvailableMinutes: 0, weekPoints: 0, weekSwitchEarned: 0 });
  const [filter, setFilter] = useState("ALL");
  const [declineNote, setDeclineNote] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<"reviews" | "tasks">("reviews");
  const [bonusEarned, setBonusEarned] = useState(false);
  const [bonusClaimed, setBonusClaimed] = useState(false);

  async function loadData() {
    const [tasksRes, pointsRes, reviewsRes, bonusRes, switchRes] = await Promise.all([
      fetch("/api/tasks"), fetch("/api/points"), fetch("/api/completions"), fetch("/api/bonus"), fetch("/api/switch"),
    ]);
    if (tasksRes.status === 401) { router.push("/login"); return; }
    setTasks(await tasksRes.json());
    setPoints(await pointsRes.json());
    setPendingReviews(await reviewsRes.json());
    const b = await bonusRes.json();
    setBonusEarned(b.earned); setBonusClaimed(b.alreadyClaimed);
    setSwitchData(await switchRes.json());
    setLoading(false);
  }

  useEffect(() => {
    loadData();
    fetch("/api/users/child").then(r => r.ok ? r.json() : null).then(d => d && setChildUserId(d.id));
  }, []);

  async function reviewCompletion(id: string, action: "approve" | "decline") {
    await fetch(`/api/completions/${id}/review`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, reviewNote: declineNote[id] || "" }),
    });
    loadData();
  }

  async function updateTaskStatus(id: string, action: string) {
    await fetch(`/api/tasks/${id}/approve`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    loadData();
  }

  async function submitTask(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/tasks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(newTask) });
    setNewTask({ title: "", subject: "MATH", points: 10 }); setShowAddTask(false); loadData();
  }

  async function redeemSwitch() {
    if (!childUserId) { setSwitchMsg("Child account not found"); return; }
    const res = await fetch("/api/switch", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ childUserId }),
    });
    const data = await res.json();
    setSwitchMsg(res.ok ? `✅ 15 min Switch session recorded!` : `❌ ${data.error}`);
    if (res.ok) loadData();
  }

  async function logout() {
    await fetch("/api/auth/login", { method: "DELETE" }); router.push("/login");
  }

  const filtered = filter === "ALL" ? tasks : tasks.filter(t => t.status === filter);
  const pendingTaskCount = tasks.filter(t => t.status === "PENDING").length;
  const switchMinutes = switchData.weekAvailableMinutes;
  const isSunday = new Date().getDay() === 0;

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center"><div className="text-6xl animate-bounce mb-4">👨‍👩‍👦</div>
        <p className="text-gray-400 font-medium">Loading dashboard...</p></div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50">
      <div className="max-w-4xl mx-auto px-6 pb-10">
        {/* Header */}
        <div className="flex items-center justify-between py-5">
          <div>
            <h1 className="text-2xl font-black text-gray-900">Parent Dashboard</h1>
            <p className="text-gray-400 text-sm">{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/history" className="text-sm font-semibold text-indigo-500 hover:text-indigo-700">📅 History</Link>
            <button onClick={logout} className="text-sm text-gray-400 hover:text-gray-600">Logout</button>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          {[
            { value: points.availablePoints, label: "Points", color: "text-amber-500", icon: "⭐" },
            { value: tasks.filter(t => t.completions.some(c => c.reviewStatus === "APPROVED")).length, label: "Approved", color: "text-emerald-500", icon: "✅" },
            { value: switchMinutes, label: "Switch min", color: "text-violet-500", icon: "🎮" },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 text-center">
              <p className={`text-3xl font-black ${s.color}`}>{s.value}</p>
              <p className="text-xs text-gray-400 mt-0.5">{s.icon} {s.label}</p>
            </div>
          ))}
        </div>

        {/* Bonus alert */}
        {bonusEarned && (
          <div className={`rounded-2xl p-4 mb-5 flex items-center gap-3 border-2 ${
            bonusClaimed ? "bg-emerald-50 border-emerald-200" : "bg-amber-50 border-amber-200"
          }`}>
            <span className="text-3xl">🎲</span>
            <p className={`font-semibold text-sm ${bonusClaimed ? "text-emerald-700" : "text-amber-700"}`}>
              {bonusClaimed ? "Your child claimed their board game bonus today! 🎉" : "Your child finished all tasks — board game bonus is waiting!"}
            </p>
          </div>
        )}

        {/* Sunday warning */}
        {isSunday && switchMinutes > 0 && (
          <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl px-4 py-3 mb-4 flex items-center gap-3">
            <span className="text-2xl">⚠️</span>
            <p className="text-amber-700 font-semibold text-sm">Reminder: Switch time expires tonight at 11:59 PM!</p>
          </div>
        )}

        {/* Switch time */}
        <div className="bg-gradient-to-r from-indigo-600 to-violet-600 rounded-3xl p-5 mb-5 shadow-xl shadow-indigo-200">
          <p className="text-indigo-200 text-sm font-semibold mb-3">🎮 Switch Time (100 pts = 15 min · resets every Monday)</p>
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <p className="text-white text-4xl font-black">{switchMinutes}<span className="text-xl font-semibold text-indigo-200"> min</span></p>
              <p className="text-indigo-200 text-xs mt-1">Available this week · {switchData.weekPoints} pts earned</p>
            </div>
            <div className="text-center">
              <p className="text-indigo-200 text-xs mb-1.5">Record session</p>
              <Button onClick={redeemSwitch} disabled={switchMinutes < 15}
                className="bg-white text-indigo-600 hover:bg-indigo-50 font-bold shadow-md disabled:opacity-50" size="sm">
                Use 15 min 🎮
              </Button>
            </div>
          </div>
          {switchMsg && <p className="mt-3 text-sm bg-white/20 rounded-xl px-3 py-2 text-white font-medium">{switchMsg}</p>}
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-5 bg-white rounded-2xl p-1.5 shadow-sm border border-gray-100">
          {(["reviews", "tasks"] as const).map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2.5 rounded-xl font-bold text-sm transition-all ${
                activeTab === tab ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md" : "text-gray-500 hover:text-gray-700"
              }`}>
              {tab === "reviews" ? "📋 Reviews" : "📚 Tasks"}
              {tab === "reviews" && pendingReviews.length > 0 && (
                <span className="ml-1.5 bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5">{pendingReviews.length}</span>
              )}
              {tab === "tasks" && pendingTaskCount > 0 && (
                <span className="ml-1.5 bg-amber-400 text-white text-xs rounded-full px-1.5 py-0.5">{pendingTaskCount}</span>
              )}
            </button>
          ))}
        </div>

        {/* Reviews tab */}
        {activeTab === "reviews" && (
          <div className="flex flex-col gap-3">
            {pendingReviews.length === 0 && (
              <div className="text-center py-14">
                <div className="text-6xl mb-3">🎉</div>
                <p className="text-gray-500 font-semibold">All caught up!</p>
                <p className="text-gray-300 text-sm">No pending reviews right now.</p>
              </div>
            )}
            {pendingReviews.map(c => (
              <div key={c.id} className="bg-white rounded-2xl border-2 border-amber-200 overflow-hidden shadow-sm slide-up">
                <div className="p-4">
                  <div className="flex items-start gap-3 mb-3">
                    <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${SUBJECT_COLOR[c.task.subject]} flex items-center justify-center text-xl shadow-md flex-shrink-0`}>
                      {SUBJECT_EMOJI[c.task.subject]}
                    </div>
                    <div className="flex-1">
                      <p className="font-bold text-gray-900">{c.task.title}</p>
                      <p className="text-xs text-gray-400">{SUBJECT_LABEL[c.task.subject]} · ⭐ {c.task.points} pts · by {c.user.username}</p>
                    </div>
                    <Badge variant="warning">⏳ Pending</Badge>
                  </div>

                  <div className="bg-gray-50 rounded-xl p-3 mb-3 border border-gray-100">
                    <p className="text-xs font-bold text-gray-400 mb-1">🕐 {c.startTime} – {c.endTime}</p>
                    <p className="text-sm text-gray-700 leading-relaxed">{c.description}</p>
                  </div>

                  <input type="text" placeholder="Optional feedback if declining..."
                    value={declineNote[c.id] || ""}
                    onChange={e => setDeclineNote({ ...declineNote, [c.id]: e.target.value })}
                    className="w-full border-2 border-gray-100 bg-gray-50 rounded-xl px-3 py-2 text-sm mb-3 focus:outline-none focus:border-indigo-300 transition-colors" />

                  <div className="flex gap-2">
                    <Button onClick={() => reviewCompletion(c.id, "approve")} variant="success" className="flex-1">
                      ✅ Approve +{c.task.points}pts
                    </Button>
                    <Button onClick={() => reviewCompletion(c.id, "decline")} variant="destructive" className="flex-1">
                      ❌ Decline
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tasks tab */}
        {activeTab === "tasks" && (
          <>
            {showAddTask ? (
              <form onSubmit={submitTask} className="bg-white rounded-2xl border-2 border-indigo-200 p-4 shadow-sm mb-4 slide-up">
                <p className="font-bold text-gray-800 mb-3">Add a Task</p>
                <input type="text" placeholder="Task title" value={newTask.title}
                  onChange={e => setNewTask({ ...newTask, title: e.target.value })}
                  className="w-full border-2 border-gray-100 bg-gray-50 rounded-xl px-3 py-2.5 mb-3 text-sm focus:outline-none focus:border-indigo-400 transition-colors" required />
                <div className="flex gap-2 mb-3">
                  <select value={newTask.subject} onChange={e => setNewTask({ ...newTask, subject: e.target.value })}
                    className="flex-1 border-2 border-gray-100 bg-gray-50 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-indigo-400 transition-colors">
                    {Object.entries(SUBJECT_LABEL).map(([v, l]) => <option key={v} value={v}>{SUBJECT_EMOJI[v]} {l}</option>)}
                  </select>
                  <div className="flex items-center gap-1.5 border-2 border-gray-100 bg-gray-50 rounded-xl px-3">
                    <span className="text-amber-500 text-sm">⭐</span>
                    <input type="number" min={1} max={100} value={newTask.points}
                      onChange={e => setNewTask({ ...newTask, points: Number(e.target.value) })}
                      className="w-14 py-2.5 bg-transparent text-sm focus:outline-none font-bold" />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button type="submit" variant="gradient" className="flex-1">Add & Activate ✅</Button>
                  <Button type="button" variant="outline" onClick={() => setShowAddTask(false)}>Cancel</Button>
                </div>
              </form>
            ) : (
              <button onClick={() => setShowAddTask(true)}
                className="w-full py-3.5 rounded-2xl border-2 border-dashed border-indigo-200 text-indigo-400 font-semibold hover:bg-indigo-50 hover:border-indigo-300 transition-all text-sm mb-4">
                + Add a task for your child
              </button>
            )}

            {/* Filter pills */}
            <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
              {["ALL", "PENDING", "ACTIVE", "APPROVED", "ARCHIVED"].map(s => (
                <button key={s} onClick={() => setFilter(s)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                    filter === s ? "bg-indigo-600 text-white shadow-md" : "bg-white text-gray-500 border border-gray-200 hover:border-indigo-300"
                  }`}>
                  {s === "ALL" ? "All" : s.charAt(0) + s.slice(1).toLowerCase()}
                  {s === "PENDING" && pendingTaskCount > 0 && (
                    <span className="ml-1 bg-amber-400 text-white rounded-full px-1.5">{pendingTaskCount}</span>
                  )}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-3">
              {filtered.length === 0 && <p className="text-center text-gray-400 py-8">No tasks here.</p>}
              {filtered.map(task => (
                <div key={task.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                  <div className="flex items-center gap-3 p-4">
                    <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${SUBJECT_COLOR[task.subject]} flex items-center justify-center text-xl shadow-md flex-shrink-0`}>
                      {SUBJECT_EMOJI[task.subject]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-bold text-gray-900 text-sm">{task.title}</p>
                        <Badge variant={task.status === "ACTIVE" ? "success" : task.status === "PENDING" ? "warning" : "gray"}>
                          {task.status.toLowerCase()}
                        </Badge>
                        {task.completions.some(c => c.reviewStatus === "APPROVED") && <Badge variant="success">✅ done</Badge>}
                        {task.completions.some(c => c.reviewStatus === "PENDING_REVIEW") && <Badge variant="warning">⏳ review</Badge>}
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {SUBJECT_LABEL[task.subject]} · ⭐ {task.points} pts
                        {task.createdBy.role === "CHILD" && " · 👶 child suggestion"}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2 px-4 pb-4">
                    {task.status === "PENDING" && (
                      <>
                        <Button onClick={() => updateTaskStatus(task.id, "activate")} variant="success" size="sm" className="flex-1">✅ Approve & Activate</Button>
                        <Button onClick={() => updateTaskStatus(task.id, "archive")} variant="outline" size="sm">✗</Button>
                      </>
                    )}
                    {task.status === "APPROVED" && (
                      <Button onClick={() => updateTaskStatus(task.id, "activate")} variant="success" size="sm" className="flex-1">🚀 Activate</Button>
                    )}
                    {task.status === "ACTIVE" && (
                      <Button onClick={() => updateTaskStatus(task.id, "archive")} variant="outline" size="sm">Archive</Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
