import { Trophy } from 'lucide-react';

import {
    formatCurrency,
    formatNumber,
} from '../../utils/formatters';

import EmptyState from '../common/EmptyState';

export default function TopProducts({
    products = [],
}) {

    return (
        <div className="bg-white rounded-xl border border-slate-200 p-5">

            <div className="flex items-center gap-2 mb-5">

                <Trophy
                    size={22}
                    className="text-yellow-500"
                />

                <h2 className="text-lg font-semibold">
                    Best-Selling Products
                </h2>

            </div>

            {products.length === 0 ? (

                <EmptyState message="No product sales yet." />

            ) : (

                <div className="space-y-4">

                    {products.map((product, index) => (

                        <div
                            key={product.product_id ?? product.id}
                            className="flex items-center gap-3 border-b border-slate-100 pb-4"
                        >

                            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">

                                {index + 1}

                            </div>

                            <div className="flex-1 min-w-0">

                                <p className="font-medium text-sm">
                                    {product.name}
                                </p>

                                <p className="text-xs text-slate-500">
                                    Size: {product.size}
                                    {' · '}
                                    {formatNumber(product.total_sold)} sold
                                </p>

                            </div>

                            <p className="font-semibold text-sm text-green-600">
                                {formatCurrency(product.revenue)}
                            </p>

                        </div>

                    ))}

                </div>

            )}

        </div>
    );
}