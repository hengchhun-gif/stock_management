import Loading from './Loading'
import EmptyState from './EmptyState'
import ErrorMessage from './ErrorMessage'
import { formatCurrency } from '../../utils/formatters'

export function Workspace({title, action, children, message}) {
    return <section className="workspace space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-3xl font-bold">{title}</h1>{action}
        </header>
        {message && <p className="panel" role="status">{message}</p>}
        {children}
    </section>
}

export function Results({query, children, go}) {
    if (query.loading) return <Loading />
    if (query.error) return <ErrorMessage message={query.error} onRetry={query.reload}/>
    const meta = query.data?.meta ?? query.data?.pagination ?? query.data
    return <>
        {query.data?.data?.length === 0 ? <EmptyState message="No records found."/> : children}
        {go && meta?.last_page > 1 && <div className="flex justify-center gap-4 items-center">
            <button disabled={meta.current_page <= 1} onClick={()=>go(meta.current_page-1)}>Previous</button>
            {meta.current_page} / {meta.last_page}
            <button disabled={meta.current_page >= meta.last_page} onClick={()=>go(meta.current_page+1)}>Next</button>
        </div>}
        {go && meta?.last_page === 1 && meta.current_page > 1 && <button onClick={()=>go(1)}>First page</button>}
    </>
}

export function Field({label, ...props}) {
    return <label>{label}<input {...props}/></label>
}

export function Dates() {
    return <><Field label="From" type="date" name="date_from"/><Field label="Through" type="date" name="date_to"/></>
}

export function Summary({values}) {
    return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Object.entries(values ?? {}).map(([key,value])=><div className="panel" key={key}>
            <p className="capitalize text-sm text-slate-500">{key.replaceAll('_',' ')}</p>
            <strong className="text-xl">{/cost|profit|amount|value|revenue/.test(key) ? formatCurrency(value) : value}</strong>
        </div>)}
    </div>
}

export function Table({columns, rows=[]}) {
    if (!rows.length) return <EmptyState message="No records found."/>
    return <div className="panel overflow-x-auto"><table className="w-full text-left text-sm">
        <thead><tr>{Object.keys(columns).map(title=><th key={title}>{title}</th>)}</tr></thead>
        <tbody>{rows.map((row,i)=><tr key={row.id ?? i}>
            {Object.entries(columns).map(([title,render])=><td key={title}>{render(row) ?? '—'}</td>)}
        </tr>)}</tbody>
    </table></div>
}
