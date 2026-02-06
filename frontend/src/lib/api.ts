const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3002";

export interface Job {
  id: string;
  title: string;
  description: string;
  required_skills: string[];
  experience_level: string;
  tools_technologies: string[];
  created_at: string;
}

export interface Question {
  id: string;
  type: "mcq" | "subjective" | "coding";
  question: string;
  options: string[] | null;
  skill: string;
  difficulty: string;
  order_index: number;
}

export interface JobWithQuestions extends Job {
  questions: Question[];
}

export interface CreateJobResponse {
  job: {
    id: string;
    title: string;
    required_skills: string[];
    experience_level: string;
    tools_technologies: string[];
  };
  questions: Question[];
}

export interface SubmissionResponse {
  result_id: string;
  submission_id: string;
  total_score: number;
  mcq_score: number;
  subjective_score: number;
  coding_score: number;
  skill_scores: Record<string, number>;
}

export interface ResultDetail {
  id: string;
  submission_id: string;
  candidate_id: string;
  job_id: string;
  total_score: number;
  mcq_score: number;
  subjective_score: number;
  coding_score: number;
  skill_scores: Record<string, number>;
  candidate_name: string;
  candidate_email: string;
  job_title: string;
  rank: number;
  total_candidates: number;
  evaluated_at: string;
}

export interface LeaderboardEntry {
  id: string;
  candidate_name: string;
  candidate_email: string;
  total_score: number;
  mcq_score: number;
  subjective_score: number;
  coding_score: number;
  skill_scores: Record<string, number>;
  evaluated_at: string;
}

async function fetchApi<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: "Request failed" }));
    throw new Error(error.error || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  createJob: (description: string) =>
    fetchApi<CreateJobResponse>("/api/jobs", {
      method: "POST",
      body: JSON.stringify({ description }),
    }),

  getJobs: () => fetchApi<Job[]>("/api/jobs"),

  getJob: (id: string) => fetchApi<JobWithQuestions>(`/api/jobs/${id}`),

  submitAssessment: (data: {
    candidate_name: string;
    candidate_email: string;
    job_id: string;
    answers: Record<string, string>;
    time_taken_seconds: number;
  }) =>
    fetchApi<SubmissionResponse>("/api/submissions", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getResults: (jobId: string) => fetchApi<LeaderboardEntry[]>(`/api/results/${jobId}`),

  getResultDetail: (resultId: string) => fetchApi<ResultDetail>(`/api/results/detail/${resultId}`),
};
