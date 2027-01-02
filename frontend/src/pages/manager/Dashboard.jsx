import { Workspace, Results, Summary } from '../../components/common/Workspace'
import LowStockTable from '../../components/dashboard/LowStockTable'
import { useDashboardRealtime } from '../../hooks/useDashboardRealtime'
import dashboard from '../../services/dashboardService'

export default function ManagerDashboard() {
    const query = useDashboardRealtime(dashboard.getDashboard)
    const data = query.data
    return <Workspace title="Desk Manager dashboard">
        <Results query={query}>
            {data && <>
                <Summary values={{categories:data.total_categories,product_types:data.total_product_types}}/>
                {data.today_sales && <>
                    <h2>My sales today ? {data.date}</h2><Summary values={data.today_sales}/>
                    <h2>My sales this month</h2><Summary values={data.monthly_sales}/>
                </>}
                {data.inventory && <>
                    <h2>Inventory</h2><Summary values={data.inventory}/>
                    <LowStockTable products={data.low_stock_products}/>
                </>}
            </>}
        </Results>
    </Workspace>
}
