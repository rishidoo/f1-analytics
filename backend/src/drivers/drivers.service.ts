import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Driver, DriverDocument } from './schemas/driver.schema';
import { CreateDriverDto } from './dto/create-driver.dto';

@Injectable()
export class DriversService {
  // Same idea as @Autowired-ing a Spring Data JPA repository — except
  // here it's a Mongoose Model, and there's no auto-generated query
  // methods from method names; you write queries more explicitly.
  constructor(
    @InjectModel(Driver.name) private driverModel: Model<DriverDocument>,
  ) {}

  async create(dto: CreateDriverDto): Promise<Driver> {
    const created = new this.driverModel(dto);
    return created.save();
  }

  async findAll(): Promise<Driver[]> {
    return this.driverModel.find().exec();
  }

  async findOne(driverId: string): Promise<Driver> {
    const driver = await this.driverModel.findOne({ driverId }).exec();
    if (!driver) {
      throw new NotFoundException(`Driver "${driverId}" not found`);
    }
    return driver;
  }

  // Upsert instead of insert because the ingest script is meant to be
  // rerunnable (e.g. re-run after a bug fix, or to pick up a session again).
  // findOneAndUpdate with upsert:true does "update if it exists, otherwise
  // create it" as a single atomic operation, so reruns update the existing
  // driver in place instead of throwing a duplicate-key error or creating
  // a second document for the same driver.
  async upsertByDriverId(
    driverId: string,
    data: Partial<Driver>,
  ): Promise<Driver> {
    return this.driverModel
      .findOneAndUpdate(
        { driverId },
        { $set: data },
        { new: true, upsert: true },
      )
      .exec();
  }

  async addSeasonStats(
    driverId: string,
    stats: { season: number; points: number; wins: number; team: string },
  ): Promise<Driver> {
    const driver = await this.driverModel
      .findOneAndUpdate(
        { driverId },
        { $push: { careerStats: stats } },
        { new: true },
      )
      .exec();
    if (!driver) {
      throw new NotFoundException(`Driver "${driverId}" not found`);
    }
    return driver;
  }
}
