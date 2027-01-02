import { useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import auth from '../../services/authService'
import { getErrorMessage } from '../../utils/errorHandler'
import { getRoleRedirect } from '../../utils/roleRedirect'
import VerifyEmail from './VerifyEmail'

const fields = [
    ['name', 'Full name', 'text', 'name'],
    ['email', 'Gmail address', 'email', 'email'],
    ['phone', 'Phone number', 'tel', 'tel'],
    ['password', 'Password (at least 8 characters)', 'password', 'new-password'],
    ['password_confirmation', 'Confirm password', 'password', 'new-password'],
]

export default function Register({ onLogin }) {
    const [params] = useSearchParams()
    const { user, login } = useAuth()
    const [details, setDetails] = useState({})
    const [pending, setPending] = useState(null)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')

    if (user) return <Navigate replace to={getRoleRedirect(user.role, params.get('product'))}/>

    async function submit(code) {
        if (busy) return
        setBusy(true)
        setError('')
        try {
            if (code) {
                await login({ email: details.email, challenge: pending.challenge, code }, true)
            } else {
                const result = await auth.register({ ...details, phone: details.phone.replace(/[ ()-]/g, '') })
                setPending(result)
            }
        } catch (err) {
            setError(getErrorMessage(err))
        } finally {
            setBusy(false)
        }
    }

    return <div className={onLogin ? '' : 'min-h-screen grid place-items-center bg-slate-100 p-4'}>
        <section className="w-full max-w-md rounded-2xl bg-white p-7 shadow-xl text-slate-900">
            <h1 className="text-center text-2xl font-bold mb-5">{pending ? 'Verify your email' : 'Create a customer account'}</h1>
            {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 text-red-700 p-3 text-sm">{error}</p>}
            {pending ? <VerifyEmail key={pending.challenge} logOnly={pending.log_only} email={details.email} busy={busy} submit={submit}
                edit={() => { setPending(null); setError('') }}/> :
                <form className="space-y-4" onSubmit={event => { event.preventDefault(); submit() }}>
                    {fields.map(([name, label, type, autocomplete]) =>
                        <label className="block text-sm font-medium" key={name}>{label}
                            <input className="block mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:outline-blue-600"
                                name={name} type={type} autoComplete={autocomplete} required disabled={busy}
                                minLength={type === 'password' ? 8 : undefined}
                                value={details[name] ?? ''} onChange={event => setDetails({...details, [name]: event.target.value})}/>
                        </label>)}
                    <button disabled={busy} className="w-full rounded-lg bg-blue-600 text-white py-3 font-medium disabled:opacity-50">
                        {busy ? 'Sending…' : 'Send verification code'}
                    </button>
                </form>}
            <p className="mt-6 text-center text-sm">Already registered? {onLogin
                ? <button className="font-semibold text-blue-700" onClick={onLogin}>Sign in</button>
                : <Link className="font-semibold text-blue-700"
                    to={{ pathname: '/login', search: params.toString() }}>Sign in</Link>}</p>
        </section>
    </div>
}
