import { OAUTH_CONFIG } from "../../config/oauth";
import { TokenData } from "../../interfaces/services";


const handleNotionOAuth = async (code: string): Promise<TokenData> => {
    try {
        const config = OAUTH_CONFIG.notion;
        const basicAuth = Buffer
        .from(`${config.clientId}:${config.clientSecret}`)
        .toString('base64');
        const response = await fetch(config.tokenUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Notion-Version': '2022-06-28',
                'Authorization': `Basic ${basicAuth}`,
            },
            body: JSON.stringify({
                grant_type: 'authorization_code',
                code,
                redirect_uri: config.redirectUri,
            }),
        });

        if (!response.ok) {
            throw new Error(`Notion OAuth error: ${response.statusText}`);
        }

        const data = await response.json();

        return {
            accessToken: data.access_token,
            refreshToken: null,
            tokenType: data.token_type || 'bearer',
            expiresIn: data.expires_in || 3600, 
            expiresAt: Date.now() + (data.expires_in || 3600) * 1000,
            scope: "read write", 
        };
    } catch (error) {
        console.error('Error handling Notion OAuth:', error);
        throw error;
    }
}
export { handleNotionOAuth };