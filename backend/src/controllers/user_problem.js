
const {getcompiler,sumbitresult }= require("../utilis/problem_utility");
const problem = require("../model/problem");
const submission = require("../model/submission");
const user = require("../model/user");

async function create_problem(req,res)
{

    try{
    const {title,description,difficulty,tag,visibletestcases,hiddentestcases,startcode,referncesolution} = req.body;
    if (
    !title ||
    !description ||
    !difficulty ||
    !tag ||
    !visibletestcases ||
    !hiddentestcases ||
    !startcode ||
    !referncesolution
) {
    return res.status(400).send("Fields are missing");
}
    for(const {language,code} of referncesolution)
    {
        // compiler,code,tests
        // test => format 
        const compiler = getcompiler(language);
        // now want test only 
        const test = [];
        // test create here
        for(const {input,output} of visibletestcases)
        {
            const obj = {
                input:input,
                expected_output:output
            };
            test.push(obj);
        }
        const result = await sumbitresult(compiler, code, test);

console.log("Compiler:", compiler);
console.log("Tests sent:", test);
console.log("Compiler result:", JSON.stringify(result, null, 2));

const allPassed =
    result?.verdict === "accepted" &&
    result?.tests?.length === test.length &&
    result.tests.every(t => t.verdict === "accepted");

if (!allPassed) {
    return res.status(400).json({
        message: "Reference solution validation failed",
        result
    });
}
  
}

// now store in db 
  await problem.create(
        {
            ...req.body,
            author:req.result._id
        }
    )

    res.send("problem saved sucessfully");
    
    }
    catch(err)
    {
        res.send("error:"+err);
    }
    

}

async function problem_run(req, res) {
    try {
        const { problem_id } = req.params;
        const { language, code, testCases } = req.body;
        if (!language || !code) {
            return res.status(400).json({ message: "Language and code are required" });
        }

        const p = await problem.findById(problem_id);
        if (!p) {
            return res.status(404).json({ message: "Problem not found" });
        }

        const compiler = getcompiler(language);
        const sourceTests =
            Array.isArray(testCases) && testCases.length > 0
                ? testCases
                : p.visibletestcases;

        const test = sourceTests.map((tc) => ({
            input: tc.input ?? "",
            expected_output: tc.expected_output ?? tc.output ?? "",
        }));

        const result = await sumbitresult(compiler, code, test);
        if (!result || result.error) {
            return res.status(502).json({
                message: result?.error || "Compiler API failed",
                result,
            });
        }

        return res.status(200).json({
            verdict: result.verdict,
            tests: result.tests || [],
            compile_output: result.compile_output || result.stderr || null,
            result,
        });
    } catch (err) {
        return res.status(500).json({ message: err.message || "Run failed" });
    }
}

async function problem_submit(req, res) {
    try {
        const { problem_id } = req.params;
        const { language, code } = req.body;
        if (!language || !code) {
            return res.status(400).json({ message: "Language and code are required" });
        }

        const p = await problem.findById(problem_id);
        if (!p) {
            return res.status(404).json({ message: "Problem not found" });
        }

        const compiler = getcompiler(language);
        const allTestCases = [
            ...(p.visibletestcases || []),
            ...(p.hiddentestcases || []),
        ];
        const test = allTestCases.map(({ input, output }) => ({
            input: input ?? "",
            expected_output: output ?? "",
        }));

        const result = await sumbitresult(compiler, code, test);
        if (!result || result.error) {
            return res.status(502).json({
                message: result?.error || "Compiler API failed",
                result,
            });
        }

        const sub = {};
        sub.user_id = req.result._id;
        sub.problem_id = problem_id;
        sub.code = code;
        sub.language = language;

        const resultTests = Array.isArray(result.tests) ? result.tests : [];

        if (result.verdict === "internal_error") {
            sub.status = "pending";
            sub.total_test_case = String(test.length);
            sub.test_case_pass = "0";
        } else if (result.verdict === "accepted") {
            sub.status = "accepted";
            let time1 = 0;
            let memory1 = 0;
            let tc = 0;
            for (const { time, memory } of resultTests) {
                time1 = Math.max(Number(time) || 0, time1);
                memory1 = Math.max(Number(memory) || 0, memory1);
                tc++;
            }
            sub.time = String(time1);
            sub.memory = String(memory1);
            sub.total_test_case = String(tc || test.length);
            sub.test_case_pass = String(tc || test.length);
        } else {
            sub.status = result.verdict || "wrong_answer";
            sub.error = result.compile_output || result.verdict || "Failed";
            let tc = 0;
            let pass = 0;
            for (const { verdict } of resultTests) {
                tc++;
                if (verdict === "accepted") {
                    pass++;
                }
            }
            sub.total_test_case = String(tc || test.length);
            sub.test_case_pass = String(pass);
        }

        const savedSub = await submission.create(sub);
        if (sub.status === "accepted") {
            await user.findByIdAndUpdate(req.result._id, {
                $addToSet: { problemsolve: problem_id },
            });
        }

        return res.status(200).json({
            submission: savedSub,
            verdict: sub.status,
            tests: resultTests,
        });
    } catch (err) {
        return res.status(500).json({ message: err.message || "Submission failed" });
    }
}
async function deleteproblembyid(req,res) {
try{
const {id} = req.params;
const p = await problem.findByIdAndDelete(id);
if(!p)
    throw new Error("problem not exist");

await submission.deleteMany(p.problem_id);
res.send("problem deleted sucessfully");

}
catch(err)
{
    res.send(err);
}
}
async function getproblembyid(req,res)
{
    try{
    const {id}=req.params;
       const p = await problem.findById(id)
            .select("title description difficulty tag visibletestcases startcode referncesolution");
    if(!p)
        return res.status(404).json({ message: "Problem not found" });
    res.status(200).json(p);
}
catch(err)
{
    res.status(500).json({ message: err.message || "Failed to fetch problem" });
}

}
async function problemsubmision(req,res)
{
    try{
    const problem_id = req.params.id;
    const user_id = req.result._id;
    const result = await submission.find({problem_id:problem_id,user_id:user_id}).sort({ _id: -1 });
    
    res.status(200).json(result);
    }
    catch(err)
    {
        res.status(500).json({ message: err.message || "Failed to fetch submissions" });
    }
}
async function getallproblems(req,res)
{
    try{
        const problems = await problem.find({})
            .select("_id title difficulty tag");
        res.status(200).json(problems);
    }
    catch(err)
    {
        res.status(500).json({ message: err.message || "Failed to fetch problems" });
    }
}
async function problemsolvedbyuser(req,res)
{
    try{
        const userId = req.result._id;
        const solvedFromSubmissions = await submission.distinct("problem_id", {
            user_id: userId,
            status: "accepted"
        });
        const solvedFromUser = Array.isArray(req.result.problemsolve)
            ? req.result.problemsolve
            : [];
        const uniqueIds = [
            ...new Set([
                ...solvedFromSubmissions.map((id) => id.toString()),
                ...solvedFromUser.map((id) => id.toString())
            ])
        ];
        const solvedProblems = await problem.find({ _id: { $in: uniqueIds } })
            .select("_id title difficulty tag");
        res.status(200).json(solvedProblems);
    }
    catch(err)
    {
        res.status(500).json({ message: err.message || "Failed to fetch solved problems" });
    }
}
module.exports = {create_problem,problem_submit,problem_run,deleteproblembyid,getproblembyid,problemsubmision,getallproblems,problemsolvedbyuser};


/*
test = [
{
input:{},
output:{}
},
{
input:
output}
,{
input:,
output:}
]

*/

