import { Module } from '@nestjs/common';
import { ClickhouseModule } from '../clickhouse/clickhouse.module';
import { StandingsController } from './standings.controller';

@Module({
  imports: [ClickhouseModule],
  controllers: [StandingsController],
})
export class StandingsModule {}
