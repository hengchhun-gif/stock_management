import {
    AlertTriangle,
    Package,
} from 'lucide-react';

import EmptyState from '../common/EmptyState';

export default function LowStockTable({
    products = [],
}) {

    return (
        <div className="bg-white rounded-xl border border-slate-200 p-5">

            <div className="flex items-center gap-2 mb-5">

                <AlertTriangle
                    size={22}
                    className="text-orange-500"
                />

                <h2 className="text-lg font-semibold">
                    Low Stock Alerts
                </h2>

            </div>

            {products.length === 0 ? (

                <EmptyState message="No low-stock products." />

            ) : (

                <div className="overflow-x-auto">

                    <table className="w-full text-sm">

                        <thead className="bg-slate-50 text-slate-500">

                            <tr>
                                <th className="p-3 text-left">Product</th>
                                <th className="p-3 text-left">Size</th>
                                <th className="p-3 text-left">Quantity</th>
                                <th className="p-3 text-left">Alert Level</th>
                                <th className="p-3 text-left">Status</th>
                            </tr>

                        </thead>

                        <tbody>

                            {products.map((product) => (

                                <tr
                                    key={product.id}
                                    className="border-b border-slate-100"
                                >

                                    <td className="p-3">

                                        <div className="flex items-center gap-3">

                                            {product.photo ? (

                                                <img
                                                    src={product.photo}
                                                    alt={product.name}
                                                    className="w-10 h-10 rounded-lg object-cover"
                                                />

                                            ) : (

                                                <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">

                                                    <Package
                                                        size={20}
                                                        className="text-slate-400"
                                                    />

                                                </div>

                                            )}

                                            <div>
                                                <p className="font-medium">
                                                    {product.name}
                                                </p>

                                                <p className="text-xs text-slate-400">
                                                    {product.sku}
                                                </p>
                                            </div>

                                        </div>

                                    </td>

                                    <td className="p-3">
                                        {product.size}
                                    </td>

                                    <td className="p-3 font-semibold text-red-600">
                                        {product.quantity}
                                    </td>

                                    <td className="p-3">
                                        {product.low_stock_alert}
                                    </td>

                                    <td className="p-3">

                                        <span className={`px-2 py-1 rounded-full text-xs whitespace-nowrap ${
                                            product.quantity === 0
                                                ? 'bg-red-100 text-red-700'
                                                : 'bg-orange-100 text-orange-700'
                                        }`}>

                                            {product.quantity === 0
                                                ? 'Out of Stock'
                                                : 'Low Stock'}

                                        </span>

                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                </div>

            )}

        </div>
    );
}