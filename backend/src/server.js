import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import apiRoutes from './routes/api.js';
import v2Routes from './routes/v2.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use('/api', apiRoutes);
app.use('/api/v2', v2Routes);

app.listen(PORT, () => {
  console.log(`FuelGuard backend running on http://localhost:${PORT}`);
});
