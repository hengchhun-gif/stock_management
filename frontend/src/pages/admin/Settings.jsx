import { useEffect, useState } from 'react'
import { Workspace, Results, Field } from '../../components/common/Workspace'
import { useQuery, useAction } from '../../hooks/useQuery'
import settings from '../../services/settingsService'
import { filters } from '../../utils/form'

function StoreImage({name, label, src}) {
    const [preview, setPreview] = useState()
    useEffect(() => () => {
        if (preview) URL.revokeObjectURL(preview)
    }, [preview])
    return <label>{label}
        <img src={preview || src} alt={name + ' preview'} className={name === 'logo'
            ? 'size-24 rounded-2xl object-contain' : 'aspect-[3/1] w-full rounded-2xl object-cover'}/>
        <input type="file" name={name} accept="image/png,image/jpeg,image/webp"
            onChange={e => setPreview(e.target.files[0] && URL.createObjectURL(e.target.files[0]))}/>
    </label>
}

export default function Settings() {
    const query = useQuery(settings.get)
    const {busy,run,message} = useAction()
    function saveStore(event) {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        for (const key of ['logo','cover']) {
            if (!data.get(key).name) data.delete(key)
        }
        run(async () => {
            await settings.saveStore(data)
            query.reload()
            return 'Store saved.'
        })
    }

    function save(event) {
        const data = filters(event)
        run(async ()=>{
            await settings.update(data)
            query.reload()
            return 'Default updated. Existing product thresholds are unchanged.'
        })
    }
    return <Workspace title="Settings" message={message}>
        <Results query={query}>
            <form className="panel space-y-4" onSubmit={saveStore}>
                <h2>Store settings</h2>
                <div className="grid gap-5 md:grid-cols-[1fr_2fr] max-w-4xl">
                    <StoreImage name="logo" label="Store logo · Square" src={query.data?.logo || '/store-logo.svg'}/>
                    <StoreImage name="cover" label="Cover photo · 3:1 landscape" src={query.data?.cover || '/store-cover.png'}/>
                </div>
                <p className="text-sm text-slate-600">Choose JPG, PNG or WebP images up to 2 MB each. Leave a file blank to keep the current image.</p>
                <Field label="Store name" name="store_name" required maxLength={80}
                    defaultValue={query.data?.store_name}/>
                <Field label="Store description" name="store_description" maxLength={160}
                    defaultValue={query.data?.store_description ?? ''}/>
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
