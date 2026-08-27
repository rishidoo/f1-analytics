import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

// Shared across every feature that takes a season/year: OpenF1 (sessions,
// race pace) only has data from 2023 onward, and even though Jolpica's
// championship data goes all the way back to 1950, we deliberately cap it
// at the same 2023-2026 range so every page in this app covers the same
// seasons — no page silently supporting years another page can't.
const MIN_YEAR = 2023;
const MAX_YEAR = 2026;

@Injectable()
export class YearValidationPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    const year = Number(value);
    if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) {
      throw new BadRequestException(
        `Value must be an integer between ${MIN_YEAR} and ${MAX_YEAR} (this app only covers those seasons)`,
      );
    }
    return year;
  }
}
