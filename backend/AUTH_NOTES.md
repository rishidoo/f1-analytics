# JWT Auth — Notes

## What's protected

`JwtAuthGuard` is registered globally (`APP_GUARD` in
[auth.module.ts](src/auth/auth.module.ts)), so **every route in the app
requires a valid JWT by default** — `GET`s included. The only exceptions are
routes/controllers explicitly marked `@Public()`:

- `POST /auth/register` and `POST /auth/login` — the whole `AuthController`
  is `@Public()`, since you can't need a token to get one.

Everything else — `GET /drivers`, `GET /drivers/:driverId`,
`POST /drivers`, `POST /drivers/:driverId/season-stats`,
`GET /standings/:sessionKey`, even the root `GET /` — now requires
`Authorization: Bearer <token>`.

To add a new public route later, either put `@Public()` on that one handler
or on the whole controller (see `AuthController` for the controller-level
example) — don't reach for `@UseGuards` per-route, since the guard is
already on by default everywhere.

## Setup

Add this line to your `.env` (create `.env.example` alongside it with the
same key if you don't have one yet — this repo's permission rules blocked
writing dotfiles directly from the assistant that built this):

```
JWT_SECRET=replace-with-a-long-random-secret
```

Generate a real value with:

```
openssl rand -hex 32
```

If `JWT_SECRET` is unset, the app falls back to a hardcoded dev placeholder
(`dev-secret-change-me`) so local dev still boots — **never rely on that
outside your own machine**, since anyone who knows the placeholder can forge
tokens.

## How the flow works (Spring Security comparison)

- `POST /auth/register` — hashes the password with bcrypt
  (`AuthService.register`, [auth.service.ts](src/auth/auth.service.ts)) and
  saves `{ email, passwordHash }`. Equivalent to a `PasswordEncoder.encode()`
  call before `userRepository.save()`.
- `POST /auth/login` — looks up the user, `bcrypt.compare()`s the password,
  and on success signs a JWT (`JwtService.sign`) containing
  `{ sub: userId, email }`, expiring in 1h.
- On every subsequent request to a guarded route, `JwtAuthGuard`
  ([jwt-auth.guard.ts](src/auth/guards/jwt-auth.guard.ts)) runs before the
  controller method — same idea as a Spring Security filter in the chain.
  It delegates to `JwtStrategy`
  ([jwt.strategy.ts](src/auth/strategies/jwt.strategy.ts)), which verifies
  the token's signature and expiry against `JWT_SECRET` and decodes the
  payload. Whatever `JwtStrategy.validate()` returns becomes `req.user` —
  the stateless analog of `SecurityContextHolder`.
- Because the token itself is the proof of identity (signed, not looked up
  in a session store), there's no server-side session state to keep in sync
  across instances — this is what "stateless auth" buys you over
  session-cookie auth.

## Example curl commands

Register:

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"driver-fan@example.com","password":"correct-horse-battery"}'
```

Login (grab the `access_token` from the response):

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"driver-fan@example.com","password":"correct-horse-battery"}'
```

Call a protected write route with the token:

```bash
TOKEN="paste-the-access_token-value-here"

curl -X POST http://localhost:3000/drivers \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"driverId":"verstappen","fullName":"Max Verstappen","currentTeam":"Red Bull","permanentNumber":1}'
```

`GET`s need the same header now too — this used to be public but the guard
is global, so it's protected unless explicitly marked `@Public()`:

```bash
curl http://localhost:3000/drivers \
  -H "Authorization: Bearer $TOKEN"
```

Without the header (or with a bad/expired token) either request gets a
`401 Unauthorized` before the controller method ever runs.
