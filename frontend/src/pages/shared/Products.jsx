import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Package } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useQuery, useAction } from '../../hooks/useQuery'
import { Field, Workspace, Results } from '../../components/common/Workspace'
import { formatCurrency as usd } from '../../utils/formatters'
import { filters } from '../../utils/form'
import { getErrorMessage } from '../../utils/errorHandler'
import categories from '../../services/categoryService'
import types from '../../services/productTypeService'
import products from '../../services/productService'

function Classification({category, type, lists, editing=false}) {
    const [selected, select] = useState(String(category ?? ''))
    return <>
        <label>Category
            <select name="category_id" required={editing} value={selected} onChange={e=>select(e.target.value)}>
                <option value="">{editing?'Choose category':'All categories'}</option>
                {lists.categories?.map(c=><option key={c.id} value={c.id}>{c.name} (#{c.id})</option>)}
            </select>
        </label>
        <label>Product type
            <select key={selected} name={editing?'product_type_id':'type_id'} required={editing}
                defaultValue={selected===String(category ?? '') ? type : ''}>
                <option value="">{editing?'Choose type':'All types'}</option>
                {lists.types?.filter(t=>!selected || String(t.category_id)===selected)
                    .map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
        </label>
    </>
}

export default function Products() {
    const {user, hasPermission: can} = useAuth()
    const client = !user || user.role === 'client'
    const [reset, clearForm] = useState(0)
    const [params, change] = useSearchParams()
    const query = useQuery(user ? products.getAll : products.getCatalog, Object.fromEntries(params))
    const storeName = query.data?.store_name
    useEffect(() => {
        if (!storeName) return
        const previous = document.title
        document.title = storeName
        return () => { document.title = previous }
    }, [storeName])
    const cats = useQuery(user && categories.getAll)
    const kinds = useQuery(user && types.getAll)
    const lists = query.data?.filters ?? {categories:cats.data, types:kinds.data}
    const [edit, open] = useState(null)
    const {busy, message, run, clear} = useAction()
    const create = can('manage_products') && can('view_landed_cost') && can('change_selling_price')
    const start = item => { clear(); open(item); window.scrollTo(0,0) }

    function save(event) {
        event.preventDefault()
        const data = Object.fromEntries(new FormData(event.currentTarget))
        const photo = data.photo
        delete data.photo
        if (data.low_stock_alert === '') delete data.low_stock_alert
        data.is_active = data.is_active === 'on'
        run(async ()=>{
            const result = edit.id ? await products.update(edit.id,data) : await products.create(data)
            open(null)
            if (photo.size) {
                try { await products.uploadPhoto(result.data.id,photo) }
                catch (error) {
                    query.reload()
                    return 'Product saved. Photo upload failed. '+getErrorMessage(error)
                }
            }
            query.reload()
            return 'Product saved.'
        })
    }

    function remove(item) {
        if (window.confirm('Delete '+item.sku+'?')) run(async ()=>{
            await products.remove(item.id)
            query.reload()
            return 'Product deleted.'
        })
    }

    return <Workspace title={!user ? <span className="break-all">{storeName ?? 'Store'}</span> : client ? 'Product catalog' : 'Products'} message={message}
        action={!user ? <Link className="rounded-lg bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700" to="/login">Log in</Link>
            : !client && create && !edit && <button disabled={busy || !lists.categories || !lists.types} className="primary" onClick={()=>start({})}>Add product</button>}>
        <Results query={cats}/><Results query={kinds}/>
        {edit && <form className="panel space-y-4" onSubmit={save}>
            <h2>{edit.id?'Edit product':'New product'}</h2>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <Field label="Name" name="name" defaultValue={edit.name} required/>
                <Field label="SKU" name="sku" defaultValue={edit.sku} required/>
                <Field label="Size" name="size" defaultValue={edit.size} required/>
                <Classification lists={lists} editing category={edit.category?.id ?? params.get('category_id')}
                    type={edit.product_type?.id ?? params.get('type_id')}/>
                {can('view_landed_cost') && <Field label="Landed cost ($)" name="landed_cost" type="number" min="0" step="0.01" defaultValue={edit.landed_cost} required/>}
                {can('change_selling_price') && <Field label="Selling price ($)" name="selling_price" type="number" min="0" step="0.01" defaultValue={edit.selling_price} required/>}
                <Field label="Low stock at" name="low_stock_alert" type="number" min="0" defaultValue={edit.low_stock_alert} placeholder="System default" required={!!edit.id}/>
                <Field label="Description" name="description" defaultValue={edit.description}/>
                <Field label="Photo (up to 5 MB)" name="photo" type="file" accept="image/png,image/jpeg,image/webp"/>
                <Field label="Active" name="is_active" type="checkbox" defaultChecked={edit.is_active ?? true}/>
            </div>
            <div className="flex gap-2"><button className="primary" disabled={busy}>Save product</button>
                <button type="button" disabled={busy} onClick={()=>start(null)}>Cancel</button></div>
        </form>}
        <form className="panel fields" key={JSON.stringify([params.toString(),reset,Boolean(lists.categories && lists.types)])} onSubmit={e=>change(filters(e))}>
            <Field label="Search" name="search" defaultValue={params.get('search') ?? ''}/>
            <Classification category={params.get('category_id')} type={params.get('type_id')} lists={lists}/>
            <Field label="Size" name="size" defaultValue={params.get('size') ?? ''}/>
            <Field label="Min $" name="min_price" type="number" min="0" step=".01" defaultValue={params.get('min_price') ?? ''}/>
            <Field label="Max $" name="max_price" type="number" min="0" step=".01" defaultValue={params.get('max_price') ?? ''}/>
            {!client && can('manage_stock') && <label>Stock<select name="stock_status" defaultValue={params.get('stock_status') ?? ''}>
                <option value="">All</option><option value="low_stock">Low</option><option value="in_stock">In stock</option><option value="out_of_stock">Out</option>
            </select></label>}
            <button className="primary">Apply</button><button type="button" onClick={()=>{clearForm(reset+1); change({})}}>Clear</button>
        </form>
        <Results query={query} go={page=>change({...Object.fromEntries(params),page})}>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                {query.data?.data.map(item=><article className="panel space-y-3 break-words" key={item.id}>
                    <div className="grid h-40 place-items-center rounded-xl bg-slate-50">
                        {item.photo?<img className="h-40 w-full object-contain" src={item.photo} alt={item.name} loading="lazy"/>:<Package size={48} className="text-slate-300"/>}
                    </div>
                    <p className="text-sm text-slate-500">{item.category?.name} / {item.product_type?.name}</p>
                    <h2>{item.name} · {item.size}</h2>
                    <strong className="text-xl text-blue-700">{usd(item.selling_price)}</strong>
                    {!client && <>
                        <p>{item.sku} · {item.is_active?'Active':'Inactive'}</p>
                        <p className={item.is_low_stock?'text-amber-700':''}>{item.quantity} units {item.is_low_stock && '· Low stock'}</p>
                        {item.landed_cost != null && <p>Cost {usd(item.landed_cost)}</p>}
                        {item.profit_per_unit != null && <p>Gross profit per unit {usd(item.profit_per_unit)}</p>}
                        <p className="text-sm text-slate-500">{item.description}</p>
                        <div className="flex gap-2">
                            {can('manage_products') && <button disabled={busy || !!edit} onClick={()=>start(item)}>Edit</button>}
                            {can('delete_products') && <button className="danger" disabled={busy || !!edit || item.quantity>0} onClick={()=>remove(item)}>Delete</button>}
                        </div>
                    </>}
                </article>)}
            </div>
        </Results>
    </Workspace>
}
