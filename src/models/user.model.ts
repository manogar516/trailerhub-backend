import mongoose, { Document, Schema } from 'mongoose';

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash?: string;
  googleId?: string;
  avatarUrl?: string;
  role: 'user' | 'admin';
  preferences?: {
    defaultVisibility: 'public' | 'private';
    defaultCategory: string;
    enableMultiQuality: boolean;
    autoPublish: boolean;
    preferredQuality: 'auto' | 'original' | '360p' | '480p' | '720p';
  };
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String },
    googleId: { type: String },
    avatarUrl: { type: String },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    preferences: {
      defaultVisibility: { type: String, enum: ['public', 'private'], default: 'public' },
      defaultCategory: { type: String, default: 'Trailer' },
      enableMultiQuality: { type: Boolean, default: false },
      autoPublish: { type: Boolean, default: true },
      preferredQuality: { type: String, enum: ['auto', 'original', '360p', '480p', '720p'], default: 'auto' }
    }
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>('User', userSchema);
