import { lazy, Suspense } from 'react';
import type { ToolDefinition } from '@/types/tool';

const ConversionEngine = lazy(() => import('@/engines/ConversionEngine'));
const FormulaEngine = lazy(() => import('@/engines/FormulaEngine'));
const TextEngine = lazy(() => import('@/engines/TextEngine'));
const CodecEngine = lazy(() => import('@/engines/CodecEngine'));
const DateUtilityEngine = lazy(() => import('@/engines/DateUtilityEngine'));
const CanvasPdfEngine = lazy(() => import('@/engines/CanvasPdfEngine'));
const VisualEngine = lazy(() => import('@/engines/VisualEngine'));
const SciCsEngine = lazy(() => import('@/engines/SciCsEngine'));

interface EngineMountProps {
  tool: ToolDefinition;
}

function EngineSkeleton() {
  return (
    <div
      aria-label="Loading tool engine"
      className="glass p-5 sm:p-7 space-y-5 animate-pulse motion-reduce:animate-none"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="glass-pill h-7 w-44" />
        <div className="flex gap-2">
          <div className="glass-pill h-7 w-20" />
          <div className="glass-pill h-7 w-24" />
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass h-40 rounded-3xl" />
        <div className="glass h-40 rounded-3xl" />
      </div>
      <div className="glass h-28 rounded-3xl" />
    </div>
  );
}

export function EngineMount({ tool }: EngineMountProps) {
  switch (tool.engine) {
    case 'conversion':
      return (
        <Suspense fallback={<EngineSkeleton />}>
          <ConversionEngine tool={tool} />
        </Suspense>
      );
    case 'formula':
      return (
        <Suspense fallback={<EngineSkeleton />}>
          <FormulaEngine tool={tool} />
        </Suspense>
      );
    case 'text':
      return (
        <Suspense fallback={<EngineSkeleton />}>
          <TextEngine tool={tool} />
        </Suspense>
      );
    case 'codec':
      return (
        <Suspense fallback={<EngineSkeleton />}>
          <CodecEngine tool={tool} />
        </Suspense>
      );
    case 'date-utility':
      return (
        <Suspense fallback={<EngineSkeleton />}>
          <DateUtilityEngine tool={tool} />
        </Suspense>
      );
    case 'canvas-pdf':
      return (
        <Suspense fallback={<EngineSkeleton />}>
          <CanvasPdfEngine tool={tool} />
        </Suspense>
      );
    case 'visual':
      return (
        <Suspense fallback={<EngineSkeleton />}>
          <VisualEngine tool={tool} />
        </Suspense>
      );
    case 'sci-cs':
      return (
        <Suspense fallback={<EngineSkeleton />}>
          <SciCsEngine tool={tool} />
        </Suspense>
      );
    default:
      return (
        <div className="glass p-6 text-center text-sm fk-text-secondary">
          Unsupported engine: <code>{tool.engine}</code>
        </div>
      );
  }
}
