"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { api, type CreateJobResponse } from "@/lib/api";

export default function RecruiterPage() {
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CreateJobResponse | null>(null);
  const [error, setError] = useState("");

  const handleGenerate = async () => {
    if (!description.trim()) {
      setError("Please paste a job description");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const data = await api.createJob(description);
      setResult(data);
    } catch (err: any) {
      setError(err.message || "Failed to generate assessment");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Recruiter Dashboard</h1>
        <p className="text-muted-foreground mt-2">
          Paste a job description to generate a tailored AI assessment
        </p>
      </div>

      {!result ? (
        <Card>
          <CardHeader>
            <CardTitle>Job Description</CardTitle>
            <CardDescription>
              Paste the full job description below. Our AI will extract skills, experience
              requirements, and generate relevant assessment questions.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              placeholder={`e.g. Senior Full Stack Developer\n\nWe are looking for a senior full stack developer with 5+ years of experience in React, Node.js, and TypeScript. The ideal candidate should have experience with REST APIs, SQL databases, and cloud services (AWS). Strong problem-solving skills and experience with system design are required.`}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={10}
              className="resize-none font-mono text-sm"
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button onClick={handleGenerate} disabled={loading} size="lg">
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Generating Assessment...
                </span>
              ) : (
                "Generate Assessment"
              )}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Job summary */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-xl">{result.job.title}</CardTitle>
                  <CardDescription className="mt-1">
                    {result.job.experience_level} Level
                  </CardDescription>
                </div>
                <Badge variant="secondary" className="text-sm">
                  {result.questions.length} Questions
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-sm font-medium mb-2">Required Skills</h3>
                  <div className="flex flex-wrap gap-2">
                    {result.job.required_skills.map((skill) => (
                      <Badge key={skill} variant="outline">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-medium mb-2">Tools &amp; Technologies</h3>
                  <div className="flex flex-wrap gap-2">
                    {result.job.tools_technologies.map((tool) => (
                      <Badge key={tool} variant="outline">
                        {tool}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Questions preview */}
          <Card>
            <CardHeader>
              <CardTitle>Generated Questions</CardTitle>
              <CardDescription>
                Preview of the assessment questions generated for this role
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {result.questions.map((q, idx) => (
                <div key={q.id}>
                  {idx > 0 && <Separator className="mb-4" />}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          q.type === "mcq"
                            ? "default"
                            : q.type === "subjective"
                            ? "secondary"
                            : "outline"
                        }
                      >
                        {q.type.toUpperCase()}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        {q.difficulty}
                      </Badge>
                      <span className="text-xs text-muted-foreground">{q.skill}</span>
                    </div>
                    <p className="text-sm font-medium">{q.question}</p>
                    {q.options && (
                      <div className="pl-4 space-y-1">
                        {q.options.map((opt, i) => (
                          <p key={i} className="text-sm text-muted-foreground">
                            {String.fromCharCode(65 + i)}. {opt}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex gap-4">
            <Link href={`/assessment?jobId=${result.job.id}`}>
              <Button size="lg">Share Assessment Link</Button>
            </Link>
            <Link href={`/results?jobId=${result.job.id}`}>
              <Button variant="outline" size="lg">View Results</Button>
            </Link>
            <Button
              variant="ghost"
              size="lg"
              onClick={() => {
                setResult(null);
                setDescription("");
              }}
            >
              Create Another
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
