
import { TokenData, IntegrationProvider } from "../interfaces/services";
import { supabaseAdmin } from "./supabase";
import { storeTokenInSecretManager } from "./secretManager";

export const storeTokensInDatabase = async (
    tokenData: TokenData,
    providerName: string,
    authUserId: string | null,
) => {
    try {
        if (!authUserId) {
            throw new Error('No authenticated user found');
        }

        const { data, error: providerError } = await supabaseAdmin
            .from('integration_providers')
            .select('id, name')
            .eq('name', providerName)
            .single();
           
        const providerData = data as IntegrationProvider;

        if (providerError) {
            console.error('Error fetching provider:', providerError);
            throw new Error('Integration provider not found');
        }

        const { data: existingIntegration, error: checkError } = await supabaseAdmin
            .from('user_integrations')
            .select('id')
            .eq('user_id', authUserId)
            .eq('provider_id', providerData.id)
            .single();

        const integrationData = {
            user_id: authUserId,
            provider_id: providerData.id,
            access_token: tokenData.accessToken,
            refresh_token: tokenData.refreshToken,
            token_expiresa_at: new Date(tokenData.expiresAt).toISOString(),
            scopes: tokenData.scope ? tokenData.scope.split(' ') : [],
            is_active: true,
            updated_at: new Date().toISOString()
        };

        if (existingIntegration) {
            const { error: updateError } = await supabaseAdmin
                .from('user_integrations')
                .update(integrationData)
                .eq('id', existingIntegration.id);

            if (updateError) {
                throw new Error('Failed to update integration in database');
            }
        } else {
            const { error: insertError } = await supabaseAdmin
                .from('user_integrations')
                .insert(integrationData);

            if (insertError) {
                throw new Error('Failed to store integration in database');
            }
        }

        console.log(`Successfully stored ${providerName} token in database for user ${authUserId}`);
        try {
            console.log(`Storing ${providerName} token in Secret Manager for user ${authUserId}`);
            await storeTokenInSecretManager(tokenData, providerName, authUserId);
            console.log(`Successfully stored ${providerName} token in Secret Manager for user ${authUserId}`);
        } catch (secretError) {
            console.error('Failed to store token in Secret Manager:', secretError);
        }

    } catch (err) {
        console.error('Database storage error:', err);
    }
};