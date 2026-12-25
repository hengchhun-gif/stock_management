import { useState } from 'react'
import products from '../../services/productService'
import { useQuery } from '../../hooks/useQuery'
import { filters } from '../../utils/form'
import { Field, Results } from './Workspace'
import { formatCurrency } from '../../utils/formatters'

export default function ProductPicker({choose, selling=false}) {
    const [params, set] = useState({})
    const query = useQuery(products.getAll, {...params, is_active:1, per_page:6})
    return <div className="panel space-y-3">
        <form className="fields" onSubmit={event=>set(filters(event))}>
            <Field label="Find a product" name="search" placeholder="Name, SKU, category or type"/>
            <button>Search</button>
        </form>
        <Results query={query} go={page=>set({...params,page})}>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {query.data?.data.map(p=><button key={p.id} type="button" className="text-left break-words"
                    disabled={selling && !p.quantity} onClick={()=>choose(p)}>
                    {p.name} · {p.size}
                    <span className="block text-xs font-normal text-slate-600">{p.sku} · {p.quantity} available · {formatCurrency(p.selling_price)}</span>
                </button>)}
            </div>
        </Results>
    </div>
}
