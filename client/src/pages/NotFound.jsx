import Button from '../components/ui/Button';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <p className="text-sm font-semibold text-accent-dark">Error 404</p>
        <h1 className="mt-1 text-2xl font-extrabold">That page doesn’t exist</h1>
        <p className="mt-2 text-sm text-muted">The link may be broken, or the page may have moved.</p>
        <Button as={Link} to="/" className="mt-5">Go to home</Button>
      </div>
    </main>
  );
}
