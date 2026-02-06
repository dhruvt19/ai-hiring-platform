import { Router, Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import { getDatabase } from "./database";
import {
  parseJobDescription,
  generateQuestions,
  scoreSubjectiveAnswer,
  scoreCodingAnswer,
} from "./ai-mock";
import { Question, Result } from "./types";

const router = Router();

// POST /api/jobs - Create a job and generate assessment
router.post("/api/jobs", (req: Request, res: Response) => {
  try {
    const { description } = req.body;
    if (!description || typeof description !== "string") {
      return res.status(400).json({ error: "Job description is required" });
    }

    const db = getDatabase();
    const parsed = parseJobDescription(description);
    const jobId = uuidv4();

    // Insert job
    db.prepare(
      `INSERT INTO jobs (id, title, description, required_skills, experience_level, tools_technologies)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(
      jobId,
      parsed.title,
      description,
      JSON.stringify(parsed.required_skills),
      parsed.experience_level,
      JSON.stringify(parsed.tools_technologies)
    );

    // Generate and store questions
    const generated = generateQuestions(parsed);
    let orderIndex = 0;

    for (const mcq of generated.mcqs) {
      db.prepare(
        `INSERT INTO questions (id, job_id, type, question, options, correct_answer, skill, difficulty, order_index)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        uuidv4(),
        jobId,
        "mcq",
        mcq.question,
        JSON.stringify(mcq.options),
        mcq.correct_answer,
        mcq.skill,
        mcq.difficulty,
        orderIndex++
      );
    }

    for (const sub of generated.subjective) {
      db.prepare(
        `INSERT INTO questions (id, job_id, type, question, options, correct_answer, skill, difficulty, order_index)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(uuidv4(), jobId, "subjective", sub.question, null, null, sub.skill, sub.difficulty, orderIndex++);
    }

    for (const code of generated.coding) {
      db.prepare(
        `INSERT INTO questions (id, job_id, type, question, options, correct_answer, skill, difficulty, order_index)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(uuidv4(), jobId, "coding", code.question, null, null, code.skill, code.difficulty, orderIndex++);
    }

    // Get stored questions
    const questions = db
      .prepare("SELECT * FROM questions WHERE job_id = ? ORDER BY order_index")
      .all(jobId) as Question[];

    res.status(201).json({
      job: {
        id: jobId,
        title: parsed.title,
        required_skills: parsed.required_skills,
        experience_level: parsed.experience_level,
        tools_technologies: parsed.tools_technologies,
      },
      questions: questions.map((q) => ({
        ...q,
        options: q.options ? JSON.parse(q.options) : null,
      })),
    });
  } catch (error) {
    console.error("Error creating job:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/jobs - List all jobs
router.get("/api/jobs", (_req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const jobs = db.prepare("SELECT * FROM jobs ORDER BY created_at DESC").all();
    res.json(
      jobs.map((job: any) => ({
        ...job,
        required_skills: JSON.parse(job.required_skills),
        tools_technologies: JSON.parse(job.tools_technologies),
      }))
    );
  } catch (error) {
    console.error("Error fetching jobs:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/jobs/:id - Get a job with questions
router.get("/api/jobs/:id", (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const job = db.prepare("SELECT * FROM jobs WHERE id = ?").get(req.params.id) as any;
    if (!job) {
      return res.status(404).json({ error: "Job not found" });
    }

    const questions = db
      .prepare("SELECT * FROM questions WHERE job_id = ? ORDER BY order_index")
      .all(req.params.id) as Question[];

    res.json({
      ...job,
      required_skills: JSON.parse(job.required_skills),
      tools_technologies: JSON.parse(job.tools_technologies),
      questions: questions.map((q) => ({
        id: q.id,
        type: q.type,
        question: q.question,
        options: q.options ? JSON.parse(q.options) : null,
        skill: q.skill,
        difficulty: q.difficulty,
        order_index: q.order_index,
        // Don't expose correct_answer to candidates
      })),
    });
  } catch (error) {
    console.error("Error fetching job:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/submissions - Submit assessment answers
router.post("/api/submissions", (req: Request, res: Response) => {
  try {
    const { candidate_name, candidate_email, job_id, answers, time_taken_seconds } = req.body;

    if (!candidate_name || !candidate_email || !job_id || !answers) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const db = getDatabase();

    // Check job exists
    const job = db.prepare("SELECT * FROM jobs WHERE id = ?").get(job_id) as any;
    if (!job) {
      return res.status(404).json({ error: "Job not found" });
    }

    // Create or find candidate
    let candidate = db.prepare("SELECT * FROM candidates WHERE email = ?").get(candidate_email) as any;
    if (!candidate) {
      const candidateId = uuidv4();
      db.prepare("INSERT INTO candidates (id, name, email) VALUES (?, ?, ?)").run(
        candidateId,
        candidate_name,
        candidate_email
      );
      candidate = { id: candidateId, name: candidate_name, email: candidate_email };
    }

    // Create submission
    const submissionId = uuidv4();
    db.prepare(
      `INSERT INTO submissions (id, candidate_id, job_id, answers, time_taken_seconds)
       VALUES (?, ?, ?, ?, ?)`
    ).run(submissionId, candidate.id, job_id, JSON.stringify(answers), time_taken_seconds || 0);

    // Get questions for evaluation
    const questions = db
      .prepare("SELECT * FROM questions WHERE job_id = ? ORDER BY order_index")
      .all(job_id) as Question[];

    // Evaluate
    let mcqCorrect = 0;
    let mcqTotal = 0;
    let subjectiveTotal = 0;
    let subjectiveScore = 0;
    let codingScore = 0;
    let codingTotal = 0;
    const skillScores: Record<string, { correct: number; total: number }> = {};

    for (const q of questions) {
      const answer = answers[q.id] || "";

      if (!skillScores[q.skill]) {
        skillScores[q.skill] = { correct: 0, total: 0 };
      }
      skillScores[q.skill].total += 100;

      if (q.type === "mcq") {
        mcqTotal++;
        if (answer === q.correct_answer) {
          mcqCorrect++;
          skillScores[q.skill].correct += 100;
        }
      } else if (q.type === "subjective") {
        subjectiveTotal++;
        const score = scoreSubjectiveAnswer(q.question, answer);
        subjectiveScore += score;
        skillScores[q.skill].correct += score;
      } else if (q.type === "coding") {
        codingTotal++;
        const score = scoreCodingAnswer(q.question, answer);
        codingScore += score;
        skillScores[q.skill].correct += score;
      }
    }

    const mcqPercent = mcqTotal > 0 ? Math.round((mcqCorrect / mcqTotal) * 100) : 0;
    const subjectivePercent = subjectiveTotal > 0 ? Math.round(subjectiveScore / subjectiveTotal) : 0;
    const codingPercent = codingTotal > 0 ? Math.round(codingScore / codingTotal) : 0;

    // Weighted total: MCQ 40%, Subjective 30%, Coding 30%
    const totalScore = Math.round(mcqPercent * 0.4 + subjectivePercent * 0.3 + codingPercent * 0.3);

    // Compute skill percentages
    const skillPercentages: Record<string, number> = {};
    for (const [skill, data] of Object.entries(skillScores)) {
      skillPercentages[skill] = data.total > 0 ? Math.round((data.correct / data.total) * 100) : 0;
    }

    // Store result
    const resultId = uuidv4();
    db.prepare(
      `INSERT INTO results (id, submission_id, candidate_id, job_id, total_score, mcq_score, subjective_score, coding_score, skill_scores)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      resultId,
      submissionId,
      candidate.id,
      job_id,
      totalScore,
      mcqPercent,
      subjectivePercent,
      codingPercent,
      JSON.stringify(skillPercentages)
    );

    res.status(201).json({
      result_id: resultId,
      submission_id: submissionId,
      total_score: totalScore,
      mcq_score: mcqPercent,
      subjective_score: subjectivePercent,
      coding_score: codingPercent,
      skill_scores: skillPercentages,
    });
  } catch (error) {
    console.error("Error submitting assessment:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/results/:jobId - Get results for a job (leaderboard)
router.get("/api/results/:jobId", (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const results = db
      .prepare(
        `SELECT r.*, c.name as candidate_name, c.email as candidate_email
         FROM results r
         JOIN candidates c ON r.candidate_id = c.id
         WHERE r.job_id = ?
         ORDER BY r.total_score DESC`
      )
      .all(req.params.jobId) as any[];

    res.json(
      results.map((r) => ({
        ...r,
        skill_scores: JSON.parse(r.skill_scores),
      }))
    );
  } catch (error) {
    console.error("Error fetching results:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/results/detail/:resultId - Get a single result
router.get("/api/results/detail/:resultId", (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const result = db
      .prepare(
        `SELECT r.*, c.name as candidate_name, c.email as candidate_email, j.title as job_title
         FROM results r
         JOIN candidates c ON r.candidate_id = c.id
         JOIN jobs j ON r.job_id = j.id
         WHERE r.id = ?`
      )
      .get(req.params.resultId) as any;

    if (!result) {
      return res.status(404).json({ error: "Result not found" });
    }

    // Get leaderboard position
    const allResults = db
      .prepare("SELECT * FROM results WHERE job_id = ? ORDER BY total_score DESC")
      .all(result.job_id) as Result[];

    const rank = allResults.findIndex((r) => r.id === result.id) + 1;

    res.json({
      ...result,
      skill_scores: JSON.parse(result.skill_scores),
      rank,
      total_candidates: allResults.length,
    });
  } catch (error) {
    console.error("Error fetching result:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
