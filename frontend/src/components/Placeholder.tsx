interface PlaceholderProps {
  module: string;
  sprint: string;
  description?: string;
}

export function Placeholder({ module, sprint, description }: PlaceholderProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">{module}</h1>
        <p className="mt-1 text-sm text-text-secondary">{description}</p>
      </div>
      <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-card px-8 py-20 text-center">
        <p className="text-4xl">🚧</p>
        <h2 className="mt-4 text-lg font-semibold text-text">Coming soon</h2>
        <p className="mt-2 max-w-sm text-sm text-text-secondary">
          The {module} module is planned for {sprint} per the sprint plan in{' '}
          <code className="rounded bg-background px-1 py-0.5 font-mono text-xs">
            docs/SPRINT_PLAN.md
          </code>
          .
        </p>
      </div>
    </div>
  );
}
