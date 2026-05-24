import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { JwtPayload, MemberStatus } from '../../types';
@Injectable()
export class MemberAuthGuard extends AuthGuard('jwt') implements CanActivate {
  handleRequest<TUser extends JwtPayload>(err: Error | null, user: TUser): TUser {
    if (err || !user) {
      throw new UnauthorizedException('Invalid or expired token');
    }
    if (user.type !== 'member') {
      throw new ForbiddenException('Member access only');
    }
    return user;
  }
}
