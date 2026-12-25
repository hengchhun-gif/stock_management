import {
    Navigate,
    Outlet,
} from 'react-router-dom';

import { useAuth } from '../hooks/useAuth';

import {
    getRoleRedirect,
} from '../utils/roleRedirect';

export default function ProtectedRoute({
    roles = [],
}) {

    const { user, isAuthenticated } = useAuth();

    if (!isAuthenticated) {

        return <Navigate to="/login" replace />;

    }

    if (
        roles.length > 0
        && !roles.includes(user.role)
    ) {

        return (
            <Navigate
                to={getRoleRedirect(user.role)}
                replace
            />
        );

    }

    return <Outlet />;
}