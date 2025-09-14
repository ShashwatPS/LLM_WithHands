import { Request, Response } from 'express';
import { getProviders, processIntegrations, getUserIntegrations, handleDisconnect } from '../services/integrationService';
import { getAllUserTokensFromSecretManager, getTokenFromSecretManager } from '../services/secretManager';

export const getAllUserIntegrations = async (req: Request, res: Response) : Promise<any> => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const [providers, userIntegrations] = await Promise.all([
            getProviders(),
            getUserIntegrations(userId)
        ]);

        const processedIntegrations = processIntegrations(providers, userIntegrations);
        const categories = ["all", ...new Set(processedIntegrations.map(i => i.category).filter(Boolean))];

        res.json({ integrations: processedIntegrations, categories });

    } catch (error) {
        console.error('Error in getAllUserIntegrations:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const disconnectIntegration = async (req: Request, res: Response): Promise<any> => {
    try {
        const { integrationId } = req.query;
        const authUserId = req.user?.id;

        if (!integrationId) {
            return res.status(400).json({ error: 'Invalid integration ID' });
        }

        const providerId = parseInt(integrationId as string, 10);

        if (!authUserId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        await handleDisconnect(providerId, authUserId);
        res.json({ success: true, message: 'Integration disconnected successfully' });

    } catch (error) {
        console.error('Error in disconnectIntegration:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const getAllUserTokens = async (req: Request, res: Response): Promise<any> => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const tokens = await getAllUserTokensFromSecretManager(userId);
        res.json({ 
            success: true, 
            tokens,
            count: Object.keys(tokens).length
        });

    } catch (error) {
        console.error('Error in getAllUserTokens:', error);
        res.status(500).json({ error: 'Failed to retrieve user tokens' });
    }
};

export const getUserToken = async (req: Request, res: Response): Promise<any> => {
    try {
        const userId = req.user?.id;
        const { integrationName } = req.params;

        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        if (!integrationName) {
            return res.status(400).json({ error: 'Integration name is required' });
        }

        const token = await getTokenFromSecretManager(integrationName, userId);
        
        if (!token) {
            return res.status(404).json({ error: 'Token not found for this integration' });
        }

        res.json({ 
            success: true, 
            token,
            integrationName
        });

    } catch (error) {
        console.error('Error in getUserToken:', error);
        res.status(500).json({ error: 'Failed to retrieve token' });
    }
};