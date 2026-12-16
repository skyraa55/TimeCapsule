import { Link, Outlet } from 'react-router-dom';
import Logo from '../components/ui/Logo';

export default function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <Link to="/" className="mb-8" aria-label="TimeCapsule home"><Logo /></Link>
      <main className="card w-full max-w-md p-6 sm:p-8"><Outlet /></main>
    </div>
  );
}
