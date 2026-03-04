import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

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

function MarkdownBlock(props: { content: string; minHeight?: number }) {
  return (
    <pre
      style={{
        background: '#f7f4ed',
        border: '1px solid #d9d0c0',
        borderRadius: 12,
        fontFamily: '"IBM Plex Mono", "SFMono-Regular", monospace',
        fontSize: 14,
        lineHeight: 1.55,
        margin: 0,
        minHeight: props.minHeight ?? 0,
        overflowX: 'auto',
        padding: 16,
        whiteSpace: 'pre-wrap',
      }}
    >
      {props.content}
    </pre>
  );
}

function SeverityBadge(props: { severity: 'low' | 'medium' | 'high' }) {
  const tone =
    props.severity === 'high'
      ? { background: '#fdd8d2', color: '#7c1d12' }
      : props.severity === 'medium'
        ? { background: '#fde7b3', color: '#7a4b00' }
        : { background: '#d9efe4', color: '#1e5b3a' };

  return (
    <span
      style={{
        ...tone,
        borderRadius: 999,
        display: 'inline-block',
        fontSize: 12,
        fontWeight: 700,
        letterSpacing: '0.02em',
        padding: '4px 8px',
        textTransform: 'uppercase',
      }}
    >
      {props.severity}
    </span>
  );
}

