import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router";
import Editor from "@monaco-editor/react";
import axiosClient from "../utils/axiosClient";

const LANGUAGES = [
  {
    value: "c++",
    label: "C++",
    monaco: "cpp",
    aliases: ["c++", "cpp"],
    defaultCode:
      "#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your solution here\n    return 0;\n}\n",
  },
  {
    value: "javascript",
    label: "JavaScript",
    monaco: "javascript",
    aliases: ["javascript", "js"],
    defaultCode:
      "const fs = require('fs');\nconst input = fs.readFileSync(0, 'utf8').trim();\n\n// Write your solution here\n",
  },
  {
    value: "java",
    label: "Java",
    monaco: "java",
    aliases: ["java"],
    defaultCode:
      "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Write your solution here\n    }\n}\n",
  },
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

function getVerdictBadgeClass(verdict) {
  const v = verdict?.toLowerCase();
  if (v === "accepted") {
    return "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
  }
  if (v === "pending" || v === "internal_error") {
    return "bg-amber-500/15 text-amber-400 border-amber-500/30";
  }
  return "bg-rose-500/15 text-rose-400 border-rose-500/30";
}

function findStartCode(startcodeList, langObj) {
  if (!Array.isArray(startcodeList)) return langObj.defaultCode;
  const match = startcodeList.find((item) =>
    langObj.aliases.includes(item.language?.trim().toLowerCase())
  );
  return match?.intialcode || match?.initialcode || langObj.defaultCode;
}

export default function ProblemPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [problem, setProblem] = useState(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [pageError, setPageError] = useState(null);

  const [activeLeftTab, setActiveLeftTab] = useState("description");
  const [selectedLang, setSelectedLang] = useState("c++");
  const [codeByLang, setCodeByLang] = useState({});

  const [testCases, setTestCases] = useState([]);
  const [activeCaseIndex, setActiveCaseIndex] = useState(0);
  const [activeBottomTab, setActiveBottomTab] = useState("testcases");

  const [runLoading, setRunLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [executionResult, setExecutionResult] = useState(null);
  const [executionError, setExecutionError] = useState(null);

  const [submissions, setSubmissions] = useState([]);
  const [submissionsLoading, setSubmissionsLoading] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [selectedSolutionIdx, setSelectedSolutionIdx] = useState(0);

  const fetchSubmissions = useCallback(async () => {
    setSubmissionsLoading(true);
    try {
      const res = await axiosClient.get(`/problem/problemsubmission/${id}`);
      setSubmissions(Array.isArray(res.data) ? res.data : []);
    } catch {
      setSubmissions([]);
    } finally {
      setSubmissionsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let ignore = false;

    async function loadProblem() {
      setPageLoading(true);
      setPageError(null);
      try {
        const res = await axiosClient.get(`/problem/getproblem/${id}`);
        if (ignore) return;
        const prob = res.data;
        setProblem(prob);

        const initialCodes = {};
        for (const lang of LANGUAGES) {
          initialCodes[lang.value] = findStartCode(prob.startcode, lang);
        }
        setCodeByLang(initialCodes);

        const visible = Array.isArray(prob.visibletestcases)
          ? prob.visibletestcases.map((tc) => ({
              input: tc.input ?? "",
              expected_output: tc.output ?? "",
              explanation: tc.explanation ?? "",
              isCustom: false,
            }))
          : [];
        setTestCases(visible);
        setActiveCaseIndex(0);
      } catch (err) {
        if (!ignore) {
          setPageError(
            err.response?.data?.message ||
              err.message ||
              "Failed to load problem"
          );
        }
      } finally {
        if (!ignore) {
          setPageLoading(false);
        }
      }
    }

    loadProblem();
    fetchSubmissions();

    return () => {
      ignore = true;
    };
  }, [id, fetchSubmissions]);

  const currentLangObj = useMemo(
    () => LANGUAGES.find((l) => l.value === selectedLang) || LANGUAGES[0],
    [selectedLang]
  );

  const currentCode = codeByLang[selectedLang] ?? currentLangObj.defaultCode;

  const handleCodeChange = (newValue) => {
    setCodeByLang((prev) => ({
      ...prev,
      [selectedLang]: newValue ?? "",
    }));
  };

  const handleResetCode = () => {
    if (!problem) return;
    setCodeByLang((prev) => ({
      ...prev,
      [selectedLang]: findStartCode(problem.startcode, currentLangObj),
    }));
  };

  const handleAddTestCase = () => {
    setTestCases((prev) => {
      const next = [
        ...prev,
        {
          input: prev[activeCaseIndex]?.input ?? "",
          expected_output: prev[activeCaseIndex]?.expected_output ?? "",
          explanation: "",
          isCustom: true,
        },
      ];
      setActiveCaseIndex(next.length - 1);
      return next;
    });
    setActiveBottomTab("testcases");
  };

  const handleRemoveTestCase = (indexToRemove) => {
    setTestCases((prev) => {
      const next = prev.filter((_, idx) => idx !== indexToRemove);
      if (activeCaseIndex >= next.length) {
        setActiveCaseIndex(Math.max(0, next.length - 1));
      }
      return next;
    });
  };

  const handleUpdateTestCase = (field, value) => {
    setTestCases((prev) =>
      prev.map((tc, idx) =>
        idx === activeCaseIndex ? { ...tc, [field]: value } : tc
      )
    );
  };

  const handleRun = async () => {
    setRunLoading(true);
    setExecutionError(null);
    setExecutionResult(null);
    setActiveBottomTab("result");
    try {
      const res = await axiosClient.post(`/problem/run/${id}`, {
        language: selectedLang,
        code: currentCode,
        testCases: testCases.map(({ input, expected_output }) => ({
          input,
          expected_output,
        })),
      });
      setExecutionResult({
        type: "run",
        verdict: res.data.verdict,
        tests: res.data.tests || [],
        compile_output: res.data.compile_output,
      });
    } catch (err) {
      setExecutionError(
        err.response?.data?.message || err.message || "Failed to run code"
      );
    } finally {
      setRunLoading(false);
    }
  };

  const handleSubmit = async () => {
    setSubmitLoading(true);
    setExecutionError(null);
    setExecutionResult(null);
    setActiveBottomTab("result");
    try {
      const res = await axiosClient.post(`/problem/problemsubmit/${id}`, {
        language: selectedLang,
        code: currentCode,
      });
      setExecutionResult({
        type: "submit",
        verdict: res.data.verdict,
        submission: res.data.submission,
        tests: res.data.tests || [],
      });
      await fetchSubmissions();
    } catch (err) {
      setExecutionError(
        err.response?.data?.message || err.message || "Submission failed"
      );
    } finally {
      setSubmitLoading(false);
    }
  };

  if (pageLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-slate-950">
        <span className="loading loading-spinner loading-lg text-amber-500" />
      </div>
    );
  }

  if (pageError || !problem) {
    return (
      <div className="flex flex-col justify-center items-center min-h-screen bg-slate-950 text-slate-100 gap-4 px-4">
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-6 py-4 text-rose-300">
          {pageError || "Problem not found"}
        </div>
        <button
          type="button"
          onClick={() => navigate("/")}
          className="btn bg-slate-800 hover:bg-slate-700 text-slate-100 border-slate-700"
        >
          Back to Problems
        </button>
      </div>
    );
  }

  const activeTestCase = testCases[activeCaseIndex];
  const solutions = Array.isArray(problem.referncesolution)
    ? problem.referncesolution
    : [];

  return (
    <div className="flex flex-col h-screen bg-slate-950 text-slate-100 overflow-hidden">
      {/* Top Bar */}
      <header className="h-14 shrink-0 bg-slate-900 border-b border-slate-800 px-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="btn btn-sm bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700"
          >
            ← Problems
          </button>
          <span className="font-semibold text-slate-100 truncate max-w-xs sm:max-w-md">
            {problem.title}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRun}
            disabled={runLoading || submitLoading}
            className="btn btn-sm bg-slate-800 hover:bg-slate-700 text-emerald-400 border-slate-700 font-semibold"
          >
            {runLoading ? (
              <span className="loading loading-spinner loading-xs" />
            ) : (
              "▶ Run"
            )}
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={runLoading || submitLoading}
            className="btn btn-sm bg-amber-500 hover:bg-amber-400 text-slate-950 border-none font-semibold"
          >
            {submitLoading ? (
              <span className="loading loading-spinner loading-xs" />
            ) : (
              "Submit"
            )}
          </button>
        </div>
      </header>

      {/* Main Split View */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 min-h-0">
        {/* Left Panel: Description / Editorial / Solutions / Submissions */}
        <section className="flex flex-col border-b lg:border-b-0 lg:border-r border-slate-800 bg-slate-900/50 min-h-0">
          <div className="flex items-center gap-1 px-3 pt-2 border-b border-slate-800 bg-slate-900 shrink-0 overflow-x-auto">
            {[
              { key: "description", label: "Description" },
              { key: "editorial", label: "Editorial" },
              { key: "solutions", label: "Solutions" },
              { key: "submissions", label: `Submissions (${submissions.length})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveLeftTab(tab.key)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  activeLeftTab === tab.key
                    ? "border-amber-500 text-amber-400 bg-slate-950/60"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-5">
            {activeLeftTab === "description" && (
              <div className="flex flex-col gap-5">
                <div>
                  <h1 className="text-xl font-bold text-slate-100">
                    {problem.title}
                  </h1>
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span
                      className={`inline-block rounded-md border px-2.5 py-0.5 text-xs font-semibold capitalize ${getDifficultyBadgeClass(
                        problem.difficulty
                      )}`}
                    >
                      {problem.difficulty || "N/A"}
                    </span>
                    <span className="inline-block rounded-md bg-slate-800 border border-slate-700 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-300">
                      {problem.tag || "general"}
                    </span>
                  </div>
                </div>

                <div className="text-sm leading-relaxed text-slate-300 whitespace-pre-wrap">
                  {problem.description}
                </div>

                {Array.isArray(problem.visibletestcases) &&
                  problem.visibletestcases.length > 0 && (
                    <div className="flex flex-col gap-3 mt-2">
                      <h2 className="text-sm font-semibold text-slate-200">
                        Examples
                      </h2>
                      {problem.visibletestcases.map((tc, idx) => (
                        <div
                          key={tc._id || idx}
                          className="rounded-xl bg-slate-950/80 border border-slate-800 p-4 text-xs flex flex-col gap-1.5 font-mono"
                        >
                          <div className="text-slate-400 font-sans font-semibold mb-1">
                            Example {idx + 1}
                          </div>
                          <div>
                            <span className="text-slate-400">Input: </span>
                            <span className="text-slate-100">{tc.input}</span>
                          </div>
                          <div>
                            <span className="text-slate-400">Output: </span>
                            <span className="text-emerald-400">{tc.output}</span>
                          </div>
                          {tc.explanation && (
                            <div className="font-sans text-slate-400 mt-1">
                              <span className="font-semibold text-slate-300">
                                Explanation:{" "}
                              </span>
                              {tc.explanation}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
              </div>
            )}

            {activeLeftTab === "editorial" && (
              <div className="flex flex-col gap-4">
                <h2 className="text-lg font-bold text-slate-100">Editorial</h2>
                {problem.editorial ? (
                  <div className="text-sm leading-relaxed text-slate-300 whitespace-pre-wrap">
                    {problem.editorial}
                  </div>
                ) : (
                  <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-5 text-sm text-slate-400">
                    <p className="font-medium text-slate-200 mb-2">
                      Approach Hint ({problem.tag || "Algorithm"})
                    </p>
                    <p>
                      Analyze the constraints and visible examples carefully.
                      Check the <span className="text-amber-400">Solutions</span>{" "}
                      tab for the reference implementation.
                    </p>
                  </div>
                )}
              </div>
            )}

            {activeLeftTab === "solutions" && (
              <div className="flex flex-col gap-4">
                <h2 className="text-lg font-bold text-slate-100">
                  Reference Solutions
                </h2>
                {solutions.length === 0 ? (
                  <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-5 text-sm text-slate-400">
                    No reference solutions available for this problem.
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-2">
                      {solutions.map((sol, idx) => (
                        <button
                          key={sol._id || idx}
                          type="button"
                          onClick={() => setSelectedSolutionIdx(idx)}
                          className={`btn btn-xs ${
                            selectedSolutionIdx === idx
                              ? "bg-amber-500 text-slate-950 border-none"
                              : "bg-slate-800 text-slate-300 border-slate-700"
                          }`}
                        >
                          {sol.language}
                        </button>
                      ))}
                    </div>
                    <pre className="rounded-xl bg-slate-950 border border-slate-800 p-4 text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed">
                      <code>
                        {solutions[selectedSolutionIdx]?.code || ""}
                      </code>
                    </pre>
                  </>
                )}
              </div>
            )}

            {activeLeftTab === "submissions" && (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-100">
                    Your Submissions
                  </h2>
                  <button
                    type="button"
                    onClick={fetchSubmissions}
                    className="btn btn-xs bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700"
                  >
                    Refresh
                  </button>
                </div>

                {submissionsLoading ? (
                  <div className="flex justify-center py-8">
                    <span className="loading loading-spinner loading-md text-amber-500" />
                  </div>
                ) : submissions.length === 0 ? (
                  <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-5 text-sm text-slate-400">
                    You have not submitted any solutions for this problem yet.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {submissions.map((sub) => (
                      <div
                        key={sub._id}
                        onClick={() =>
                          setSelectedSubmission(
                            selectedSubmission?._id === sub._id ? null : sub
                          )
                        }
                        className="rounded-xl bg-slate-950/80 border border-slate-800 hover:border-slate-700 p-3.5 cursor-pointer transition-colors"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`inline-block rounded-md border px-2.5 py-0.5 text-xs font-semibold capitalize ${getVerdictBadgeClass(
                              sub.status
                            )}`}
                          >
                            {sub.status}
                          </span>
                          <div className="flex items-center gap-3 text-xs text-slate-400">
                            <span className="uppercase font-mono text-slate-300">
                              {sub.language}
                            </span>
                            <span>
                              Passed: {sub.test_case_pass}/{sub.total_test_case}
                            </span>
                            {sub.time && <span>{sub.time}s</span>}
                          </div>
                        </div>
                        {selectedSubmission?._id === sub._id && (
                          <pre className="mt-3 rounded-lg bg-slate-900 border border-slate-800 p-3 text-xs font-mono text-slate-200 overflow-x-auto">
                            <code>{sub.code}</code>
                          </pre>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Right Panel: Monaco Code Editor + Test Cases / Results */}
        <section className="flex flex-col min-h-0 bg-slate-950">
          {/* Language & Reset Bar */}
          <div className="h-11 shrink-0 px-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
            <select
              value={selectedLang}
              onChange={(e) => setSelectedLang(e.target.value)}
              className="select select-xs bg-slate-950 border-slate-700 text-slate-100 focus:border-amber-500 focus:outline-none"
              aria-label="Select programming language"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.value} value={lang.value}>
                  {lang.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleResetCode}
              className="btn btn-xs bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700"
            >
              Reset Code
            </button>
          </div>

          {/* Monaco Editor */}
          <div className="flex-1 min-h-60 border-b border-slate-800">
            <Editor
              height="100%"
              theme="vs-dark"
              language={currentLangObj.monaco}
              value={currentCode}
              onChange={handleCodeChange}
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                scrollBeyondLastLine: false,
                automaticLayout: true,
                tabSize: 4,
              }}
            />
          </div>

          {/* Bottom Panel: Test Cases & Result */}
          <div className="h-64 shrink-0 flex flex-col bg-slate-900/70">
            <div className="flex items-center justify-between px-4 pt-2 border-b border-slate-800 bg-slate-900">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setActiveBottomTab("testcases")}
                  className={`px-3 py-1.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                    activeBottomTab === "testcases"
                      ? "border-amber-500 text-amber-400"
                      : "border-transparent text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Test Cases ({testCases.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveBottomTab("result")}
                  className={`px-3 py-1.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                    activeBottomTab === "result"
                      ? "border-amber-500 text-amber-400"
                      : "border-transparent text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Test Result
                </button>
              </div>

              {activeBottomTab === "testcases" && (
                <button
                  type="button"
                  onClick={handleAddTestCase}
                  className="btn btn-xs bg-slate-800 hover:bg-slate-700 text-amber-400 border-slate-700 mb-1"
                >
                  + Add Test Case
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {activeBottomTab === "testcases" && (
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {testCases.map((tc, idx) => (
                      <div key={idx} className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setActiveCaseIndex(idx)}
                          className={`btn btn-xs ${
                            activeCaseIndex === idx
                              ? "bg-amber-500/20 text-amber-400 border-amber-500/40"
                              : "bg-slate-800 text-slate-300 border-slate-700"
                          }`}
                        >
                          {tc.isCustom ? `Custom ${idx + 1}` : `Case ${idx + 1}`}
                        </button>
                        {tc.isCustom && (
                          <button
                            type="button"
                            onClick={() => handleRemoveTestCase(idx)}
                            className="text-xs text-slate-500 hover:text-rose-400 px-1 cursor-pointer"
                            title="Remove test case"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {activeTestCase ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-slate-400 font-medium">
                          Input
                        </label>
                        <textarea
                          rows={3}
                          value={activeTestCase.input}
                          onChange={(e) =>
                            handleUpdateTestCase("input", e.target.value)
                          }
                          className="textarea textarea-bordered w-full bg-slate-950 border-slate-700 text-slate-100 font-mono text-xs focus:border-amber-500 focus:outline-none"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-slate-400 font-medium">
                          Expected Output
                        </label>
                        <textarea
                          rows={3}
                          value={activeTestCase.expected_output}
                          onChange={(e) =>
                            handleUpdateTestCase(
                              "expected_output",
                              e.target.value
                            )
                          }
                          className="textarea textarea-bordered w-full bg-slate-950 border-slate-700 text-slate-100 font-mono text-xs focus:border-amber-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">
                      No test cases available. Click &quot;+ Add Test Case&quot;
                      to create one.
                    </p>
                  )}
                </div>
              )}

              {activeBottomTab === "result" && (
                <div className="flex flex-col gap-3">
                  {(runLoading || submitLoading) && (
                    <div className="flex items-center gap-2 text-sm text-slate-300">
                      <span className="loading loading-spinner loading-sm text-amber-500" />
                      <span>
                        {submitLoading ? "Submitting code..." : "Running code..."}
                      </span>
                    </div>
                  )}

                  {executionError && (
                    <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-xs text-rose-300">
                      {executionError}
                    </div>
                  )}

                  {!runLoading &&
                    !submitLoading &&
                    !executionError &&
                    !executionResult && (
                      <p className="text-xs text-slate-400">
                        Run or submit your code to see test results here.
                      </p>
                    )}

                  {executionResult && (
                    <div className="flex flex-col gap-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <span
                          className={`inline-block rounded-md border px-3 py-1 text-xs font-bold uppercase ${getVerdictBadgeClass(
                            executionResult.verdict
                          )}`}
                        >
                          {executionResult.verdict}
                        </span>
                        {executionResult.submission && (
                          <span className="text-xs text-slate-300">
                            Passed:{" "}
                            {executionResult.submission.test_case_pass} /{" "}
                            {executionResult.submission.total_test_case}
                          </span>
                        )}
                      </div>

                      {executionResult.compile_output && (
                        <pre className="rounded-lg bg-rose-950/40 border border-rose-500/30 p-3 text-xs font-mono text-rose-300 overflow-x-auto">
                          {executionResult.compile_output}
                        </pre>
                      )}

                      {Array.isArray(executionResult.tests) &&
                        executionResult.tests.length > 0 && (
                          <div className="flex flex-col gap-2">
                            {executionResult.tests.map((t, idx) => (
                              <div
                                key={idx}
                                className="rounded-lg bg-slate-950 border border-slate-800 p-3 text-xs font-mono flex flex-col gap-1"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-sans font-semibold text-slate-300">
                                    Case {idx + 1}
                                  </span>
                                  <span
                                    className={`inline-block rounded border px-2 py-0.5 text-[10px] font-semibold uppercase ${getVerdictBadgeClass(
                                      t.verdict
                                    )}`}
                                  >
                                    {t.verdict}
                                  </span>
                                </div>
                                {t.input !== undefined && (
                                  <div>
                                    <span className="text-slate-500">
                                      Input:{" "}
                                    </span>
                                    <span className="text-slate-200">
                                      {t.input}
                                    </span>
                                  </div>
                                )}
                                {t.expected_output !== undefined && (
                                  <div>
                                    <span className="text-slate-500">
                                      Expected:{" "}
                                    </span>
                                    <span className="text-emerald-400">
                                      {t.expected_output}
                                    </span>
                                  </div>
                                )}
                                {(t.actual_output ?? t.output ?? t.stdout) !==
                                  undefined && (
                                  <div>
                                    <span className="text-slate-500">
                                      Output:{" "}
                                    </span>
                                    <span className="text-slate-100">
                                      {t.actual_output ?? t.output ?? t.stdout}
                                    </span>
                                  </div>
                                )}
                                {(t.error ?? t.stderr) && (
                                  <div className="text-rose-400">
                                    Error: {t.error ?? t.stderr}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
