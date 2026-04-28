import React, { createContext, useContext, ReactNode, PropsWithChildren } from 'react';
import { useUser, useClerk } from '@clerk/clerk-react';

interface User {
    id: string;
    name: string;
    email: string;
}

interface AuthContextType {
    user: User | null;
    isAuthenticated: boolean;
    signOut: () => void;
    // SignIn and SignUp are handled by Clerk UI directly
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<PropsWithChildren<{}>> = ({ children }) => {
    const { user: clerkUser, isSignedIn } = useUser();
    const { signOut: clerkSignOut } = useClerk();

    const user: User | null = clerkUser ? {
        id: clerkUser.id,
        name: clerkUser.fullName || clerkUser.firstName || 'Usuário',
        email: clerkUser.primaryEmailAddress?.emailAddress || ''
    } : null;

    const signOut = () => {
        clerkSignOut();
    };

    return (
        <AuthContext.Provider value={{ user, isAuthenticated: !!isSignedIn, signOut }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};