export interface UserSession {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  token: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}
