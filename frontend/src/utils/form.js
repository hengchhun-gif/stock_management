export function filters(event) {
    event.preventDefault()
    return Object.fromEntries([...new FormData(event.currentTarget)].filter(([,v]) => v !== ''))
}
