import express from 'express';
import signedURL from '../controllers/uploadController.js';
import { checkUploadAuth } from '../middlewares/checkUploadAuth.js';
import { checkAuth } from '../middlewares/checkAuth.js';

const router = express.Router();

router.post('/upload/get-upload-url', checkAuth, checkUploadAuth, signedURL);

export default router