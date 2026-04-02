import { type MouseEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';

import Badge from '../components/Badge';
import Button from '../components/Button';
import ErrorBlock from '../components/ErrorBlock';
import LoadingSpinner from '../components/LoadingSpinner';
import Markdown from '../components/Markdown';
import MediaList from '../components/MediaList';
import {
  ApiError,
  getKnowledgeNode,
  generatePlan,
  getLatestSubmission,
  getModule,
  openDeepDiveChild,
  openDeepDiveRoot,
  getTask,
  reviewSpec,
  submitTask,
  waitForDeepDiveJob,
  waitForSubmissionPlan,
  waitForSubmissionReview,
} from '../lib/api';
import type {
  KnowledgeNode,
  KnowledgeNodeTreeItem,
  LatestSubmissionResponse,
  ModuleRecord,
  ReviewRecord,
  TaskRecord,
} from '../types';

type LoadState = 'idle' | 'loading' | 'ready' | 'error';

type TreeGraphNode = {
  id: string;
  label: string;
  x: number;
  y: number;
};

type TreeGraphEdge = {
  fromId: string;
  toId: string;
};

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
  const [selectedModuleTerm, setSelectedModuleTerm] = useState('');
  const [isDeepDiveOpen, setIsDeepDiveOpen] = useState(false);
  const [deepDiveLoading, setDeepDiveLoading] = useState(false);
  const [deepDiveError, setDeepDiveError] = useState<string | null>(null);
  const [deepDiveTree, setDeepDiveTree] = useState<KnowledgeNodeTreeItem[]>([]);
  const [activeKnowledgeNodeId, setActiveKnowledgeNodeId] = useState<string | null>(
    null,
  );
  const [knowledgeNodeById, setKnowledgeNodeById] = useState<Record<string, KnowledgeNode>>({});
  const [hoverButtonVisible, setHoverButtonVisible] = useState(false);
  const [hoveredWord, setHoveredWord] = useState('');
  const [hoverButtonPosition, setHoverButtonPosition] = useState({ x: 0, y: 0 });
  const [hoveredGraphNodeId, setHoveredGraphNodeId] = useState<string | null>(null);
  const [hoverButtonSource, setHoverButtonSource] = useState<'module' | 'node'>('module');
  const [hoverButtonParentNodeId, setHoverButtonParentNodeId] = useState<string | null>(null);
  const moduleContentRef = useRef<HTMLDivElement | null>(null);
  const hoverButtonRef = useRef<HTMLDivElement | null>(null);
  const explanationContentRef = useRef<HTMLParagraphElement | null>(null);
  const hoverWordTimerRef = useRef<number | null>(null);
  const pendingHoveredWordRef = useRef<string>('');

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

  const activeKnowledgeNode = useMemo(() => {
    if (!activeKnowledgeNodeId) {
      return null;
    }

    return knowledgeNodeById[activeKnowledgeNodeId] ?? null;
  }, [activeKnowledgeNodeId, knowledgeNodeById]);

  const treeGraph = useMemo(() => buildTreeGraphLayout(deepDiveTree), [deepDiveTree]);

  function applyDeepDivePayload(payload: {
    node: KnowledgeNode;
    rootTree: KnowledgeNodeTreeItem[];
  }) {
    setDeepDiveTree(payload.rootTree);
    setActiveKnowledgeNodeId(payload.node.id);
    setKnowledgeNodeById((previous) => ({
      ...previous,
      [payload.node.id]: payload.node,
    }));
  }

  const resetDeepDiveState = useCallback(() => {
    setSelectedModuleTerm('');
    setIsDeepDiveOpen(false);
    setDeepDiveLoading(false);
    setDeepDiveError(null);
    setDeepDiveTree([]);
    setActiveKnowledgeNodeId(null);
    setKnowledgeNodeById({});
    setHoveredGraphNodeId(null);
  }, []);

  useEffect(() => {
    return () => {
      if (hoverWordTimerRef.current !== null) {
        window.clearTimeout(hoverWordTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    function handleDocumentMouseDown(event: globalThis.MouseEvent) {
      const target = event.target as Node | null;
      if (!target) {
        return;
      }
      if (hoverButtonRef.current?.contains(target)) {
        return;
      }
      setHoverButtonVisible(false);
    }

    document.addEventListener('mousedown', handleDocumentMouseDown);
    return () => document.removeEventListener('mousedown', handleDocumentMouseDown);
  }, []);

  useEffect(() => {
    if (!courseId || !moduleId) {
      resetDeepDiveState();
      setLoadState('error');
      setLoadError('Route parameters are missing.');
      return;
    }

    resetDeepDiveState();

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
  }, [courseId, moduleId, resetDeepDiveState]);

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
      const taskId = taskRecord?.id;
      if (!taskId) {
        throw new Error('Final task is not available for this module.');
      }

      const submissionId = await ensureSubmissionForCurrentSpec();
      await generatePlan(submissionId);
      const response = await waitForSubmissionPlan(taskId, submissionId);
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
      const taskId = taskRecord?.id;
      if (!taskId) {
        throw new Error('Final task is not available for this module.');
      }

      const submissionId = await ensureSubmissionForCurrentSpec();
      await reviewSpec(submissionId);
      const response = await waitForSubmissionReview(taskId, submissionId);
      setReview(response.review);
    } catch (error) {
      setReviewError(error instanceof Error ? error.message : 'Review failed');
    } finally {
      setReviewLoading(false);
    }
  }

  function hideHoverButton() {
    if (hoverWordTimerRef.current !== null) {
      window.clearTimeout(hoverWordTimerRef.current);
      hoverWordTimerRef.current = null;
    }
    pendingHoveredWordRef.current = '';
    setHoverButtonVisible(false);
    setHoverButtonParentNodeId(null);
    setHoverButtonSource('module');
  }

  function getHoveredWordFromPoint(clientX: number, clientY: number): string | null {
    let caretNode: Node | null = null;
    let offset = 0;

    const rangeGetter = (document as Document & {
      caretRangeFromPoint?: (x: number, y: number) => Range | null;
      caretPositionFromPoint?: (
        x: number,
        y: number,
      ) => { offsetNode: Node; offset: number } | null;
    }).caretRangeFromPoint;
    const positionGetter = (document as Document & {
      caretPositionFromPoint?: (
        x: number,
        y: number,
      ) => { offsetNode: Node; offset: number } | null;
    }).caretPositionFromPoint;

    if (typeof rangeGetter === 'function') {
      const range = rangeGetter(clientX, clientY);
      if (range) {
        caretNode = range.startContainer;
        offset = range.startOffset;
      }
    } else if (typeof positionGetter === 'function') {
      const caret = positionGetter(clientX, clientY);
      if (caret) {
        caretNode = caret.offsetNode;
        offset = caret.offset;
      }
    }

    if (!caretNode) {
      return null;
    }

    let textNode: Node | null = null;
    let localOffset = offset;

    if (caretNode.nodeType === Node.TEXT_NODE) {
      textNode = caretNode;
    } else if (caretNode.nodeType === Node.ELEMENT_NODE) {
      const element = caretNode as Element;
      const children = element.childNodes;
      const direct =
        children[Math.max(0, Math.min(children.length - 1, offset))] ??
        children[Math.max(0, Math.min(children.length - 1, offset - 1))] ??
        null;

      if (direct?.nodeType === Node.TEXT_NODE) {
        textNode = direct;
        localOffset = Math.min(offset, (direct.textContent ?? '').length);
      } else if (direct?.nodeType === Node.ELEMENT_NODE) {
        const walker = document.createTreeWalker(direct, NodeFilter.SHOW_TEXT);
        textNode = walker.nextNode();
        localOffset = 0;
      } else {
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        textNode = walker.nextNode();
        localOffset = 0;
      }
    }

    if (!textNode || textNode.nodeType !== Node.TEXT_NODE) {
      return null;
    }

    const text = textNode.textContent ?? '';
    if (!text) {
      return null;
    }

    const left = text.slice(0, Math.max(0, localOffset));
    const right = text.slice(Math.max(0, localOffset));
    const leftMatch = left.match(/[A-Za-zА-Яа-я0-9_-]+$/);
    const rightMatch = right.match(/^[A-Za-zА-Яа-я0-9_-]+/);
    const word = `${leftMatch?.[0] ?? ''}${rightMatch?.[0] ?? ''}`.trim();

    if (word.length < 2 || word.length > 120) {
      return null;
    }

    return word;
  }

  function handleModuleContentMouseMove(event: MouseEvent<HTMLDivElement>) {
    const root = moduleContentRef.current;
    if (!root) {
      return;
    }

    const word = getHoveredWordFromPoint(event.clientX, event.clientY);
    if (!word) {
      hideHoverButton();
      return;
    }

    setHoverButtonPosition({ x: event.clientX, y: event.clientY - 10 });
    if (hoverButtonVisible && hoveredWord === word) {
      return;
    }

    if (pendingHoveredWordRef.current === word) {
      return;
    }

    if (hoverWordTimerRef.current !== null) {
      window.clearTimeout(hoverWordTimerRef.current);
    }

    pendingHoveredWordRef.current = word;
    hoverWordTimerRef.current = window.setTimeout(() => {
      setSelectedModuleTerm(word);
      setHoveredWord(word);
      setHoverButtonSource('module');
      setHoverButtonParentNodeId(null);
      setHoverButtonVisible(true);
    }, 650);
  }

  function handleModuleContentMouseUp() {
    const root = moduleContentRef.current;
    if (!root) {
      return;
    }

    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) {
      setSelectedModuleTerm('');
      return;
    }

    const range = selection.getRangeAt(0);
    const commonNode = range.commonAncestorContainer;
    if (!commonNode || !root.contains(commonNode)) {
      return;
    }

    const selected = selection.toString().replace(/\s+/g, ' ').trim();

    if (!selected || selected.length > 200) {
      return;
    }

    const rect = range.getBoundingClientRect();
    setHoverButtonPosition({
      x: Math.max(8, rect.left + rect.width / 2),
      y: Math.max(8, rect.top - 8),
    });
    setSelectedModuleTerm(selected);
    setHoveredWord(selected);
    setHoverButtonSource('module');
    setHoverButtonParentNodeId(null);
    setHoverButtonVisible(true);
  }

  function handleExplanationMouseUp() {
    if (!activeKnowledgeNode) {
      return;
    }

    const root = explanationContentRef.current;
    if (!root) {
      return;
    }

    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) {
      return;
    }

    const range = selection.getRangeAt(0);
    const commonNode = range.commonAncestorContainer;
    if (!commonNode || !root.contains(commonNode)) {
      return;
    }

    const selected = selection.toString().replace(/\s+/g, ' ').trim();
    if (!selected || selected.length > 200) {
      return;
    }

    const rect = range.getBoundingClientRect();
    setHoverButtonPosition({
      x: Math.max(8, rect.left + rect.width / 2),
      y: Math.max(8, rect.top - 8),
    });
    setSelectedModuleTerm(selected);
    setHoveredWord(selected);
    setHoverButtonSource('node');
    setHoverButtonParentNodeId(activeKnowledgeNode.id);
    setHoverButtonVisible(true);
  }

  function handleExplanationMouseMove(event: MouseEvent<HTMLParagraphElement>) {
    const root = explanationContentRef.current;
    if (!root || !activeKnowledgeNode) {
      return;
    }

    const hoveredElement = document.elementFromPoint(event.clientX, event.clientY);
    if (!hoveredElement || !root.contains(hoveredElement)) {
      hideHoverButton();
      return;
    }

    const word = getHoveredWordFromPoint(event.clientX, event.clientY);
    if (!word) {
      hideHoverButton();
      return;
    }

    setHoverButtonPosition({ x: event.clientX, y: event.clientY - 10 });
    if (
      hoverButtonVisible &&
      hoveredWord === word &&
      hoverButtonSource === 'node' &&
      hoverButtonParentNodeId === activeKnowledgeNode.id
    ) {
      return;
    }

    if (pendingHoveredWordRef.current === word) {
      return;
    }

    if (hoverWordTimerRef.current !== null) {
      window.clearTimeout(hoverWordTimerRef.current);
    }

    pendingHoveredWordRef.current = word;
    hoverWordTimerRef.current = window.setTimeout(() => {
      setSelectedModuleTerm(word);
      setHoveredWord(word);
      setHoverButtonSource('node');
      setHoverButtonParentNodeId(activeKnowledgeNode.id);
      setHoverButtonVisible(true);
    }, 650);
  }

  function handleExplanationMouseLeave(event: MouseEvent<HTMLParagraphElement>) {
    const next = event.relatedTarget as Node | null;
    if (next && hoverButtonRef.current?.contains(next)) {
      return;
    }
    hideHoverButton();
  }

  async function handleOpenDeepDiveRoot() {
    if (!courseId || !moduleId) {
      return;
    }
    if (!selectedModuleTerm.trim()) {
      return;
    }

    hideHoverButton();
    setIsDeepDiveOpen(true);
    setDeepDiveLoading(true);
    setDeepDiveError(null);

    try {
      const enqueueResponse = await openDeepDiveRoot({
        term: selectedModuleTerm,
        contextText: moduleContentWithInlineImages,
        sourceType: 'MODULE_TERM',
        courseId,
        moduleId,
      });

      const response = await waitForDeepDiveJob(enqueueResponse.jobId);

      applyDeepDivePayload(response);
    } catch (error) {
      setDeepDiveError(error instanceof Error ? error.message : 'Deep Dive open failed');
    } finally {
      setDeepDiveLoading(false);
    }
  }

  async function handleOpenChildTerm(term: string) {
    if (!activeKnowledgeNodeId) {
      return;
    }

    setDeepDiveLoading(true);
    setDeepDiveError(null);

    try {
      const enqueueResponse = await openDeepDiveChild({
        term,
        parentNodeId: activeKnowledgeNodeId,
        contextText: moduleContentWithInlineImages,
      });

      const response = await waitForDeepDiveJob(enqueueResponse.jobId);

      applyDeepDivePayload(response);
    } catch (error) {
      setDeepDiveError(error instanceof Error ? error.message : 'Deep Dive child open failed');
    } finally {
      setDeepDiveLoading(false);
    }
  }

  async function handleOpenDeepDiveFromFloatingButton() {
    if (!selectedModuleTerm.trim()) {
      return;
    }

    if (hoverButtonSource === 'node') {
      const parentNodeId = hoverButtonParentNodeId ?? activeKnowledgeNodeId;
      if (!parentNodeId) {
        return;
      }

      const parentNode = knowledgeNodeById[parentNodeId];
      const localContext = parentNode?.explanation?.trim() || '';
      if (!localContext) {
        return;
      }

      hideHoverButton();
      setDeepDiveLoading(true);
      setDeepDiveError(null);

      try {
        const enqueueResponse = await openDeepDiveChild({
          term: selectedModuleTerm,
          parentNodeId,
          contextText: localContext,
        });

        const response = await waitForDeepDiveJob(enqueueResponse.jobId);

        applyDeepDivePayload(response);
      } catch (error) {
        setDeepDiveError(error instanceof Error ? error.message : 'Deep Dive child open failed');
      } finally {
        setDeepDiveLoading(false);
      }
      return;
    }

    await handleOpenDeepDiveRoot();
  }

  async function handleTreeNodeClick(nodeId: string) {
    const cached = knowledgeNodeById[nodeId];
    if (cached) {
      setActiveKnowledgeNodeId(nodeId);
      return;
    }

    setDeepDiveLoading(true);
    setDeepDiveError(null);

    try {
      const response = await getKnowledgeNode(nodeId);
      applyDeepDivePayload(response);
    } catch (error) {
      setDeepDiveError(error instanceof Error ? error.message : 'Failed to load node');
    } finally {
      setDeepDiveLoading(false);
    }
  }

  function handleModuleContentMouseLeave(event: MouseEvent<HTMLDivElement>) {
    const next = event.relatedTarget as Node | null;
    if (next && hoverButtonRef.current?.contains(next)) {
      return;
    }
    hideHoverButton();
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
    <>
      <section className="grid gap-5">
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

        {moduleRecord && (
          <section className="relative">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h3 className="text-xs font-semibold text-text-tertiary uppercase tracking-wide">
                Module content
              </h3>
              {!isDeepDiveOpen && (
                <Button variant="secondary" onClick={() => setIsDeepDiveOpen(true)}>
                  Deep Dive
                </Button>
              )}
            </div>
            <div
              ref={moduleContentRef}
              onMouseMove={handleModuleContentMouseMove}
              onMouseLeave={handleModuleContentMouseLeave}
              onMouseUp={handleModuleContentMouseUp}
              className="border border-border-light rounded-xl p-5 bg-surface"
            >
              <Markdown content={moduleContentWithInlineImages} />
            </div>
          </section>
        )}

        {!taskRecord ? (
          <section className="border border-error/30 bg-error/10 rounded-xl p-4">
            <h3 className="text-sm font-semibold mb-1 text-text-primary">Final task unavailable</h3>
            <p className="text-sm text-text-secondary m-0">
              This module does not have a configured final task yet.
            </p>
          </section>
        ) : (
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

            <section>
              <h4 className="text-xs font-semibold text-text-tertiary uppercase tracking-wide mb-3">Task prompt</h4>
              <div className="border border-border-light rounded-xl p-4 bg-surface-alt">
                <Markdown content={taskRecord.promptMarkdown} />
              </div>
            </section>

            <MediaList title="Task media" items={taskRecord.media} />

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

            {needsRegeneration && (
              <p className="border border-warning/30 bg-warning/10 rounded-lg text-warning text-xs m-0 p-3">
                Spec changed — regenerate plan/review to reflect changes.
              </p>
            )}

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

            {planError && (
              <ErrorBlock message={planError} onRetry={() => void handleGeneratePlan()} />
            )}

            {planMarkdown && (
              <section>
                <h4 className="text-xs font-semibold text-text-tertiary uppercase tracking-wide mb-3">Generated plan</h4>
                <div className="border border-border-light rounded-xl p-5 bg-surface-alt min-h-[180px]">
                  <Markdown content={planMarkdown} />
                </div>
              </section>
            )}

            {reviewError && (
              <ErrorBlock message={reviewError} onRetry={() => void handleReviewSpec()} />
            )}

            {review && <ReviewPanel review={review} />}
          </section>
        )}
      </section>

      {hoverButtonVisible && selectedModuleTerm && (
        <div
          ref={hoverButtonRef}
          className="fixed z-[80] -translate-x-1/2 -translate-y-full"
          style={{ left: hoverButtonPosition.x, top: hoverButtonPosition.y }}
        >
          <Button
            className="shadow-xl"
            loading={deepDiveLoading}
            disabled={deepDiveLoading}
            onClick={() => void handleOpenDeepDiveFromFloatingButton()}
            onMouseLeave={() => hideHoverButton()}
          >
            Deep Dive
          </Button>
        </div>
      )}

      <div
        className={`fixed inset-0 z-40 bg-black/45 transition-opacity ${
          isDeepDiveOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setIsDeepDiveOpen(false)}
      />

      <aside
        className={`fixed right-0 top-0 z-50 h-screen w-full max-w-[520px] border-l border-border-light bg-surface shadow-2xl transition-transform duration-300 ${
          isDeepDiveOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="h-full overflow-y-auto p-4 grid gap-4 text-[#EFE6BD]">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#EFE6BD] tracking-wide">Deep Dive</h3>
            <Button variant="ghost" onClick={() => setIsDeepDiveOpen(false)}>
              Close
            </Button>
          </div>

          {!selectedModuleTerm && !activeKnowledgeNode && (
            <p className="text-sm text-[#EFE6BD]/70 m-0">
              Наведите курсор на термин и задержитесь, затем нажмите Deep Dive.
            </p>
          )}

          {deepDiveLoading && (
            <div className="flex justify-center py-3">
              <LoadingSpinner size="sm" />
            </div>
          )}

          {deepDiveError && <ErrorBlock message={deepDiveError} />}

          <section className="border border-border-light rounded-lg p-2 bg-surface-alt">
            {deepDiveTree.length === 0 ? (
              <p className="text-xs text-text-tertiary m-2">Tree is empty.</p>
            ) : (
              <div className="overflow-auto max-h-[360px]">
                <svg width={treeGraph.width} height={treeGraph.height}>
                  {treeGraph.edges.map((edge) => {
                    const from = treeGraph.positionById.get(edge.fromId);
                    const to = treeGraph.positionById.get(edge.toId);
                    if (!from || !to) {
                      return null;
                    }

                    return (
                      <line
                        key={`${edge.fromId}-${edge.toId}`}
                        x1={from.x}
                        y1={from.y}
                        x2={to.x}
                        y2={to.y}
                        stroke="#8f8f86"
                        strokeWidth={1.4}
                        opacity={
                          hoveredGraphNodeId &&
                          edge.fromId !== hoveredGraphNodeId &&
                          edge.toId !== hoveredGraphNodeId
                            ? 0.2
                            : 0.9
                        }
                      />
                    );
                  })}

                  {treeGraph.nodes.map((node) => {
                    const isActive = node.id === activeKnowledgeNodeId;
                    const isHovered = node.id === hoveredGraphNodeId;
                    const isHighlighted = isActive || isHovered;
                    const dimmed = Boolean(hoveredGraphNodeId && !isHovered);
                    return (
                      <g
                        key={node.id}
                        onClick={() => void handleTreeNodeClick(node.id)}
                        className="cursor-pointer"
                        opacity={dimmed ? 0.2 : 1}
                        style={{ transition: 'opacity 220ms ease' }}
                      >
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={isHovered ? 12 : 10}
                          fill={isHighlighted ? '#D39921' : '#5f5b45'}
                          stroke={isHighlighted ? '#EFE6BD' : '#8f8a6f'}
                          strokeWidth={2}
                          onMouseEnter={() => setHoveredGraphNodeId(node.id)}
                          onMouseLeave={() => setHoveredGraphNodeId(null)}
                          style={{
                            transition:
                              'r 220ms ease, fill 220ms ease, stroke 220ms ease, opacity 220ms ease',
                          }}
                        />
                        <text
                          x={node.x}
                          y={node.y - 16}
                          fontSize={12}
                          textAnchor="middle"
                          fill={isHighlighted ? '#EFE6BD' : '#b9b08a'}
                          pointerEvents="none"
                          style={{
                            transform: isHovered ? 'translateY(-2px)' : 'translateY(0px)',
                            transition: 'fill 220ms ease, opacity 220ms ease, transform 220ms ease',
                          }}
                        >
                          {node.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            )}
          </section>

          {activeKnowledgeNode && (
            <section className="grid gap-3">
              <div className="rounded-lg border border-border-light bg-surface-alt p-3">
                <h4 className="text-base font-bold text-[#EFE6BD] mb-1.5">{activeKnowledgeNode.label}</h4>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#EFE6BD]/65 m-0 mb-1.5">
                  Short definition
                </p>
                <p className="text-sm font-medium leading-relaxed text-[#EFE6BD]/88 m-0">
                  {activeKnowledgeNode.shortDefinition}
                </p>
              </div>

              <div className="rounded-lg border border-border-light bg-surface-alt p-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#EFE6BD]/65 m-0 mb-2">
                  Explanation
                </p>
                <div
                  ref={explanationContentRef}
                  onMouseMove={handleExplanationMouseMove}
                  onMouseLeave={handleExplanationMouseLeave}
                  onMouseUp={handleExplanationMouseUp}
                  className="grid gap-2"
                >
                  {activeKnowledgeNode.explanation
                    .split(/\n{2,}/)
                    .map((chunk) => chunk.trim())
                    .filter(Boolean)
                    .map((paragraph, index) => (
                      <p
                        key={`${activeKnowledgeNode.id}-p-${index}`}
                        className="text-sm font-normal leading-relaxed text-[#EFE6BD]/84 m-0"
                      >
                        {paragraph}
                      </p>
                    ))}
                </div>
              </div>

              {activeKnowledgeNode.whyItMatters && (
                <div className="rounded-lg border border-border-light bg-surface-alt p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#EFE6BD]/65 m-0 mb-1.5">
                    Why it matters
                  </p>
                  <p className="text-sm font-medium leading-relaxed text-[#EFE6BD]/82 m-0">
                    {activeKnowledgeNode.whyItMatters}
                  </p>
                </div>
              )}

              <div className="rounded-lg border border-border-light bg-surface-alt p-3 grid gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#EFE6BD]/65 m-0">
                  Explorable terms
                </p>
                <div className="flex flex-wrap gap-2">
                  {activeKnowledgeNode.explorableTerms.map((term) => (
                    <button
                      key={`${term.normalizedLabel}-${term.label}`}
                      type="button"
                      disabled={deepDiveLoading}
                      onClick={() => void handleOpenChildTerm(term.label)}
                      className="text-xs font-medium rounded-full border border-border-light px-2.5 py-1 bg-surface hover:bg-surface-alt transition-colors disabled:opacity-60"
                    >
                      {term.label}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}
        </div>
      </aside>
    </>
  );
}

function buildTreeGraphLayout(tree: KnowledgeNodeTreeItem[]) {
  const childrenByParentId = new Map<string | null, KnowledgeNodeTreeItem[]>();
  const nodeById = new Map<string, KnowledgeNodeTreeItem>();
  for (const node of tree) {
    nodeById.set(node.id, node);
    const bucket = childrenByParentId.get(node.parentNodeId) ?? [];
    bucket.push(node);
    childrenByParentId.set(node.parentNodeId, bucket);
  }

  for (const items of childrenByParentId.values()) {
    items.sort((a, b) => a.label.localeCompare(b.label));
  }

  const graphNodes: TreeGraphNode[] = [];
  const graphEdges: TreeGraphEdge[] = [];
  const positionById = new Map<string, { x: number; y: number }>();
  const columnWidth = 150;
  const rowHeight = 110;
  const marginX = 48;
  const marginY = 34;

  const nodesByDepth = new Map<number, KnowledgeNodeTreeItem[]>();
  for (const node of tree) {
    const bucket = nodesByDepth.get(node.depth) ?? [];
    bucket.push(node);
    nodesByDepth.set(node.depth, bucket);
  }

  for (const items of nodesByDepth.values()) {
    items.sort((a, b) => {
      if (a.parentNodeId === b.parentNodeId) {
        return a.label.localeCompare(b.label);
      }
      return (a.parentNodeId ?? '').localeCompare(b.parentNodeId ?? '');
    });
  }

  const maxPerRow = Math.max(
    1,
    ...Array.from(nodesByDepth.values()).map((items) => items.length),
  );
  const width = marginX * 2 + maxPerRow * columnWidth;
  const maxDepth = Math.max(0, ...Array.from(nodesByDepth.keys()));
  const height = marginY * 2 + (maxDepth + 1) * rowHeight;

  const depthKeys = Array.from(nodesByDepth.keys()).sort((a, b) => a - b);
  for (const depth of depthKeys) {
    const level = nodesByDepth.get(depth) ?? [];
    const levelWidth = Math.max(1, level.length) * columnWidth;
    const startX = (width - levelWidth) / 2 + columnWidth / 2;

    for (let i = 0; i < level.length; i += 1) {
      const node = level[i]!;
      const x = startX + i * columnWidth;
      const y = marginY + depth * rowHeight;
      graphNodes.push({ id: node.id, label: node.label, x, y });
      positionById.set(node.id, { x, y });
    }
  }

  for (const node of tree) {
    if (!node.parentNodeId || !nodeById.has(node.parentNodeId)) {
      continue;
    }
    graphEdges.push({
      fromId: node.parentNodeId,
      toId: node.id,
    });
  }

  return {
    nodes: graphNodes,
    edges: graphEdges,
    positionById,
    width: Math.max(width, 340),
    height: Math.max(height, 160),
  };
}
