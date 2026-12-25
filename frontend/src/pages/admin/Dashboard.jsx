import { useQuery } from '../../hooks/useQuery';

import {
    DollarSign,
    TrendingUp,
    Package,
    Boxes,
    ShoppingCart,
    AlertTriangle,
    RefreshCw,
    FolderTree,
    Warehouse,
} from 'lucide-react';

import { useAuth } from '../../hooks/useAuth';

import dashboardService from '../../services/dashboardService';
import reportService from '../../services/reportService';

import {
    formatCurrency,
    formatNumber,
} from '../../utils/formatters';



import Loading from '../../components/common/Loading';
import ErrorMessage from '../../components/common/ErrorMessage';

import StatCard from '../../components/dashboard/StatCard';
import SalesChart from '../../components/dashboard/SalesChart';
import LowStockTable from '../../components/dashboard/LowStockTable';
import TopProducts from '../../components/dashboard/TopProducts';


// Get today's date in Cambodia

function getToday() {

    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Phnom_Penh',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(new Date());

    const getPart = (type) =>
        parts.find((part) => part.type === type).value;

    return `${getPart('year')}-${getPart('month')}-${getPart('day')}`;
}


async function loadDashboard() {
    const today = getToday();

    const year = today.substring(0, 4);

    const monthStart =
        `${today.substring(0, 7)}-01`;

    const [
        dashboardResponse,
        salesResponse,
        topProductsResponse,
    ] = await Promise.all([

        dashboardService.getDashboard(),

        reportService.getSalesReport({
            date_from: `${year}-01-01`,
            date_to: today,
            group_by: 'month',
        }),

        reportService.getTopProducts({
            date_from: monthStart,
            date_to: today,
            limit: 5,
        }),

    ]);

    return {dashboardResponse, salesResponse, topProductsResponse};
}

export default function AdminDashboard() {
    const {user} = useAuth();
    const {data, loading, error, reload:fetchDashboard} = useQuery(loadDashboard);
    const dashboard = data?.dashboardResponse;
    const salesReport = data?.salesResponse.report ?? [];
    const topProducts = data?.topProductsResponse.products ?? [];

    // Loading state

    if (loading) {

        return (
            <Loading message="Loading dashboard..." />
        );

    }


    // Error state

    if (error) {

        return (
            <ErrorMessage
                message={error}
                onRetry={fetchDashboard}
            />
        );

    }


    // Dashboard data

    const inventory = dashboard?.inventory ?? {};

    const monthlySales = dashboard?.monthly_sales ?? {};

    const todaySales = dashboard?.today_sales ?? {};

    const lowStockProducts =
        dashboard?.low_stock_products?.data
        ?? dashboard?.low_stock_products
        ?? [];


    return (
        <div className="space-y-6">

            {/* Page heading */}

            <div className="flex flex-wrap items-center justify-between gap-4">

                <div>

                    <h1 className="text-3xl font-bold text-slate-900">
                        Admin Dashboard
                    </h1>

                    <p className="text-slate-500 mt-1">
                        Welcome, {user?.name}
                    </p>

                </div>

                <button
                    onClick={fetchDashboard}
                    disabled={loading}
                    className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2.5 rounded-lg hover:bg-slate-50"
                >

                    <RefreshCw size={18} />

                    Refresh

                </button>

            </div>


            {/* Main statistics */}

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">

                <StatCard
                    title="Monthly Revenue"
                    value={formatCurrency(monthlySales.revenue)}
                    icon={DollarSign}
                    color="blue"
                    description="Revenue this month"
                />

                <StatCard
                    title="Monthly Gross Profit"
                    value={formatCurrency(monthlySales.gross_profit)}
                    icon={TrendingUp}
                    color="green"
                    description="Revenue minus product cost"
                />

                <StatCard
                    title="Total Products"
                    value={formatNumber(inventory.total_products)}
                    icon={Package}
                    color="purple"
                    description="All non-deleted products"
                />

                <StatCard
                    title="Inventory Units"
                    value={formatNumber(inventory.total_units)}
                    icon={Boxes}
                    color="cyan"
                    description="Total quantity in inventory"
                />

                <StatCard
                    title="Monthly Sales"
                    value={formatNumber(monthlySales.total_sales)}
                    icon={ShoppingCart}
                    color="blue"
                    description="Sales completed this month"
                />

                <StatCard
                    title="Low Stock Products"
                    value={formatNumber(inventory.low_stock)}
                    icon={AlertTriangle}
                    color="orange"
                    description="Products requiring attention"
                />

            </div>


            {/* Additional statistics */}

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">

                <StatCard
                    title="Today's Revenue"
                    value={formatCurrency(todaySales.revenue)}
                    icon={DollarSign}
                    color="green"
                />

                <StatCard
                    title="Inventory Cost"
                    value={formatCurrency(inventory.inventory_cost)}
                    icon={Warehouse}
                    color="purple"
                />

                <StatCard
                    title="Categories"
                    value={formatNumber(dashboard?.total_categories)}
                    icon={FolderTree}
                    color="blue"
                />

                <StatCard
                    title="Out of Stock"
                    value={formatNumber(inventory.out_of_stock)}
                    icon={Package}
                    color="red"
                />

            </div>


            {/* Sales chart and top products */}

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

                <div className="xl:col-span-2 min-w-0">

                    <SalesChart data={salesReport} />

                </div>

                <TopProducts products={topProducts} />

            </div>


            {/* Low stock products */}

            <LowStockTable
                products={lowStockProducts}
            />

        </div>
    );
}