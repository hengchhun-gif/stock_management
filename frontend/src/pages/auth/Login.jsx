import { useState } from 'react';

import {
    Navigate,
    Link,
    useSearchParams,
} from 'react-router-dom';

import {
    Boxes,
    Mail,
    Lock,
    Eye,
    EyeOff,
    LoaderCircle,
    AlertCircle,
} from 'lucide-react';

import { useAuth } from '../../hooks/useAuth';

import {
    getRoleRedirect,
} from '../../utils/roleRedirect';

import {
    getErrorMessage,
} from '../../utils/errorHandler';

export default function Login({ onRegister }) {

    const [params] = useSearchParams();

    const { login, loading, user } = useAuth();

    const [email, setEmail] = useState('');

    const [password, setPassword] = useState('');

    const [showPassword, setShowPassword] =
        useState(false);

    const [error, setError] = useState('');

    const handleSubmit = async (event) => {

        event.preventDefault();

        if (loading) return;

        setError('');

        try {

            await login({
                email: email.trim(),
                password,
            });

        } catch (error) {

            setError(getErrorMessage(error));

        }
    };

    if (user) {

        return (
            <Navigate
                to={getRoleRedirect(user.role, params.get('product'))}
                replace
            />
        );

    }

    return (
        <div className={onRegister ? '' : 'min-h-screen flex items-center justify-center bg-slate-100 p-6'}>

            <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8">

                {/* Logo and heading */}

                <div className="text-center mb-8">

                    <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4">

                        <Boxes
                            size={34}
                            className="text-white"
                        />

                    </div>

                    <h1 className="text-2xl font-bold text-slate-900">
                        {onRegister ? 'Welcome back' : 'Stock Management'}
                    </h1>

                    <p className="text-slate-500 mt-2">
                        Sign in to your account
                    </p>

                </div>

                {/* Error message */}

                {error && (

                    <div
                        role="alert"
                        className="flex items-start gap-2 bg-red-50 text-red-600 border border-red-200 rounded-lg p-3 mb-5 text-sm"
                    >

                        <AlertCircle
                            size={18}
                            className="shrink-0"
                        />

                        <span>{error}</span>

                    </div>

                )}

                {/* Login form */}

                <form
                    onSubmit={handleSubmit}
                    className="space-y-5"
                >

                    {/* Email */}

                    <div>

                        <label
                            htmlFor="email"
                            className="block text-sm font-medium text-slate-700 mb-2"
                        >
                            Email address
                        </label>

                        <div className="relative">

                            <Mail
                                size={18}
                                className="absolute left-3 top-3.5 text-slate-400"
                            />

                            <input
                                id="email"
                                type="email"
                                value={email}
                                onChange={(e) =>
                                    setEmail(e.target.value)
                                }
                                placeholder="Enter your email"
                                autoComplete="username"
                                required
                                disabled={loading}
                                className="w-full border border-slate-300 rounded-lg py-3 pl-10 pr-4 outline-none focus:ring-2 focus:ring-blue-500"
                            />

                        </div>

                    </div>

                    {/* Password */}

                    <div>

                        <label
                            htmlFor="password"
                            className="block text-sm font-medium text-slate-700 mb-2"
                        >
                            Password
                        </label>

                        <div className="relative">

                            <Lock
                                size={18}
                                className="absolute left-3 top-3.5 text-slate-400"
                            />

                            <input
                                id="password"
                                type={
                                    showPassword
                                        ? 'text'
                                        : 'password'
                                }
                                value={password}
                                onChange={(e) =>
                                    setPassword(e.target.value)
                                }
                                placeholder="Enter your password"
                                autoComplete="current-password"
                                required
                                disabled={loading}
                                className="w-full border border-slate-300 rounded-lg py-3 pl-10 pr-12 outline-none focus:ring-2 focus:ring-blue-500"
                            />

                            <button
                                type="button"
                                aria-label={
                                    showPassword
                                        ? 'Hide password'
                                        : 'Show password'
                                }
                                onClick={() =>
                                    setShowPassword(
                                        !showPassword
                                    )
                                }
                                className="absolute right-3 top-3.5 text-slate-400"
                            >

                                {showPassword
                                    ? <EyeOff size={20} />
                                    : <Eye size={20} />
                                }

                            </button>

                        </div>

                    </div>

                    {/* Submit button */}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-lg transition disabled:opacity-50"
                    >

                        {loading && (
                            <LoaderCircle
                                size={20}
                                className="animate-spin"
                            />
                        )}

                        {loading
                            ? 'Signing in...'
                            : 'Sign in'
                        }

                    </button>

                </form>

                <p className="text-center text-sm text-slate-600 mt-6">
                    New customer? {onRegister
                        ? <button className="font-semibold text-blue-700" onClick={onRegister}>Register</button>
                        : <Link className="font-semibold text-blue-700 hover:underline"
                            to={{ pathname: '/register', search: params.toString() }}>Register</Link>}
                </p>

            </div>

        </div>
    );
}
