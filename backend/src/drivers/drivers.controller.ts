import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { DriversService } from './drivers.service';
import { CreateDriverDto } from './dto/create-driver.dto';

// No guards here at all — JwtAuthGuard is registered globally (see
// AuthModule) and applies to every route, GET included, unless the route
// (or controller) is marked @Public(). Nothing in this controller opts out,
// so all four routes below now require a valid JWT.
@Controller('drivers')
export class DriversController {
  constructor(private readonly driversService: DriversService) {}

  @Post()
  create(@Body() dto: CreateDriverDto) {
    return this.driversService.create(dto);
  }

  @Get()
  findAll() {
    return this.driversService.findAll();
  }

  @Get(':driverId')
  findOne(@Param('driverId') driverId: string) {
    return this.driversService.findOne(driverId);
  }

  @Post(':driverId/season-stats')
  addSeasonStats(
    @Param('driverId') driverId: string,
    @Body() stats: { season: number; points: number; wins: number; team: string },
  ) {
    return this.driversService.addSeasonStats(driverId, stats);
  }
}
