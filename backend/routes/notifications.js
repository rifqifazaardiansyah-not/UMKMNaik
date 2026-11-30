import express from 'express';
const router = express.Router();

// TODO: Implement Notifications
router.get('/', (req, res) => {
  res.json({ message: 'Notifications endpoint - Coming soon' });
});

export default router;
