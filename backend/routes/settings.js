import express from 'express';
const router = express.Router();

// TODO: Implement Settings
router.get('/', (req, res) => {
  res.json({ message: 'Settings endpoint - Coming soon' });
});

export default router;
