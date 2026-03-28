import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../supabase';
import { User } from '@supabase/supabase-js';
import { UserProfile } from '../types';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signUpWithEmail: (email: string, password: string, username: string) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      // Check local storage for demo user
      const savedDemoUser = localStorage.getItem('demo_user');
      if (savedDemoUser) {
        const parsed = JSON.parse(savedDemoUser);
        setUser(parsed.user);
        setProfile(parsed.profile);
      }
      setLoading(false);
      return;
    }

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      
      if (currentUser) {
        fetchProfile(currentUser.id);
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const fetchProfile = async (userId: string) => {
    if (!isSupabaseConfigured) return;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error && error.code === 'PGRST116') {
        // Profile doesn't exist, initialize it
        // This usually happens after first sign-in
        const { data: userData } = await supabase.auth.getUser();
        const newProfile: UserProfile = {
          id: userId,
          username: userData.user?.user_metadata?.username || userData.user?.email?.split('@')[0] || 'New Reader',
          titles: ['Newbie'],
          wallet_balance: 100,
          streak_count: 0,
          is_member: false,
        };
        
        const { data: createdProfile, error: createError } = await supabase
          .from('profiles')
          .insert([newProfile])
          .select()
          .single();

        if (createError) throw createError;
        setProfile(createdProfile);
      } else if (error) {
        throw error;
      } else {
        setProfile(data);
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
    } finally {
      setLoading(false);
    }

    // Set up real-time subscription for profile
    const channel = supabase
      .channel(`profile:${userId}`)
      .on('postgres_changes', { 
        event: 'UPDATE', 
        schema: 'public', 
        table: 'profiles', 
        filter: `id=eq.${userId}` 
      }, (payload) => {
        setProfile(payload.new as UserProfile);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const signInWithGoogle = async () => {
    if (!isSupabaseConfigured) {
      // Mock Google Sign In
      const mockUser = { id: 'demo-user', email: 'demo@example.com', user_metadata: { full_name: 'Demo Reader' } } as any;
      const mockProfile: UserProfile = {
        id: 'demo-user',
        username: 'Demo Reader',
        titles: ['Lounge Explorer'],
        wallet_balance: 500,
        streak_count: 5,
        is_member: true
      };
      setUser(mockUser);
      setProfile(mockProfile);
      localStorage.setItem('demo_user', JSON.stringify({ user: mockUser, profile: mockProfile }));
      return;
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin
      }
    });
    if (error) throw error;
  };

  const signUpWithEmail = async (email: string, password: string, username: string) => {
    if (!isSupabaseConfigured) {
      const mockUser = { id: 'demo-user', email } as any;
      const mockProfile: UserProfile = {
        id: 'demo-user',
        username,
        titles: ['Newbie'],
        wallet_balance: 100,
        streak_count: 0,
        is_member: false
      };
      setUser(mockUser);
      setProfile(mockProfile);
      localStorage.setItem('demo_user', JSON.stringify({ user: mockUser, profile: mockProfile }));
      return;
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username }
      }
    });
    if (error) throw error;
    
    if (data.user) {
      // Profile creation is handled by fetchProfile or a database trigger
      // But we can also do it here explicitly to be safe
      const newProfile: UserProfile = {
        id: data.user.id,
        username: username,
        titles: ['Newbie'],
        wallet_balance: 100,
        streak_count: 0,
        is_member: false,
      };
      await supabase.from('profiles').upsert([newProfile]);
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    if (!isSupabaseConfigured) {
      const mockUser = { id: 'demo-user', email } as any;
      const mockProfile: UserProfile = {
        id: 'demo-user',
        username: email.split('@')[0],
        titles: ['Returning Reader'],
        wallet_balance: 250,
        streak_count: 3,
        is_member: false
      };
      setUser(mockUser);
      setProfile(mockProfile);
      localStorage.setItem('demo_user', JSON.stringify({ user: mockUser, profile: mockProfile }));
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
  };

  const logout = async () => {
    if (!isSupabaseConfigured) {
      setUser(null);
      setProfile(null);
      localStorage.removeItem('demo_user');
      return;
    }
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      profile, 
      loading, 
      signInWithGoogle, 
      signUpWithEmail, 
      signInWithEmail, 
      logout 
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
