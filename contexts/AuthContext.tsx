
import React, { createContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '../services/supabase';
import type { Session, User } from '@supabase/supabase-js';
import { Profile } from '../types';

interface AuthContextType {
    session: Session | null;
    user: User | null;
    profile: Profile | null;
    isAdmin: boolean;
    signOut: () => Promise<void>;
    loading: boolean;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [session, setSession] = useState<Session | null>(null);
    const [user, setUser] = useState<User | null>(null);
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setLoading(true);

        // Fetch initial session
        supabase.auth.getSession().then(async ({ data: { session } }) => {
            setSession(session);
            const currentUser = session?.user ?? null;
            setUser(currentUser);

            if (currentUser) {
                try {
                    const { data, error } = await supabase
                        .from('profiles')
                        .select('*')
                        .eq('id', currentUser.id)
                        .single();
                    if (error && error.code !== 'PGRST116') throw error;
                    setProfile(data || null);
                } catch (error) {
                    console.error("Error fetching profile:", JSON.stringify(error, null, 2));
                    setProfile(null);
                }
            } else {
                setProfile(null);
            }
            setLoading(false);
        });

        // Set up auth state change listener
        const { data: authListener } = supabase.auth.onAuthStateChange(
            async (_event, session) => {
                setSession(session);
                const currentUser = session?.user ?? null;
                setUser(currentUser);

                if (currentUser) {
                    try {
                        const { data, error } = await supabase
                            .from('profiles')
                            .select('*')
                            .eq('id', currentUser.id)
                            .single();
                        if (error && error.code !== 'PGRST116') throw error;
                        setProfile(data || null);
                    } catch (error) {
                        console.error("Error fetching profile on state change:", JSON.stringify(error, null, 2));
                        setProfile(null);
                    }
                } else {
                    setProfile(null);
                }
            }
        );

        return () => {
            authListener.subscription.unsubscribe();
        };
    }, []);

    const signOut = async () => {
        await supabase.auth.signOut();
        // The onAuthStateChange listener will automatically clear session, user, and profile.
    };
    
    const isAdmin = profile?.role === 'admin';

    const value = {
        session,
        user,
        profile,
        isAdmin,
        signOut,
        loading,
    };

    return <AuthContext.Provider value={value}>{!loading && children}</AuthContext.Provider>;
};