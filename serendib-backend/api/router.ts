import type { Request, Response } from "express";
import app from "../src/server.js";

export default function handler(request: Request, response: Response) {
  const url = new URL(request.url ?? "/", `https://${request.headers.host ?? "localhost"}`);
  const route = (url.searchParams.get("__path") ?? "").split("/").filter(Boolean).join("/");

  if (!route) {
    response.status(400).json({ success: false, message: "API route is required" });
    return;
  }

  const query = new URLSearchParams(url.searchParams);
  query.delete("__path");
  request.url = `/api/${route}${query.size ? `?${query.toString()}` : ""}`;

  return app(request, response);
}
