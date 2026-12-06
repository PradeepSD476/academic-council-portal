import express from 'express';
import {
  getAllRoadmaps,
  getRoadmapBySlug,
  getChapter,
  createRoadmap,
  updateRoadmap,
  deleteRoadmap,
  createSection,
  updateSection,
  deleteSection,
  createChapter,
  updateChapter,
  deleteChapter,
} from '../controllers/roadmapController.js';
import { checkAuth } from '../middlewares/checkAuth.js';
import { optionalAuth } from '../middlewares/optionalAuth.js';
import { checkRoadmapAdmin } from '../middlewares/checkRoadmapAdmin.js';

const router = express.Router();

// Public / Student Read Routes
router.get('/roadmaps', optionalAuth, getAllRoadmaps);
router.get('/roadmaps/:slug', optionalAuth, getRoadmapBySlug);
router.get('/roadmaps/chapters/:chapterId', optionalAuth, getChapter);

// Admin Management Routes
router.post('/roadmaps', checkAuth, checkRoadmapAdmin, createRoadmap);
router.put('/roadmaps/:id', checkAuth, checkRoadmapAdmin, updateRoadmap);
router.delete('/roadmaps/:id', checkAuth, checkRoadmapAdmin, deleteRoadmap);

router.post('/roadmaps/sections', checkAuth, checkRoadmapAdmin, createSection);
router.put('/roadmaps/sections/:id', checkAuth, checkRoadmapAdmin, updateSection);
router.delete('/roadmaps/sections/:id', checkAuth, checkRoadmapAdmin, deleteSection);

router.post('/roadmaps/chapters', checkAuth, checkRoadmapAdmin, createChapter);
router.put('/roadmaps/chapters/:id', checkAuth, checkRoadmapAdmin, updateChapter);
router.delete('/roadmaps/chapters/:id', checkAuth, checkRoadmapAdmin, deleteChapter);

export default router;
