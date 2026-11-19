import { handleLogin } from '../server/sync-core.mjs';
export async function POST(request) { return handleLogin(request, process.env); }
