export default function StatCard({
    title,
    value,
    icon: Icon,
    color = 'blue',
    description,
}) {

    const colors = {
        blue: 'bg-blue-100 text-blue-600',
        green: 'bg-green-100 text-green-600',
        purple: 'bg-purple-100 text-purple-600',
        orange: 'bg-orange-100 text-orange-600',
        red: 'bg-red-100 text-red-600',
        cyan: 'bg-cyan-100 text-cyan-600',
    };

    return (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">

            <div className="flex items-center justify-between gap-3">

                <p className="text-sm font-medium text-slate-500">
                    {title}
                </p>

                <div className={`p-3 rounded-xl ${colors[color] || colors.blue}`}>

                    {Icon && <Icon size={24} />}

                </div>

            </div>

            <h2 className="text-2xl font-bold text-slate-900 mt-4 break-words">
                {value}
            </h2>

            {description && (
                <p className="text-xs text-slate-400 mt-2">
                    {description}
                </p>
            )}

        </div>
    );
}