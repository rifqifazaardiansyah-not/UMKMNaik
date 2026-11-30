import express from 'express';
const router = express.Router();

// TODO: Implement AI Insights
router.get('/', (req, res) => {
  res.json({ message: 'AI Insights endpoint - Coming soon' });
});

router.post('/generate', (req, res) => {
  res.json({ message: 'Generate insight - Coming soon' });
});

export default router;
