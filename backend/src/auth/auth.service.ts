import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from './schemas/user.schema';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

// bcrypt's "cost factor" — how many times the hashing round runs internally.
// Higher = slower to compute = more expensive for an attacker to brute-force
// a leaked hash. 10 is bcrypt's own sane default (comparable to using
// BCryptPasswordEncoder() with no args in Spring Security).
const SALT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<{ email: string }> {
    const existing = await this.userModel.findOne({ email: dto.email }).exec();
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    // Hash before saving — the DB never sees the plaintext password. bcrypt
    // generates and embeds its own random salt in the output hash, so we
    // don't need to store a separate salt column.
    const passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
    const user = new this.userModel({ email: dto.email, passwordHash });
    await user.save();

    return { email: user.email };
  }

  async login(dto: LoginDto): Promise<{ access_token: string }> {
    const user = await this.userModel.findOne({ email: dto.email }).exec();
    // Same generic error for "no such user" and "wrong password" — being
    // specific here would let an attacker enumerate which emails are
    // registered, which is exactly what Spring Security's default
    // "Bad credentials" message also avoids.
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordMatches = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // The JWT payload becomes `req.user` (via JwtStrategy.validate) on every
    // future request that presents this token — this is the stateless
    // equivalent of Spring Security's SecurityContext, except nothing is
    // held in server-side session memory: the token itself carries the
    // identity, signed so it can't be tampered with.
    const payload = { sub: user._id.toString(), email: user.email };
    return { access_token: this.jwtService.sign(payload) };
  }
}
