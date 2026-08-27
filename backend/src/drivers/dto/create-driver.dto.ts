import { IsString, IsOptional, IsNumber } from 'class-validator';

export class CreateDriverDto {
  @IsString()
  driverId: string;

  @IsString()
  fullName: string;

  @IsString()
  @IsOptional()
  nationality?: string;

  @IsString()
  @IsOptional()
  dateOfBirth?: string;

  @IsString()
  @IsOptional()
  currentTeam?: string;

  @IsNumber()
  @IsOptional()
  permanentNumber?: number;
}
