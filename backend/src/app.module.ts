import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DriversModule } from './drivers/drivers.module';
import { ClickhouseModule } from './clickhouse/clickhouse.module';
import { StandingsModule } from './standings/standings.module';
import { AuthModule } from './auth/auth.module';
import { SessionsModule } from './sessions/sessions.module';
import { ChampionshipModule } from './championship/championship.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>(
          'MONGODB_URI',
          'mongodb://localhost:27017/f1analytics',
        ),
      }),
    }),
    DriversModule,
    ClickhouseModule,
    StandingsModule,
    AuthModule,
    SessionsModule,
    ChampionshipModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
