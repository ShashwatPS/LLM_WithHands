import { OAUTH_CONFIG } from '../../config/oauth.js';
import { TokenData } from '../../interfaces/services.js';

export const handleGoogleOauth = async (code: string): Promise<TokenData> => {
    try {
        const config = OAUTH_CONFIG.google;

        if (!code) {
            throw new Error('Authorization code is required');
        }

        const tokenRequestData = {
            client_id: config.clientId,
            client_secret: config.clientSecret,
            code: code,
            redirect_uri: config.redirectUri,
            grant_type: 'authorization_code',
        };

        const response = await fetch(config.tokenUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Accept': 'application/json',
            },
            body: new URLSearchParams(tokenRequestData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Google token exchange failed');
        }

        const tokens = await response.json();

        return {
                accessToken: tokens.access_token,
                refreshToken: tokens.refresh_token || null,
                tokenType: tokens.token_type || 'Bearer',
                expiresIn: tokens.expires_in || 3600,
                scope: tokens.scope || '',
                expiresAt: Date.now() + ((tokens.expires_in || 3600) * 1000),
        };
    } catch (error) {
        throw error;
    }
};