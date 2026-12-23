export interface AuthUser {
  id: string;
  email: string;
  full_name: string | null;
}

export interface SessionPayload {
  access_token: string;
  token_type: 'bearer';
  expires_in: number;
  user: {
    id: string;
    email: string;
    user_metadata: { full_name: string | null };
    identities: { id: string }[];
  };
}
