import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router";
import { logoutUser } from "../store/authSlice";
import axiosClient from "../utils/axiosClient";

const CATEGORY_OPTIONS = [
  { label: "All Categories", value: "all" },
  { label: "LinkedList", value: "linkedlist" },
  { label: "Array", value: "array" },
  { label: "DP", value: "dp" },
  { label: "Graph", value: "graph" },
  { label: "Greedy", value: "greedy" },
  { label: "Tree", value: "tree" },
];

const STATUS_OPTIONS = [
  { label: "All Problems", value: "all" },
  { label: "Solved Problems", value: "solved" },
];

const DIFFICULTY_OPTIONS = [
  { label: "All Difficulties", value: "all" },
  { label: "Easy", value: "easy" },
  { label: "Medium", value: "medium" },
  { label: "Hard", value: "hard" },
];

function getDifficultyBadgeClass(difficulty) {
  switch (difficulty?.toLowerCase()) {
    case "easy":
      return "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
    case "medium":
      return "bg-amber-500/15 text-amber-400 border-amber-500/30";
    case "hard":
      return "bg-rose-500/15 text-rose-400 border-rose-500/30";
    default:
      return "bg-slate-800 text-slate-300 border-slate-700";
  }
}

export default function Home() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, loading } = useSelector((state) => state.auth);
  const [showProfile, setShowProfile] = useState(false);

  const [problems, setProblems] = useState([]);
  const [solvedProblems, setSolvedProblems] = useState([]);
  const [problemsLoading, setProblemsLoading] = useState(true);
  const [problemsError, setProblemsError] = useState(null);

  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [difficultyFilter, setDifficultyFilter] = useState("all");

  useEffect(() => {
    let ignore = false;

    async function fetchProblems() {
      setProblemsLoading(true);
      setProblemsError(null);
      try {
        const [allRes, solvedRes] = await Promise.all([
          axiosClient.get("/problem/getallproblems"),
          axiosClient.get("/problem/problemsolvedbyuser"),
        ]);

        if (!ignore) {
          setProblems(Array.isArray(allRes.data) ? allRes.data : []);
          setSolvedProblems(Array.isArray(solvedRes.data) ? solvedRes.data : []);
        }
      } catch (err) {
        if (!ignore) {
          setProblemsError(
            err.response?.data?.message ||
              err.message ||
              "Failed to load problems"
          );
        }
      } finally {
        if (!ignore) {
          setProblemsLoading(false);
        }
      }
    }

    if (user) {
      fetchProblems();
    }

    return () => {
      ignore = true;
    };
  }, [user]);

  const solvedProblemIds = useMemo(() => {
    return new Set(solvedProblems.map((p) => String(p._id)));
  }, [solvedProblems]);

  const filteredProblems = useMemo(() => {
    return problems.filter((problem) => {
      const categoryMatch =
        categoryFilter === "all" ||
        problem.tag?.toLowerCase() === categoryFilter;
      const statusMatch =
        statusFilter === "all" || solvedProblemIds.has(String(problem._id));
      const difficultyMatch =
        difficultyFilter === "all" ||
        problem.difficulty?.toLowerCase() === difficultyFilter;

      return categoryMatch && statusMatch && difficultyMatch;
    });
  }, [problems, categoryFilter, statusFilter, difficultyFilter, solvedProblemIds]);

  const hasActiveFilters =
    categoryFilter !== "all" ||
    statusFilter !== "all" ||
    difficultyFilter !== "all";

  const resetFilters = () => {
    setCategoryFilter("all");
    setStatusFilter("all");
    setDifficultyFilter("all");
  };

  const handleLogout = async () => {
    const result = await dispatch(logoutUser());
    if (logoutUser.fulfilled.match(result)) {
      navigate("/login", { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-20 bg-slate-900/90 backdrop-blur border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 font-mono font-bold text-sm">
              &lt;/&gt;
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-100">
              LeetCode <span className="text-amber-400">Clone</span>
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 rounded-full bg-slate-800/80 border border-slate-700 px-3.5 py-1 text-xs font-medium text-slate-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Solved: {solvedProblems.length} / {problems.length}
            </div>

            <div className="dropdown dropdown-end">
              <button
                type="button"
                tabIndex={0}
                onClick={() => setShowProfile((prev) => !prev)}
                className="flex items-center gap-2.5 rounded-full bg-slate-800/80 hover:bg-slate-800 border border-slate-700 pl-1.5 pr-3.5 py-1 transition-colors cursor-pointer"
              >
                <div className="h-7 w-7 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center text-xs font-bold uppercase">
                  {user?.name?.charAt(0) || "U"}
                </div>
                <span className="text-sm font-medium text-slate-100">
                  {user?.name}
                </span>
              </button>

              <ul
                tabIndex={0}
                className="menu menu-sm dropdown-content bg-slate-900 border border-slate-800 rounded-xl z-20 mt-3 w-60 p-3 shadow-2xl"
              >
                <li className="px-2 py-1 flex flex-row items-center justify-between">
                  <span className="font-semibold text-slate-100">
                    {user?.name}
                  </span>
                  <span className="rounded-md bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-400">
                    {user?.role}
                  </span>
                </li>
                <li className="px-2 py-1 text-xs text-slate-400 break-all">
                  {user?.email}
                </li>
                <div className="my-2 border-t border-slate-800" />
                <li>
                  <button
                    type="button"
                    onClick={() => setShowProfile((prev) => !prev)}
                    className="text-slate-200 hover:bg-slate-800 rounded-lg"
                  >
                    {showProfile ? "Hide Profile" : "View Profile"}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loading}
                    className="text-rose-400 hover:bg-rose-500/10 rounded-lg"
                  >
                    Logout
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 flex flex-col gap-6">
        {showProfile && (
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-100">
                  Account Profile
                </h2>
                <p className="text-xs text-slate-400">
                  Your personal coding progress &amp; details
                </p>
              </div>
              <div className="flex flex-wrap gap-6 text-sm">
                <div>
                  <span className="text-slate-400">Name:</span>{" "}
                  <span className="font-medium text-slate-100">
                    {user?.name}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400">Email:</span>{" "}
                  <span className="font-medium text-slate-100">
                    {user?.email}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400">Role:</span>{" "}
                  <span className="rounded-md bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-xs font-semibold uppercase text-amber-400">
                    {user?.role}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400">Solved:</span>{" "}
                  <span className="font-semibold text-emerald-400">
                    {solvedProblems.length} / {problems.length}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-100">Problem Set</h1>
            <p className="text-sm text-slate-400 mt-1">
              Filter by topic, completion status, or difficulty level
            </p>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="btn btn-sm bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700"
            >
              Reset Filters
            </button>
          )}
        </div>

        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 shadow-md">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-400 px-1">
                Category
              </span>
              <select
                className="select select-bordered w-full bg-slate-950/80 border-slate-700 text-slate-100 focus:border-amber-500 focus:outline-none"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-400 px-1">
                Status
              </span>
              <select
                className="select select-bordered w-full bg-slate-950/80 border-slate-700 text-slate-100 focus:border-amber-500 focus:outline-none"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by solved status"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-400 px-1">
                Difficulty
              </span>
              <select
                className="select select-bordered w-full bg-slate-950/80 border-slate-700 text-slate-100 focus:border-amber-500 focus:outline-none"
                value={difficultyFilter}
                onChange={(e) => setDifficultyFilter(e.target.value)}
                aria-label="Filter by difficulty"
              >
                {DIFFICULTY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {problemsError && (
          <div
            role="alert"
            className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-sm text-rose-300"
          >
            {problemsError}
          </div>
        )}

        <div className="rounded-2xl bg-slate-900 border border-slate-800 shadow-lg overflow-hidden">
          {problemsLoading ? (
            <div className="flex justify-center py-14">
              <span className="loading loading-spinner loading-md text-amber-500" />
            </div>
          ) : filteredProblems.length === 0 ? (
            <div className="text-center py-14 text-slate-400">
              No problems match the selected filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table w-full">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-900/60 text-xs uppercase tracking-wider text-slate-400">
                    <th className="py-3.5 pl-6">Status</th>
                    <th className="py-3.5">Title</th>
                    <th className="py-3.5">Category</th>
                    <th className="py-3.5 pr-6">Difficulty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {filteredProblems.map((problem) => {
                    const isSolved = solvedProblemIds.has(String(problem._id));
                    return (
                      <tr
                        key={problem._id}
                        onClick={() => navigate(`/problem/${problem._id}`)}
                        className="hover:bg-slate-800/50 transition-colors border-none cursor-pointer"
                      >
                        <td className="pl-6">
                          {isSolved ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
                              ✓ Solved
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-800 border border-slate-700 px-2.5 py-0.5 text-xs font-medium text-slate-400">
                              Unsolved
                            </span>
                          )}
                        </td>
                        <td className="font-medium text-slate-100">
                          {problem.title}
                        </td>
                        <td>
                          <span className="inline-block rounded-md bg-slate-800 border border-slate-700 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-300">
                            {problem.tag || "general"}
                          </span>
                        </td>
                        <td className="pr-6">
                          <span
                            className={`inline-block rounded-md border px-2.5 py-0.5 text-xs font-semibold capitalize ${getDifficultyBadgeClass(
                              problem.difficulty
                            )}`}
                          >
                            {problem.difficulty || "N/A"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
