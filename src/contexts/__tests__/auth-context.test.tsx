import React from 'react';
import { renderHook, act, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../auth-context';
import api from '@/lib/api';

// Mock next/navigation
const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

// Mock api
jest.mock('@/lib/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

describe('AuthContext', () => {
  let localStorageMock: { [key: string]: string } = {};

  beforeAll(() => {
    // Mock localStorage
    Object.defineProperty(window, 'localStorage', {
      value: {
        getItem: jest.fn((key: string) => localStorageMock[key] || null),
        setItem: jest.fn((key: string, value: string) => {
          localStorageMock[key] = value;
        }),
        removeItem: jest.fn((key: string) => {
          delete localStorageMock[key];
        }),
        clear: jest.fn(() => {
          localStorageMock = {};
        }),
      },
      writable: true
    });
  });

  beforeEach(() => {
    localStorageMock = {};
    jest.clearAllMocks();
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <AuthProvider>{children}</AuthProvider>
  );

  it('initializes with no token if not in localStorage', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(api.get).not.toHaveBeenCalled();
  });

  it('initializes with token and fetches user successfully', async () => {
    const token = 'test-token';
    const mockUser = { id: 1, email: 'test@example.com', full_name: 'Test User', coins: 0, streak_days: 0, role: 'student' };

    localStorageMock['token'] = token;
    (api.get as jest.Mock).mockResolvedValueOnce({ data: mockUser });

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(api.get).toHaveBeenCalledWith('/users/me');
    expect(result.current.user).toEqual(mockUser);
    expect(result.current.token).toBe(token);
    expect(result.current.isAuthenticated).toBe(true);
  });

  it('initializes with token but fails to fetch user', async () => {
    const token = 'invalid-token';
    localStorageMock['token'] = token;

    // Suppress console.error for this test
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    (api.get as jest.Mock).mockRejectedValueOnce(new Error('Unauthorized'));

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(api.get).toHaveBeenCalledWith('/users/me');
    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();
    expect(window.localStorage.removeItem).toHaveBeenCalledWith('token');
    expect(result.current.isAuthenticated).toBe(false);

    consoleSpy.mockRestore();
  });

  it('handles standard login flow correctly', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    // Wait for initial mount to finish
    await waitFor(() => expect(result.current.loading).toBe(false));

    const mockToken = 'new-access-token';
    const mockUser = { id: 1, email: 'login@example.com', full_name: 'Login User', coins: 0, streak_days: 0, role: 'student' };

    (api.post as jest.Mock).mockResolvedValueOnce({
      data: { access_token: mockToken, require_2fa: false }
    });
    (api.get as jest.Mock).mockResolvedValueOnce({ data: mockUser });

    await act(async () => {
      await result.current.login('login@example.com', 'password123');
    });

    // Verify formData
    const mockPostCall = (api.post as jest.Mock).mock.calls[0];
    expect(mockPostCall[0]).toBe('/login/access-token');
    expect(mockPostCall[1]).toBeInstanceOf(URLSearchParams);
    expect(mockPostCall[1].get('username')).toBe('login@example.com');
    expect(mockPostCall[1].get('password')).toBe('password123');

    // Verify state updates
    expect(window.localStorage.setItem).toHaveBeenCalledWith('token', mockToken);
    expect(result.current.token).toBe(mockToken);
    expect(api.get).toHaveBeenCalledWith('/users/me');
    expect(result.current.user).toEqual(mockUser);
    expect(result.current.isAuthenticated).toBe(true);

    // Verify redirect
    expect(mockPush).toHaveBeenCalledWith('/student/dashboard');
  });

  it('handles login flow with 2FA required', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    // Wait for initial mount to finish
    await waitFor(() => expect(result.current.loading).toBe(false));

    const mock2FAResponse = { access_token: 'temp-token', require_2fa: true };
    (api.post as jest.Mock).mockResolvedValueOnce({ data: mock2FAResponse });

    let loginResult;
    await act(async () => {
      loginResult = await result.current.login('2fa@example.com', 'password123');
    });

    expect(loginResult).toEqual(mock2FAResponse);
    expect(window.localStorage.setItem).not.toHaveBeenCalled();
    expect(api.get).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('handles standard registration flow', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    // Wait for initial mount to finish
    await waitFor(() => expect(result.current.loading).toBe(false));

    // Registration successful
    (api.post as jest.Mock).mockResolvedValueOnce({
      data: { pending_approval: false }
    });

    // Login after registration
    const mockToken = 'reg-access-token';
    const mockUser = { id: 2, email: 'reg@example.com', full_name: 'Reg User', coins: 0, streak_days: 0, role: 'student' };

    (api.post as jest.Mock).mockResolvedValueOnce({
      data: { access_token: mockToken, require_2fa: false }
    });
    (api.get as jest.Mock).mockResolvedValueOnce({ data: mockUser });

    let regResult;
    await act(async () => {
      regResult = await result.current.register('reg@example.com', 'password123', 'Reg User');
    });

    expect(regResult).toEqual({ pending_approval: false });

    // Verify register post call
    expect(api.post).toHaveBeenNthCalledWith(1, '/login/register', {
      email: 'reg@example.com',
      password: 'password123',
      full_name: 'Reg User',
      role: 'student'
    });

    // Verify auto-login logic was triggered
    expect(window.localStorage.setItem).toHaveBeenCalledWith('token', mockToken);
    expect(result.current.token).toBe(mockToken);
    expect(result.current.user).toEqual(mockUser);
    expect(mockPush).toHaveBeenCalledWith('/student/dashboard');
  });

  it('handles registration flow with pending approval', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    // Wait for initial mount to finish
    await waitFor(() => expect(result.current.loading).toBe(false));

    const mockPendingResponse = { pending_approval: true, message: 'Wait for admin approval' };
    (api.post as jest.Mock).mockResolvedValueOnce({
      data: mockPendingResponse
    });

    let regResult;
    await act(async () => {
      regResult = await result.current.register('teacher@example.com', 'password123', 'Teacher User', 'teacher');
    });

    expect(regResult).toEqual(mockPendingResponse);
    expect(api.post).toHaveBeenNthCalledWith(1, '/login/register', {
      email: 'teacher@example.com',
      password: 'password123',
      full_name: 'Teacher User',
      role: 'teacher'
    });

    // Verify auto-login was NOT triggered
    expect(window.localStorage.setItem).not.toHaveBeenCalled();
    expect(api.get).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('handles logout correctly', async () => {
    // Setup initial authenticated state
    localStorageMock['token'] = 'test-token';
    const mockUser = { id: 1, email: 'test@example.com', full_name: 'Test User', coins: 0, streak_days: 0, role: 'student' };
    (api.get as jest.Mock).mockResolvedValueOnce({ data: mockUser });

    const { result } = renderHook(() => useAuth(), { wrapper });

    // Wait for initial mount to finish
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.isAuthenticated).toBe(true);

    await act(async () => {
      result.current.logout();
    });

    expect(window.localStorage.removeItem).toHaveBeenCalledWith('token');
    expect(result.current.token).toBeNull();
    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(mockPush).toHaveBeenCalledWith('/login');
  });

  it('throws an error when useAuth is used outside of AuthProvider', () => {
    // Suppress console.error from React about unhandled errors in render
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => renderHook(() => useAuth())).toThrow('useAuth must be used within AuthProvider');

    consoleSpy.mockRestore();
  });
});
