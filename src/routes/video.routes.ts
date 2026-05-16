import { Router } from 'express';
import { getVideos, getVideo, searchVideos } from '../controllers/video.controller';

const router = Router();

router.get('/', getVideos);
router.get('/search', searchVideos);
router.get('/:id', getVideo);

export default router;
