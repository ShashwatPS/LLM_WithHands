import { supabaseAdmin } from "./supabase";
import { IntegrationProvider, UserIntegration, ProcessedIntegration } from "../interfaces/integration";
import { deleteTokenFromSecretManager } from "./secretManager";

export const getProviders = async (): Promise<IntegrationProvider[]> => {
    const { data, error } = await supabaseAdmin.from("integration_providers").select("*");
    if (error) throw new Error(`Error fetching providers: ${error.message}`);
    return data;
}

export const getUserIntegrations = async (userId: string): Promise<UserIntegration[]> => {
    const { data, error } = await supabaseAdmin
        .from("user_integrations")
        .select("*")
        .eq("user_id", userId)
        .eq("is_active", true);
    
    if (error) throw new Error(`Error fetching user integrations: ${error.message}`);
    return data;
}

export const handleDisconnect = async (providerId: number, authUserId: string): Promise<void> => {
    try {
      if (!authUserId){
        throw new Error("User ID is required to disconnect integration");
      }

      // First, get the provider name for Secret Manager cleanup
      const { data: providerData, error: providerError } = await supabaseAdmin
        .from("integration_providers")
        .select("name")
        .eq("id", providerId)
        .single();

      if (providerError) {
        console.error("Error fetching provider for disconnect:", providerError);
      }

      const { error: deleteError } = await supabaseAdmin
        .from("user_integrations")
        .delete()
        .eq("user_id", authUserId)
        .eq("provider_id", providerId);

      if (deleteError) {
        throw new Error(`Error disconnecting integration: ${deleteError.message}`);
      }

      if (providerData?.name) {
        try {
          await deleteTokenFromSecretManager(providerData.name, authUserId);
          console.log(`Successfully deleted ${providerData.name} token from Secret Manager for user ${authUserId}`);
        } catch (secretError) {
          console.error("Failed to delete token from Secret Manager:", secretError);
        }
      }

    } catch (error) {
      throw new Error(`Error disconnecting integration: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } 
  };

export const processIntegrations = (
    providers: IntegrationProvider[],
    userIntegrations: UserIntegration[]
): ProcessedIntegration[] => {
    return providers.map(provider => {
        const userInteg = userIntegrations?.find(ui => ui.provider_id === provider.id);
        return {
            id: provider.id,
            name: provider.name,
            display_name: provider.display_name,
            description: provider.description || `Connect with ${provider.display_name}`,
            category: provider.category || "Other",
            is_active: provider.is_active,
            isConnected: !!userInteg,
            status: userInteg 
                ? isTokenExpired(userInteg.token_expiresa_at)
                    ? "error"
                    : "active"
                : "inactive",
            features: provider.features || [],
            redirectUri: provider.redirect_uri,
            userIntegrationId: userInteg?.id,
        };
    });
}

const isTokenExpired = (expiresAt: string | null): boolean => {
    if (!expiresAt) return false;
    return new Date(expiresAt) <= new Date();
}