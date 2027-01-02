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
import Storefront from './Storefront'
import Login from '../auth/Login'
import Register from '../auth/Register'
import { ShopDialog, OrderForm } from '../client/OrderForm'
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

export default function Products({ storefront = false }) {
    const {user, logout, hasPermission: can} = useAuth()
    const [popup, setPopup] = useState(null)
    const [selected, setSelected] = useState(null)
    function choose(item) {
        setSelected(item)
        setPopup(user ? 'order' : 'login')
    }
    function closePopup() {
        setPopup(null)
        setSelected(null)
    }
    const client = !user || user.role === 'client'
    const [reset, clearForm] = useState(0)
    const [params, change] = useSearchParams()
    const productFilters = Object.fromEntries(params)
    delete productFilters.min_price
    delete productFilters.max_price
    if (storefront) {
        delete productFilters.category_id
        delete productFilters.type_id
        delete productFilters.size
    }
    const query = useQuery(storefront ? products.getCatalog : products.getAll, productFilters)
    const store = storefront && query.previousData
    const storeName = store?.store_name
    useEffect(() => {
        if (!storeName) return
        const previous = document.title
        document.title = storeName
        return () => { document.title = previous }
    }, [storeName])
    const cats = useQuery(!storefront && user && categories.getAll)
    const kinds = useQuery(!storefront && user && types.getAll)
    const lists = store?.filters ?? {categories:cats.data, types:kinds.data}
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
        if (data.initial_stock === '') delete data.initial_stock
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

    const results = <Results query={query} go={page=>change({...productFilters,page})}>
            <div className={storefront ? "shop-grid" : "grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"}>
                {query.data?.data.map(item=><article className="relative panel space-y-3 break-words" key={item.id}>
                    <div className="grid h-40 place-items-center rounded-xl bg-slate-50">
                        {item.photo?<img className="h-40 w-full object-contain" src={item.photo} alt={item.name} loading="lazy"/>:<Package size={48} className="text-slate-300"/>}
                    </div>
                    <p className="text-sm text-slate-500">{item.category?.name} / {item.product_type?.name}</p>
                    <h2>{item.name} · {item.size}</h2>
                    <strong className="text-xl text-blue-700">{usd(item.selling_price)}</strong>
                    {client && <button type="button" onClick={()=>choose(item)}
                        aria-label={'Order now: ' + item.name + ' ' + item.size}
                        className={'mt-4 block w-full rounded-full py-3 font-semibold text-white after:absolute after:inset-0 after:rounded-3xl hover:bg-emerald-800 ' +
                            (user && selected?.id === item.id ? 'bg-emerald-700 ring-4 ring-emerald-100' : 'bg-slate-900')}>
                        Order Now
                    </button>}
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

    const order = user && popup === 'order' && selected && <ShopDialog label="Place order" close={closePopup}>
        <OrderForm item={selected} close={closePopup} refresh={query.reload}/>
    </ShopDialog>

    if (storefront) return <Storefront store={store} search={params.get('search') ?? ''}
        onLogin={() => setPopup('login')} onLogout={() => { closePopup(); logout() }}
        onSearch={event => change(filters(event))}>
        {params.has('product_id') && <Link className="underline" to="/">View all products</Link>}
        {results}
        {!user && popup && <ShopDialog label="Customer account" close={closePopup}>
            {popup === 'register' ? <Register onLogin={()=>setPopup('login')}/> : <Login onRegister={()=>setPopup('register')}/>}
        </ShopDialog>}
        {order}
    </Storefront>

    return <Workspace title={client ? 'Product catalog' : 'Products'} message={message}
        action={!client && create && !edit && <button disabled={busy || !lists.categories || !lists.types} className="primary" onClick={()=>start({})}>Add product</button>}>
        <Results query={cats}/><Results query={kinds}/>
        {client && params.has('product_id') && <Link className="text-blue-700 underline" to="/catalog">View all products</Link>}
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
                {!edit.id && can('manage_stock') && <Field label="Initial stock (Stock IN)" name="initial_stock" type="number" min="0" max="1000000" defaultValue={0}/>}
                <Field label="Low stock at" name="low_stock_alert" type="number" min="0" defaultValue={edit.low_stock_alert} placeholder="System default" required={!!edit.id}/>
                <Field label="Description" name="description" defaultValue={edit.description}/>
                <Field label="Photo (up to 5 MB)" name="photo" type="file" accept="image/png,image/jpeg,image/webp"/>
                <Field label="Active" name="is_active" type="checkbox" defaultChecked={edit.is_active ?? true}/>
            </div>
            <div className="flex gap-2"><button className="primary" disabled={busy}>Save product</button>
                <button type="button" disabled={busy} onClick={()=>start(null)}>Cancel</button></div>
        </form>}
        <form className="panel fields" key={JSON.stringify([params.toString(),reset,Boolean(lists.categories && lists.types)])} onSubmit={e=>change(filters(e))}>
            <Field label="Search" placeholder="Search products…" name="search" defaultValue={params.get('search') ?? ''}/>
            <Classification category={params.get('category_id')} type={params.get('type_id')} lists={lists}/>
            <Field label="Size" name="size" defaultValue={params.get('size') ?? ''}/>
            {!client && can('manage_stock') && <label>Stock<select name="stock_status" defaultValue={params.get('stock_status') ?? ''}>
                <option value="">All</option><option value="low_stock">Low</option><option value="in_stock">In stock</option><option value="out_of_stock">Out</option>
            </select></label>}
            <button className="primary">Apply</button><button type="button" onClick={()=>{clearForm(reset+1); change({})}}>Clear</button>
        </form>
        {results}
        {order}
    </Workspace>
}
