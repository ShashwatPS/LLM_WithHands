export interface IntegrationProvider {
    id: string;
    name: string;
    display_name: string;
    description?: string;
    category?: string;
    is_active: boolean;
    features?: any[];
    redirect_uri?: string;
}

export interface UserIntegration {
    id: string;
    user_id: string;
    provider_id: string;
    token_expiresa_at: string | null;
    refresh_token: string | null;
    is_active: boolean;
}

export interface ProcessedIntegration {
    id: string;
    name: string;
    display_name: string;
    description: string;
    category: string;
    is_active: boolean;
    isConnected: boolean;
    status: 'active' | 'error' | 'inactive';
    features: any[];
    redirectUri?: string;
    userIntegrationId?: string;
}
