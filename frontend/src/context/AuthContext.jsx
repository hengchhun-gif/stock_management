import {
    useState,
    useEffect,
} from 'react';

import authService from '../services/authService';

import { AuthContext } from './auth.js';

export function AuthProvider({ children }) {

    const [user, setUser] = useState(null);
    const [photo, setPhoto] = useState(null);
    const version = user?.photo_version;

    useEffect(() => {
        if (!version) return;
        let active = true;
        let url;
        authService.photo().then(blob => {
            if (!active) return;
            url = URL.createObjectURL(blob);
            setPhoto({ version, url });
        }).catch(() => {
            if (active) setPhoto(null);
        });
        return () => {
            active = false;
            if (url) URL.revokeObjectURL(url);
        };
    }, [version]);

    const updateProfile = async data => {
        const updated = await authService.updateProfile(data);
        setUser(current => current?.id === updated.id ? updated : current);
    };

    const [loading, setLoading] = useState(false);

    const login = async (credentials, verifying = false) => {

        setLoading(true);

        try {

            const response = await authService.login(
                credentials, verifying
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
                photoUrl: photo && photo.version === version ? photo.url : null,
                updateProfile,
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
