import { NextResponse } from "next/server";

export function handleApiError(error: unknown, context: string) {
  // Structured logging for production (e.g., Datadog, Axiom, or Vercel Logs)
  console.error(`[API ERROR] in ${context}:`, {
    message: error instanceof Error ? error.message : "Unknown error",
    stack: error instanceof Error ? error.stack : undefined,
    timestamp: new Date().toISOString(),
  });

  return NextResponse.json(
    { error: "Internal Server Error", message: process.env.NODE_ENV === "development" ? (error as any).message : undefined },
    { status: 500 }
  );
}
