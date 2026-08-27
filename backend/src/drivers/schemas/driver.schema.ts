import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type DriverDocument = HydratedDocument<Driver>;

// Nested sub-document — this is the kind of shape that's awkward in a
// relational table (would need a separate "career_stats_by_season" table)
// but is natural in Mongo since it's just part of the driver document.
class SeasonStats {
  @Prop({ required: true })
  season: number;

  @Prop({ default: 0 })
  points: number;

  @Prop({ default: 0 })
  wins: number;

  @Prop()
  team: string;
}

@Schema({ timestamps: true })
export class Driver {
  // unique: true so findOneAndUpdate(..., { upsert: true }) can never create
  // two documents for the same driver on a rerun — Mongo enforces this with
  // an index rather than us having to check-then-write (which would race).
  @Prop({ required: true, unique: true })
  driverId: string; // e.g. "verstappen" (matches OpenF1/Ergast driver refs)

  @Prop({ required: true })
  fullName: string;

  @Prop()
  nationality: string;

  @Prop()
  dateOfBirth: string;

  @Prop()
  currentTeam: string;

  @Prop()
  permanentNumber: number;

  // Array of nested objects — varying length per driver, no schema migration
  // needed when a driver has a new season. This is where Mongo genuinely
  // wins over a rigid relational schema.
  @Prop({ type: [SeasonStats], default: [] })
  careerStats: SeasonStats[];

  // Free-form field for stuff like radio quotes, incident notes, trivia —
  // deliberately loose/unstructured, another good Mongo fit.
  @Prop({ type: Object, default: {} })
  extra: Record<string, any>;
}

export const DriverSchema = SchemaFactory.createForClass(Driver);
