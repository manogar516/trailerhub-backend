import app from './app';
import { env } from './config/env';
import { connectDB } from './config/db';
import { logger } from './utils/logger';

const startServer = async () => {
  // Connect to Database
  await connectDB();

  // Start Express Server
  const port = env.port;
  app.listen(port, () => {
    logger.info(`Server is running on port ${port}`);
  });
};

startServer();
