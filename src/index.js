import 'dotenv/config';
import { createDatabase } from './database.js';
import { createApp } from './app.js';

const db = createDatabase();
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '0.0.0.0';
const server = createApp(db).listen(port, host, () => {
  console.log(`Inventra berjalan di http://${host}:${port}`);
});
function stop() { server.close(() => { db.close(); process.exit(0); }); }
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
