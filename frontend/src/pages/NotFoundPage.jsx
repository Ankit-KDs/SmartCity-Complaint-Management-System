import { Link } from 'react-router-dom';
import { FileQuestion } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <EmptyState
        icon={FileQuestion}
        title="Page not found"
        text="The requested page does not exist or has not been built yet."
        action={
          <Link
            to="/"
            className="inline-block rounded-md bg-navy px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-navy-dark"
          >
            Back to home
          </Link>
        }
      />
    </div>
  );
}
