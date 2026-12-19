// Shared project archive data validation and chart calculations.
export const MIN_YEAR = 1900, MAX_YEAR = 2199;
export const MAX_BARS = 6;
export function validYear(y) {
    return Number.isInteger(y) && y >= MIN_YEAR && y <= MAX_YEAR;
}
export function yearOf(date) {
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    const [y,m,d] = date.split('-').map(Number);
    if (!validYear(y) || m < 1 || m > 12 || d < 1 || d > 31) return null;
    const t = new Date(Date.UTC(y,m-1,d));
    return t.getUTCFullYear() === y && t.getUTCMonth() === m-1 && t.getUTCDate() === d ? y : null;
}
export function displayDate(date) {
    return yearOf(date) === null ? '—' : date.split('-').reverse().join('.');
}
export const emptyRecords = () => ({ rows: [], startYear: null, endYear: null, barCount: 6 });
export function validateRecords(value, limit = 42) {
    const fail = message => { throw new Error(message); };
    if (!value || Object.getPrototypeOf(value) !== Object.prototype || !Array.isArray(value.rows))
        fail('Invalid project records.');
    if (value.rows.length > limit) fail('Maximum ' + limit + ' project records.');
    if (!Number.isInteger(value.barCount) || value.barCount < 1 || value.barCount > MAX_BARS)
        fail('Choose 1 to 6 chart bars.');
    const {startYear, endYear, barCount} = value;
    if (!(startYear === null && endYear === null) &&
        !(validYear(startYear) && validYear(endYear) && startYear <= endYear))
        fail('Enter both start and end years (1900–2199), in chronological order, or leave both blank for Auto.');
    const rows = value.rows.map((row, index) => {
        if (!row || Object.getPrototypeOf(row) !== Object.prototype) fail('Invalid project ' + (index+1) + '.');
        const result = {};
        for (const [key, max, required] of [['company',250,true],['project',500,true],['location',250,false]]) {
            if (typeof row[key] !== 'string' || row[key].length > max || required && !row[key].trim())
                fail('Project ' + (index+1) + ': enter a valid ' + key + '.');
            result[key] = row[key].trim();
        }
        const year = yearOf(row.dateStart);
        if (year === null) fail('Project ' + (index+1) + ': enter a valid start date.');
        if (startYear !== null && (year < startYear || year > endYear))
            fail('Project ' + (index+1) + ': its start date is outside the selected year range. Adjust the range or date.');
        result.dateStart = row.dateStart;
        return result;
    });
    return { rows, startYear, endYear, barCount };
}
export function summarizeRecords(value) {
    const years = value.rows.map(row => yearOf(row.dateStart)).filter(y => y !== null);
    const start = validYear(value.startYear) ? value.startYear : years.length ? Math.min(...years) : null;
    const end = validYear(value.endYear) ? value.endYear : years.length ? Math.max(...years) : null;
    if (start === null || end === null || start > end) return { start, end, bars: [], total: value.rows.length, dated: years.length, counted: 0, rangeLabel: '' };
    const span = end - start + 1, n = Math.min(span, Math.max(1, Math.min(6, value.barCount || 6)));
    const bars = [];
    // Balanced contiguous ranges. No missing years, overlaps or double counts.
    for (let i=0, from=start; i<n; i++) {
        const size = Math.floor(span/n) + (i < span % n ? 1 : 0);
        const to = from + size - 1;
        const count = years.filter(y => y >= from && y <= to).length;
        bars.push({from,to,count,label:from===to ? String(from) : from+'–'+to});
        from = to+1;
    }
    return { start, end, bars, total:value.rows.length, dated:years.length,
        counted:bars.reduce((sum,b)=>sum+b.count,0), rangeLabel:start===end?String(start):start+'–'+end };
}
