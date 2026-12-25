import {
    useState,
    useEffect,
} from 'react';

import authService from '../services/authService';

import { AuthContext } from './auth.js';

export function AuthProvider({ children }) {

    const [user, setUser] = useState(null);

    const [loading, setLoading] = useState(false);

    const login = async (credentials) => {

        setLoading(true);

        try {

            const response = await authService.login(
                credentials
            );

            setUser(response.user);

            return response.user;

        } finally {

            setLoading(false);

        }
    };

    const logout = async () => {

        try {

            await authService.logout();

        } finally {

            setUser(null);

        }
    };

    const hasRole = (role) => {
        return user?.role === role;
    };

    const hasPermission = (permission) => {

        if (!user) return false;

        if (user.role === 'admin') return true;

        return user.permissions?.[permission] === true;
    };

    useEffect(() => {

        const handleUnauthorized = () => {
            setUser(null);
        };

        window.addEventListener(
            'auth:unauthorized',
            handleUnauthorized
        );

        return () => {

            window.removeEventListener(
                'auth:unauthorized',
                handleUnauthorized
            );

        };

    }, []);

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                login,
                logout,
                hasRole,
                hasPermission,
                isAuthenticated: Boolean(user),
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}