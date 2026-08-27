import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { ExtractJwt, Strategy } from 'passport-jwt';

// This is the Nest/Passport equivalent of a Spring Security
// OncePerRequestFilter + AuthenticationProvider combined: passport-jwt pulls
// the token out of the Authorization header, verifies its signature and
// expiry against JWT_SECRET, and — only if that succeeds — calls validate()
// below with the decoded payload. JwtAuthGuard (in ../guards) is what
// actually triggers this strategy per-route; this class just defines *how*
// a token is checked once the guard decides to check one.
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET', 'dev-secret-change-me'),
    });
  }

  // Whatever this returns becomes `req.user` — the stateless stand-in for
  // Spring's SecurityContextHolder.getContext().getAuthentication(). We
  // don't hit the DB here on every request (no user lookup) since the
  // signed payload itself is trusted proof of identity for this token's
  // lifetime.
  validate(payload: { sub: string; email: string }) {
    return { userId: payload.sub, email: payload.email };
  }
}
