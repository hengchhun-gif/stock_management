import { Outlet } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';

import { useAuth } from '../hooks/useAuth';

export default function PermissionRoute({
    permissions = [],
    any = false,
}) {

    const { hasPermission } = useAuth();

    const allowed = any ? permissions.some(hasPermission) : permissions.every(
        (permission) => hasPermission(permission)
    );

    if (!allowed) {

        return (
            <div className="bg-white rounded-xl p-10 text-center">

                <ShieldAlert
                    size={48}
                    className="mx-auto text-red-500 mb-4"
                />

                <h1 className="text-2xl font-bold">
                    Access Denied
                </h1>

                <p className="text-slate-500 mt-2">
                    You do not have permission to access this page.
                </p>

            </div>
        );

    }

    return <Outlet />;
}