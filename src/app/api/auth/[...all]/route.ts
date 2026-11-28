import { getAuth } from "@/app/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

export async function GET(req: Request) {
  const auth = await getAuth();
  const { GET: handleGet } = toNextJsHandler(auth);
  return handleGet(req);
}

export async function POST(req: Request) {
  const auth = await getAuth();
  const { POST: handlePost } = toNextJsHandler(auth);
  return handlePost(req);
}