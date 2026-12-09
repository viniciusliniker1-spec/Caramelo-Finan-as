import { handleWebhook } from '../server/wa-core.mjs';
export const GET = r => handleWebhook(r, process.env);
export const POST = r => handleWebhook(r, process.env);
