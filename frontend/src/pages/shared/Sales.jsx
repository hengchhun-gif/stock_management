import { useState } from 'react'
import sales from '../../services/saleService'
import { useAction, useQuery } from '../../hooks/useQuery'
import { filters } from '../../utils/form'
import { formatCurrency as usd, formatDate } from '../../utils/formatters'
import ProductPicker from '../../components/common/ProductPicker'
import { Workspace, Field, Results, Dates, Table } from '../../components/common/Workspace'

function Invoice({sale, close}) {
    return <article className="panel space-y-3">
        <h2 className="break-all">{sale.invoice_number}</h2>
        <p>{formatDate(sale.sale_date)} · {sale.user?.name}</p>
        <Table rows={sale.items} columns={{
            Product:i=>i.product?.name, SKU:i=>i.product?.sku, Size:i=>i.product?.size,
            Units:i=>i.quantity, Price:i=>usd(i.unit_price), Subtotal:i=>usd(i.subtotal),
            ...(sale.total_cost!=null ? {Cost:i=>usd(i.total_cost)} : {}),
            ...(sale.total_profit!=null ? {'Gross profit':i=>usd(i.profit)} : {})
        }}/>
        <p>{sale.note}</p>
        <strong>Total {usd(sale.total_amount)}</strong>
        {sale.total_cost!=null && <p>Total cost {usd(sale.total_cost)}</p>}
        {sale.total_profit!=null && <p>Gross profit {usd(sale.total_profit)}</p>}
        <div><button onClick={close}>Close invoice</button></div>
    </article>
}

export default function Sales() {
    const [cart, setCart] = useState(null)
    const [invoice, show] = useState(null)
    const [params,set] = useState({})
    const query = useQuery(sales.getAll,params)
    const {busy,run,message,clear} = useAction()

    function add(product) {
        if (!cart.some(row=>row.id===product.id)) setCart([...cart,{...product,units:1}])
    }

    function submit(event) {
        const data = filters(event)
        const items = cart.map(p=>({product_id:p.id,quantity:Number(p.units)}))
        run(async ()=>{
            const response = await sales.create({...data,items})
            setCart(null)
            show(response.data)
            query.reload()
            window.scrollTo(0,0)
            return 'Invoice saved and inventory updated.'
        })
    }

    return <Workspace title="Sales" message={message} action={!cart && <button className="primary" disabled={busy}
        onClick={()=>{setCart([]); show(null); clear()}}>New sale</button>}>
        {cart && <>
            <fieldset disabled={busy}><ProductPicker choose={add} selling/></fieldset>
            <form className="panel space-y-4" onSubmit={submit}>
                <fieldset disabled={busy} className="space-y-4">
                <h2>New invoice</h2>
                {!cart.length && <p>Select products above to add them to the invoice.</p>}
                {cart.map(p=><div key={p.id} className="fields">
                    <span className="flex-1">{p.name} · {p.sku} · {usd(p.selling_price)}</span>
                    <Field label="Units" type="number" required min="1" max={p.quantity} value={p.units}
                        onChange={e=>setCart(cart.map(row=>row.id===p.id?{...row,units:e.target.value}:row))}/>
                    <span>{usd(p.units*p.selling_price)}</span>
                    <button type="button" onClick={()=>setCart(cart.filter(row=>row.id!==p.id))}>Remove</button>
                </div>)}
                <Field label="Invoice note" name="note" maxLength={1000}/>
                <p>Estimated total {usd(cart.reduce((sum,p)=>sum+p.units*p.selling_price,0))}</p>
                <div className="flex gap-2"><button className="primary" disabled={busy || !cart.length}>Complete sale</button>
                    <button type="button" disabled={busy} onClick={()=>setCart(null)}>Cancel</button></div>
                </fieldset>
            </form>
        </>}
        {invoice && <Invoice sale={invoice} close={()=>show(null)}/>}
        <form className="panel fields" onSubmit={event=>set(filters(event))}>
            <Field label="Invoice number" name="search"/><Dates/><button>Filter</button>
        </form>
        <Results query={query} go={page=>set({...params,page})}>
            <Table rows={query.data?.data} columns={{
                Invoice:s=><button className="break-all" disabled={busy || !!cart} onClick={()=>run(async ()=>{
                    show((await sales.getById(s.id)).data)
                    window.scrollTo(0,0)
                    return 'Invoice details'
                })}>{s.invoice_number}</button>,
                Date:s=>formatDate(s.sale_date), By:s=>s.user?.name, Amount:s=>usd(s.total_amount)
            }}/>
        </Results>
    </Workspace>
}
