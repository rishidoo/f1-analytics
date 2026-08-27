import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

// AuthGuard('jwt') wires this guard to the strategy registered under the
// name 'jwt' (passport-jwt's default) — i.e. JwtStrategy. This guard is
// registered globally (see AuthModule's APP_GUARD provider), so it runs on
// every route by default — the equivalent of a Spring Security filter
// chain rule with authenticated() as the default and permitAll() carved
// out for specific routes, rather than protecting endpoints one at a time.
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext) {
    // getAllAndOverride checks the handler (method) first, then falls back
    // to the class — so @Public() works whether it's on one route or on
    // an entire controller (e.g. AuthController).
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      IS_PUBLIC_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (isPublic) {
      return true;
    }
    return super.canActivate(context);
  }
}
