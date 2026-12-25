import { useState } from 'react'
import { Workspace, Dates, Summary, Results, Table } from '../../components/common/Workspace'
import { useAuth } from '../../hooks/useAuth'
import { useQuery } from '../../hooks/useQuery'
import { filters } from '../../utils/form'
import reports from '../../services/reportService'
import SalesChart from '../../components/dashboard/SalesChart'
import TopProducts from '../../components/dashboard/TopProducts'
import { formatCurrency as usd } from '../../utils/formatters'

function InventoryReport() {
    const [page,go] = useState(1)
    const query = useQuery(reports.getInventoryReport,{page})
    return <Results query={query} go={go}>
        <Summary values={query.data?.summary}/>
        <Table rows={query.data?.products} columns={{
            Product:p=>p.name, SKU:p=>p.sku, Size:p=>p.size, Units:p=>p.quantity,
            'Selling price':p=>usd(p.selling_price), 'Stock value':p=>usd(p.quantity*p.selling_price)
        }}/>
    </Results>
}

function SalesReport() {
    const [params,set] = useState({})
    const query = useQuery(reports.getSalesReport,params)
    const top = useQuery(reports.getTopProducts,params)
    const data = query.data
    return <>
        <form className="fields panel" onSubmit={event=>set(filters(event))}>
            <Dates/>
            <label>Group by<select name="group_by"><option value="day">Day</option><option value="month">Month</option><option value="year">Year</option></select></label>
            <button className="primary">Run report</button>
        </form>
        <Results query={query}>
            {data && <>
                <p>{data.date_from} — {data.date_to} · Phnom Penh time</p>
                <Summary values={data.summary}/>
                <SalesChart data={data.report}/>
                <Table rows={data.report} columns={{
                    Period:r=>r.period, Invoices:r=>r.total_sales, Revenue:r=>usd(r.revenue),
                    ...(data.summary.total_cost!=null ? {Cost:r=>usd(r.total_cost)} : {}),
                    ...(data.summary.gross_profit!=null ? {'Gross profit':r=>usd(r.gross_profit)} : {})
                }}/>
            </>}
        </Results>
        <Results query={top}><TopProducts products={top.data?.products}/></Results>
    </>
}

export default function Reports() {
    const {user,hasPermission:can} = useAuth()
    const [inventory,select] = useState(!can('create_sales'))
    return <Workspace title="Reports">
        <div className="flex gap-2">
            {can('create_sales') && <button className={inventory?'':'primary'} onClick={()=>select(false)}>{user.role==='admin'?'Sales':'My sales'}</button>}
            {can('manage_stock') && <button className={inventory?'primary':''} onClick={()=>select(true)}>Inventory</button>}
        </div>
        {inventory?<InventoryReport/>:<SalesReport/>}
    </Workspace>
}
