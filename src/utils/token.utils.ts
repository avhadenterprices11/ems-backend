import jwt, { Secret, SignOptions } from 'jsonwebtoken';
import type { JWTPayload } from '../interfaces/user.interface';

const SECRET_KEY: Secret = (process.env.JWT_SECRET ?? 'your-secret-key-change-in-production') as Secret;
const EXPIRES_IN: SignOptions['expiresIn'] = (process.env.JWT_EXPIRES_IN ?? '7d') as SignOptions['expiresIn'];

export class TokenUtils {
  static createAccessToken(payload: JWTPayload): string {
    const options: SignOptions = { expiresIn: EXPIRES_IN };
    return jwt.sign(payload as object, SECRET_KEY, options);
  }

  static verifyAccessToken(token: string): JWTPayload | null {
    try {
      return jwt.verify(token, SECRET_KEY) as JWTPayload;
    } catch {
      return null;
    }
  }
}
