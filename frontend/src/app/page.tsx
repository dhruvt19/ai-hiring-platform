import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function Home() {
  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-6">
            AI-Powered Hiring Assessments
          </h1>
          <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
            Generate tailored technical assessments from job descriptions, evaluate candidates
            automatically, and make data-driven hiring decisions.
          </p>
          <div className="flex gap-4 justify-center">
            <Link href="/recruiter">
              <Button size="lg">Get Started</Button>
            </Link>
            <Link href="/assessment">
              <Button variant="outline" size="lg">Take Assessment</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-muted/50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold text-center mb-12">How It Works</h2>
          <div className="grid md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-2">
                  <span className="text-2xl">📝</span>
                </div>
                <CardTitle>1. Paste Job Description</CardTitle>
                <CardDescription>
                  Recruiters paste a job description and our AI extracts skills, experience level, and technologies.
                </CardDescription>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-2">
                  <span className="text-2xl">🧠</span>
                </div>
                <CardTitle>2. AI Generates Assessment</CardTitle>
                <CardDescription>
                  Automatically generates MCQs, subjective questions, and coding challenges tailored to the role.
                </CardDescription>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-2">
                  <span className="text-2xl">📊</span>
                </div>
                <CardTitle>3. Evaluate &amp; Rank</CardTitle>
                <CardDescription>
                  Candidates complete timed assessments. AI scores responses and generates detailed performance reports.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="grid grid-cols-3 gap-8 text-center">
            <div>
              <div className="text-3xl font-bold">8</div>
              <div className="text-sm text-muted-foreground mt-1">Questions per Assessment</div>
            </div>
            <div>
              <div className="text-3xl font-bold">3</div>
              <div className="text-sm text-muted-foreground mt-1">Question Types</div>
            </div>
            <div>
              <div className="text-3xl font-bold">30m</div>
              <div className="text-sm text-muted-foreground mt-1">Timed Assessment</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
