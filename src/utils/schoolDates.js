export function normalizeDateKey(value) {
    return String(value || '').match(/^\d{4}-\d{2}-\d{2}/)?.[0] || ''
}

export function getSummaryEndDate(endValue, now = new Date()) {
    const endKey = normalizeDateKey(endValue)
    if (!endKey) return ''

    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
    const yesterdayKey = [
        yesterday.getFullYear(),
        String(yesterday.getMonth() + 1).padStart(2, '0'),
        String(yesterday.getDate()).padStart(2, '0'),
    ].join('-')
    return endKey < yesterdayKey ? endKey : yesterdayKey
}

export function getSchoolDatesBetween(startValue, endValue, holidayDateSet) {
    const startKey = normalizeDateKey(startValue)
    const endKey = normalizeDateKey(endValue)
    if (!startKey || !endKey) return []

    const start = new Date(`${startKey}T00:00:00.000Z`)
    const end = new Date(`${endKey}T00:00:00.000Z`)
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) return []

    const dates = []
    for (let timestamp = start.getTime(); timestamp <= end.getTime(); timestamp += 86400000) {
        const date = new Date(timestamp)
        const dateKey = date.toISOString().slice(0, 10)
        if (date.getUTCDay() !== 0 && date.getUTCDay() !== 6 && !holidayDateSet.has(dateKey)) {
            dates.push(dateKey)
        }
    }
    return dates
}

export function countAbsentDates(schoolDates, ...accountedDateSets) {
    const accountedDates = new Set(accountedDateSets.flatMap((dates) => [...dates]))
    return [...schoolDates].filter((date) => !accountedDates.has(date)).length
}
