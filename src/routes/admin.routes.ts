import { Router } from 'express';
import multer from 'multer';
import { uploadVideo, getVideos, updateVideo, deleteVideo, getDashboardStats, getProfile, updateProfile, changePassword, getPreferences, updatePreferences, clearFailedUploads, revokeSessions } from '../controllers/admin.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { requireAdmin } from '../middleware/admin.middleware';

const router = Router();

const storage = multer.memoryStorage();
const upload = multer({ storage });

router.use(requireAuth, requireAdmin);

router.post(
  '/upload',
  upload.fields([
    { name: 'thumbnail', maxCount: 1 },
    { name: 'video', maxCount: 1 },
    { name: 'video360', maxCount: 1 },
    { name: 'video480', maxCount: 1 },
    { name: 'video720', maxCount: 1 },
  ]),
  uploadVideo
);

router.get('/videos', getVideos);
router.put('/videos/:id', updateVideo);
router.delete('/videos/:id', deleteVideo);
router.get('/dashboard', getDashboardStats);

// Settings Endpoints
router.get('/profile', getProfile);
router.patch('/profile', upload.single('avatar'), updateProfile);
router.patch('/change-password', changePassword);

router.get('/preferences', getPreferences);
router.patch('/preferences', updatePreferences);

router.delete('/videos/failed', clearFailedUploads);
router.post('/revoke-sessions', revokeSessions);

export default router;
