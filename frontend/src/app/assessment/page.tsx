"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { api, type JobWithQuestions, type Question } from "@/lib/api";

function AssessmentContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const jobIdParam = searchParams.get("jobId");

  const [step, setStep] = useState<"select" | "info" | "assessment" | "submitted">("select");
  const [jobId, setJobId] = useState(jobIdParam || "");
  const [job, setJob] = useState<JobWithQuestions | null>(null);
  const [candidateName, setCandidateName] = useState("");
  const [candidateEmail, setCandidateEmail] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState(30 * 60); // 30 minutes in seconds
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [resultId, setResultId] = useState("");
  const [startTime] = useState(Date.now());

  // Load job if jobId is provided
  useEffect(() => {
    if (jobIdParam) {
      loadJob(jobIdParam);
    }
  }, [jobIdParam]);

  // Timer
  useEffect(() => {
    if (step !== "assessment") return;
    if (timeLeft <= 0) {
      handleSubmit();
      return;
    }
    const interval = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [step, timeLeft]);

  const loadJob = async (id: string) => {
    setLoading(true);
    setError("");
    try {
      const data = await api.getJob(id);
      setJob(data);
      setJobId(id);
      setStep("info");
    } catch (err: any) {
      setError(err.message || "Failed to load assessment");
    } finally {
      setLoading(false);
    }
  };

  const handleStartAssessment = () => {
    if (!candidateName.trim() || !candidateEmail.trim()) {
      setError("Please enter your name and email");
      return;
    }
    setError("");
    setStep("assessment");
  };

  const handleSubmit = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const timeTaken = Math.round((Date.now() - startTime) / 1000);
      const result = await api.submitAssessment({
        candidate_name: candidateName,
        candidate_email: candidateEmail,
        job_id: jobId,
        answers,
        time_taken_seconds: timeTaken,
      });
      setResultId(result.result_id);
      setStep("submitted");
    } catch (err: any) {
      setError(err.message || "Failed to submit assessment");
      setSubmitting(false);
    }
  }, [submitting, startTime, candidateName, candidateEmail, jobId, answers]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const mcqs = job?.questions.filter((q) => q.type === "mcq") || [];
  const subjective = job?.questions.filter((q) => q.type === "subjective") || [];
  const coding = job?.questions.filter((q) => q.type === "coding") || [];
  const totalQuestions = job?.questions.length || 0;
  const answeredCount = Object.keys(answers).length;

  // Step: Select job
  if (step === "select") {
    return (
      <div className="max-w-2xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">Take Assessment</h1>
          <p className="text-muted-foreground mt-2">Enter the assessment ID to begin</p>
        </div>
        <Card>
          <CardContent className="pt-6 space-y-4">
            <div>
              <Label htmlFor="jobId">Assessment ID (Job ID)</Label>
              <Textarea
                id="jobId"
                placeholder="Paste the assessment ID here..."
                value={jobId}
                onChange={(e) => setJobId(e.target.value)}
                rows={1}
                className="mt-1 font-mono text-sm"
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button onClick={() => loadJob(jobId)} disabled={loading || !jobId.trim()} size="lg">
              {loading ? "Loading..." : "Load Assessment"}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Step: Candidate info
  if (step === "info" && job) {
    return (
      <div className="max-w-2xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">Assessment</h1>
          <p className="text-muted-foreground mt-2">{job.title}</p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Before You Begin</CardTitle>
            <CardDescription>
              This assessment has {totalQuestions} questions and a 30-minute time limit.
              Please enter your details to start.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Full Name</Label>
                <Textarea
                  id="name"
                  placeholder="John Doe"
                  value={candidateName}
                  onChange={(e) => setCandidateName(e.target.value)}
                  rows={1}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Textarea
                  id="email"
                  placeholder="john@example.com"
                  value={candidateEmail}
                  onChange={(e) => setCandidateEmail(e.target.value)}
                  rows={1}
                  className="mt-1"
                />
              </div>
            </div>
            <div className="bg-muted rounded-lg p-4">
              <h3 className="font-medium text-sm mb-2">Assessment Overview</h3>
              <div className="grid grid-cols-3 gap-4 text-sm text-muted-foreground">
                <div>{mcqs.length} MCQs</div>
                <div>{subjective.length} Subjective</div>
                <div>{coding.length} Coding</div>
              </div>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button onClick={handleStartAssessment} size="lg">Start Assessment</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Step: Submitted
  if (step === "submitted") {
    return (
      <div className="max-w-2xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
        <Card className="text-center">
          <CardHeader>
            <div className="mx-auto h-16 w-16 rounded-full bg-green-100 flex items-center justify-center mb-4">
              <span className="text-3xl">✓</span>
            </div>
            <CardTitle className="text-2xl">Assessment Submitted!</CardTitle>
            <CardDescription>
              Thank you, {candidateName}. Your responses have been recorded and evaluated.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => router.push(`/results?resultId=${resultId}`)} size="lg">
              View Your Results
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Step: Assessment
  return (
    <div className="max-w-4xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
      {/* Timer bar */}
      <div className="sticky top-16 z-40 bg-background border-b pb-4 mb-6">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-4">
            <h2 className="font-semibold">{job?.title}</h2>
            <Badge variant="outline">{answeredCount}/{totalQuestions} answered</Badge>
          </div>
          <div className={`text-lg font-mono font-bold ${timeLeft < 300 ? "text-destructive" : ""}`}>
            {formatTime(timeLeft)}
          </div>
        </div>
        <Progress value={(answeredCount / totalQuestions) * 100} className="h-2" />
      </div>

      <div className="space-y-8">
        {/* MCQ Section */}
        {mcqs.length > 0 && (
          <section>
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Badge>MCQ</Badge> Multiple Choice Questions
            </h2>
            <div className="space-y-4">
              {mcqs.map((q, idx) => (
                <Card key={q.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-3">
                      <span className="flex-shrink-0 h-7 w-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium">
                        {idx + 1}
                      </span>
                      <div className="flex-1 space-y-3">
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{q.question}</p>
                        </div>
                        <RadioGroup
                          value={answers[q.id] || ""}
                          onValueChange={(value) =>
                            setAnswers((prev) => ({ ...prev, [q.id]: value }))
                          }
                        >
                          {q.options?.map((opt, i) => (
                            <div key={i} className="flex items-center space-x-2">
                              <RadioGroupItem value={opt} id={`${q.id}-${i}`} />
                              <Label htmlFor={`${q.id}-${i}`} className="text-sm cursor-pointer">
                                {opt}
                              </Label>
                            </div>
                          ))}
                        </RadioGroup>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Subjective Section */}
        {subjective.length > 0 && (
          <section>
            <Separator className="mb-6" />
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Badge variant="secondary">Subjective</Badge> Written Answers
            </h2>
            <div className="space-y-4">
              {subjective.map((q, idx) => (
                <Card key={q.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-3">
                      <span className="flex-shrink-0 h-7 w-7 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center text-sm font-medium">
                        {mcqs.length + idx + 1}
                      </span>
                      <div className="flex-1 space-y-3">
                        <p className="font-medium">{q.question}</p>
                        <Textarea
                          placeholder="Type your answer here..."
                          value={answers[q.id] || ""}
                          onChange={(e) =>
                            setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                          }
                          rows={6}
                          className="resize-none"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Coding Section */}
        {coding.length > 0 && (
          <section>
            <Separator className="mb-6" />
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Badge variant="outline">Coding</Badge> Code Challenge
            </h2>
            <div className="space-y-4">
              {coding.map((q, idx) => (
                <Card key={q.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-3">
                      <span className="flex-shrink-0 h-7 w-7 rounded-full bg-muted text-muted-foreground flex items-center justify-center text-sm font-medium">
                        {mcqs.length + subjective.length + idx + 1}
                      </span>
                      <div className="flex-1 space-y-3">
                        <p className="font-medium whitespace-pre-wrap">{q.question}</p>
                        <Textarea
                          placeholder="// Write your code here..."
                          value={answers[q.id] || ""}
                          onChange={(e) =>
                            setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                          }
                          rows={12}
                          className="resize-none font-mono text-sm"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Submit */}
        <div className="flex justify-end gap-4 pt-4 pb-8">
          {error && <p className="text-sm text-destructive self-center">{error}</p>}
          <Button onClick={handleSubmit} disabled={submitting} size="lg">
            {submitting ? (
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Submitting...
              </span>
            ) : (
              "Submit Assessment"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function AssessmentPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-[50vh]"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>}>
      <AssessmentContent />
    </Suspense>
  );
}
