import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

// Attaches metadata to a route (or a whole controller) that JwtAuthGuard
// checks before enforcing auth. This is the opt-out half of "protect
// everything by default": the equivalent of an explicit permitAll() rule
// carved out of an otherwise deny-all Spring Security filter chain.
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
