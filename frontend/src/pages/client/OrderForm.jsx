import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CheckCircle, Package, X } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { formatCurrency as usd } from '../../utils/formatters'
import { getErrorMessage } from '../../utils/errorHandler'
import orders from '../../services/orderService'

export function ShopDialog({ label, close, children }) {
    const ref = useRef(null)
    useEffect(() => {
        const dialog = ref.current
        const overflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        dialog.showModal()
        return () => {
            dialog.close()
            document.body.style.overflow = overflow
        }
    }, [])
    return createPortal(<dialog ref={ref} aria-label={label} onCancel={close}
        className="m-auto max-h-[92dvh] w-[94vw] max-w-md rounded-2xl text-slate-900 shadow-xl backdrop:bg-slate-950/50">
        <button aria-label="Close" className="absolute right-2 top-2 rounded-full p-2 hover:bg-slate-100" onClick={close}><X size={18}/></button>
        {children}
    </dialog>, document.body)
}

export function OrderForm({ item, close, refresh }) {
    const { user } = useAuth()
    const [quantity, setQuantity] = useState('1')
    const [receipt, setReceipt] = useState(null)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    const field = 'mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-base focus:outline-emerald-700'
    const action = 'w-full rounded-full bg-emerald-700 p-3 font-semibold text-white disabled:opacity-50'

    async function submit(event) {
        event.preventDefault()
        if (busy) return
        const data = Object.fromEntries(new FormData(event.currentTarget))
        setBusy(true)
        setError('')
        try {
            setReceipt(await orders.create({
                ...data, phone: data.phone.replace(/[ ()-]/g, ''), quantity: Number(quantity),
                product_id: item.id, unit_price: item.selling_price,
            }))
        } catch (err) {
            setError(getErrorMessage(err))
            if ([404, 409].includes(err.response?.status)) refresh()
        } finally {
            setBusy(false)
        }
    }

    if (receipt) return <div role="status" className="space-y-4 p-8 text-center">
        <CheckCircle className="mx-auto text-emerald-700" size={42}/>
        <h2 className="text-xl font-bold">Order #{receipt.id} received</h2>
        <p>{item.name} · {item.size} × {quantity} · {usd(receipt.total)}</p>
        <p>Your order is pending store confirmation.</p>
        <button className={action} onClick={close}>Continue shopping</button>
    </div>

    return <form onSubmit={submit} className="space-y-4 p-6 text-sm font-medium">
        <h2 className="text-2xl font-bold">Your order</h2>
        <div className="flex items-center gap-4 rounded-xl bg-stone-50 p-3">
            {item.photo ? <img className="size-16 object-contain" src={item.photo} alt=""/> : <Package size={32}/>}
            <div className="min-w-0 break-words"><strong>{item.name}</strong><p>Size {item.size} · {usd(item.selling_price)} each</p></div>
        </div>
        <fieldset disabled={busy} className="grid gap-3">
            <label>Quantity<input type="number" required min="1" max="1000000" value={quantity}
                onChange={event=>setQuantity(event.target.value)} className={field}/></label>
            <label>Full name<input name="name" autoComplete="name" required maxLength={255} defaultValue={user.name} className={field}/></label>
            <label>Phone number<input name="phone" autoComplete="tel" type="tel" required defaultValue={user.phone ?? ''} className={field}/></label>
            <label>Delivery address<textarea name="address" autoComplete="street-address" required maxLength={1000} className={field}/></label>
        </fieldset>
        <div className="flex justify-between text-lg font-bold"><span>Total</span><span>{usd(Number(quantity) * Number(item.selling_price))}</span></div>
        <p className="text-slate-500">The store will review your order before confirming it.</p>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <button className={action} disabled={busy}>{busy ? 'Submitting…' : 'Confirm Order'}</button>
    </form>
}
