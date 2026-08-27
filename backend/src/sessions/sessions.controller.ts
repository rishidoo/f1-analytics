import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { SessionsService } from './sessions.service';
import { YearValidationPipe } from '../common/pipes/year-validation.pipe';

@Controller('sessions')
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  // GET /sessions?year=2024 — list of sessions for the "browse races" picker.
  // Declared before the :sessionKey route below purely for readability;
  // Nest matches these unambiguously regardless of order since one has an
  // extra path segment and the other doesn't.
  @Get()
  getSessionsByYear(@Query('year', YearValidationPipe) year: number) {
    return this.sessionsService.getSessionsByYear(year);
  }

  @Get(':sessionKey')
  // ParseIntPipe runs before the handler body: it rejects non-numeric
  // sessionKey values with a 400 automatically, so getSessionInfo() never
  // has to defend against a garbage/NaN session key.
  getSessionInfo(@Param('sessionKey', ParseIntPipe) sessionKey: number) {
    return this.sessionsService.getSessionInfo(sessionKey);
  }
}
