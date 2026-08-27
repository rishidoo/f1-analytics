import { Controller, Get, Param } from '@nestjs/common';
import { ChampionshipService } from './championship.service';
import { YearValidationPipe } from '../common/pipes/year-validation.pipe';

@Controller('championship')
export class ChampionshipController {
  constructor(private readonly championshipService: ChampionshipService) {}

  @Get('drivers/:season')
  getDriverStandings(@Param('season', YearValidationPipe) season: number) {
    return this.championshipService.getDriverStandings(season);
  }

  @Get('constructors/:season')
  getConstructorStandings(@Param('season', YearValidationPipe) season: number) {
    return this.championshipService.getConstructorStandings(season);
  }
}
