import { auth } from '@/lib/auth/server';

export default auth.middleware({
  loginUrl: '/auth/signin',
});

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/applications/:path*',
    '/calendar/:path*',
    '/companies/:path*',
    '/reminders/:path*',
    '/documents/:path*',
    '/stats/:path*',
  ],
};
