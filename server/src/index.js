import { createApp } from './app.js';
import { DEMO, LOCAL_ONLY, PORT } from './config.js';
import { openDb } from './db.js';

const db = openDb();
const server = createApp(db).listen(PORT, LOCAL_ONLY ? '127.0.0.1' : undefined, err => {
  if (err) {
    console.error(err.code === 'EADDRINUSE' ? `Port ${PORT} is busy. Close the other server, or change PORT in .env.` : err);
    process.exit(1);
  }
  console.log(`Server on http://localhost:${PORT}`);
  if (DEMO) console.log('Demo mode: anybody can open the sample accounts. Never use this with real people.');
  if (!db.get('SELECT COUNT(*) AS n FROM orgs').n) console.log('The database is empty. Run: npm run seed');
});

const stop = () => { server.closeAllConnections(); server.close(() => { db.close(); process.exit(0); }); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
