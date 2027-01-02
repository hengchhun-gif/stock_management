import { useState } from 'react'
import { UserCircle } from 'lucide-react'
import { Field, Workspace } from '../../components/common/Workspace'
import { useAuth } from '../../hooks/useAuth'
import { useAction } from '../../hooks/useQuery'
import authService from '../../services/authService'

export default function Profile() {
    const { user, photoUrl, updateProfile } = useAuth()
    const [email, setEmail] = useState(user.email)
    const profile = useAction()
    const password = useAction()
    const busy = profile.busy || password.busy

    function saveProfile(event) {
        event.preventDefault()
        const form = event.currentTarget
        const data = new FormData(form)
        if (!data.get('photo').name) data.delete('photo')
        profile.run(async () => {
            await updateProfile(data)
            form.elements.photo.value = ''
            setEmail(data.get('email').trim())
            return 'Profile saved.'
        })
    }

    function changePassword(event) {
        event.preventDefault()
        const form = event.currentTarget
        const data = Object.fromEntries(new FormData(form))
        password.run(async () => {
            await authService.changePassword(data)
            form.reset()
            return 'Password changed. Other sessions have been signed out.'
        })
    }

    return <Workspace title="My profile">
        <div className="grid items-start gap-5 xl:grid-cols-2">
            <form className="panel min-w-0" onSubmit={saveProfile}>
                <fieldset disabled={busy} className="min-w-0 space-y-4">
                    <legend className="text-lg font-semibold">Account details</legend>
                    <div className="flex items-center gap-4">
                        {photoUrl ? <img className="size-20 rounded-full object-cover" src={photoUrl} alt="Profile" />
                            : <UserCircle size={72} className="text-blue-600" />}
                        <p className="capitalize text-slate-600">{user.role.replace('_', ' ')}</p>
                    </div>
                    <Field type="file" name="photo" label="Change photo (JPG, PNG or WebP, up to 2 MB)"
                        accept="image/jpeg,image/png,image/webp" />
                    <Field label="Full name" name="name" autoComplete="name" defaultValue={user.name} required maxLength={255} />
                    <Field label="Email address" type="email" name="email" autoComplete="email" required maxLength={255}
                        value={email} onChange={event => setEmail(event.target.value)} />
                    {email !== user.email && <Field label="Current password to change email" type="password"
                        name="current_password" required autoComplete="current-password" />}
                    <button className="primary">{profile.busy ? 'Saving…' : 'Save changes'}</button>
                    <p role="status">{profile.message}</p>
                </fieldset>
            </form>
            <form className="panel min-w-0" onSubmit={changePassword}>
                <fieldset disabled={busy} className="min-w-0 space-y-4">
                    <legend className="text-lg font-semibold">Change password</legend>
                    <p className="text-sm text-slate-600">Changing your password signs you out on other devices.</p>
                    <Field label="Current password" name="current_password" type="password" autoComplete="current-password" required />
                    <Field label="New password (12–72 characters)" name="password" type="password"
                        autoComplete="new-password" required minLength={12} maxLength={72} />
                    <Field label="Confirm new password" name="password_confirmation" type="password"
                        autoComplete="new-password" required minLength={12} maxLength={72} />
                    <button className="primary">{password.busy ? 'Updating…' : 'Update password'}</button>
                    <p role="status">{password.message}</p>
                </fieldset>
            </form>
        </div>
    </Workspace>
}
