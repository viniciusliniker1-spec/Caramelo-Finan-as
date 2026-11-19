// Cloudflare Worker (opcional): serve os arquivos do app e a API.
import { route } from './sync-core.mjs';
export default { async fetch(request, env) { return (await route(request, env)) || env.ASSETS.fetch(request); } };
