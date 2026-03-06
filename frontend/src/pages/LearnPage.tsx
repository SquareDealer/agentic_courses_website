import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';

import Badge from '../components/Badge';
import Button from '../components/Button';
import ErrorBlock from '../components/ErrorBlock';
import LoadingSpinner from '../components/LoadingSpinner';
import Markdown from '../components/Markdown';
import MediaList from '../components/MediaList';
import {
  ApiError,
  generatePlan,
  getLatestSubmission,
  getModule,
  getTask,
  reviewSpec,
  submitTask,
} from '../lib/api';
import type {
  LatestSubmissionResponse,
  ModuleRecord,
  ReviewRecord,
  TaskRecord,
} from '../types';

type LoadState = 'idle' | 'loading' | 'ready' | 'error';

function SeverityBadge(props: { severity: 'low' | 'medium' | 'high' }) {
  const variant =
    props.severity === 'high'
      ? 'error'
      : props.severity === 'medium'
        ? 'warning'
        : 'success';

  return (
    <Badge variant={variant} className="uppercase tracking-wide">
      {props.severity}
    </Badge>
  );
}

function ReviewPanel(props: { review: ReviewRecord }) {
  const { review } = props;

  return (
    <section className="rounded-xl border border-border-light bg-surface p-5">
      <div className="flex items-start gap-4 mb-5">
        <div className="flex items-center justify-center rounded-xl border border-border-light bg-surface-alt min-w-[72px] py-3 px-3 text-center">
          <span className="text-2xl font-bold text-text-primary">{review.scorePercent}%</span>
        </div>
        <div>
          <h3 className="text-sm font-semibold mb-1 text-text-primary">Review</h3>
          <p className="text-text-secondary text-sm m-0 leading-relaxed">{review.summary}</p>
        </div>
      </div>

      <div className="grid gap-4">
        {/* Issues */}
        <section>
          <h4 className="text-xs font-semibold text-text-tertiary uppercase tracking-wide mb-3">Issues</h4>
          {review.issues.length === 0 ? (
            <p className="text-text-tertiary text-sm">No major issues reported.</p>
          ) : (
            <div className="grid gap-2">
              {review.issues.map((issue) => (
                <article
                  key={`${issue.title}-${issue.detail}`}
                  className="bg-surface-alt border border-border-light rounded-xl p-4"
                >
                  <div className="flex items-center gap-2.5 mb-2">
                    <strong className="text-sm text-text-primary">{issue.title}</strong>
                    <SeverityBadge severity={issue.severity} />
                  </div>
                  <p className="text-sm text-text-secondary mb-2">{issue.detail}</p>
                  <p className="text-xs text-text-tertiary m-0">
                    Fix: {issue.howToFix}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Ambiguities */}
        <section>
          <h4 className="text-xs font-semibold text-text-tertiary uppercase tracking-wide mb-3">Ambiguities</h4>
          {review.ambiguities.length === 0 ? (
            <p className="text-text-tertiary text-sm">No ambiguities reported.</p>
          ) : (
            <div className="grid gap-2">
              {review.ambiguities.map((item) => (
                <article
                  key={`${item.unclearPart}-${item.whyUnclear}`}
                  className="bg-surface-alt border border-border-light rounded-xl p-4"
                >
                  <strong className="text-sm text-text-primary">{item.unclearPart}</strong>
                  <p className="text-sm text-text-secondary my-2">{item.whyUnclear}</p>
                  <ul className="text-xs text-text-tertiary m-0 pl-4 space-y-1">
                    {item.questionsToAsk.map((question) => (
                      <li key={question}>{question}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Suggestions */}
        <section>
          <h4 className="text-xs font-semibold text-text-tertiary uppercase tracking-wide mb-3">Suggestions</h4>
          {review.suggestions.length === 0 ? (
            <p className="text-text-tertiary text-sm">No suggestions reported.</p>
          ) : (
            <div className="grid gap-2">
              {review.suggestions.map((item) => (
                <article
                  key={`${item.suggestion}-${item.rationale}`}
                  className="bg-surface-alt border border-border-light rounded-xl p-4"
                >
                  <strong className="text-sm text-text-primary">{item.suggestion}</strong>
                  <p className="text-sm text-text-secondary mt-1.5 mb-0">
                    {item.rationale}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </section>
  );
}

export default function LearnPage() {
  const { courseId, moduleId } = useParams();
  const [moduleRecord, setModuleRecord] = useState<ModuleRecord | null>(null);
  const [taskRecord, setTaskRecord] = useState<TaskRecord | null>(null);
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [specMarkdown, setSpecMarkdown] = useState('');
  const [savedSpecMarkdown, setSavedSpecMarkdown] = useState('');
  const [currentSubmissionId, setCurrentSubmissionId] = useState<string | null>(
    null,
  );
  const [planMarkdown, setPlanMarkdown] = useState<string | null>(null);
  const [review, setReview] = useState<ReviewRecord | null>(null);
  const [planLoading, setPlanLoading] = useState(false);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const moduleContentWithInlineImages = useMemo(() => {
    if (!moduleRecord) {
      return '';
    }

    const moduleImages = moduleRecord.media.filter((item) => item.kind === 'IMAGE');
    if (!moduleImages.length) {
      return moduleRecord.contentMarkdown;
    }

    let resolved = moduleRecord.contentMarkdown;
    for (const image of moduleImages) {
      const escapedTitle = image.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pattern = new RegExp(`\\[\\[\\s*${escapedTitle}\\s*\\]\\]`, 'gi');
      resolved = resolved.replace(pattern, `![${image.title}](${image.url})`);
    }

    return resolved;
  }, [moduleRecord]);

  useEffect(() => {
    if (!courseId || !moduleId) {
      setLoadState('error');
      setLoadError('Route parameters are missing.');
      return;
    }

    const resolvedModuleId = moduleId;
    let cancelled = false;

    async function load() {
      setLoadState('loading');
      setLoadError(null);

      try {
        const nextModule = await getModule(resolvedModuleId);
        if (cancelled) return;
        setModuleRecord(nextModule);

        if (!nextModule.finalTaskId) {
          setTaskRecord(null);
          setCurrentSubmissionId(null);
          setSavedSpecMarkdown('');
          setSpecMarkdown('');
          setPlanMarkdown(null);
          setReview(null);
          setLoadState('ready');
          return;
        }

        const nextTask = await getTask(nextModule.finalTaskId);
        if (cancelled) return;
        setTaskRecord(nextTask);

        try {
          const latest = await getLatestSubmission(nextTask.id);
          if (cancelled) return;
          applyLatestSubmission(latest);
        } catch (error) {
          if (cancelled) return;
          if (error instanceof ApiError && error.status === 404) {
            setCurrentSubmissionId(null);
            setSavedSpecMarkdown('');
            setSpecMarkdown('');
            setPlanMarkdown(null);
            setReview(null);
          } else {
            throw error;
          }
        }

        setLoadState('ready');
      } catch (error) {
        if (cancelled) return;
        setLoadState('error');
        setLoadError(error instanceof Error ? error.message : 'Load failed');
      }
    }

    function applyLatestSubmission(latest: LatestSubmissionResponse) {
      setCurrentSubmissionId(latest.submission.id);
      setSavedSpecMarkdown(latest.submission.specMarkdown);
      setSpecMarkdown(latest.submission.specMarkdown);
      setPlanMarkdown(latest.plan?.planMarkdown ?? null);
      setReview(latest.review ?? null);
    }

    void load();
    return () => { cancelled = true; };
  }, [courseId, moduleId]);

  const needsRegeneration =
    specMarkdown !== savedSpecMarkdown &&
    (planMarkdown !== null || review !== null);

  async function ensureSubmissionForCurrentSpec() {
    if (!taskRecord) {
      throw new Error('Final task is not available for this module.');
    }
    if (!specMarkdown.trim()) {
      throw new Error('Spec (.md) is required.');
    }
    if (currentSubmissionId && specMarkdown === savedSpecMarkdown) {
      return currentSubmissionId;
    }

    const response = await submitTask(taskRecord.id, specMarkdown);
    setCurrentSubmissionId(response.submissionId);
    setSavedSpecMarkdown(specMarkdown);
    setPlanMarkdown(null);
    setReview(null);
    return response.submissionId;
  }

  async function handleGeneratePlan() {
    setPlanLoading(true);
    setPlanError(null);
    try {
      const submissionId = await ensureSubmissionForCurrentSpec();
      const response = await generatePlan(submissionId);
      setPlanMarkdown(response.planMarkdown);
    } catch (error) {
      setPlanError(error instanceof Error ? error.message : 'Plan generation failed');
    } finally {
      setPlanLoading(false);
    }
  }

  async function handleReviewSpec() {
    setReviewLoading(true);
    setReviewError(null);
    try {
      const submissionId = await ensureSubmissionForCurrentSpec();
      const response = await reviewSpec(submissionId);
      setReview(response.review);
    } catch (error) {
      setReviewError(error instanceof Error ? error.message : 'Review failed');
    } finally {
      setReviewLoading(false);
    }
  }

  if (loadState === 'loading') {
    return (
      <div className="flex justify-center py-20">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (loadState === 'error') {
    return <ErrorBlock message={loadError ?? 'Load failed'} />;
  }

  return (
    <section className="grid gap-5">
      {/* Hero header */}
      <header className="rounded-xl border border-border-light bg-surface p-6">
        <p className="mb-1.5 text-xs text-text-tertiary tracking-wide uppercase">
          Module {moduleRecord?.order}
        </p>
        <h2 className="text-xl font-semibold text-text-primary mb-2">{moduleRecord?.title}</h2>
        <p className="m-0 max-w-2xl text-sm text-text-secondary">
          Draft the final task spec, generate a plan, and request a structured
          review without leaving the module.
        </p>
      </header>

      {/* Module content */}
      {moduleRecord && (
        <section>
          <h3 className="text-xs font-semibold text-text-tertiary uppercase tracking-wide mb-3">Module content</h3>
          <div className="border border-border-light rounded-xl p-5 bg-surface">
            <Markdown content={moduleContentWithInlineImages} />
          </div>
        </section>
      )}

      {/* No final task */}
      {!taskRecord ? (
        <section className="border border-error/30 bg-error/10 rounded-xl p-4">
          <h3 className="text-sm font-semibold mb-1 text-text-primary">Final task unavailable</h3>
          <p className="text-sm text-text-secondary m-0">
            This module does not have a configured final task yet.
          </p>
        </section>
      ) : (
        /* Task panel */
        <section className="bg-surface border border-border-light rounded-xl grid gap-5 p-5">
          <header>
            <p className="text-xs font-semibold tracking-widest text-primary uppercase mb-2">
              Final task
            </p>
            <h3 className="text-sm font-semibold mb-1.5 text-text-primary">{taskRecord.title}</h3>
            <p className="text-sm text-text-secondary m-0">
              Write your spec in Markdown, then generate a plan and request a review.
            </p>
          </header>

          {/* Task prompt */}
          <section>
            <h4 className="text-xs font-semibold text-text-tertiary uppercase tracking-wide mb-3">Task prompt</h4>
            <div className="border border-border-light rounded-xl p-4 bg-surface-alt">
              <Markdown content={taskRecord.promptMarkdown} />
            </div>
          </section>

          <MediaList title="Task media" items={taskRecord.media} />

          {/* Spec textarea */}
          <label className="grid gap-2">
            <span className="text-xs font-semibold text-text-tertiary uppercase tracking-wide">Spec (.md)</span>
            <textarea
              value={specMarkdown}
              onChange={(e) => setSpecMarkdown(e.target.value)}
              placeholder="Write your Markdown spec here"
              rows={14}
              className="border border-border-light rounded-xl font-mono text-sm leading-relaxed min-h-[280px] p-4 resize-y bg-surface-alt text-text-primary placeholder:text-text-tertiary focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-colors"
            />
          </label>

          {/* Stale warning */}
          {needsRegeneration && (
            <p className="border border-warning/30 bg-warning/10 rounded-lg text-warning text-xs m-0 p-3">
              Spec changed — regenerate plan/review to reflect changes.
            </p>
          )}

          {/* Action buttons */}
          <div className="flex flex-wrap gap-3">
            <Button
              disabled={planLoading || reviewLoading}
              onClick={() => void handleGeneratePlan()}
              loading={planLoading}
            >
              {planLoading ? 'Generating plan…' : 'Generate plan'}
            </Button>
            <Button
              variant="secondary"
              disabled={planLoading || reviewLoading}
              onClick={() => void handleReviewSpec()}
              loading={reviewLoading}
            >
              {reviewLoading ? 'Reviewing spec…' : 'Review spec'}
            </Button>
          </div>

          {/* Plan error */}
          {planError && (
            <ErrorBlock message={planError} onRetry={() => void handleGeneratePlan()} />
          )}

          {/* Generated plan */}
          {planMarkdown && (
            <section>
              <h4 className="text-xs font-semibold text-text-tertiary uppercase tracking-wide mb-3">Generated plan</h4>
              <div className="border border-border-light rounded-xl p-5 bg-surface-alt min-h-[180px]">
                <Markdown content={planMarkdown} />
              </div>
            </section>
          )}

          {/* Review error */}
          {reviewError && (
            <ErrorBlock message={reviewError} onRetry={() => void handleReviewSpec()} />
          )}

          {/* Review panel */}
          {review && <ReviewPanel review={review} />}
        </section>
      )}
    </section>
  );
}
