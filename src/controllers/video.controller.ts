import { Request, Response, NextFunction } from 'express';
import { videoService } from '../services/video.service';

export const getVideos = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;

    const result = await videoService.getAllVideos(page, limit);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const getVideo = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const videoId = req.params.id as string;
    const result = await videoService.getVideoById(videoId);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const searchVideos = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = (req.query.q as string) || '';
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;

    if (!query) {
      res.json({
        success: true,
        data: { videos: [], total: 0, page, totalPages: 0 },
      });
      return;
    }

    const result = await videoService.searchVideos(query, page, limit);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};
