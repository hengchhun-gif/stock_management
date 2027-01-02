import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../utils/errorHandler'

// Use stable service functions. Ignore responses for old filters and pages.
export function useQuery(service, params = {}) {
    const [revision, bump] = useState(0)
    const reload = useCallback(() => bump(n => n + 1), [])
    const key = JSON.stringify([params, revision])
    const [result, setResult] = useState({})
    useEffect(() => {
        if (!service) return
        let current = true
        service(JSON.parse(key)[0]).then(
            data => { if (current) setResult({ key, service, data }) },
            error => { if (current) setResult({ key, service, error: getErrorMessage(error) }) }
        )
        return () => { current = false }
    }, [service, key])
    const ready = key === result.key && service === result.service
    return {
        ...(ready ? result : {}),
        previousData: service === result.service ? result.data : undefined,
        loading: Boolean(service && !ready),
        reload,
    }
}

export function useAction() {
    const [busy, setBusy] = useState(false)
    const [message, setMessage] = useState('')
    const run = async task => {
        if (busy) return
        setBusy(true)
        setMessage('')
        try { setMessage(await task() || 'Saved successfully.') }
        catch (error) { setMessage(getErrorMessage(error)) }
        finally { setBusy(false) }
    }
    return { busy, message, run, clear: () => setMessage('') }
}
