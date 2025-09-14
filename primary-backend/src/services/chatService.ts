import { supabaseAdmin } from "./supabase";

export const saveSessionToDatabase = async (userId : string, title: string, sessionId: string) => {
    try {
        const { data, error } = await supabaseAdmin
            .from('conversations')
            .insert({
                user_id: userId,
                title: title,
                session_id: sessionId
            })
            .single();

        if (error) {
            console.error('Error saving session to database:', error);
            throw new Error('Failed to save session');
        }
        return data;
    } catch (error) {
        console.error('Error in saveSessionToDatabase:', error);
        throw error;
    }
};

export const deleteSessionFromDatabase = async (userId: string, sessionId: string) => {
    try {
        const { data, error } = await supabaseAdmin
            .from('conversations')
            .delete()
            .eq('user_id', userId)
            .eq('session_id', sessionId)
            .single();

        if (error) {
            console.error('Error deleting session from database:', error);
            throw new Error('Failed to delete session');
        }
        return data;
    } catch (error) {
        console.error('Error in deleteSessionFromDatabase:', error);
        throw error;
    }
}

export const updateSessionTitle = async (userId: string, sessionId: string, title: string) => {
    try {
        const { data, error } = await supabaseAdmin
            .from('conversations')
            .update({ title: title })
            .eq('user_id', userId)
            .eq('session_id', sessionId)
            .single();

        if (error) {
            console.error('Error updating session title:', error);
            throw new Error('Failed to update session title');
        }
        return data;
    } catch (error) {
        console.error('Error in updateSessionTitle:', error);
        throw error;
    }
}

export const getAllSessionsFromDb = async (userId: string) => {
    try {
        const { data, error } = await supabaseAdmin
            .from('conversations')
            .select('*')
            .eq('user_id', userId);

        if (error) {
            console.error('Error fetching sessions:', error);
            throw new Error('Failed to fetch sessions');
        }
        return data;
    } catch (error) {
        console.error('Error in getAllSessions:', error);
        throw error;
    }
}