export interface DriverStanding {
  position: number;
  points: number;
  wins: number;
  driverName: string;
  driverCode: string | null;
  constructorName: string;
}

export interface ConstructorStanding {
  position: number;
  points: number;
  wins: number;
  constructorName: string;
  nationality: string;
}
