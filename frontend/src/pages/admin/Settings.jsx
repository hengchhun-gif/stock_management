import { Workspace, Results, Field } from '../../components/common/Workspace'
import { useQuery, useAction } from '../../hooks/useQuery'
import settings from '../../services/settingsService'
import { filters } from '../../utils/form'

export default function Settings() {
    const query = useQuery(settings.get)
    const {busy,run,message} = useAction()
    function save(event) {
        const data = filters(event)
        run(async ()=>{
            await settings.update(data)
            query.reload()
            return data.store_name ? 'Store name saved.' : 'Default updated. Existing product thresholds are unchanged.'
        })
    }
    return <Workspace title="Settings" message={message}>
        <Results query={query}>
            <form className="panel space-y-4" onSubmit={save}>
                <h2>Store settings</h2>
                <Field label="Store name" name="store_name" required maxLength={80}
                    defaultValue={query.data?.store_name}/>
                <p className="text-sm text-slate-600">This name appears on the public homepage and its browser tab.</p>
                <div className="flex flex-wrap items-center gap-4">
                    <button disabled={busy} className="primary">Save changes</button>
                    <a href="/" target="_blank" rel="noopener noreferrer" className="font-medium text-blue-700 hover:underline">View Store ↗</a>
                </div>
            </form>
            <form className="panel space-y-4" onSubmit={save}>
                <h2>Product defaults</h2>
                <p>New products use this threshold when the low-stock field is blank.</p>
                <Field label="Default low-stock threshold" type="number" min="0" max="1000000" required name="low_stock_alert" defaultValue={query.data?.low_stock_alert}/>
                <button disabled={busy} className="primary">Save settings</button>
            </form>
        </Results>
        <p>Currency USD · Business timezone Asia/Phnom_Penh</p>
    </Workspace>
}
