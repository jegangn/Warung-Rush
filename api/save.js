// Vercel Function: /api/save. The work is in server/save-handler.js.
import { neon } from '@neondatabase/serverless';
import { makeHandler } from '../server/save-handler.js';

const handle = makeHandler(process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null);

export default { fetch: handle };
