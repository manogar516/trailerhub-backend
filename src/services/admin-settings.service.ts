import { User } from '../models/user.model';
import { Video } from '../models/video.model';
import { s3Client } from '../config/r2';
import { env } from '../config/env';
import { PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { videoService } from './video.service';

export const adminSettingsService = {
  async updateProfile(userId: string, body: any, file?: any) {
    const user = await User.findById(userId);
    if (!user) {
      const err: any = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    if (body.name) {
      user.name = body.name;
    }

    if (file) {
      const timestamp = Date.now();
      const avatarKey = `avatars/${timestamp}-${file.originalname.replace(/\s+/g, '_')}`;
      
      await s3Client.send(new PutObjectCommand({
        Bucket: env.r2BucketName,
        Key: avatarKey,
        Body: file.buffer,
        ContentType: file.mimetype,
      }));

      // If existing avatar exists and is an R2 key (not Google Avatar URL)
      if (user.avatarUrl && !user.avatarUrl.startsWith('http')) {
        await s3Client.send(new DeleteObjectCommand({
          Bucket: env.r2BucketName,
          Key: user.avatarUrl,
        })).catch(e => console.error('Failed to delete old avatar:', e));
      }

      user.avatarUrl = videoService.getStableUrl(avatarKey);
    } else if (body.removeAvatar === 'true') {
      if (user.avatarUrl && !user.avatarUrl.startsWith('http')) {
        // Extract key from URL if needed, but in our db we might be storing full url now
        const keyMatch = user.avatarUrl.split('.dev/')[1];
        if (keyMatch) {
          await s3Client.send(new DeleteObjectCommand({
            Bucket: env.r2BucketName,
            Key: keyMatch,
          })).catch(e => console.error('Failed to delete avatar:', e));
        }
      }
      user.avatarUrl = undefined;
    }

    await user.save();
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatarUrl: formatAvatarUrl(user.avatarUrl)
    };
  },

  async changePassword(userId: string, body: any) {
    const { currentPassword, newPassword } = body;
    const user = await User.findById(userId);
    if (!user) {
      const err: any = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    if (!user.passwordHash) {
      const err: any = new Error('User uses OAuth. Cannot change password directly.');
      err.statusCode = 400;
      throw err;
    }

    const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isValid) {
      const err: any = new Error('Incorrect current password');
      err.statusCode = 400;
      throw err;
    }

    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    await user.save();

    return { success: true, message: 'Password updated successfully' };
  },

  async getPreferences(userId: string) {
    const user = await User.findById(userId).select('preferences');
    if (!user) {
      const err: any = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }
    return user.preferences || {
      defaultVisibility: 'public',
      defaultCategory: 'Trailer',
      enableMultiQuality: false,
      autoPublish: true,
      preferredQuality: 'auto'
    };
  },

  async updatePreferences(userId: string, prefs: any) {
    const user = await User.findById(userId);
    if (!user) {
      const err: any = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    user.preferences = { ...user.preferences, ...prefs };
    await user.save();
    
    return user.preferences;
  },

  async clearFailedUploads() {
    const failedVideos = await Video.find({ uploadStatus: 'failed' });
    
    // Delete files from R2
    for (const video of failedVideos) {
      const deleteCommands = [];
      if (video.thumbnailKey) {
        deleteCommands.push(s3Client.send(new DeleteObjectCommand({ Bucket: env.r2BucketName, Key: video.thumbnailKey })));
      }
      if (video.sourceVideoKey) {
        deleteCommands.push(s3Client.send(new DeleteObjectCommand({ Bucket: env.r2BucketName, Key: video.sourceVideoKey })));
      }
      // Add other keys if they exist
      if (video.video360Key) deleteCommands.push(s3Client.send(new DeleteObjectCommand({ Bucket: env.r2BucketName, Key: video.video360Key })));
      if (video.video480Key) deleteCommands.push(s3Client.send(new DeleteObjectCommand({ Bucket: env.r2BucketName, Key: video.video480Key })));
      if (video.video720Key) deleteCommands.push(s3Client.send(new DeleteObjectCommand({ Bucket: env.r2BucketName, Key: video.video720Key })));

      await Promise.allSettled(deleteCommands);
    }

    // Delete from DB
    await Video.deleteMany({ uploadStatus: 'failed' });
    
    return { success: true, count: failedVideos.length };
  }
};

const formatAvatarUrl = (avatarUrl?: string) => {
  if (!avatarUrl) return undefined;
  
  // If it's an R2 asset (contains /avatars/) and not a Google URL
  if (avatarUrl.includes('/avatars/') && !avatarUrl.startsWith('http://lh3.googleusercontent.com')) {
    const keyMatch = avatarUrl.split('.dev/')[1] || avatarUrl.split('avatars/')[1];
    if (keyMatch) {
      const key = keyMatch.startsWith('avatars/') ? keyMatch : `avatars/${keyMatch}`;
      return videoService.getStableUrl(key);
    }
  }
  
  return avatarUrl;
};
