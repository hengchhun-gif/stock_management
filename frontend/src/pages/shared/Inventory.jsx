import { useState } from 'react'
import stock from '../../services/stockService'
import { useQuery, useAction } from '../../hooks/useQuery'
import { formatDate } from '../../utils/formatters'
import { filters } from '../../utils/form'
import ProductPicker from '../../components/common/ProductPicker'
import { Workspace, Table, Dates, Field, Results } from '../../components/common/Workspace'

export default function Inventory() {
    const [selected, select] = useState(null)
    const [low, toggle] = useState(false)
    const [params, set] = useState({})
    const [revision, refresh] = useState(0)
    const query = useQuery(low ? stock.getLowStock : stock.getTransactions, params)
    const {busy, run, message} = useAction()

    function choose(product) {
        select(product)
        toggle(false)
        set(product ? {product_id:product.id} : {})
    }

    function record(event) {
        const {type,...data} = filters(event)
        const id = selected.id
        run(async ()=>{
            const submit = type==='IN' ? stock.stockIn : stock.stockOut
            const {data:entry} = await submit({...data,product_id:id})
            refresh(n=>n+1)
            choose(null)
            query.reload()
            return 'Stock '+type+' recorded for '+entry.product.sku+'. New quantity '+entry.new_quantity+'.'
        })
    }

    return <Workspace title="Inventory" message={message}>
        <ProductPicker key={revision} choose={choose}/>
        {selected && <form key={selected.id} className="panel space-y-4" onSubmit={record}>
            <h2>{selected.name} · {selected.sku} · {selected.quantity} units</h2>
            <div className="fields">
                <label>Movement<select name="type"><option value="IN">Stock IN</option><option value="OUT">Stock OUT</option></select></label>
                <Field label="Quantity" name="quantity" type="number" min="1" max="1000000" required/>
                <Field label="Reference" name="reference"/><Field label="Note" name="note"/>
                <button className="primary" disabled={busy}>Record movement</button>
                <button type="button" onClick={()=>choose(null)}>Clear product</button>
            </div>
            <p className="text-sm text-slate-500">Manual stock OUT does not create a sale.</p>
        </form>}
        <div className="flex gap-2">
            <button className={!low?'primary':''} onClick={()=>{if (low) choose(null)}}>Movement history</button>
            <button className={low?'primary':''} onClick={()=>{select(null);toggle(true);set({})}}>Low stock</button>
        </div>
        {!low && <form key={selected?.id} className="fields panel" onSubmit={e=>set({...filters(e),product_id:selected?.id})}>
            <Dates/><label>Movement<select name="type"><option value="">All</option><option>IN</option><option>OUT</option></select></label>
            <button>Filter</button>
        </form>}
        <Results query={query} go={page=>set({...params,page})}>
            <Table rows={query.data?.data} columns={low ? {
                Product:p=><button onClick={()=>{choose(p);window.scrollTo(0,0)}}>{p.name} · {p.sku}</button>,
                Quantity:p=>p.quantity, Threshold:p=>p.low_stock_alert
            } : {
                Date:t=>formatDate(t.transaction_date), Product:t=>t.product?.sku, Movement:t=>t.type,
                Units:t=>t.quantity, Before:t=>t.previous_quantity, After:t=>t.new_quantity,
                Reference:t=>t.reference, Note:t=>t.note, By:t=>t.user?.name
            }}/>
        </Results>
    </Workspace>
}
