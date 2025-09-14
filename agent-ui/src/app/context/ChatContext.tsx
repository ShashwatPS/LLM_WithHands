'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { getAccessToken } from '@/utils/supabaseAuth';

interface ChatSession {
  id: string;
  session_id: string;
  title: string;
  created_at: string;
  updated_at: string;
  user_id: string;
}

interface ChatContextType {
  chatSessions: ChatSession[];
  currentSessionId: string | null;
  setChatSessions: (sessions: ChatSession[]) => void;
  setCurrentSessionId: (sessionId: string | null) => void;
  fetchChatSessions: () => Promise<void>;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);

  const fetchChatSessions = async () => {
    try {
      const accessToken = await getAccessToken();
      const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/chat/sessions`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (response.ok) {
        const result = await response.json();
        // Reverse the array to show latest sessions first
        const sessions = (result.data || []).reverse();
        setChatSessions(sessions);
        
        // If there's no current session selected and we have sessions, select the first one
        if (!currentSessionId && sessions.length > 0) {
          setCurrentSessionId(sessions[0].session_id);
        }
      }
    } catch (error) {
      console.error('Error fetching chat sessions:', error);
    }
  };

  const value = {
    chatSessions,
    currentSessionId,
    setChatSessions,
    setCurrentSessionId,
    fetchChatSessions,
  };

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChatContext() {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error('useChatContext must be used within a ChatProvider');
  }
  return context;
} 