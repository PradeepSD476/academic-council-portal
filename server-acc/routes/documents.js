import express from 'express';
import { checkAuth } from '../middlewares/checkAuth.js';
import { checkDocumentsAdmin } from '../middlewares/checkDocumentsAdmin.js';
import {
  createDocument,
  deleteDocument,
  listDocuments,
  updateDocument,
} from '../controllers/documentsController.js';

const router = express.Router();

router.get('/documents', checkAuth, listDocuments);
router.post('/documents', checkAuth, checkDocumentsAdmin, createDocument);
router.patch('/documents/:id', checkAuth, checkDocumentsAdmin, updateDocument);
router.delete('/documents/:id', checkAuth, checkDocumentsAdmin, deleteDocument);

export default router;
