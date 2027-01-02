import { useEffect, useState } from 'react'

export default function VerifyEmail({email, logOnly, busy, submit, edit}) {
    const [seconds, setSeconds] = useState(60)
    useEffect(() => {
        if (!seconds) return
        const timer = setTimeout(() => setSeconds(seconds - 1), 1000)
        return () => clearTimeout(timer)
    }, [seconds])

    return <form className="text-center space-y-5" onSubmit={event => {
        event.preventDefault()
        submit(event.currentTarget.elements.code.value)
    }}>
        <p className="text-slate-600 break-words">
            {logOnly ? 'Local testing only. Laravel logged the code. No email was sent.' :
                <>Enter the 4-digit code sent to <b>{email}</b>.</>} The code expires in 5 minutes.
        </p>
        <input aria-label="Verification code" name="code" inputMode="numeric" autoComplete="one-time-code"
            required pattern="[0-9]{4}" maxLength={4} placeholder="0000" autoFocus
            className="w-52 text-center text-3xl tracking-[.5em] pl-[.5em] py-3 border border-slate-300 rounded-xl focus:outline-blue-600"/>
        <button disabled={busy} className="w-full rounded-lg bg-blue-600 text-white py-3 font-medium disabled:opacity-50">Verify account</button>
        <div className="flex justify-between gap-3 text-sm text-blue-700">
            <button type="button" disabled={busy} onClick={edit}>Edit details</button>
            <button type="button" disabled={busy || seconds > 0} className="disabled:text-slate-500" onClick={() => submit()}>
                {seconds ? 'Resend code in ' + seconds + 's' : 'Resend code'}
            </button>
        </div>
    </form>
}
