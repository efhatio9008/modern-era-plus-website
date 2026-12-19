import { readFileSync } from 'node:fs';
import { validateRecords } from '../assets/js/project-records-model.js';

const fieldsURL = new URL('../data/editor-fields.json', import.meta.url);
export const registry = JSON.parse(readFileSync(fieldsURL, 'utf8'));
export const mediaPattern = /^assets\/admin-published\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|pdf|mp4)$/;
export const extensionFor = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp','application/pdf':'pdf','video/mp4':'mp4'};
export const typeFor = Object.fromEntries(Object.entries(extensionFor).map(([type,ext]) => [ext,type]));
const categories = { image: 'image/', video: 'video/', pdf: 'application/pdf' };

function invalid(message) {
    throw Object.assign(new Error(message), { status: 400 });
}

export function validateContent(input) {
    if (!input || Object.getPrototypeOf(input) !== Object.prototype) invalid('Content must be an object.');
    const values = {}, refs = new Map();
    for (const [key, value] of Object.entries(input)) {
        if (!Object.hasOwn(registry.fields, key)) invalid('Unknown field: ' + key);
        const field = registry.fields[key];
        if (field.kind === 'text') {
            if (typeof value !== 'string' || value.length > field.max) invalid('Invalid text: ' + field.label);
            if (field.format === 'email' && !/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(value)) invalid('Enter a valid email address.');
            if (field.format === 'tel' && !/^\+?[\d ()-]{6,30}$/.test(value)) invalid('Enter a valid telephone number.');
            values[key] = value;
        } else if (field.kind === 'projectRecords') {
            try { values[key] = validateRecords(value, field.limit); }
            catch (error) { invalid(error.message); }
        } else if (field.kind === 'number') {
            if (!Number.isInteger(value) || value < 0 || value > 9999) invalid('Enter a vacancy count between 0 and 9999.');
            values[key] = value;
        } else {
            if (!Array.isArray(value) || value.length > field.limit) invalid('Too many files: ' + field.label);
            const seen = new Set();
            values[key] = value.map(item => {
                if (!item || typeof item.url !== 'string' || seen.has(item.url)) invalid('Invalid or duplicated file: ' + field.label);
                seen.add(item.url);
                const original = field.default.find(asset => asset.url === item.url);
                if (original) return original;
                const ext = mediaPattern.exec(item.url)?.[1];
                if (!ext) invalid('Upload a file before publishing.');
                const type = categories[field.mediaType];
                if (!typeFor[ext].startsWith(type)) invalid('Invalid file type.');
                refs.set(item.url, type);
                const dimension = x => Number.isInteger(x) && x > 0 && x <= 20000 ? x : 0;
                return { url: item.url, width: dimension(item.width), height: dimension(item.height) };
            });
        }
    }
    return { values, refs };
}

export const uploadLimits = {
    'image/jpeg': 8 * 1024 ** 2, 'image/png': 8 * 1024 ** 2, 'image/webp': 8 * 1024 ** 2,
    'application/pdf': 15 * 1024 ** 2, 'video/mp4': 64 * 1024 ** 2
};

export function checkMedia(type, body) {
    const text = (start,end) => body.toString('ascii',start,end);
    switch (type) {
        case 'image/jpeg': return body.length > 4 && body[0] === 255 && body[1] === 216 && body[2] === 255;
        case 'image/png': return body.length > 24 && body.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'));
        case 'image/webp': return body.length > 12 && text(0,4) === 'RIFF' && text(8,12) === 'WEBP';
        case 'application/pdf': return text(0,5) === '%PDF-';
        case 'video/mp4': return text(4,8) === 'ftyp';
        default: return false;
    }
}
