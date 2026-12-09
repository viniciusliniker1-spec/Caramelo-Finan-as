import { handleCron } from '../server/wa-core.mjs';
export const GET = r => handleCron(r, process.env);
