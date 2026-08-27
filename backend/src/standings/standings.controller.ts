import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { ClickhouseService } from '../clickhouse/clickhouse.service';

@Controller('standings')
export class StandingsController {
  constructor(private readonly clickhouseService: ClickhouseService) {}

  @Get(':sessionKey')
  // ParseIntPipe runs before the handler body: it rejects non-numeric
  // sessionKey values with a 400 automatically, so getStandings() never
  // has to defend against a garbage/NaN session key reaching ClickHouse.
  getStandings(@Param('sessionKey', ParseIntPipe) sessionKey: number) {
    return this.clickhouseService.getStandings(sessionKey);
  }
}
