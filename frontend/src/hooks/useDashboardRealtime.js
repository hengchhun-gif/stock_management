import { useEffect } from 'react'
import { useQuery } from './useQuery'

export function useDashboardRealtime(service) {
    const query = useQuery(service)
    const { reload } = query

    useEffect(() => {
        if (!import.meta.env.VITE_REVERB_APP_KEY) return
        let disposed = false
        let echo, timer
        function refresh() {
            if (disposed || timer) return
            timer = setTimeout(() => {
                timer = undefined
                reload()
            }, 250)
        }

        import('../api/echo').then(({ connectDashboard }) => {
            if (disposed) return
            echo = connectDashboard()
            echo.private('dashboard')
                .listen('DashboardUpdated', refresh)
                .subscribed(refresh)
        }).catch(() => console.warn('Dashboard live updates unavailable.'))

        return () => {
            disposed = true
            clearTimeout(timer)
            echo?.disconnect()
        }
    }, [reload])

    return query.loading && query.previousData
        ? { ...query, data: query.previousData, loading: false }
        : query
}
