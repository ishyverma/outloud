import { auth } from '@/lib/server/auth';

const handle = (req: Request) => auth().handler(req);
export const GET = handle;
export const POST = handle;
