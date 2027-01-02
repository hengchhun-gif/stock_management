import { useState } from 'react'
import { Results, Workspace } from '../../components/common/Workspace'
import { useAction, useQuery } from '../../hooks/useQuery'
import { formatCurrency as usd } from '../../utils/formatters'
import orders from '../../services/orderService'

export default function Orders() {
    const [filters, setFilters] = useState({ status: 'pending', page: 1 })
    const query = useQuery(orders.list, filters)
    const { run, message, busy, clear } = useAction()

    function review(id, status) {
        const prompt = status === 'confirmed' ? 'Create a sale and deduct stock for' : 'Reject'
        if (!window.confirm(prompt + ' order #' + id + '?')) return
        run(async () => {
            const result = await orders.review(id, status)
            if (filters.page > 1 && query.data.data.length === 1) setFilters({...filters, page: filters.page - 1})
            else query.reload()
            return 'Order #' + id + ' ' + status + (result.sale_id ? ' · Sale #' + result.sale_id : '')
        })
    }

    return <Workspace title="Customer orders" message={message}>
        <div className="flex flex-wrap gap-2">
            {['pending','confirmed','rejected'].map(status => <button key={status} disabled={busy}
                className={filters.status === status ? 'primary capitalize' : 'capitalize'}
                onClick={()=>{ clear(); setFilters({status, page: 1}) }}>{status}</button>)}
        </div>
        <Results query={query} go={page=>setFilters({...filters, page})}>
            {query.data?.data.map(order => <article key={order.id} className="panel grid gap-3 break-words md:grid-cols-2">
                <div className="min-w-0">
                    <h2>#{order.id} · {order.product_name} · {order.size}</h2>
                    <p>{order.quantity} × {usd(order.unit_price)} = <b>{usd(order.total)}</b></p>
                    <p className="text-sm text-slate-500">{new Date(order.created_at).toLocaleString('en-GB', { timeZone: 'Asia/Phnom_Penh' })}</p>
                    {order.sale_id && <p>Sale #{order.sale_id}</p>}
                </div>
                <div className="min-w-0"><b>{order.name} · {order.phone}</b>
                    <p className="whitespace-pre-wrap">{order.address}</p></div>
                {order.status === 'pending' && <div className="flex gap-2">
                    <button disabled={busy} className="primary" onClick={()=>review(order.id,'confirmed')}>Confirm sale</button>
                    <button disabled={busy} className="danger" onClick={()=>review(order.id,'rejected')}>Reject</button>
                </div>}
            </article>)}
        </Results>
    </Workspace>
}
