import Cookies from 'js-cookie';

const TOKEN_KEY = 'auth_token';

// Always use secure cookies in production, optional in development
const isSecure = process.env.NODE_ENV === 'production' || (typeof window !== 'undefined' && window.location.protocol === 'https:');

export const getToken = (): string | null => {
  return Cookies.get(TOKEN_KEY) || null;
};

export const setToken = (token: string) => {
  Cookies.set(TOKEN_KEY, token, {
    secure: isSecure,
    sameSite: 'strict',
    path: '/',
    // Optional: expires: 7 // Token expires in 7 days
  });
};

export const removeToken = () => {
  Cookies.remove(TOKEN_KEY, { path: '/' });
};
