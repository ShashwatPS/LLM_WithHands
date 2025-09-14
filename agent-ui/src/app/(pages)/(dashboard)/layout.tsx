'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { MessageCircle, Settings, Menu, X, Plus, ChevronLeft, ChevronRight, LogOut, Wallet, User, MoreVertical, Edit2, Trash2, Check, XIcon } from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { supabase } from '@/utils/supabaseClient';
import type { Session } from '@supabase/supabase-js';
import { getAccessToken } from '@/utils/supabaseAuth';
import { cn } from '@/lib/utils';
import { ChatProvider, useChatContext } from '@/app/context/ChatContext';

interface LayoutProps {
  children: React.ReactNode;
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

interface ChatSession {
  id: string;
  session_id: string;
  title: string;
  created_at: string;
  updated_at: string;
  user_id: string;
}

function DashboardLayoutContent({ children }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [loading, setLoading] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [showDropdownId, setShowDropdownId] = useState<string | null>(null);
  const editInputRef = useRef<HTMLInputElement>(null);
  const pathname = usePathname();
  const router = useRouter();

  const { chatSessions, currentSessionId, fetchChatSessions, setCurrentSessionId } = useChatContext();

  useEffect(() => {
    const fetchSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      
      if (!session) {
        router.push('/');
      } else {
        fetchChatSessions();
      }
    };
    fetchSession();

    const authListener = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      if (!session) {
        router.push('/');
      } else {
        fetchChatSessions();
      }
    });
    
