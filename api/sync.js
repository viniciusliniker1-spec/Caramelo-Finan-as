import { handleSync } from '../server/sync-core.mjs';
export async function GET(request) { return handleSync(request, process.env); }
