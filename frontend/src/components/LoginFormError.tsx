import { AlertCircle } from 'lucide-react';

interface LoginFormErrorProps {
  message: string;
}

export function LoginFormError({ message }: LoginFormErrorProps) {
  return (
    <div
      role="alert"
      className="flex items-center gap-2 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger"
    >
      <AlertCircle className="h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
