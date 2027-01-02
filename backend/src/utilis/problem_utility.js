require("dotenv").config();
const compile_url = process.env.compile_url || process.env.comiple_url;
const compile_pass = process.env.compile_pass;

const getcompiler = function (lang) {
  const normalized = (lang || "").trim().toLowerCase();
  if (normalized === "cpp" || normalized === "c++") return "g++-15";
  if (normalized === "javascript" || normalized === "js") return "Node.js 24";
  return "openjdk-25";
};

async function sumbitresult(compiler, code, test) {
  try {
    const res = await fetch(compile_url, {
      method: "POST",
      headers: {
        Authorization: compile_pass,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        compiler: compiler,
        code: code,
        tests: test,
      }),
    });
    const result = await res.json();
    if (!res.ok) {
      return {
        error: result?.message || result?.error || `Compiler HTTP ${res.status}`,
        ...result,
      };
    }
    return result;
  } catch (err) {
    return { error: err.message || "Compiler request failed" };
  }
}

module.exports = { getcompiler, sumbitresult };
