import { Video } from '../models/video.model';

import { env } from '../config/env';

export const videoService = {
  getStableUrl(objectKey: string): string {
    const baseUrl = env.r2PublicUrl;
    return `${baseUrl}/${objectKey}`;
  },

  async getAllVideos(page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [videos, total] = await Promise.all([
      Video.find({ isPublic: true })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('uploadedBy', 'name avatarUrl'),
      Video.countDocuments({ isPublic: true }),
    ]);

    const formattedVideos = videos.map((video) => {
      const thumbnailUrl = this.getStableUrl(video.thumbnailKey);
      return formatVideoSummary(video, thumbnailUrl);
    });

    return {
      videos: formattedVideos,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  },

  async getVideoById(videoId: string) {
    const video = await Video.findByIdAndUpdate(
      videoId,
      { $inc: { views: 1 } },
      { new: true }
    ).populate('uploadedBy', 'name avatarUrl');

    if (!video) {
      const err: any = new Error('Video not found');
      err.statusCode = 404;
      throw err;
    }

    const thumbnailUrl = this.getStableUrl(video.thumbnailKey);
    return formatVideoDetail(video, thumbnailUrl);
  },

  async searchVideos(query: string, page: number, limit: number) {
    const skip = (page - 1) * limit;
    const regex = new RegExp(query, 'i');

    const searchCriteria = {
      isPublic: true,
      $or: [
        { title: { $regex: regex } },
        { description: { $regex: regex } },
        { tags: { $in: [regex] } },
      ],
    };

    const [videos, total] = await Promise.all([
      Video.find(searchCriteria)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('uploadedBy', 'name avatarUrl'),
      Video.countDocuments(searchCriteria),
    ]);

    const formattedVideos = videos.map((video) => {
      const thumbnailUrl = this.getStableUrl(video.thumbnailKey);
      return formatVideoSummary(video, thumbnailUrl);
    });

    return {
      videos: formattedVideos,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  },
};

const formatVideoSummary = (video: any, thumbnailUrl: string) => {
  return {
    id: video._id,
    title: video.title,
    description: video.description,
    thumbnailUrl,
    duration: video.duration,
    views: video.views,
    uploadedBy: video.uploadedBy,
    createdAt: video.createdAt,
  };
};

const formatVideoDetail = (video: any, thumbnailUrl: string) => {
  const streams: any = {
    original: videoService.getStableUrl(video.videoKey)
  };
  
  if (video.video360Key) streams['360p'] = videoService.getStableUrl(video.video360Key);
  if (video.video480Key) streams['480p'] = videoService.getStableUrl(video.video480Key);
  if (video.video720Key) streams['720p'] = videoService.getStableUrl(video.video720Key);

  return {
    id: video._id,
    title: video.title,
    description: video.description,
    thumbnailUrl,
    availableQualities: video.availableQualities && video.availableQualities.length > 0 ? video.availableQualities : ['original'],
    streams,
    duration: video.duration,
    tags: video.tags,
    category: video.category,
    views: video.views,
    uploadedBy: video.uploadedBy,
    createdAt: video.createdAt,
  };
};
