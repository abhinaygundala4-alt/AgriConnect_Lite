import { Link } from 'react-router-dom';
import { Sprout } from 'lucide-react';
import { EmptyState } from '../components/EmptyState.jsx';

export function NotFoundPage() {
  return (
    <div className="container" style={{ padding: '4rem 1.25rem' }}>
      <EmptyState
        icon={<Sprout size={24} />}
        title="Page not found"
        description="The page you're looking for doesn't exist or may have moved."
        action={
          <Link to="/" className="btn btn-primary btn-sm">
            Back to Marketplace
          </Link>
        }
      />
    </div>
  );
}
