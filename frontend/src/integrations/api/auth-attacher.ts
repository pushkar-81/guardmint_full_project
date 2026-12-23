import { createMiddleware } from "@tanstack/react-start";
import { api } from "./client";

export const attachApiAuth = createMiddleware({ type: "function" }).client(async ({ next }) => {
  const { data } = await api.auth.getSession();
  const token = data.session?.access_token;
  return next({
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
});