function ReviewPanel(props: { review: ReviewRecord }) {
  const { review } = props;

  return (
    <section
      style={{
        background: '#fffaf1',
        border: '1px solid #dfd4be',
        borderRadius: 16,
        padding: 20,
      }}
    >
      <div
        style={{
          alignItems: 'center',
          display: 'flex',
          gap: 16,
          marginBottom: 16,
        }}
      >
        <div
          style={{
            background: '#102a43',
            borderRadius: 18,
            color: '#f0f4f8',
            fontSize: 32,
            fontWeight: 700,
            minWidth: 92,
            padding: '12px 14px',
            textAlign: 'center',
          }}
        >
          {review.scorePercent}%
        </div>
        <div>
          <h3 style={{ margin: '0 0 6px' }}>Review</h3>
          <p style={{ color: '#3e4c59', margin: 0 }}>{review.summary}</p>
        </div>
      </div>

      <div style={{ display: 'grid', gap: 16 }}>
        <section>
          <h4 style={{ margin: '0 0 8px' }}>Issues</h4>
          {review.issues.length === 0 ? (
            <p style={{ margin: 0 }}>No major issues reported.</p>
          ) : (
            <div style={{ display: 'grid', gap: 12 }}>
              {review.issues.map((issue) => (
                <article
                  key={`${issue.title}-${issue.detail}`}
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e4d9c4',
                    borderRadius: 12,
                    padding: 14,
                  }}
                >
                  <div
                    style={{
                      alignItems: 'center',
                      display: 'flex',
                      gap: 10,
                      marginBottom: 6,
                    }}
                  >
                    <strong>{issue.title}</strong>
                    <SeverityBadge severity={issue.severity} />
                  </div>
                  <p style={{ margin: '0 0 8px' }}>{issue.detail}</p>
                  <p style={{ color: '#52606d', margin: 0 }}>
                    Fix: {issue.howToFix}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        <section>
          <h4 style={{ margin: '0 0 8px' }}>Ambiguities</h4>
          {review.ambiguities.length === 0 ? (
            <p style={{ margin: 0 }}>No ambiguities reported.</p>
          ) : (
            <div style={{ display: 'grid', gap: 12 }}>
              {review.ambiguities.map((item) => (
                <article
                  key={`${item.unclearPart}-${item.whyUnclear}`}
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e4d9c4',
                    borderRadius: 12,
                    padding: 14,
                  }}
                >
                  <strong>{item.unclearPart}</strong>
                  <p style={{ margin: '6px 0' }}>{item.whyUnclear}</p>
                  <ul style={{ margin: 0, paddingLeft: 18 }}>
                    {item.questionsToAsk.map((question) => (
                      <li key={question}>{question}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          )}
        </section>

        <section>
          <h4 style={{ margin: '0 0 8px' }}>Suggestions</h4>
          {review.suggestions.length === 0 ? (
            <p style={{ margin: 0 }}>No suggestions reported.</p>
          ) : (
            <div style={{ display: 'grid', gap: 12 }}>
              {review.suggestions.map((item) => (
                <article
                  key={`${item.suggestion}-${item.rationale}`}
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e4d9c4',
                    borderRadius: 12,
                    padding: 14,
                  }}
                >
                  <strong>{item.suggestion}</strong>
                  <p style={{ color: '#52606d', margin: '6px 0 0' }}>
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

        if (cancelled) {
          return;
        }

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

        if (cancelled) {
          return;
        }

        setTaskRecord(nextTask);

        try {
          const latest = await getLatestSubmission(nextTask.id);

          if (cancelled) {
            return;
          }

          applyLatestSubmission(latest);
        } catch (error) {
          if (cancelled) {
            return;
          }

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
        if (cancelled) {
          return;
        }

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

    return () => {
      cancelled = true;
    };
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
    return <p>Loading learning workspace…</p>;
  }

  if (loadState === 'error') {
    return <p style={{ color: '#a61b1b' }}>{loadError}</p>;
  }

  return (
    <section
      style={{
        display: 'grid',
        gap: 20,
      }}
    >
      <header
        style={{
          background:
            'linear-gradient(135deg, rgba(16,42,67,1) 0%, rgba(72,128,173,1) 100%)',
          borderRadius: 20,
          color: '#f0f4f8',
          padding: 24,
        }}
      >
        <p style={{ margin: '0 0 8px', opacity: 0.8 }}>
          Course {courseId} • Module {moduleRecord?.order}
        </p>
        <h2 style={{ fontSize: 32, margin: '0 0 8px' }}>{moduleRecord?.title}</h2>
        <p style={{ margin: 0, maxWidth: 720, opacity: 0.9 }}>
          Draft the final task spec, generate a plan, and request a structured
          review without leaving the module.
        </p>
      </header>

      {moduleRecord ? (
        <section>
          <h3 style={{ margin: '0 0 10px' }}>Module content</h3>
          <MarkdownBlock content={moduleRecord.contentMarkdown} />
        </section>
      ) : null}

      {!taskRecord ? (
        <section
          style={{
            background: '#fff5f5',
            border: '1px solid #f5c6c6',
            borderRadius: 16,
            padding: 18,
          }}
        >
          <h3 style={{ margin: '0 0 8px' }}>Final task unavailable</h3>
          <p style={{ margin: 0 }}>
            This module does not have a configured final task yet.
          </p>
        </section>
      ) : (
        <section
          style={{
            background: '#ffffff',
            border: '1px solid #d9d0c0',
            borderRadius: 20,
            display: 'grid',
            gap: 18,
            padding: 22,
          }}
        >
          <header>
            <p
              style={{
                color: '#7b5e2e',
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: '0.08em',
                margin: '0 0 8px',
                textTransform: 'uppercase',
              }}
            >
              Final task
            </p>
            <h3 style={{ margin: '0 0 8px' }}>{taskRecord.title}</h3>
            <p style={{ color: '#52606d', margin: 0 }}>
              Write your spec in Markdown, then generate a plan and request a
              review.
            </p>
          </header>

          <section>
            <h4 style={{ margin: '0 0 10px' }}>Task prompt</h4>
            <MarkdownBlock content={taskRecord.promptMarkdown} />
          </section>

          <label style={{ display: 'grid', gap: 10 }}>
            <span style={{ fontWeight: 700 }}>Spec (.md)</span>
            <textarea
              value={specMarkdown}
              onChange={(event) => setSpecMarkdown(event.target.value)}
              placeholder="Write your Markdown spec here"
              rows={14}
              style={{
                border: '1px solid #c7bca7',
                borderRadius: 12,
                fontFamily: '"IBM Plex Mono", "SFMono-Regular", monospace',
                fontSize: 14,
                lineHeight: 1.55,
                minHeight: 280,
                padding: 14,
                resize: 'vertical',
              }}
            />
          </label>

          {needsRegeneration ? (
            <p
              style={{
                background: '#fff4d6',
                border: '1px solid #f4d37a',
                borderRadius: 12,
                color: '#7a4b00',
                margin: 0,
                padding: 12,
              }}
            >
              Spec changed, regenerate plan/review.
            </p>
          ) : null}

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <button
              disabled={planLoading || reviewLoading}
              onClick={() => void handleGeneratePlan()}
              style={{
                background: '#102a43',
                border: 'none',
                borderRadius: 999,
                color: '#f0f4f8',
                cursor: 'pointer',
                fontWeight: 700,
                padding: '12px 18px',
              }}
              type="button"
            >
              {planLoading ? 'Generating plan…' : 'Generate plan'}
            </button>
            <button
              disabled={planLoading || reviewLoading}
              onClick={() => void handleReviewSpec()}
              style={{
                background: '#d9e2ec',
                border: 'none',
                borderRadius: 999,
                color: '#102a43',
                cursor: 'pointer',
                fontWeight: 700,
                padding: '12px 18px',
              }}
              type="button"
            >
              {reviewLoading ? 'Reviewing spec…' : 'Review spec'}
            </button>
          </div>

          {planError ? (
            <p
              style={{
                background: '#fff5f5',
                border: '1px solid #f5c6c6',
                borderRadius: 12,
                color: '#a61b1b',
                margin: 0,
                padding: 12,
              }}
            >
              {planError}
            </p>
          ) : null}

          {planMarkdown ? (
            <section>
              <h4 style={{ margin: '0 0 10px' }}>Generated plan</h4>
              <MarkdownBlock content={planMarkdown} minHeight={180} />
            </section>
          ) : null}

          {reviewError ? (
            <p
              style={{
                background: '#fff5f5',
                border: '1px solid #f5c6c6',
                borderRadius: 12,
                color: '#a61b1b',
                margin: 0,
                padding: 12,
              }}
            >
              {reviewError}
            </p>
          ) : null}

          {review ? <ReviewPanel review={review} /> : null}
        </section>
      )}
    </section>
  );
}
