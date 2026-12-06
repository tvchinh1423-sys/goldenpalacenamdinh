import { GET as handleGet, PUT as handlePut } from '../route';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req) {
  return handleGet(req);
}

export async function PUT(req) {
  return handlePut(req);
}

export async function POST(req) {
  return handlePut(req);
}
