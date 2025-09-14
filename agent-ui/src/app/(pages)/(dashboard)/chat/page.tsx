'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Send, Bot, User, Sparkles, LogOut, Settings, Code, X, ChevronRight, MessageCircle } from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { Textarea } from '@/app/components/ui/textarea';
import { ScrollArea } from '@/app/components/ui/scroll-area';
import { supabase } from '@/utils/supabaseClient';
import type { Session } from '@supabase/supabase-js';
import { cn } from '@/lib/utils';
import { getAccessToken } from '@/utils/supabaseAuth';
import { useChatContext } from '@/app/context/ChatContext';

interface FunctionCall {
  name: string;
  response: any;
}

interface FunctionResponse {
  name: string;
  response: string;
}

interface ChatMessage {
  role: 'user' | 'model';
  type: 'response' | 'functionCalled' | 'functionResponse';
  message?: string;
  response?: string | any;
  name?: string;
  sequence?: number;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  functionCalls?: FunctionCall[];
  functionResponses?: FunctionResponse[];
  sequence?: number;
}

interface User {
  id: string;
  email: string;
  user_metadata: {
    avatar_url?: string;
    full_name?: string;
    name?: string;
  };
}

export default function ChatPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showFunctionOffcanvas, setShowFunctionOffcanvas] = useState(false);
  const [selectedFunctionData, setSelectedFunctionData] = useState<{
    calls: FunctionCall[];
    responses: FunctionResponse[];
  } | null>(null);
  
  const { currentSessionId, chatSessions } = useChatContext();
  
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const router = useRouter();

  useEffect(() => {
    const fetchSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      setLoading(false);
      
      if (!session) {
        router.push('/');
      }
    };
    fetchSession();

    const authListener = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      if (!session) {
        router.push('/');
      }
    });
    
    return () => authListener.data.subscription.unsubscribe();
  }, [router]);

  // Load chat messages when currentSessionId changes
  useEffect(() => {
    if (currentSessionId) {
      loadOldChat(currentSessionId);
    } else {
      // Clear messages if no session is selected
      setMessages([]);
    }
  }, [currentSessionId]);

  // Function to parse chat messages from API response
  const parseChatMessages = (chatData: ChatMessage[]): Message[] => {
    const parsedMessages: Message[] = [];
    let currentMessage: Partial<Message> | null = null;
    let functionCalls: FunctionCall[] = [];
    let functionResponses: FunctionResponse[] = [];
    let sequence = 0;

    chatData.forEach((item, index) => {
      if (item.role === 'user' && item.type === 'response') {
        // User message
        if (currentMessage) {
          parsedMessages.push(currentMessage as Message);
          currentMessage = null;
          functionCalls = [];
          functionResponses = [];
        }
        parsedMessages.push({
          id: `user-${index}`,
          role: 'user',
          content: item.message || '',
          timestamp: new Date(),
          sequence: sequence++
        });
      } else if (item.role === 'model') {
        if (item.type === 'functionCalled' || item.type === 'functionResponse') {
          if (!currentMessage || currentMessage.content) {
            if (currentMessage) {
              parsedMessages.push(currentMessage as Message);
            }
            currentMessage = {
              id: `model-${index}`,
              role: 'assistant',
              timestamp: new Date(),
              functionCalls: [],
              functionResponses: [],
              sequence: sequence++
            };
          }

          if (item.type === 'functionCalled') {
            functionCalls.push({
              name: item.name || '',
              response: item.response || {},
            });
            currentMessage.functionCalls = functionCalls;
          } else {
            functionResponses.push({
              name: item.name || '',
              response: item.response || '',
            });
            currentMessage.functionResponses = functionResponses;
          }
        } else if (item.type === 'response') {
          // Push current message if it has function calls
          if (currentMessage && (currentMessage.functionCalls?.length || currentMessage.functionResponses?.length)) {
            parsedMessages.push(currentMessage as Message);
            currentMessage = null;
            functionCalls = [];
            functionResponses = [];
          }

          // Create new message for response
          currentMessage = {
            id: `model-${index}`,
            role: 'assistant',
            content: item.response || '',
            timestamp: new Date(),
            functionCalls: [],
            functionResponses: [],
            sequence: sequence++
          };
        }
      }
    });

    // Push the last message if exists
    if (currentMessage) {
      parsedMessages.push(currentMessage as Message);
    }

    return parsedMessages;
  };

  const loadOldChat = async (sessionId: string) => {
    try {
      setIsLoading(true);
      const accessToken = await getAccessToken();
      const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/chat/messages?sessionId=${sessionId}`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });
      const chatData = await response.json();
      
      const parsedMessages = parseChatMessages(chatData);
      setMessages(parsedMessages);
    } catch (error) {
      console.error('Error loading old chat:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading || !currentSessionId) return;

    const lastSequence = Math.max(...messages.map(m => m.sequence || 0), -1);
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date(),
      sequence: lastSequence + 1
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const accessToken = await getAccessToken();
      const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/chat/message`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          session_id: currentSessionId,
          message: input,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No reader available');
      }

      let currentAssistantMessage: Partial<Message> = {
        id: Date.now().toString(),
        role: 'assistant',
        content: '',
        timestamp: new Date(),
        functionCalls: [],
        functionResponses: [],
        sequence: lastSequence + 2
      };

      let buffer = '';
      let seenContent = new Set<string>();

      const updateMessages = () => {
        setMessages(prev => {
          const filteredMessages = prev.filter(msg => msg.id !== currentAssistantMessage.id);
          return [...filteredMessages, { ...currentAssistantMessage as Message }];
        });
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += new TextDecoder().decode(value);
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmedLine = line.trim();
          if (!trimmedLine || trimmedLine === 'data: [DONE]') continue;

          try {
            const jsonString = trimmedLine.startsWith('data: ') ? trimmedLine.slice(6) : trimmedLine;
            const data = JSON.parse(jsonString);

            if (data.role === 'model') {
              switch (data.type) {
                case 'response':
                  if (currentAssistantMessage.functionCalls?.length || currentAssistantMessage.functionResponses?.length) {

                    updateMessages();
                    seenContent.clear(); 
                    
                    currentAssistantMessage = {
                      id: Date.now().toString(),
                      role: 'assistant',
                      content: data.response || '',
                      timestamp: new Date(),
                      functionCalls: [],
                      functionResponses: [],
                      sequence: lastSequence + 2
                    };
                  } else {
                    // Check if we've seen this content before
                    const newContent = data.response || '';
                    if (!seenContent.has(newContent)) {
                      seenContent.add(newContent);
                      // Only append if it's new content
                      currentAssistantMessage.content = currentAssistantMessage.content || '';
                      if (!currentAssistantMessage.content.endsWith(newContent)) {
                        currentAssistantMessage.content += newContent;
                      }
                    }
                  }
                  updateMessages();
                  break;

                case 'functionCalled':
                  // If we have content but no function calls yet, create a new message
                  if (currentAssistantMessage.content && !currentAssistantMessage.functionCalls?.length) {
                    // Save the current message
                    updateMessages();
                    seenContent.clear(); // Reset seen content for new message
                    
                    // Create a new message for function calls
                    currentAssistantMessage = {
                      id: Date.now().toString(),
                      role: 'assistant',
                      timestamp: new Date(),
                      content: '',
                      functionCalls: [],
                      functionResponses: [],
                      sequence: lastSequence + 2
                    };
                  }

                  // Add the function call
                  currentAssistantMessage.functionCalls = [
                    ...(currentAssistantMessage.functionCalls || []),
                    {
                      name: data.name,
                      response: data.response,
                    },
                  ];
                  updateMessages();
                  break;

                case 'functionResponse':
                  // Add the function response to the current message
                  currentAssistantMessage.functionResponses = [
                    ...(currentAssistantMessage.functionResponses || []),
                    {
                      name: data.name,
                      response: data.response,
                    },
                  ];
                  updateMessages();
                  break;
              }
            }
          } catch (error) {
            console.error('Error parsing chunk:', error);
          }
        }
      }
    } catch (error) {
      console.error('Error sending message:', error);
      const lastSequence = Math.max(...messages.map(m => m.sequence || 0), -1);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'assistant',
        content: 'Sorry, there was an error processing your request. Please try again.',
        timestamp: new Date(),
        sequence: lastSequence + 2
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
    router.push('/');
  };

  const openFunctionOffcanvas = (functionCalls: FunctionCall[], functionResponses: FunctionResponse[]) => {
    setSelectedFunctionData({ calls: functionCalls, responses: functionResponses });
    setShowFunctionOffcanvas(true);
  };

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [messages]);

  // Get current chat title
  const currentChatTitle = currentSessionId 
    ? chatSessions.find(chat => chat.session_id === currentSessionId)?.title || 'AI Agent Chat'
    : 'AI Agent Chat';

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-black">
        <div className="w-8 h-8 border-2 border-gray-600 border-t-white rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  const user = session.user as User;

  return (
    <div className="flex flex-col h-screen bg-black">
      {/* Fixed Header */}
      <div className="flex-none sticky top-0 z-20 bg-black border-b border-gray-800/50">
        <div className="flex items-center justify-between p-6">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-gray-600 to-gray-800 rounded-xl flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-white">{currentChatTitle}</h1>
              <p className="text-sm text-gray-400">Powered by advanced AI</p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center space-x-3 px-3 py-2 rounded-xl hover:bg-gray-900/50 transition-colors border border-gray-800/50 hover:border-gray-700/50"
              >
                <img
                  src={user.user_metadata?.avatar_url || '/api/placeholder/32/32'}
                  alt={user.user_metadata?.full_name || user.user_metadata?.name || 'User'}
                  className="w-10 h-10 rounded-full border border-gray-700"
                />
              </button>

              {showUserMenu && (
                <div className="absolute right-0 top-full mt-2 w-72 bg-gray-900 border border-gray-800 rounded-xl shadow-xl z-50">
                  <div className="p-4 border-b border-gray-800">
                    <div className="flex items-center space-x-3">
                      <img
                        src={user.user_metadata?.avatar_url || '/api/placeholder/40/40'}
                        alt={user.user_metadata?.full_name || user.user_metadata?.name || 'User'}
                        className="w-10 h-10 rounded-full border border-gray-700"
                      />
                      <div>
                        <p className="font-medium text-white">
                          {user.user_metadata?.full_name || user.user_metadata?.name || 'User'}
                        </p>
                        <p className="text-sm text-gray-400">{user.email}</p>
                      </div>
                    </div>
                  </div>
                  <div className="p-2">
                    <button
                      onClick={() => {
                        setShowUserMenu(false);
                        router.push('/integration');
                      }}
                      className="w-full flex items-center space-x-3 px-3 py-2 text-left text-gray-300 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
                    >
                      <Settings className="w-4 h-4" />
                      <span>Settings</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowUserMenu(false);
                        handleSignOut();
                      }}
                      className="w-full flex items-center space-x-3 px-3 py-2 text-left text-red-400 hover:text-red-300 hover:bg-gray-800 rounded-lg transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable Messages Area */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-6 pb-40">
          <div className="max-w-4xl mx-auto space-y-6">
            {messages.length === 0 && !isLoading && (
              <div className="text-center py-8">
                <MessageCircle className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                <p className="text-sm text-gray-500">No messages yet</p>
                <p className="text-xs text-gray-600">Start a conversation to begin</p>
              </div>
            )}
            {messages.map((message) => (
              <div key={message.id} className="space-y-4">
                {message.content && (
                  <div
                    className={cn(
                      "flex items-start space-x-4",
                      message.role === 'user' ? 'justify-end' : 'justify-start'
                    )}
                  >
                    {message.role === 'assistant' && (
                      <div className="w-8 h-8 bg-gradient-to-br from-gray-600 to-gray-800 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Bot className="w-4 h-4 text-white" />
                      </div>
                    )}
                    
                    <div
                      className={cn(
                        "max-w-3xl px-6 py-4 rounded-2xl shadow-lg",
                        message.role === 'user'
                          ? "bg-gray-800 text-white ml-12 border border-gray-700/50"
                          : "bg-gray-900/50 text-gray-100 border border-gray-700/50 backdrop-blur-sm"
                      )}
                    >
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">
                        {message.content}
                      </p>
                      <div className={cn(
                        "text-xs mt-2 opacity-70",
                        message.role === 'user' ? "text-gray-300" : "text-gray-400"
                      )}>
                        {message.timestamp.toLocaleTimeString()}
                      </div>
                    </div>

                    {message.role === 'user' && (
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden border border-gray-700">
                        <img
                          src={user.user_metadata?.avatar_url || '/api/placeholder/32/32'}
                          alt={user.user_metadata?.full_name || user.user_metadata?.name || 'User'}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                  </div>
                )}

                {message.functionCalls && message.functionCalls.length > 0 && (
                  <div className="flex justify-start">
                    <div className="w-8 flex-shrink-0"></div>
                    <div className="flex-1 space-y-2">
                      {message.functionCalls.map((funcCall, index) => (
                        <div
                          key={index}
                          onClick={() => openFunctionOffcanvas(
                            message.functionCalls || [],
                            message.functionResponses || []
                          )}
                          className="w-full bg-blue-900/20 border border-blue-700/50 rounded-xl p-4 cursor-pointer hover:bg-blue-900/30 transition-colors"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                              <Code className="w-5 h-5 text-blue-400" />
                              <div>
                                <p className="text-sm font-medium text-blue-300">
                                  Function Called: {funcCall.name}
                                </p>
                                <p className="text-xs text-blue-400/70">
                                  Click to view details
                                </p>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-blue-400" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="flex items-start space-x-4">
                <div className="w-8 h-8 bg-gradient-to-br from-gray-600 to-gray-800 rounded-lg flex items-center justify-center">
                  <Bot className="w-4 h-4 text-white" />
                </div>
                <div className="bg-gray-900/50 border border-gray-700/50 backdrop-blur-sm px-6 py-4 rounded-2xl">
                  <div className="flex space-x-2">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Fixed Input Area */}
      <div className="flex-none sticky bottom-0 z-20 bg-black border-t border-gray-800/50">
        <div className="p-6">
          <div className="max-w-4xl mx-auto">
            <div className="relative">
              <Textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask me anything..."
                className="w-full min-h-[60px] max-h-32 px-6 py-4 pr-16 bg-gray-900/50 border border-gray-700/50 rounded-2xl text-white placeholder-gray-400 resize-none focus:ring-2 focus:ring-gray-500/50 focus:border-gray-500/50 backdrop-blur-sm"
                disabled={isLoading}
              />
              <Button
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                className="absolute right-2 bottom-2 w-10 h-10 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:opacity-50 rounded-xl p-0"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex items-center justify-between mt-3 text-xs text-gray-400">
              <p>Press Enter to send, Shift+Enter for new line</p>
              <p>{input.length}/2000</p>
            </div>
          </div>
        </div>
      </div>

      {/* Function Details Offcanvas */}
      {showFunctionOffcanvas && (
        <div className="fixed inset-0 z-50 flex">
          <div 
            className="flex-1 bg-black/50 backdrop-blur-sm"
            onClick={() => setShowFunctionOffcanvas(false)}
          />
          <div className="w-96 bg-gray-900 border-l border-gray-800 h-full overflow-y-auto">
            <div className="p-6 border-b border-gray-800 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Function Details</h2>
              <button
                onClick={() => setShowFunctionOffcanvas(false)}
                className="text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              {selectedFunctionData?.calls.map((call, index) => (
                <div key={index} className="space-y-4">
                  <div className="bg-gray-800/50 rounded-lg p-4">
                    <h3 className="text-sm font-medium text-blue-300 mb-2">
                      Function Call: {call.name}
                    </h3>
                    <pre className="text-xs text-gray-300 bg-gray-900/50 p-3 rounded overflow-x-auto">
                      {JSON.stringify(call.response, null, 2)}
                    </pre>
                  </div>
                  
                  {selectedFunctionData?.responses[index] && (
                    <div className="bg-gray-800/50 rounded-lg p-4">
                      <h3 className="text-sm font-medium text-green-300 mb-2">
                        Function Response: {selectedFunctionData.responses[index].name}
                      </h3>
                      <div className="text-xs text-gray-300 bg-gray-900/50 p-3 rounded">
                        {selectedFunctionData.responses[index].response}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {showUserMenu && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowUserMenu(false)}
        />
      )}
    </div>
  );
}