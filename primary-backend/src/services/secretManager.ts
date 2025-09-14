import { SecretManagerServiceClient } from '@google-cloud/secret-manager';
import { TokenData } from '../interfaces/services';

const client = new SecretManagerServiceClient();

const PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT_ID;

if (!PROJECT_ID) {
    console.warn('GOOGLE_CLOUD_PROJECT_ID not set. Secret Manager functionality will be disabled.');
}
/**
 * Store token data in Google Secret Manager
 * Secret name format: {integrationName}_{userId}
 */
export const storeTokenInSecretManager = async (
    tokenData: TokenData,
    integrationName: string,
    userId: string
): Promise<void> => {
    console.log(`Storing token for ${integrationName} (${userId}) in Secret Manager`);

    if (!PROJECT_ID) {
        throw new Error('Google Cloud Project ID not configured');
    }

    try {
        const secretName = `${integrationName}_${userId}`;
        const parent = `projects/${PROJECT_ID}`;
        
        const secretData = {
            accessToken: tokenData.accessToken,
            refreshToken: tokenData.refreshToken,
            tokenType: tokenData.tokenType,
            expiresIn: tokenData.expiresIn,
            scope: tokenData.scope,
            expiresAt: tokenData.expiresAt,
            storedAt: new Date().toISOString()
        };

        const payload = Buffer.from(JSON.stringify(secretData), 'utf8');

        try {
            await client.accessSecretVersion({
                name: `${parent}/secrets/${secretName}/versions/latest`,
            });

            await client.addSecretVersion({
                parent: `${parent}/secrets/${secretName}`,
                payload: {
                    data: payload,
                },
            });

            console.log(`Updated secret version for ${secretName}`);
        } catch (error: any) {
            if (error.code === 5) { 
                await client.createSecret({
                    parent,
                    secretId: secretName,
                    secret: {
                        replication: {
                            automatic: {},
                        },
                    },
                });

                await client.addSecretVersion({
                    parent: `${parent}/secrets/${secretName}`,
                    payload: {
                        data: payload,
                    },
                });

                console.log(`Created new secret ${secretName}`);
            } else {
                throw error;
            }
        }
    } catch (error) {
        console.error('Error storing token in Secret Manager:', error);
        throw new Error('Failed to store token in Secret Manager');
    }
};

/**
 * Retrieve token data from Google Secret Manager
 */
export const getTokenFromSecretManager = async (
    integrationName: string,
    userId: string
): Promise<TokenData | null> => {
    if (!PROJECT_ID) {
        throw new Error('Google Cloud Project ID not configured');
    }

    try {
        const secretName = `${integrationName}_${userId}`;
        const name = `projects/${PROJECT_ID}/secrets/${secretName}/versions/latest`;

        const [version] = await client.accessSecretVersion({ name });
        
        if (!version.payload?.data) {
            return null;
        }

        const secretData = JSON.parse(version.payload.data.toString());
        
        return {
            accessToken: secretData.accessToken,
            refreshToken: secretData.refreshToken,
            tokenType: secretData.tokenType,
            expiresIn: secretData.expiresIn,
            scope: secretData.scope,
            expiresAt: secretData.expiresAt
        };
    } catch (error: any) {
        if (error.code === 5) { // NOT_FOUND
            console.log(`Secret ${integrationName}_${userId} not found`);
            return null;
        }
        console.error('Error retrieving token from Secret Manager:', error);
        throw new Error('Failed to retrieve token from Secret Manager');
    }
};

/**
 * Get all user tokens from Secret Manager
 */
export const getAllUserTokensFromSecretManager = async (userId: string): Promise<Record<string, TokenData>> => {
    if (!PROJECT_ID) {
        throw new Error('Google Cloud Project ID not configured');
    }

    try {
        const parent = `projects/${PROJECT_ID}`;
        const [secrets] = await client.listSecrets({ parent });

        const userTokens: Record<string, TokenData> = {};
        const userSecretSuffix = `_${userId}`;

        // Filter secrets that belong to this user
        const userSecrets = secrets.filter((secret: any) => 
            secret.name?.includes(userSecretSuffix)
        );

        // Fetch all user tokens in parallel
        const tokenPromises = userSecrets.map(async (secret: any) => {
            if (!secret.name) return null;
            
            const secretName = secret.name.split('/').pop(); // Get just the secret name
            if (!secretName) return null;

            const integrationName = secretName.replace(userSecretSuffix, '');
            
            try {
                const tokenData = await getTokenFromSecretManager(integrationName, userId);
                return { integrationName, tokenData };
            } catch (error) {
                console.error(`Error fetching token for ${integrationName}:`, error);
                return null;
            }
        });

        const results = await Promise.all(tokenPromises);
        
        results.forEach((result: { integrationName: string; tokenData: TokenData | null } | null) => {
            if (result && result.tokenData) {
                userTokens[result.integrationName] = result.tokenData;
            }
        });

        return userTokens;
    } catch (error) {
        console.error('Error retrieving all user tokens from Secret Manager:', error);
        throw new Error('Failed to retrieve user tokens from Secret Manager');
    }
};

/**
 * Delete a token from Secret Manager
 */
export const deleteTokenFromSecretManager = async (
    integrationName: string,
    userId: string
): Promise<void> => {
    if (!PROJECT_ID) {
        throw new Error('Google Cloud Project ID not configured');
    }

    try {
        const secretName = `${integrationName}_${userId}`;
        const name = `projects/${PROJECT_ID}/secrets/${secretName}`;

        await client.deleteSecret({ name });
        console.log(`Deleted secret ${secretName}`);
    } catch (error: any) {
        if (error.code === 5) { // NOT_FOUND
            console.log(`Secret ${integrationName}_${userId} not found, nothing to delete`);
            return;
        }
        console.error('Error deleting token from Secret Manager:', error);
        throw new Error('Failed to delete token from Secret Manager');
    }
};
