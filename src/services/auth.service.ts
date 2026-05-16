import bcrypt from 'bcrypt';
import { OAuth2Client } from 'google-auth-library';
import { User, IUser } from '../models/user.model';
import { generateToken } from '../utils/jwt';
import { env } from '../config/env';
import { RegisterInput, LoginInput, GoogleAuthInput } from '../validators/auth.validator';
import { videoService } from './video.service';

const client = new OAuth2Client(env.googleClientId);

export const authService = {
  async registerUser(data: RegisterInput) {
    const existingUser = await User.findOne({ email: data.email });
    if (existingUser) {
      const err: any = new Error('Email already in use');
      err.statusCode = 400;
      throw err;
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(data.password, salt);

    const user = await User.create({
      name: data.name,
      email: data.email,
      passwordHash,
    });

    const token = generateToken({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    });

    return { user: formatUserResponse(user), token };
  },

  async loginUser(data: LoginInput) {
    const user = await User.findOne({ email: data.email });
    if (!user || !user.passwordHash) {
      const err: any = new Error('Invalid email or password');
      err.statusCode = 401;
      throw err;
    }

    const isMatch = await bcrypt.compare(data.password, user.passwordHash);
    if (!isMatch) {
      const err: any = new Error('Invalid email or password');
      err.statusCode = 401;
      throw err;
    }

    const token = generateToken({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    });

    return { user: formatUserResponse(user), token };
  },

  async googleLogin(data: GoogleAuthInput) {
    try {
      const ticket = await client.verifyIdToken({
        idToken: data.idToken,
        audience: env.googleClientId,
      });

      const payload = ticket.getPayload();
      if (!payload || !payload.email) {
        throw new Error('Invalid Google payload');
      }

      let user = await User.findOne({ email: payload.email });

      if (user) {
        if (!user.googleId) {
          user.googleId = payload.sub;
          if (!user.avatarUrl && payload.picture) {
            user.avatarUrl = payload.picture;
          }
          await user.save();
        }
      } else {
        user = await User.create({
          name: payload.name || 'Unknown User',
          email: payload.email,
          googleId: payload.sub,
          avatarUrl: payload.picture,
        });
      }

      const token = generateToken({
        userId: user._id.toString(),
        email: user.email,
        role: user.role,
      });

      return { user: formatUserResponse(user), token };
    } catch (error) {
      const err: any = new Error('Invalid Google token');
      err.statusCode = 401;
      throw err;
    }
  },
};

const formatUserResponse = (user: IUser) => {
  let avatarUrl = user.avatarUrl;
  
  // If avatarUrl exists and is an R2 asset (contains /avatars/) but has an outdated domain
  if (avatarUrl && avatarUrl.includes('/avatars/') && !avatarUrl.startsWith('http://lh3.googleusercontent.com')) {
    const keyMatch = avatarUrl.split('.dev/')[1] || avatarUrl.split('avatars/')[1];
    if (keyMatch) {
      const key = keyMatch.startsWith('avatars/') ? keyMatch : `avatars/${keyMatch}`;
      avatarUrl = videoService.getStableUrl(key);
    }
  }

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    avatarUrl: avatarUrl,
  };
};
