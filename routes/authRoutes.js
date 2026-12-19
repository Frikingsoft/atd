
import express from 'express';

import {
    register,
    login,
    profile
} from '../controllers/authController.js';

import { protegerRuta } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', register);

router.post('/login', login);

router.get('/profile', protegerRuta, profile);

export default router;
