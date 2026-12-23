import type { Database } from "./types";

type Tables = Database["public"]["Tables"];
type TableName = keyof Tables;
type RowOf<T extends TableName> = Tables[T]["Row"];

type AuthUser = {
  id: string;
  email?: string;
  user_metadata?: { full_name?: string | null };
  identities?: { id: string }[];
};

type Session = {
  access_token: string;
  token_type?: string;
  expires_in?: number;
  user: AuthUser;
};

type AuthListener = (event: string, session: Session | null) => void;

const SESSION_KEY = "guardmint.session";
const RECOVERY_KEY = "guardmint.recovery";

function apiBase(): string {
  const fromVite = typeof import.meta !== "undefined" ? import.meta.env?.["VITE_API_URL"] : undefined;
  const fromProcess = typeof process !== "undefined" ? process.env?.["API_URL"] || process.env?.["VITE_API_URL"] : undefined;
  return String(fromVite || fromProcess || "http://127.0.0.1:3001").replace(/\/+$/, "");
}

function readSession(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

function writeSession(session: Session | null) {
  if (typeof window === "undefined") return;
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_KEY);
}

function readRecovery(): string | null {
  if (typeof window === "undefined") return null;
  const fromUrl = new URLSearchParams(window.location.search).get("token");
  if (fromUrl) {
    sessionStorage.setItem(RECOVERY_KEY, fromUrl);
    return fromUrl;
  }
  return sessionStorage.getItem(RECOVERY_KEY);
}

const listeners = new Set<AuthListener>();

function emit(event: string, session: Session | null) {
  for (const listener of listeners) listener(event, session);
}

async function request<T>(path: string, init: RequestInit = {}, auth = true): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has("content-type") && init.body && !(init.body instanceof FormData)) {
    headers.set("content-type", "application/json");
  }
  if (auth) {
    const token = readSession()?.access_token;
    if (token) headers.set("authorization", `Bearer ${token}`);
  }
  const res = await fetch(`${apiBase()}${path}`, { ...init, headers });
  const text = await res.text();
  const body = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const message = body?.message || body?.error?.message || `Request failed (${res.status})`;
    throw new Error(typeof message === "string" ? message : "Request failed");
  }
  return body as T;
}

class Query<T extends TableName, Result = RowOf<T>[]> implements PromiseLike<{ data: Result | null; error: { message: string } | null }> {
  private action: "select" | "insert" | "update" | "delete" | "upsert" = "select";
  private columns = "*";
  private filters: { column: string; value: unknown }[] = [];
  private orders: { column: string; ascending?: boolean }[] = [];
  private values: unknown;
  private onConflict: string | undefined;
  private ignoreDuplicates: boolean | undefined;
  private returning = false;
  private singleMode: "single" | "maybe" | null = null;
  private started = false;

  constructor(private readonly table: T) {}

  select(columns = "*") {
    this.columns = columns;
    if (this.action === "select") this.returning = true;
    else this.returning = true;
    return this;
  }

  insert(values: unknown) {
    this.action = "insert";
    this.values = values;
    return this;
  }

  update(values: unknown) {
    this.action = "update";
    this.values = values;
    return this;
  }

  delete() {
    this.action = "delete";
    return this;
  }

  upsert(values: unknown, options?: { onConflict?: string; ignoreDuplicates?: boolean }) {
    this.action = "upsert";
    this.values = values;
    this.onConflict = options?.onConflict;
    this.ignoreDuplicates = options?.ignoreDuplicates;
    return this;
  }

  eq(column: string, value: unknown) {
    this.filters.push({ column, value });
    return this;
  }

  order(column: string, options?: { ascending?: boolean }) {
    this.orders.push({ column, ascending: options?.ascending ?? true });
    return this;
  }

