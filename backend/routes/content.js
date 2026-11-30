import express from 'express';
const router = express.Router();

// TODO: Implement AI Content Generator
router.get('/', (req, res) => {
  res.json({ message: 'AI Content endpoint - Coming soon' });
});

router.post('/generate', (req, res) => {
  res.json({ message: 'Generate content - Coming soon' });
});

export default router;
