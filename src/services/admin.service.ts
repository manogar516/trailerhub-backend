import { PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { s3Client } from '../config/r2';
import { env } from '../config/env';
import { Video } from '../models/video.model';
import { videoService } from './video.service';

export const adminService = {
  async createVideoWithUpload(files: any, body: any, adminUserId: string) {
    if (!files || !files.thumbnail || !files.video) {
      const err: any = new Error('Both thumbnail and video files are required');
      err.statusCode = 400;
      throw err;
    }

    const thumbnailFile = files.thumbnail[0];
    const videoFile = files.video[0];
    const video360File = files.video360?.[0];
    const video480File = files.video480?.[0];
    const video720File = files.video720?.[0];

    const timestamp = Date.now();
    const thumbnailKey = `thumbnails/${timestamp}-${thumbnailFile.originalname.replace(/\s+/g, '_')}`;
    const videoKey = `videos/${timestamp}-original-${videoFile.originalname.replace(/\s+/g, '_')}`;

    let video360Key: string | undefined;
    let video480Key: string | undefined;
    let video720Key: string | undefined;

    const availableQualities = ["original"];
    let totalVideoSize = videoFile.size || 0;

    const uploadCommands = [
      s3Client.send(new PutObjectCommand({
        Bucket: env.r2BucketName,
        Key: thumbnailKey,
        Body: thumbnailFile.buffer,
        ContentType: thumbnailFile.mimetype,
      })),
      s3Client.send(new PutObjectCommand({
        Bucket: env.r2BucketName,
        Key: videoKey,
        Body: videoFile.buffer,
        ContentType: videoFile.mimetype,
      }))
    ];

    if (video360File) {
      video360Key = `videos/${timestamp}-360p-${video360File.originalname.replace(/\s+/g, '_')}`;
      availableQualities.push("360p");
      totalVideoSize += video360File.size || 0;
      uploadCommands.push(s3Client.send(new PutObjectCommand({
        Bucket: env.r2BucketName,
        Key: video360Key,
        Body: video360File.buffer,
        ContentType: video360File.mimetype,
      })));
    }

    if (video480File) {
      video480Key = `videos/${timestamp}-480p-${video480File.originalname.replace(/\s+/g, '_')}`;
      availableQualities.push("480p");
      totalVideoSize += video480File.size || 0;
      uploadCommands.push(s3Client.send(new PutObjectCommand({
        Bucket: env.r2BucketName,
        Key: video480Key,
        Body: video480File.buffer,
        ContentType: video480File.mimetype,
      })));
    }

    if (video720File) {
      video720Key = `videos/${timestamp}-720p-${video720File.originalname.replace(/\s+/g, '_')}`;
      availableQualities.push("720p");
      totalVideoSize += video720File.size || 0;
      uploadCommands.push(s3Client.send(new PutObjectCommand({
        Bucket: env.r2BucketName,
        Key: video720Key,
        Body: video720File.buffer,
        ContentType: video720File.mimetype,
      })));
    }

    await Promise.all(uploadCommands);

    let parsedTags: string[] = [];
    if (body.tags) {
      if (typeof body.tags === 'string') {
        try {
          // In case it's stringified JSON array
          parsedTags = JSON.parse(body.tags);
        } catch (e) {
          // Comma separated fallback
          parsedTags = body.tags.split(',').map((t: string) => t.trim());
        }
      } else if (Array.isArray(body.tags)) {
        parsedTags = body.tags;
      }
    }

    let parsedCategories: string[] = [];
    if (body.category) {
      if (typeof body.category === 'string') {
        try {
          parsedCategories = JSON.parse(body.category);
        } catch (e) {
          parsedCategories = body.category.split(',').map((t: string) => t.trim());
        }
      } else if (Array.isArray(body.category)) {
        parsedCategories = body.category;
      }
    }

    const video = await Video.create({
      title: body.title,
      description: body.description,
      thumbnailKey,
      videoKey,
      sourceVideoKey: videoKey,
      video360Key,
      video480Key,
      video720Key,
      availableQualities,
      duration: parseInt(body.duration) || 0,
      tags: parsedTags,
      category: parsedCategories,
      sourceVideoSizeBytes: totalVideoSize,
      thumbnailSizeBytes: thumbnailFile.size || 0,
      mimeType: videoFile.mimetype,
      originalFilename: videoFile.originalname,
      uploadStatus: 'ready',
      visibility: body.visibility || 'public',
      uploadedBy: adminUserId,
      isPublic: body.visibility === 'private' ? false : true,
    });

    return {
      ...video.toObject(),
      thumbnailUrl: videoService.getStableUrl(thumbnailKey)
    };
  },

  async getVideos(query: any) {
    const page = parseInt(query.page) || 1;
    const limit = parseInt(query.limit) || 10;
    const skip = (page - 1) * limit;

    const filter: any = {};
    if (query.q) {
      filter.title = { $regex: query.q, $options: 'i' };
    }
    if (query.category) {
      filter.category = { $in: Array.isArray(query.category) ? query.category : [query.category] };
    }
    if (query.visibility) {
      filter.visibility = query.visibility;
    }
    if (query.uploadStatus) {
      filter.uploadStatus = query.uploadStatus;
    }

    const sortDir = query.sort === 'oldest' ? 1 : -1;

    const videos = await Video.find(filter)
      .sort({ createdAt: sortDir })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await Video.countDocuments(filter);

    return {
      videos: videos.map(v => ({
        ...v,
        thumbnailUrl: videoService.getStableUrl(v.thumbnailKey)
      })),
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  },

  async updateVideo(id: string, body: any) {
    const video = await Video.findById(id);
    if (!video) throw Object.assign(new Error('Video not found'), { statusCode: 404 });

    if (body.title) video.title = body.title;
    if (body.description) video.description = body.description;
    if (body.category) video.category = Array.isArray(body.category) ? body.category : [body.category];
    if (body.visibility) {
      video.visibility = body.visibility;
      video.isPublic = body.visibility === 'public';
    }

    await video.save();
    return {
      ...video.toObject(),
      thumbnailUrl: videoService.getStableUrl(video.thumbnailKey)
    };
  },

  async deleteVideo(id: string) {
    const video = await Video.findById(id);
    if (!video) throw Object.assign(new Error('Video not found'), { statusCode: 404 });

    if (video.thumbnailKey) {
      await s3Client.send(new DeleteObjectCommand({
        Bucket: env.r2BucketName,
        Key: video.thumbnailKey,
      })).catch(e => console.error('Failed to delete thumbnail:', e));
    }

    const sourceKey = video.sourceVideoKey || video.videoKey;
    if (sourceKey) {
      await s3Client.send(new DeleteObjectCommand({
        Bucket: env.r2BucketName,
        Key: sourceKey,
      })).catch(e => console.error('Failed to delete video:', e));
    }

    await video.deleteOne();
    return { success: true };
  },

  async getDashboardStats() {
    const totalVideos = await Video.countDocuments();
    
    const categoryStats = await Video.aggregate([
      { $unwind: "$category" },
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    const storageStats = await Video.aggregate([
      { 
        $group: { 
          _id: null, 
          totalBytes: { $sum: { $add: [{ $ifNull: ["$sourceVideoSizeBytes", 0] }, { $ifNull: ["$thumbnailSizeBytes", 0] }] } } 
        } 
      }
    ]);
    const totalStorageBytes = storageStats.length > 0 ? storageStats[0].totalBytes : 0;

    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const uploadsThisWeek = await Video.countDocuments({ createdAt: { $gte: oneWeekAgo } });

    const readyCount = await Video.countDocuments({ uploadStatus: 'ready' });
    const processingCount = await Video.countDocuments({ uploadStatus: 'processing' });

    return {
      totalVideos,
      totalStorageBytes,
      uploadsThisWeek,
      categoryDistribution: categoryStats.map(c => ({ name: c._id, value: c.count })),
      readyCount,
      processingCount
    };
  }
};
