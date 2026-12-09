import { handleState } from '../server/wa-core.mjs';
export const GET = r => handleState(r, process.env);
export const PUT = r => handleState(r, process.env);
