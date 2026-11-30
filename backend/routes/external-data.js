import express from 'express';
const router = express.Router();

// TODO: Implement External Data Management
router.get('/', (req, res) => {
  res.json({ message: 'External data endpoint - Coming soon' });
});

export default router;