    return () => authListener.data.subscription.unsubscribe();
  }, [router]);

  useEffect(() => {
    if (editingSessionId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingSessionId]);

  const createNewChat = async () => {
    if (loading) return;
    
    setLoading(true);
    try {
      const accessToken = await getAccessToken();
      const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/chat/session?title=New Chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (response.ok) {
        await fetchChatSessions();
      } else {
        console.error('Failed to create new chat');
      }
    } catch (error) {
      console.error('Error creating new chat:', error);
    } finally {
      setLoading(false);
    }
  };

  const deleteChat = async (sessionId: string) => {
    if (loading) return;
    
    setLoading(true);
    try {
      const accessToken = await getAccessToken();
      const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/chat/session?sessionId=${sessionId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (response.ok) {
        await fetchChatSessions();
        setShowDropdownId(null);
      } else {
        console.error('Failed to delete chat');
      }
    } catch (error) {
      console.error('Error deleting chat:', error);
    } finally {
      setLoading(false);
    }
  };

  const startEditingTitle = (sessionId: string, currentTitle: string) => {
    setEditingSessionId(sessionId);
    setEditTitle(currentTitle);
    setShowDropdownId(null);
  };

  const saveTitle = async (sessionId: string) => {
    if (loading || !editTitle.trim()) return;
    
    setLoading(true);
    try {
      const accessToken = await getAccessToken();
      const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/chat/session/title?sessionId=${sessionId}&title=${encodeURIComponent(editTitle.trim())}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (response.ok) {
        await fetchChatSessions();
        setEditingSessionId(null);
        setEditTitle('');
      } else {
        console.error('Failed to update chat title');
      }
    } catch (error) {
      console.error('Error updating chat title:', error);
    } finally {
      setLoading(false);
    }
  };

  const cancelEdit = () => {
    setEditingSessionId(null);
    setEditTitle('');
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
    router.push('/');
  };

  const navigation = [
    {
      name: 'Chat',
      href: '/chat',
      icon: MessageCircle,
      current: pathname === '/chat',
    },
    {
      name: 'Integrations',
      href: '/integration',
      icon: Settings,
      current: pathname === '/integration',
    },
    {
      name: 'Boost',
      href: '/boost',
      icon: Wallet,
      current: pathname === '/boost',
    },
  ];

  if (!session) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-gray-600 border-t-white rounded-full animate-spin"></div>
      </div>
    );
  }

  const user = session.user as User;

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/80 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={cn(
        "fixed inset-y-0 left-0 z-50 bg-gray-950/95 backdrop-blur-xl border-r border-gray-800/50 transform transition-all duration-300 ease-in-out lg:translate-x-0",
        sidebarCollapsed ? "w-16" : "w-64",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-800/50">
            {!sidebarCollapsed && (
              <div onClick={() => router.push('/')} style={{ cursor : "pointer"}} className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gradient-to-br from-gray-600 to-gray-800 rounded-lg flex items-center justify-center">
                  <div className="w-3 h-3 bg-white rounded-full"></div>
                </div>
                <span className="text-xl font-semibold bg-gradient-to-r from-gray-300 to-gray-500 bg-clip-text text-transparent">
                  Agent
                </span>
              </div>
            )}
            {sidebarCollapsed && (
              <div className="w-8 h-8 bg-gradient-to-br from-gray-600 to-gray-800 rounded-lg flex items-center justify-center mx-auto">
                <div className="w-3 h-3 bg-white rounded-full"></div>
              </div>
            )}
            <div className="flex items-center space-x-1">
              {/* Desktop collapse button */}
              <Button
                variant="ghost"
                size="sm"
                className="hidden lg:flex text-gray-400 hover:text-white hover:bg-gray-800/50 w-8 h-8 p-0"
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              >
                {sidebarCollapsed ? (
                  <ChevronRight className="w-4 h-4" />
                ) : (
                  <ChevronLeft className="w-4 h-4" />
                )}
              </Button>
              {/* Mobile close button */}
              <Button
                variant="ghost"
                size="sm"
                className="lg:hidden text-gray-400 hover:text-white w-8 h-8 p-0"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* New Chat Button */}
          <div className="p-4 border-b border-gray-800/50">
            <Button
              className={cn(
                "w-full bg-gray-800/80 hover:bg-gray-700/80 text-gray-200 hover:text-white border border-gray-700/50 hover:border-gray-600/50 transition-all duration-200",
                sidebarCollapsed ? "px-2 justify-center" : "justify-start"
              )}
              onClick={createNewChat}
              disabled={loading}
            >
              <Plus className={cn("w-4 h-4", !sidebarCollapsed && "mr-2")} />
              {!sidebarCollapsed && <span>New Chat</span>}
            </Button>
          </div>

          {/* Chat Sessions List */}
          {!sidebarCollapsed && (
            <div className="flex-1 overflow-y-auto p-4">
              <div className="space-y-2">
                <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-3">
                  Recent Chats
                </h3>
                {chatSessions.length > 0 && pathname === '/chat' && (
                  <script
                    dangerouslySetInnerHTML={{
                      __html: `window.initialSessionId = "${chatSessions[0].session_id}"`
                    }}
                  />
                )}
                {chatSessions.map((chatSession) => (
                  <div key={chatSession.session_id} className="relative group">
                    <div className="flex items-center space-x-2 p-3 rounded-xl bg-gray-800/50 border border-gray-700/50 hover:bg-gray-800/70 hover:border-gray-600/50 transition-all duration-200">
                      <MessageCircle className="w-4 h-4 text-gray-500 flex-shrink-0" />
                      
                      {editingSessionId === chatSession.session_id ? (
                        <div className="flex-1 flex items-center space-x-2">
                          <input
                            ref={editInputRef}
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                saveTitle(chatSession.session_id);
                              } else if (e.key === 'Escape') {
                                cancelEdit();
                              }
                            }}
                            className="flex-1 bg-gray-700 text-white text-sm px-2 py-1 rounded border border-gray-600 focus:outline-none focus:border-gray-500"
                            placeholder="Enter title..."
                          />
                          <button
                            onClick={() => saveTitle(chatSession.session_id)}
                            className="text-green-400 hover:text-green-300 p-1"
                            disabled={loading}
                          >
                            <Check className="w-3 h-3" />
                          </button>
                          <button
                            onClick={cancelEdit}
                            className="text-red-400 hover:text-red-300 p-1"
                          >
                            <XIcon className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            className="flex-1 min-w-0 text-left"
                            onClick={() => {
                              setSidebarOpen(false);
                              setShowDropdownId(null);
                              setCurrentSessionId(chatSession.session_id);
                            }}
                          >
                            <span className="text-sm text-gray-300 hover:text-white truncate block">
                              {chatSession.title}
                            </span>
                            <span className="text-xs text-gray-500">
                              {new Date(chatSession.created_at).toLocaleDateString()}
                            </span>
                          </button>
                          
                          <div className="relative">
                            <button
                              onClick={() => setShowDropdownId(
                                showDropdownId === chatSession.session_id ? null : chatSession.session_id
                              )}
                              className="opacity-0 group-hover:opacity-100 text-gray-500 hover:text-gray-300 p-1 transition-opacity"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>
                            
                            {showDropdownId === chatSession.session_id && (
                              <div className="absolute right-0 top-full mt-1 bg-gray-900 border border-gray-800 rounded-xl shadow-xl z-10 min-w-[120px]">
                                <div className="p-1">
                                  <button
                                    onClick={() => startEditingTitle(chatSession.session_id, chatSession.title)}
                                    className="w-full flex items-center space-x-2 px-3 py-2 text-left text-gray-300 hover:text-white hover:bg-gray-800 rounded-lg transition-colors text-sm"
                                  >
                                    <Edit2 className="w-3 h-3" />
                                    <span>Rename</span>
                                  </button>
                                  <button
                                    onClick={() => deleteChat(chatSession.session_id)}
                                    className="w-full flex items-center space-x-2 px-3 py-2 text-left text-red-400 hover:text-red-300 hover:bg-gray-800 rounded-lg transition-colors text-sm"
                                    disabled={loading}
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>Delete</span>
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ))}
                
                {chatSessions.length === 0 && (
                  <div className="text-center py-8">
                    <MessageCircle className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">No chats yet</p>
                    <p className="text-xs text-gray-600">Create your first chat to get started</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Navigation */}
          <nav className={cn("p-4 space-y-2", sidebarCollapsed ? "flex-1" : "")}>
            {navigation.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    "flex items-center rounded-xl transition-all duration-200 group",
                    sidebarCollapsed ? "justify-center p-3 w-10 h-10 mx-auto" : "space-x-3 px-4 py-3",
                    item.current
                      ? "bg-gray-800/80 text-gray-200 border border-gray-700/50 shadow-lg shadow-black/20"
                      : "text-gray-400 hover:text-white hover:bg-gray-800/50 border border-transparent hover:border-gray-700/50"
                  )}
                  onClick={() => setSidebarOpen(false)}
                  title={sidebarCollapsed ? item.name : undefined}
                >
                  <Icon className={cn(
                    "w-5 h-5 transition-colors flex-shrink-0",
                    item.current ? "text-gray-200" : "text-gray-500 group-hover:text-gray-300"
                  )} />
                  {!sidebarCollapsed && <span className="font-medium">{item.name}</span>}
                </Link>
              );
            })}
          </nav>

          {/* User Profile Footer */}
          <div className="p-4 border-t border-gray-800/50">
            {sidebarCollapsed ? (
              <div className="flex justify-center">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="w-10 h-10 rounded-full overflow-hidden border border-gray-700 hover:border-gray-600 transition-colors"
                >
                  <img
                    src={user.user_metadata?.avatar_url || '/api/placeholder/40/40'}
                    alt={user.user_metadata?.full_name || user.user_metadata?.name || 'User'}
                    className="w-full h-full object-cover"
                  />
                </button>
              </div>
            ) : (
              <div className="relative">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl bg-gray-800/50 border border-gray-700/50 hover:bg-gray-800/70 hover:border-gray-600/50 transition-all duration-200"
                >
                  <img
                    src={user.user_metadata?.avatar_url || '/api/placeholder/32/32'}
                    alt={user.user_metadata?.full_name || user.user_metadata?.name || 'User'}
                    className="w-8 h-8 rounded-full border border-gray-700 flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0 text-left">
                    <p className="text-sm font-medium text-white truncate">
                      {user.user_metadata?.full_name || user.user_metadata?.name || 'User'}
                    </p>
                    <p className="text-xs text-gray-400 truncate">{user.email}</p>
                  </div>
                </button>

                {/* User Menu Dropdown */}
                {showUserMenu && (
                  <div className="absolute bottom-full left-0 right-0 mb-2 bg-gray-900 border border-gray-800 rounded-xl shadow-xl">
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
            )}
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className={cn(
        "transition-all duration-300",
        sidebarCollapsed ? "lg:pl-16" : "lg:pl-64"
      )}>
        {/* Mobile header */}
        <div className="lg:hidden flex items-center justify-between p-4 border-b border-gray-800/50 bg-gray-950/95 backdrop-blur-xl">
          <Button
            variant="ghost"
            size="sm"
            className="text-gray-400 hover:text-white"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="w-5 h-5" />
          </Button>
          <span className="text-lg font-semibold bg-gradient-to-r from-gray-300 to-gray-500 bg-clip-text text-transparent">
            Agent
          </span>
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="w-8 h-8 rounded-full overflow-hidden border border-gray-700"
          >
            <img
              src={user.user_metadata?.avatar_url || '/api/placeholder/32/32'}
              alt={user.user_metadata?.full_name || user.user_metadata?.name || 'User'}
              className="w-full h-full object-cover"
            />
          </button>
        </div>

        {/* Page content */}
        <main className="min-h-screen">
          {children}
        </main>
      </div>

      {/* Click outside to close dropdowns */}
      {(showUserMenu || showDropdownId) && (
        <div
          className="fixed inset-0 z-30"
          onClick={() => {
            setShowUserMenu(false);
            setShowDropdownId(null);
          }}
        />
      )}
    </div>
  );
}

export default function DashboardLayout({ children }: LayoutProps) {
  return (
    <ChatProvider>
      <DashboardLayoutContent>{children}</DashboardLayoutContent>
    </ChatProvider>
  );
}