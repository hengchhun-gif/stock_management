import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
} from 'recharts';

import { formatCurrency } from '../../utils/formatters';

import EmptyState from '../common/EmptyState';

export default function SalesChart({
    data = [],
}) {

    const showProfit = data.some(
        (item) => item.gross_profit != null
    );

    const chartData = data.map((item) => ({
        period: item.period,
        revenue: Number(item.revenue ?? 0),
        profit: item.gross_profit == null
            ? null
            : Number(item.gross_profit),
    }));

    return (
        <div className="bg-white rounded-xl border border-slate-200 p-5">

            <h2 className="text-lg font-semibold text-slate-900">
                Sales Overview
            </h2>

            <p className="text-sm text-slate-500 mt-1 mb-6">
                {showProfit ? 'Revenue and gross profit' : 'Revenue'}
            </p>

            {chartData.length === 0 ? (

                <EmptyState message="No sales recorded yet." />

            ) : (

                <div className="w-full h-80">

                    <ResponsiveContainer width="100%" height="100%">

                        <BarChart data={chartData}>

                            <CartesianGrid
                                strokeDasharray="3 3"
                                vertical={false}
                            />

                            <XAxis
                                dataKey="period"
                                fontSize={12}
                            />

                            <YAxis
                                fontSize={12}
                                tickFormatter={(value) => `$${value}`}
                            />

                            <Tooltip
                                formatter={(value) =>
                                    formatCurrency(value)
                                }
                            />

                            <Legend />

                            <Bar
                                dataKey="revenue"
                                name="Revenue"
                                fill="#2563eb"
                                radius={[4, 4, 0, 0]}
                            />

                            {showProfit && (
                                <Bar
                                    dataKey="profit"
                                    name="Gross Profit"
                                    fill="#16a34a"
                                    radius={[4, 4, 0, 0]}
                                />
                            )}

                        </BarChart>

                    </ResponsiveContainer>

                </div>

            )}

        </div>
    );
}