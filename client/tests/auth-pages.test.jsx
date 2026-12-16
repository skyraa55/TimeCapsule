import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { renderApp, USER } from './utils';
import Login from '../src/pages/Login';
import Register from '../src/pages/Register';
import { ProtectedRoute, PublicOnlyRoute } from '../src/components/ProtectedRoute';
import api from '../src/services/api';

const Routing = () => (
  <Routes>
    <Route element={<PublicOnlyRoute />}>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
    </Route>
    <Route element={<ProtectedRoute />}>
      <Route path="/app" element={<p>Private area</p>} />
    </Route>
  </Routes>
);

afterEach(() => vi.restoreAllMocks());

describe('route guards', () => {
  it('redirects signed-out visitors from /app to the login page', async () => {
    renderApp(<Routing />, { route: '/app' });
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });

  it('lets a signed-in user in after restoring the session', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ success: true, data: { user: USER } });
    renderApp(<Routing />, { route: '/app', signedIn: true });
    expect(await screen.findByText('Private area')).toBeInTheDocument();
  });

  it('sends a signed-in user away from the login page', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ success: true, data: { user: USER } });
    renderApp(<Routing />, { route: '/login', signedIn: true });
    expect(await screen.findByText('Private area')).toBeInTheDocument();
  });

  it('drops an invalid stored token and shows the login page', async () => {
    vi.spyOn(api, 'get').mockRejectedValue({ status: 401, message: 'Invalid or expired token' });
    renderApp(<Routing />, { route: '/app', signedIn: true });
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(localStorage.getItem('tc_token')).toBeNull();
  });
});

describe('Login', () => {
  it('shows validation errors and does not call the API', async () => {
    const post = vi.spyOn(api, 'post');
    renderApp(<Routing />, { route: '/login' });
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByText('Enter your email address')).toBeInTheDocument();
    expect(screen.getByText('Enter your password')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
    expect(post).not.toHaveBeenCalled();
  });

  it('logs in, stores the token and navigates to the app', async () => {
    vi.spyOn(api, 'post').mockResolvedValue({ success: true, data: { user: USER, token: 'abc123' } });
    renderApp(<Routing />, { route: '/login' });
    await userEvent.type(screen.getByLabelText('Email'), 'ada@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'Password123');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByText('Private area')).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith('/auth/login', { email: 'ada@example.com', password: 'Password123' });
    expect(localStorage.getItem('tc_token')).toBe('abc123');
  });

  it('shows the server error for wrong credentials', async () => {
    vi.spyOn(api, 'post').mockRejectedValue({ status: 401, message: 'Invalid email or password' });
    renderApp(<Routing />, { route: '/login' });
    await userEvent.type(screen.getByLabelText('Email'), 'ada@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(localStorage.getItem('tc_token')).toBeNull();
  });
});

describe('Register', () => {
  it('blocks a weak password client-side', async () => {
    const post = vi.spyOn(api, 'post');
    renderApp(<Routing />, { route: '/register' });
    await userEvent.type(screen.getByLabelText('Name'), 'Ada');
    await userEvent.type(screen.getByLabelText('Email'), 'ada@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'short');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Use at least 8 characters')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('shows a duplicate-email error on the email field', async () => {
    vi.spyOn(api, 'post').mockRejectedValue({ status: 409, message: 'An account with this email already exists' });
    renderApp(<Routing />, { route: '/register' });
    await userEvent.type(screen.getByLabelText('Name'), 'Ada');
    await userEvent.type(screen.getByLabelText('Email'), 'ada@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'Password123');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('An account with this email already exists')).toBeInTheDocument();
  });

  it('creates the account and lands in the app', async () => {
    vi.spyOn(api, 'post').mockResolvedValue({ success: true, data: { user: USER, token: 't' } });
    vi.spyOn(api, 'put').mockResolvedValue({ success: true, data: { user: USER } });
    renderApp(<Routing />, { route: '/register' });
    await userEvent.type(screen.getByLabelText('Name'), 'Ada Lovelace');
    await userEvent.type(screen.getByLabelText('Email'), 'ada@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'Password123');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() => expect(screen.getByText('Private area')).toBeInTheDocument());
  });
});
