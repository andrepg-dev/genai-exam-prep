import { notFound } from "next/navigation";
import Link from "next/link";
import { Lock } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScenarioWorkspace } from "@/components/ScenarioWorkspace";
import { NotesWidget } from "@/components/NotesWidget";

export default async function ScenarioDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const scenario = await prisma.scenario.findUnique({
    where: { slug },
    include: {
      domain: true,
      tags: true,
      patterns: true,
      options: {
        orderBy: { order: "asc" },
      },
      notes: { orderBy: { createdAt: "desc" } },
      attempts: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });

  if (!scenario) notFound();

  const lastAttempt = scenario.attempts[0] ?? null;

  // Exam-mode result/options need isCorrect+rubric to reveal the breakdown -
  // only send that once an attempt exists, so an unattempted scenario never
  // leaks the answer through page source / devtools.
  const workspaceOptions = lastAttempt
    ? scenario.options.map((o) => ({ id: o.id, label: o.label, text: o.text, isCorrect: o.isCorrect, rubric: o.rubric }))
    : scenario.options.map((o) => ({ id: o.id, label: o.label, text: o.text }));

  const initialExamResult =
    lastAttempt && lastAttempt.mode === "EXAM"
      ? {
          correct: lastAttempt.correct ?? false,
          score: lastAttempt.score,
          options: scenario.options.map((o) => ({ id: o.id, label: o.label, text: o.text, isCorrect: o.isCorrect, rubric: o.rubric })),
          referenceSolution: scenario.referenceSolution,
        }
      : null;

  const initialOpenResult =
    lastAttempt && lastAttempt.mode === "OPEN" && lastAttempt.feedback
      ? { ...JSON.parse(lastAttempt.feedback), referenceSolution: scenario.referenceSolution }
      : null;

  const readingProgress = await prisma.readingProgress.upsert({
    where: { id: "singleton" },
    update: {},
    create: { id: "singleton", pagesRead: 0, totalPages: 682 },
  });
  const locked = scenario.pageRequired > readingProgress.pagesRead;

  const nextScenario = await prisma.scenario.findFirst({
    where: {
      id: { not: scenario.id },
      pageRequired: { gt: scenario.pageRequired, lte: readingProgress.pagesRead },
    },
    orderBy: { pageRequired: "asc" },
    select: { slug: true },
  });

  if (locked) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted">
              <Lock className="size-5 text-muted-foreground" />
            </div>
            <div>
              <p className="font-medium">{scenario.title}</p>
              <p className="text-sm text-muted-foreground mt-1">
                This scenario unlocks once you&apos;ve read up to page {scenario.pageRequired} of the
                source material. You&apos;re currently at page {readingProgress.pagesRead}.
              </p>
            </div>
            <Button nativeButton={false} render={<Link href="/scenarios" />}>
              Back to the library
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">{scenario.title}</h1>

      <Card>
        <CardContent className="space-y-4 text-sm leading-relaxed">
          <div className="prose prose-sm dark:prose-invert max-w-none">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{scenario.situation}</ReactMarkdown>
          </div>
          {scenario.constraints.trim() && (
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{scenario.constraints}</ReactMarkdown>
            </div>
          )}
          <div className="prose prose-sm dark:prose-invert max-w-none font-medium">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{scenario.question}</ReactMarkdown>
          </div>
        </CardContent>
      </Card>

      <ScenarioWorkspace
        slug={scenario.slug}
        options={workspaceOptions}
        type={scenario.type}
        difficulty={scenario.difficulty}
        domainName={scenario.domain.name}
        tags={scenario.tags.map((t) => t.name)}
        alreadyAttempted={!!lastAttempt}
        initialMode={lastAttempt?.mode === "OPEN" ? "open" : "exam"}
        initialExamResult={initialExamResult}
        initialOpenResult={initialOpenResult}
        initialSelectedOption={lastAttempt?.mode === "EXAM" ? lastAttempt.selectedOption ?? undefined : undefined}
        initialAnswer={lastAttempt?.mode === "OPEN" ? lastAttempt.openAnswer ?? undefined : undefined}
        nextSlug={nextScenario?.slug ?? null}
      />

      <div className="grid sm:grid-cols-2 gap-6 pt-4">
        <div className="space-y-6">
          {scenario.patterns.length > 0 && (
            <SidebarList
              title="Related patterns"
              items={scenario.patterns.map((p) => ({ href: `/patterns/${p.slug}`, label: p.name }))}
            />
          )}
        </div>
        <NotesWidget scenarioId={scenario.id} initialNotes={scenario.notes} />
      </div>
    </div>
  );
}

function SidebarList({ title, items }: { title: string; items: { href: string; label: string }[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-1.5 text-sm">
          {items.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="text-primary hover:underline">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
