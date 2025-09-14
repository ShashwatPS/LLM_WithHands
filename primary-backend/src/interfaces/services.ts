export interface TokenData {
  accessToken: string;
  refreshToken: string | null;
  tokenType: string;
  expiresIn: number;
  scope: string;
  expiresAt: number;
}

export interface IntegrationProvider {
  id: string;
  name: string;
}
