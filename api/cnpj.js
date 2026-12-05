import { handleCnpj } from '../server/sync-core.mjs';
export async function GET(request) { return handleCnpj(request, process.env); }
