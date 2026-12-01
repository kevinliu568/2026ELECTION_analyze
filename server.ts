import { serveDir } from "jsr:@std/http/file-server";
const root = new URL(".", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const decodedRoot = decodeURIComponent(root);
Deno.serve({ port: 8765 }, (req) => serveDir(req, { fsRoot: decodedRoot, quiet: true }));