import type { Request, Response } from "express";
import app from "../src/server.js";

export default function handler(request: Request, response: Response) {
  const requestUrl = request.url ?? "/";
  if (requestUrl !== "/api" && !requestUrl.startsWith("/api/")) {
    request.url = `/api${requestUrl.startsWith("/") ? requestUrl : `/${requestUrl}`}`;
  }
  return app(request, response);
}