  single(): PromiseLike<{ data: RowOf<T>; error: null } | { data: null; error: { message: string } }> {
    this.singleMode = "single";
    this.returning = true;
    return {
      then: (onfulfilled, onrejected) =>
        this.execute().then((result) => {
          if (result.error || result.data == null) {
            return { data: null, error: result.error ?? { message: "Expected a single row" } };
          }
          return { data: result.data as RowOf<T>, error: null };
        }).then(onfulfilled, onrejected),
    };
  }

  maybeSingle(): Query<T, RowOf<T> | null> {
    this.singleMode = "maybe";
    this.returning = true;
    return this as unknown as Query<T, RowOf<T> | null>;
  }

  then<TResult1 = { data: Result | null; error: { message: string } | null }, TResult2 = never>(
    onfulfilled?: ((value: { data: Result | null; error: { message: string } | null }) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ) {
    return this.execute().then(onfulfilled, onrejected);
  }

  private async execute(): Promise<{ data: Result | null; error: { message: string } | null }> {
    if (this.started) return { data: null, error: { message: "Query already executed" } };
    this.started = true;
    try {
      const publicInsert = this.table === "audit_requests" && this.action === "insert";
      return await request<{ data: Result | null; error: { message: string } | null }>(
        "/data/query",
        {
          method: "POST",
          body: JSON.stringify({
            table: this.table,
            action: this.action,
            columns: this.columns,
            filters: this.filters,
            orders: this.orders,
            values: this.values,
            onConflict: this.onConflict,
            ignoreDuplicates: this.ignoreDuplicates,
            returning: this.action === "select" ? true : this.returning,
            single: this.singleMode,
          }),
        },
        !publicInsert,
      );
    } catch (error) {
      return { data: null, error: { message: error instanceof Error ? error.message : "Request failed" } };
    }
  }
}

export const api = {
  from<T extends TableName>(table: T) {
    return new Query(table);
  },
  auth: {
    async getSession() {
      const recovery = readRecovery();
      if (recovery && typeof window !== "undefined" && window.location.pathname === "/reset-password") {
        return { data: { session: { access_token: recovery, user: { id: "recovery" } } }, error: null };
      }
      return { data: { session: readSession() }, error: null };
    },
    async getUser() {
      const session = readSession();
      if (!session?.access_token) return { data: { user: null }, error: null };
      try {
        const result = await request<{ data: { user: AuthUser | null }; error: { message: string } | null }>("/auth/user");
        if (result.error || !result.data.user) {
          writeSession(null);
          return { data: { user: null }, error: result.error };
        }
        return { data: { user: result.data.user }, error: null };
      } catch {
        writeSession(null);
        return { data: { user: null }, error: { message: "Unauthorized" } };
      }
    },
    onAuthStateChange(callback: AuthListener) {
      listeners.add(callback);
      return {
        data: {
          subscription: {
            unsubscribe() {
              listeners.delete(callback);
            },
          },
        },
      };
    },
    async signUp(input: { email: string; password: string; options?: { emailRedirectTo?: string; data?: { full_name?: string } } }) {
      try {
        const result = await request<{
          user: AuthUser;
          session: Session | null;
          error: { message: string } | null;
        }>("/auth/signup", {
          method: "POST",
          body: JSON.stringify({
            email: input.email,
            password: input.password,
            full_name: input.options?.data?.full_name ?? "",
          }),
        }, false);
        if (result.error) return { data: { user: null, session: null }, error: new Error(result.error.message) };
        if (result.session) {
          writeSession(result.session);
          emit("SIGNED_IN", result.session);
        }
        return { data: { user: result.user, session: result.session }, error: null };
      } catch (error) {
        return { data: { user: null, session: null }, error: error instanceof Error ? error : new Error("Sign-up failed") };
      }
    },
    async signInWithPassword(input: { email: string; password: string }) {
      try {
        const result = await request<{ session: Session | null; error: { message: string } | null }>(
          "/auth/login",
          { method: "POST", body: JSON.stringify(input) },
          false,
        );
        if (result.error || !result.session) {
          return { data: { user: null, session: null }, error: new Error(result.error?.message ?? "Invalid login credentials") };
        }
        writeSession(result.session);
        emit("SIGNED_IN", result.session);
        return { data: { user: result.session.user, session: result.session }, error: null };
      } catch (error) {
        return { data: { user: null, session: null }, error: error instanceof Error ? error : new Error("Sign-in failed") };
      }
    },
    async signOut() {
      writeSession(null);
      emit("SIGNED_OUT", null);
      return { error: null };
    },
    async updateUser(input: { password?: string; current_password?: string }) {
      try {
        const recovery = readRecovery();
        if (recovery && typeof window !== "undefined" && window.location.pathname === "/reset-password") {
          const result = await request<{ session: Session | null; error: { message: string } | null }>(
            "/auth/reset-password",
            { method: "POST", body: JSON.stringify({ token: recovery, password: input.password }) },
            false,
          );
          if (result.error || !result.session) return { data: { user: null }, error: new Error(result.error?.message ?? "This reset link has expired. Request a new one.") };
          sessionStorage.removeItem(RECOVERY_KEY);
          writeSession(result.session);
          emit("USER_UPDATED", result.session);
          emit("SIGNED_IN", result.session);
          return { data: { user: result.session.user }, error: null };
        }
        const result = await request<{ data: { user: AuthUser | null }; error: { message: string } | null }>("/auth/user", {
          method: "PATCH",
          body: JSON.stringify(input),
        });
        if (result.error) return { data: { user: null }, error: new Error(result.error.message) };
        emit("USER_UPDATED", readSession());
        return { data: result.data, error: null };
      } catch (error) {
        return { data: { user: null }, error: error instanceof Error ? error : new Error("Could not update password") };
      }
    },
    async resetPasswordForEmail(email: string, options?: { redirectTo?: string }) {
      try {
        await request("/auth/forgot-password", {
          method: "POST",
          body: JSON.stringify({ email, redirectTo: options?.redirectTo }),
        }, false);
        return { data: {}, error: null };
      } catch (error) {
        return { data: {}, error: error instanceof Error ? error : new Error("Could not send reset link") };
      }
    },
    async setSession(tokens: { access_token?: string; refresh_token?: string }) {
      if (!tokens.access_token) throw new Error("Missing access token");
      const session = { access_token: tokens.access_token, user: { id: "" } };
      writeSession(session);
      const user = await api.auth.getUser();
      if (!user.data.user) throw new Error("Could not start a Node session from that sign-in");
      const next = { ...session, user: user.data.user };
      writeSession(next);
      emit("SIGNED_IN", next);
      return { data: { session: next }, error: null };
    },
  },
  storage: {
    from(bucket: string) {
      return {
        async upload(path: string, file: Blob, options?: { contentType?: string }) {
          try {
            const form = new FormData();
            form.set("path", path);
            form.set("file", file);
            const result = await request<{ data: unknown; error: { message: string } | null }>(
              `/storage/${bucket}/upload`,
              { method: "POST", body: form },
            );
            return result;
          } catch (error) {
            return { data: null, error: { message: error instanceof Error ? error.message : "Upload failed" } };
          }
        },
        async createSignedUrl(path: string, expiresIn: number) {
          try {
            return await request<{ data: { signedUrl: string } | null; error: { message: string } | null }>(
              `/storage/${bucket}/signed-url`,
              { method: "POST", body: JSON.stringify({ path, expiresIn }) },
            );
          } catch (error) {
            return { data: null, error: { message: error instanceof Error ? error.message : "Could not open file" } };
          }
        },
        async remove(paths: string[]) {
          try {
            return await request<{ data: unknown; error: { message: string } | null }>(
              `/storage/${bucket}/remove`,
              { method: "POST", body: JSON.stringify({ paths }) },
            );
          } catch (error) {
            return { data: null, error: { message: error instanceof Error ? error.message : "Delete failed" } };
          }
        },
      };
    },
  },
};

export function authHeader(): Record<string, string> {
  const token = readSession()?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export { apiBase };
