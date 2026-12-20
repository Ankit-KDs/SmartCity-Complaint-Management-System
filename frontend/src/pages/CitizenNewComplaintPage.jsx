import { Link } from 'react-router-dom';
import { Card } from '../components/Card';
import { PageHeader } from '../components/PageHeader';

export function CitizenNewComplaintPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Register a complaint"
        subtitle="Complaint submission form will be connected in the next step."
      />
      <Card>
        <p className="text-sm text-slate-600">
          This route is reserved for the citizen complaint creation form.
        </p>
        <div className="mt-4">
          <Link
            to="/citizen"
            className="inline-block rounded-md bg-navy px-4 py-2 text-sm font-medium text-white hover:bg-navy-dark"
          >
            Back to dashboard
          </Link>
        </div>
      </Card>
    </div>
  );
}
