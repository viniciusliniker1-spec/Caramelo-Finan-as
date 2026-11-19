import { handleLogout } from '../server/sync-core.mjs';
export async function POST(request) { return handleLogout(request, process.env); }
