import { useState } from 'react'
import { Workspace, Field, Table, Results } from '../../components/common/Workspace'
import { useQuery, useAction } from '../../hooks/useQuery'
import users from '../../services/userService'
import { filters } from '../../utils/form'

function Permissions({id}) {
    const query = useQuery(users.getPermissions,id)
    return <Results query={query}>
        {query.data && <div className="grid gap-4 sm:grid-cols-2">
            {Object.entries(query.data.permissions).filter(([name])=>name!=='manage_users').map(([name,value])=>
                <label key={name} className="grid-cols-[auto_1fr] items-center capitalize">
                    <input type="checkbox" name={name} defaultChecked={value}/>{name.replaceAll('_',' ')}
                </label>)}
            <p className="text-sm text-slate-600 sm:col-span-2">User administration is Admin-only. Gross profit also requires landed cost access. Product creation requires product, price and cost permissions.</p>
            <button className="primary">Save permissions</button>
        </div>}
    </Results>
}

export default function Users() {
    const [page,go] = useState(1)
    const query = useQuery(users.getAll,{page})
    const [editor,set] = useState(null)
    const {busy,run,message,clear} = useAction()
    const {mode,user} = editor ?? {}
    function start(mode,user={}) {
        clear()
        set({mode,user})
        window.scrollTo(0,0)
    }
    function submit(event) {
        const data = filters(event)
        const permissions = Object.fromEntries([...event.currentTarget.querySelectorAll('input[type=checkbox]')].map(i=>[i.name,i.checked]))
        if (mode==='Edit account' && user.role!==data.role && !window.confirm('Changing role clears custom permissions and signs this account out. Continue?')) return
        run(async ()=>{
            if (mode==='Permissions') await users.updatePermissions(user.id,permissions)
            else if (mode==='Reset password') await users.resetPassword(user.id,data)
            else if (user.id) await users.update(user.id,data)
            else await users.create(data)
            set(null)
            query.reload()
            return mode==='Permissions'?'Permissions saved. The manager can sign in again to refresh their menu.':'Account saved.'
        })
    }
    return <Workspace title="Users" message={message} action={!editor && <button className="primary" onClick={()=>start('Add account')}>Add account</button>}>
        {editor && <form className="panel" onSubmit={submit}>
            <fieldset disabled={busy} className="space-y-4">
                <h2>{mode} {user.name}</h2>
                {mode==='Permissions'?<Permissions id={user.id}/>:<>
                    <div className="grid sm:grid-cols-2 gap-4">
                        {mode!=='Reset password' && <>
                            <Field name="name" label="Name" required defaultValue={user.name}/>
                            <Field name="email" label="Email" type="email" required defaultValue={user.email}/>
                            <label>Role<select name="role" defaultValue={user.role ?? 'client'}>
                                <option value="client">Client</option><option value="desk_manager">Desk Manager</option>
                            </select></label>
                        </>}
                        {(!user.id || mode==='Reset password') && <Field label="New password (7–32 characters)" type="password" autoComplete="new-password" name="password" required minLength={7} maxLength={32    }/>}
                        {mode==='Reset password' && <Field label="Confirm password" type="password" autoComplete="new-password" name="password_confirmation" required/>}
                    </div>
                    <button className="primary mr-2">Save</button>
                </>}
                <button type="button" onClick={()=>set(null)}>Cancel</button>
            </fieldset>
        </form>}
        <Results query={query} go={go}>
            <Table rows={query.data?.data} columns={{
                Name:u=>u.name, Email:u=>u.email, Role:u=>u.role.replace('_',' '),
                Actions:u=>u.role!=='admin' && <div className="flex gap-2 flex-wrap">
                    {['Edit account','Reset password',...(u.role==='desk_manager'?['Permissions']:[])].map(action=>
                        <button key={action} disabled={!!editor} onClick={()=>start(action,u)}>{action}</button>)}
                </div>
            }}/>
        </Results>
    </Workspace>
}
