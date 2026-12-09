import express from 'express';
import { changeRole, getMe, getUsers } from '../controllers/userController.js';
import { checkOnlySuperAdmin, checkSuperAdmin } from '../middlewares/checkSuperAdmin.js';
import { checkAuth } from '../middlewares/checkAuth.js';
import { getProfilePhoto } from '../controllers/profileController.js';
import { getPublicProfile } from '../controllers/publicProfileController.js';

const router = express.Router();

router.patch('/users/:id', checkAuth, checkOnlySuperAdmin, changeRole);
router.get('/users', checkAuth, checkSuperAdmin, getUsers);
router.get('/users/:id/photo', checkAuth, getProfilePhoto);
router.get('/users/:id/profile', checkAuth, getPublicProfile);
router.get('/getuser/me', checkAuth, getMe);

export default router;
