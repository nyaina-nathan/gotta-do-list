import { NextResponse } from "next/server";
import { AppError } from "@/libs/AppError";

type RouteContext = { params: Promise<Record<string, string>> };
type ApiHandler = (req: Request, ctx: RouteContext) => Promise<Response>;

export function withErrorHandler(handler: ApiHandler): ApiHandler {
  return async (req, ctx) => {
    try {
      return await handler(req, ctx);
    } catch (error) {
      if (error instanceof AppError) {
        return NextResponse.json(
          {
            title: error.title,
            status: error.status,
            origin: error.origin,
            message: error.message,
          },
          { status: error.status }
        );
      }

      return NextResponse.json(
        {
          title: "Internal Server Error",
          status: 500,
          origin: "server",
          message: "An unexpected error occurred",
        },
        { status: 500 }
      );
    }
  };
}
