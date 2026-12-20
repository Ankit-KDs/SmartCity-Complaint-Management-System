import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';

export function UnauthorizedPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <EmptyState
        icon={ShieldAlert}
        title="Access denied"
        text="You do not have permission to view this page."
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
