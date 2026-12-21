const express = require('express');
const router = express.Router();
const authService = require('../services/authService');

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { email, password, mobile, brandName, categorySlug } = req.body;
    const result = await authService.register({ email, password, mobile, brandName, categorySlug });
    res.status(201).json({ data: result });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await authService.login(email, password);
    res.json({ data: result });
  } catch (err) {
    next(err);
  }
});

module.exports = router;