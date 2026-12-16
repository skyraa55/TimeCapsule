import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute';
import AppLayout from './layouts/AppLayout';
import AuthLayout from './layouts/AuthLayout';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import NotFound from './pages/NotFound';
import Skeleton from './components/ui/Skeleton';

// Authenticated pages are split out so the landing/login bundle stays small (Recharts and TipTap are heavy).
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Library = lazy(() => import('./pages/Library'));
const ItemDetails = lazy(() => import('./pages/ItemDetails'));
const ItemForm = lazy(() => import('./pages/ItemForm'));
const Organize = lazy(() => import('./pages/Organize'));
const Settings = lazy(() => import('./pages/Settings'));

const Page = ({ children }) => <Suspense fallback={<Skeleton className="h-40 w-full" />}>{children}</Suspense>;

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route element={<PublicOnlyRoute />}>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
        </Route>
      </Route>
      <Route element={<AuthLayout />}>
        <Route path="/reset-password" element={<ResetPassword />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route path="/app" element={<AppLayout />}>
          <Route index element={<Page><Dashboard /></Page>} />
          <Route path="library" element={<Page><Library /></Page>} />
          <Route path="archive" element={<Page><Library mode="archive" /></Page>} />
          <Route path="trash" element={<Page><Library mode="trash" /></Page>} />
          <Route path="items/new" element={<Page><ItemForm mode="create" /></Page>} />
          <Route path="items/:id" element={<Page><ItemDetails /></Page>} />
          <Route path="items/:id/edit" element={<Page><ItemForm mode="edit" /></Page>} />
          <Route path="organize" element={<Page><Organize /></Page>} />
          <Route path="settings" element={<Page><Settings /></Page>} />
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
