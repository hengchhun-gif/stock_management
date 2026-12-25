import { Inbox } from 'lucide-react';

export default function EmptyState({
    message = 'No data found.',
}) {
    return (
        <div className="flex flex-col items-center justify-center py-12">

            <Inbox
                size={44}
                className="text-slate-300 mb-3"
            />

            <p className="text-slate-500">
                {message}
            </p>

        </div>
    );
}