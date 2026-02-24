import { NextResponse } from "next/server";

export async function GET() {
  // Check if server-side API key is configured
  const hasServerKey = !!process.env.OPENAI_API_KEY;
  
  return NextResponse.json({ hasServerKey });
}
