import { Menu, UserCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

export default function Navbar({ onMenuClick }) {

    const { user, photoUrl } = useAuth();

    const roleNames = {
        admin: 'Administrator',
        desk_manager: 'Desk Manager',
        client: 'Client',
    };

    return (
        <header className="sticky top-0 z-30 h-20 bg-white border-b border-slate-200 flex items-center justify-between px-4 md:px-8">

            <div className="flex items-center gap-4">

                <button
                    onClick={onMenuClick}
                    aria-label="Open menu"
                    className="lg:hidden p-2 rounded-lg hover:bg-slate-100"
                >
                    <Menu size={24} />
                </button>

                <h2 className="font-semibold text-slate-700 hidden sm:block">
                    Stock Management System
                </h2>

            </div>

            <Link to="/profile" aria-label="My profile" title="My profile" className="flex min-w-0 items-center gap-3 rounded-xl p-1 hover:bg-slate-100">

                <div className="w-11 h-11 shrink-0 overflow-hidden bg-blue-100 text-blue-600 rounded-full flex items-center justify-center">
                    {photoUrl ? <img src={photoUrl} alt="" className="size-full object-cover" /> : <UserCircle size={26} />}
                </div>

                <div className="min-w-0">

                    <p className="truncate max-w-48 text-sm font-semibold text-slate-800">
                        {user?.name}
                    </p>

                    <p className="text-xs text-slate-500">
                        {roleNames[user?.role]}
                    </p>

                </div>

            </Link>

        </header>
    );
}
