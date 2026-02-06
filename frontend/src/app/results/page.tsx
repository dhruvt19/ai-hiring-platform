"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  api,
  type ResultDetail,
  type LeaderboardEntry,
  type Job,
} from "@/lib/api";

function ResultsContent() {
  const searchParams = useSearchParams();
  const resultIdParam = searchParams.get("resultId");
  const jobIdParam = searchParams.get("jobId");

  const [mode, setMode] = useState<"lookup" | "detail" | "leaderboard">(
    resultIdParam ? "detail" : jobIdParam ? "leaderboard" : "lookup"
  );
  const [resultId, setResultId] = useState(resultIdParam || "");
  const [jobId, setJobId] = useState(jobIdParam || "");
  const [result, setResult] = useState<ResultDetail | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (resultIdParam) loadResult(resultIdParam);
    else if (jobIdParam) loadLeaderboard(jobIdParam);
    loadJobs();
  }, [resultIdParam, jobIdParam]);

  const loadJobs = async () => {
    try {
      const data = await api.getJobs();
      setJobs(data);
    } catch {}
  };

  const loadResult = async (id: string) => {
    setLoading(true);
    setError("");
    try {
      const data = await api.getResultDetail(id);
      setResult(data);
      setMode("detail");
      // Also load leaderboard for context
      try {
        const lb = await api.getResults(data.job_id);
        setLeaderboard(lb);
      } catch {}
    } catch (err: any) {
      setError(err.message || "Failed to load result");
    } finally {
      setLoading(false);
    }
  };

  const loadLeaderboard = async (jId: string) => {
    setLoading(true);
    setError("");
    try {
      const data = await api.getResults(jId);
      setLeaderboard(data);
      setMode("leaderboard");
    } catch (err: any) {
      setError(err.message || "Failed to load results");
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-yellow-600";
    if (score >= 40) return "text-orange-500";
    return "text-red-500";
  };

  const getScoreBg = (score: number) => {
    if (score >= 80) return "bg-green-500";
    if (score >= 60) return "bg-yellow-500";
    if (score >= 40) return "bg-orange-500";
    return "bg-red-500";
  };

  // Lookup page
  if (mode === "lookup") {
    return (
      <div className="max-w-3xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">Results</h1>
          <p className="text-muted-foreground mt-2">
            View individual results or job leaderboards
          </p>
        </div>

        <div className="space-y-6">
          {/* Lookup by result ID */}
          <Card>
            <CardHeader>
              <CardTitle>Look Up Your Result</CardTitle>
              <CardDescription>Enter your result ID to view your scores</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="resultId">Result ID</Label>
                <Textarea
                  id="resultId"
                  placeholder="Paste result ID..."
                  value={resultId}
                  onChange={(e) => setResultId(e.target.value)}
                  rows={1}
                  className="mt-1 font-mono text-sm"
                />
              </div>
              <Button onClick={() => loadResult(resultId)} disabled={loading || !resultId.trim()}>
                {loading ? "Loading..." : "View Result"}
              </Button>
            </CardContent>
          </Card>

          {/* Jobs list */}
          {jobs.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Job Assessments</CardTitle>
                <CardDescription>View leaderboard for a specific assessment</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {jobs.map((job) => (
                  <div
                    key={job.id}
                    className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 cursor-pointer transition-colors"
                    onClick={() => {
                      setJobId(job.id);
                      loadLeaderboard(job.id);
                    }}
                  >
                    <div>
                      <p className="font-medium text-sm">{job.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {job.experience_level} · {job.required_skills.join(", ")}
                      </p>
                    </div>
                    <Badge variant="outline">View</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      </div>
    );
  }

  // Detail view
  if (mode === "detail" && result) {
    return (
      <div className="max-w-4xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
            <button onClick={() => setMode("lookup")} className="hover:text-foreground transition-colors">
              Results
            </button>
            <span>/</span>
            <span>{result.candidate_name}</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Assessment Results</h1>
          <p className="text-muted-foreground mt-1">{result.job_title}</p>
        </div>

        <Tabs defaultValue="overview">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="skills">Skills</TabsTrigger>
            <TabsTrigger value="leaderboard">Leaderboard</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6 mt-6">
            {/* Total score */}
            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className={`text-6xl font-bold ${getScoreColor(result.total_score)}`}>
                    {result.total_score}
                  </div>
                  <p className="text-muted-foreground mt-2">Overall Score</p>
                  {result.total_candidates > 1 && (
                    <p className="text-sm text-muted-foreground mt-1">
                      Rank {result.rank} of {result.total_candidates} candidates
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Section breakdown */}
            <div className="grid sm:grid-cols-3 gap-4">
              <Card>
                <CardContent className="pt-6 text-center">
                  <div className={`text-3xl font-bold ${getScoreColor(result.mcq_score)}`}>
                    {result.mcq_score}%
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">MCQ Score</p>
                  <div className="mt-3">
                    <Progress value={result.mcq_score} className="h-2" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6 text-center">
                  <div className={`text-3xl font-bold ${getScoreColor(result.subjective_score)}`}>
                    {result.subjective_score}%
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">Subjective Score</p>
                  <div className="mt-3">
                    <Progress value={result.subjective_score} className="h-2" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6 text-center">
                  <div className={`text-3xl font-bold ${getScoreColor(result.coding_score)}`}>
                    {result.coding_score}%
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">Coding Score</p>
                  <div className="mt-3">
                    <Progress value={result.coding_score} className="h-2" />
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Scoring Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">MCQ (40% weight)</span>
                    <span className="font-medium">{result.mcq_score}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subjective (30% weight)</span>
                    <span className="font-medium">{result.subjective_score}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Coding (30% weight)</span>
                    <span className="font-medium">{result.coding_score}%</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between font-bold">
                    <span>Weighted Total</span>
                    <span>{result.total_score}%</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="skills" className="space-y-6 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Skill-wise Performance</CardTitle>
                <CardDescription>
                  Performance breakdown by individual skills assessed
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {Object.entries(result.skill_scores)
                  .sort(([, a], [, b]) => b - a)
                  .map(([skill, score]) => (
                    <div key={skill} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">{skill}</span>
                        <span className={getScoreColor(score)}>{score}%</span>
                      </div>
                      <div className="h-3 rounded-full bg-muted overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${getScoreBg(score)}`}
                          style={{ width: `${score}%` }}
                        />
                      </div>
                    </div>
                  ))}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="leaderboard" className="mt-6">
            <LeaderboardTable entries={leaderboard} highlightId={result.id} />
          </TabsContent>
        </Tabs>
      </div>
    );
  }

  // Leaderboard view
  return (
    <div className="max-w-4xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
      <div className="mb-8">
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
          <button onClick={() => setMode("lookup")} className="hover:text-foreground transition-colors">
            Results
          </button>
          <span>/</span>
          <span>Leaderboard</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Leaderboard</h1>
        <p className="text-muted-foreground mt-2">Top candidates ranked by overall score</p>
      </div>
      {error && <p className="text-sm text-destructive mb-4">{error}</p>}
      <LeaderboardTable entries={leaderboard} />
    </div>
  );
}

function LeaderboardTable({
  entries,
  highlightId,
}: {
  entries: LeaderboardEntry[];
  highlightId?: string;
}) {
  if (entries.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6 text-center text-muted-foreground">
          No submissions yet for this assessment.
        </CardContent>
      </Card>
    );
  }

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-yellow-600";
    if (score >= 40) return "text-orange-500";
    return "text-red-500";
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Candidate Rankings</CardTitle>
        <CardDescription>{entries.length} candidate(s) evaluated</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {entries.map((entry, idx) => (
            <div
              key={entry.id}
              className={`flex items-center gap-4 p-4 rounded-lg border transition-colors ${
                highlightId === entry.id ? "bg-primary/5 border-primary/20" : "hover:bg-muted/50"
              }`}
            >
              <div className="flex-shrink-0 text-center">
                <div
                  className={`h-10 w-10 rounded-full flex items-center justify-center font-bold text-sm ${
                    idx === 0
                      ? "bg-yellow-100 text-yellow-700"
                      : idx === 1
                      ? "bg-gray-100 text-gray-700"
                      : idx === 2
                      ? "bg-orange-100 text-orange-700"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  #{idx + 1}
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{entry.candidate_name}</p>
                <p className="text-xs text-muted-foreground truncate">{entry.candidate_email}</p>
              </div>
              <div className="flex items-center gap-6 text-sm">
                <div className="text-center hidden sm:block">
                  <p className="text-muted-foreground text-xs">MCQ</p>
                  <p className="font-medium">{entry.mcq_score}%</p>
                </div>
                <div className="text-center hidden sm:block">
                  <p className="text-muted-foreground text-xs">Subj</p>
                  <p className="font-medium">{entry.subjective_score}%</p>
                </div>
                <div className="text-center hidden sm:block">
                  <p className="text-muted-foreground text-xs">Code</p>
                  <p className="font-medium">{entry.coding_score}%</p>
                </div>
                <div className="text-center">
                  <p className="text-muted-foreground text-xs">Total</p>
                  <p className={`text-lg font-bold ${getScoreColor(entry.total_score)}`}>
                    {entry.total_score}%
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default function ResultsPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-[50vh]"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>}>
      <ResultsContent />
    </Suspense>
  );
}
