import { NavLink } from 'react-router-dom';

import {
    Boxes,
    Store,
    LogOut,
    X,
} from 'lucide-react';

import { useAuth } from '../../hooks/useAuth';
import { getNavigation } from '../../utils/navigation';

export default function Sidebar({
    isOpen,
    onClose,
}) {

    const {
        user,
        logout,
        hasPermission,
    } = useAuth();

    const navigation = getNavigation(user.role);

    const menus = navigation.filter((item) => {

        if (item.any && !item.any.some(hasPermission)) return false;

        if (
            item.adminOnly
            && user.role !== 'admin'
        ) {
            return false;
        }

        if (
            item.permission
            && !hasPermission(item.permission)
        ) {
            return false;
        }

        return true;
    });

    const handleLogout = async () => {

        try {
            await logout();
        } catch {
            // Local authentication is cleared.
        }
    };

    return (
        <>
            {/* Mobile background overlay */}

            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 lg:hidden"
                    onClick={onClose}
                />
            )}

            <aside
                className={`
                    fixed top-0 left-0 h-screen
                    w-64 bg-slate-900 text-white
                    flex flex-col z-50
                    transition-transform duration-300
                    lg:translate-x-0
                    ${isOpen
                        ? 'translate-x-0'
                        : '-translate-x-full'}
                `}
            >

                {/* Logo */}

                <div className="h-20 flex items-center gap-3 px-5 border-b border-slate-700">

                    <div className="bg-blue-600 p-2 rounded-lg">
                        <Boxes size={26} />
                    </div>

                    <div>
                        <h1 className="font-bold text-lg">
                            Stock Manager
                        </h1>

                        <p className="text-xs text-slate-400">
                            Management System
                        </p>
                    </div>

                    <button
                        onClick={onClose}
                        aria-label="Close menu"
                        className="ml-auto lg:hidden"
                    >
                        <X size={20} />
                    </button>

                </div>

                {/* Navigation */}

                <nav className="flex-1 overflow-y-auto px-3 py-6">

                    <p className="px-3 mb-3 text-xs font-semibold text-slate-500">
                        MANAGEMENT
                    </p>

                    <div className="space-y-1">

                        {menus.map((item) => {

                            const Icon = item.icon;

                            return (
                                <NavLink
                                    key={item.path}
                                    to={item.path}
                                    end
                                    onClick={onClose}
                                    className={({ isActive }) =>
                                        `flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                                            isActive
                                                ? 'bg-blue-600 text-white'
                                                : 'text-slate-300 hover:bg-slate-800'
                                        }`
                                    }
                                >
                                    <Icon size={20} />

                                    <span className="text-sm">
                                        {item.name}
                                    </span>
                                </NavLink>
                            );

                        })}

                        {user.role === 'admin' && (
                            <a href="/" target="_blank" rel="noopener noreferrer"
                                className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm text-slate-300 hover:bg-slate-800">
                                <Store size={20} /> View Store
                            </a>
                        )}

                    </div>

                </nav>

                {/* Logout */}

                <div className="p-4 border-t border-slate-700">

                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-3 w-full px-4 py-3 text-red-400 hover:bg-red-500/10 rounded-lg"
                    >
                        <LogOut size={20} />
                        Logout
                    </button>

                </div>

            </aside>
        </>
    );
}
