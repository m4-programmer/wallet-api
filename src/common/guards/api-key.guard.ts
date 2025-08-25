import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const configured = process.env.API_KEY;
    if (!configured) return true; // allow when not configured
    const incoming = req.headers['x-api-key'];
    if (incoming && incoming === configured) return true;
    throw new UnauthorizedException('Invalid or missing API key');
  }
}
