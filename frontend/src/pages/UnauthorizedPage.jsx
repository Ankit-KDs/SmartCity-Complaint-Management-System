import { Link } from 'react-router-dom';
import { Card } from '../components/Card';

export function UnauthorizedPage() {
  return (
    <div className="mx-auto max-w-md py-10">
      <Card title="Access denied">
        <p className="text-sm text-slate-700">You do not have permission to view this page.</p>
        <div className="mt-4">
          <Link
            to="/"
            className="inline-block rounded border border-navy bg-navy px-4 py-2 text-sm font-medium text-white hover:bg-navy-dark"
          >
            Back to home
          </Link>
        </div>
      </Card>
    </div>
  );
}
