'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/utils/supabaseClient';
import type { Session } from '@supabase/supabase-js';
import { Button } from '@/app/components/ui/button';
import { 
  Bot, 
  Sparkles, 
  MessageCircle, 
  Zap, 
  Shield, 
  Users,
  ArrowRight,
  CheckCircle,
  Slack,
  Chrome,
  Figma,
  Calendar,
  FileText,
  Github
} from 'lucide-react';

interface User {
  id: string;
  email: string;
  user_metadata: {
    avatar_url?: string;
    full_name?: string;
    name?: string;
  };
}

interface UserProfile {
  id: number;
  email: string;
  name: string;
  profile_url?: string;
  created_at: string;
  updated_at: string;
}

export default function LandingPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [userId, setUserId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const router = useRouter();

  const getUsrId = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const authUserId = user?.id;
    if (!authUserId) {
      console.error('No authenticated user found');
      return null;
    }

    console.log('Authenticated user ID:', authUserId);
    return authUserId;
  };

  // const createOrUpdateUserProfile = async (authUser: any) => {
  //   console.log('Creating or updating user profile for:', authUser);
  //   try {
  //     const userData = {
  //       id: authUser.id,
  //       email: authUser.email,
  //       name: authUser.user_metadata?.full_name || authUser.user_metadata?.name || 'User',
  //       profile_url: authUser.user_metadata?.avatar_url || null,
  //     };

  //     const { data: existingUser, error: fetchError } = await supabase
  //       .from('users')
  //       .select('*')
  //       .eq('id', authUser.id)
  //       .single();

  //     if (existingUser) {
  //       const { data: updatedUser, error: updateError } = await supabase
  //         .from('users')
  //         .update({
  //           email: userData.email,
  //           name: userData.name,
  //           profile_url: userData.profile_url,
  //           updated_at: new Date().toISOString(),
  //         })
  //         .eq('id', authUser.id)
  //         .select()
  //         .single();

  //       if (updateError) {
  //         console.error('Error updating user profile:', updateError);
  //         return existingUser;
  //       }

  //       console.log('Updated user profile:', updatedUser);
  //       return updatedUser;
  //     } else {
  //       const { data: newUser, error: insertError } = await supabase
  //         .from('users')
  //         .insert(userData)
  //         .select()
  //         .single();

  //       if (insertError) {
  //         console.error('Error creating user profile:', insertError);
  //         return null;
  //       }

  //       console.log('Created new user profile:', newUser);
  //       return newUser;
  //     }
  //   } catch (error) {
  //     console.error('Error in createOrUpdateUserProfile:', error);
  //     return null;
  //   }
  // };

  useEffect(() => {
    const initializeAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      
      // if (session?.user) {
      //   console.log('Session user:', session.user);
      //   // const profile = await createOrUpdateUserProfile(session.user);
      //   if (profile) {
      //     setUserProfile(profile);
      //     setUserId(profile.id);
      //     console.log('User ID for operations:', profile.id);
      //   }
      // }
      
      if(session?.user) {
        console.log('Session user:', session.user);
      }

      setLoading(false);
    };

    initializeAuth();

    const authListener = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('Auth state changed:', event, session?.user?.id);
      setSession(session);
      setSigningIn(false);
      
      if (session?.user) {
        console.log('Session user In authListener:', session.user);
      } else {
        setUserProfile(null);
        setUserId(null);
      }
    });
    
    return () => authListener.data.subscription.unsubscribe();
  }, [router]);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/chat`
        }
      });
      
      if (error) {
        console.error('Error signing in with Google:', error.message);
        setSigningIn(false);
      }
    } catch (error) {
      console.error('Error:', error);
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setUserProfile(null);
    setUserId(null);
  };

  const user = session?.user as User | undefined;
  const displayName = userProfile?.name || 
                     user?.user_metadata?.full_name || 
                     user?.user_metadata?.name || 
                     'User';
  const displayAvatar = userProfile?.profile_url || 
                       user?.user_metadata?.avatar_url

  const integrations = [
    { name: 'Slack', icon: Slack, description: 'Connect team conversations' },
    { name: 'Google Workspace', icon: Chrome, description: 'Access docs, sheets, and drive' },
    { name: 'Figma', icon: Figma, description: 'Design collaboration' },
    { name: 'Calendar', icon: Calendar, description: 'Schedule management' },
    { name: 'Jira', icon: FileText, description: 'Project tracking' },
    { name: 'GitHub', icon: Github, description: 'Code repository access' },
  ];

  const features = [
    {
      icon: MessageCircle,
      title: 'Intelligent Conversations',
      description: 'Advanced AI that understands context and provides meaningful responses across all your connected tools.'
    },
    {
      icon: Zap,
      title: 'Seamless Integrations',
      description: 'Connect your favorite apps and let our AI agent work with your existing workflow without disruption.'
    },
    {
      icon: Shield,
      title: 'Enterprise Security',
      description: 'Bank-level encryption and security protocols to keep your data safe and your conversations private.'
    },
    {
      icon: Users,
      title: 'Team Collaboration',
      description: 'Share insights, collaborate on projects, and keep your team aligned with intelligent assistance.'
    }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-gray-600 border-t-white rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <nav className="fixed top-0 w-full z-50 bg-black/80 backdrop-blur-xl border-b border-gray-800/50">
        <div className="mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-br from-gray-600 to-gray-800 rounded-lg flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
                Agent
              </span>
            </div>
            
            <div className="flex items-center space-x-4">
              {session ? (
                <div className="flex items-center space-x-3">
                  <Button
                    onClick={() => router.push('/chat')}
                    className="bg-gradient-to-r from-gray-800 to-gray-900 hover:from-gray-700 hover:to-gray-800 text-white border border-gray-600 hover:border-gray-500 transition-all duration-200"
                  >
                    Try Agent
                  </Button>
                  <Button
                    onClick={handleSignOut}
                    variant="ghost"
                    className="text-gray-400 hover:text-white"
                  >
                    Sign Out
                  </Button>
                  <div className="flex items-center space-x-2">
                    <img
                      src={displayAvatar}
                      alt={displayName}
                      className="w-8 h-8 rounded-full border border-gray-700"
                      onError={(e) => {
                        e.currentTarget.src = '';
                      }}
                    />
                    <span className="text-sm text-gray-300">{displayName}</span>
                  </div>
                </div>
              ) : (
                <Button
                  onClick={handleGoogleSignIn}
                  disabled={signingIn}
                  className="bg-gradient-to-r from-gray-800 to-gray-900 hover:from-gray-700 hover:to-gray-800 text-white border border-gray-600 hover:border-gray-500 transition-all duration-200 px-6"
                >
                  {signingIn ? (
                    <>
                      <div className="w-4 h-4 border-2 border-gray-400 border-t-white rounded-full animate-spin mr-2" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      <Chrome className="w-4 h-4 mr-2" />
                      Sign in with Google
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <div className="inline-flex items-center space-x-2 bg-gray-900/50 border border-gray-800 rounded-full px-6 py-2 mb-8">
            <Sparkles className="w-4 h-4 text-gray-400" />
            <span className="text-sm text-gray-300">Powered by Advanced AI</span>
          </div>
          
          {session && userProfile && (
            <div className="mb-6">
              <p className="text-lg text-gray-300">
                Welcome back, <span className="text-white font-semibold">{displayName}</span>!
              </p>
            </div>
          )}
          
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold mb-6">
            <span className="bg-gradient-to-r from-white via-gray-200 to-gray-400 bg-clip-text text-transparent">
              Your AI Agent for
            </span>
            <br />
            <span className="bg-gradient-to-r from-gray-300 via-gray-400 to-gray-600 bg-clip-text text-transparent">
              Everything
            </span>
          </h1>
          
          <p className="text-xl text-gray-400 mb-10 max-w-3xl mx-auto leading-relaxed">
            Connect all your favorite tools and let our intelligent AI agent help you work smarter. 
            From Slack conversations to Figma designs, get insights and assistance across your entire workflow.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            {!session ? (
              <Button
                onClick={handleGoogleSignIn}
                disabled={signingIn}
                size="lg"
                className="bg-gradient-to-r from-gray-800 to-gray-900 hover:from-gray-700 hover:to-gray-800 text-white font-semibold px-8 py-4 text-lg border border-gray-600 hover:border-gray-500 transition-all duration-200"
              >
                {signingIn ? (
                  <>
                    <div className="w-5 h-5 border-2 border-gray-400 border-t-white rounded-full animate-spin mr-2" />
                    Signing in...
                  </>
                ) : (
                  <>
                    <Chrome className="w-5 h-5 mr-2" />
                    Get Started with Google
                  </>
                )}
              </Button>
            ) : (
              <Button
                onClick={() => router.push('/chat')}
                size="lg"
                className="bg-gradient-to-r from-gray-800 to-gray-900 hover:from-gray-700 hover:to-gray-800 text-white font-semibold px-8 py-4 text-lg border border-gray-600 hover:border-gray-500 transition-all duration-200"
              >
                Try Agent
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="lg"
              className="text-gray-300 hover:text-white border border-gray-700 hover:border-gray-600 px-8 py-4 text-lg hover:bg-gray-900/50 transition-all duration-200"
              onClick={() => getUsrId()}
            >
              View Demo
            </Button>
          </div>
        </div>
      </section>

      {/* Integrations Preview */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-950/50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4 text-white">
              Connect Your Favorite Tools
            </h2>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              Seamlessly integrate with the apps you use every day
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
            {integrations.map((integration, index) => {
              const Icon = integration.icon;
              return (
                <div
                  key={integration.name}
                  className="bg-gray-900/30 border border-gray-800/50 rounded-2xl p-6 text-center hover:bg-gray-900/50 hover:border-gray-700/50 transition-all duration-300 group"
                >
                  <div className="w-12 h-12 bg-gradient-to-br from-gray-700 to-gray-800 rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300">
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="font-semibold text-white mb-2">{integration.name}</h3>
                  <p className="text-sm text-gray-400">{integration.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4 text-white">
              Why Choose Our AI Agent?
            </h2>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              Built for teams who want to work smarter, not harder
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div
                  key={index}
                  className="bg-gray-900/30 border border-gray-800/50 rounded-2xl p-6 hover:bg-gray-900/50 hover:border-gray-700/50 transition-all duration-300"
                >
                  <div className="w-12 h-12 bg-gradient-to-br from-gray-700 to-gray-800 rounded-xl flex items-center justify-center mb-4">
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-semibold text-white mb-3">{feature.title}</h3>
                  <p className="text-gray-400 leading-relaxed">{feature.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-950/50">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-bold mb-6 text-white">
            Ready to Transform Your Workflow?
          </h2>
          <p className="text-xl text-gray-400 mb-10">
            Join thousands of teams already using our AI agent to boost productivity
          </p>
          
          {!session ? (
            <Button
              onClick={handleGoogleSignIn}
              disabled={signingIn}
              size="lg"
              className="bg-gradient-to-r from-gray-800 to-gray-900 hover:from-gray-700 hover:to-gray-800 text-white font-semibold px-8 py-4 text-lg border border-gray-600 hover:border-gray-500 transition-all duration-200"
            >
              {signingIn ? (
                <>
                  <div className="w-5 h-5 border-2 border-gray-400 border-t-white rounded-full animate-spin mr-2" />
                  Signing in...
                </>
              ) : (
                <>
                  <Chrome className="w-5 h-5 mr-2" />
                  Start Free with Google
                </>
              )}
            </Button>
          ) : (
            <Button
              onClick={() => router.push('/chat')}
              size="lg"
              className="bg-gradient-to-r from-gray-800 to-gray-900 hover:from-gray-700 hover:to-gray-800 text-white font-semibold px-8 py-4 text-lg border border-gray-600 hover:border-gray-500 transition-all duration-200"
            >
              Continue to Dashboard
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-800/50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center space-x-3 mb-4 md:mb-0">
              <div className="w-6 h-6 bg-gradient-to-br from-gray-600 to-gray-800 rounded-lg flex items-center justify-center">
                <Sparkles className="w-3 h-3 text-white" />
              </div>
              <span className="text-lg font-semibold text-white">Agent</span>
            </div>
            <div className="text-sm text-gray-400">
              © 2025 Agent. All rights reserved.
              {userId && (
                      <span className="text-xs text-gray-500">ID: {userId}</span>
                    )}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}