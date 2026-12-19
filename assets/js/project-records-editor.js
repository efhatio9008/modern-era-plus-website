import { validateRecords, summarizeRecords, MIN_YEAR, MAX_YEAR } from './project-records-model.js?v=2.11.2';

const make = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (cls) el.className = cls;
    return el;
};
const button = (text, onClick) => {
    const el = make('button', text);
    el.type='button'; el.addEventListener('click',onClick);
    return el;
};
export function recordEditor(container, initial, limit, onChange) {
    let value = structuredClone(initial);
    const wrapper = make('div',undefined,'mep-record-editor');
    const count = make('strong');
    const settings = make('div',undefined,'record-settings');
    const list = make('div',undefined,'record-list');
    const status = make('p',undefined,'record-status');
    status.setAttribute('role','status');
    const preview = make('p',undefined,'record-summary');
    const controls = make('div',undefined,'record-controls');
    const add = button('Add project', () => {
        if (value.rows.length >= limit) return;
        value.rows.push({company:'',project:'',location:'',dateStart:''});
        renderRows(value.rows.length-1);
        update();
        list.lastElementChild?.querySelector('input')?.focus();
    });
    const clear = button('Remove all projects', () => {
        if (!value.rows.length || !confirm('Remove all '+value.rows.length+' project records from this draft?')) return;
        value.rows=[]; renderRows(); update();
    });
    controls.append(add,clear);
    function labelField(label, input) { const l=make('label',label); l.append(input); return l; }
    const start=make('input'), end=make('input');
    for (const [input,key,label] of [[start,'startYear','Start year (Auto if blank)'],[end,'endYear','End year (Auto if blank)']]) {
        input.type='number'; input.min=MIN_YEAR; input.max=MAX_YEAR; input.step=1;
        input.placeholder='Auto'; input.value=value[key]??'';
        input.addEventListener('input',()=>{value[key]=input.value===''?null:Number(input.value);update();});
        settings.append(labelField(label,input));
    }
    const bars=make('select');
    for(let i=1;i<=6;i++) bars.add(new Option(String(i),String(i)));
    bars.value=String(value.barCount);
    bars.addEventListener('change',()=>{value.barCount=Number(bars.value);update();});
    settings.append(labelField('Maximum chart bars',bars));
    function renderRows(openIndex=-1) {
        const fragment=document.createDocumentFragment();
        value.rows.forEach((row,i)=>{
            const item=make('details',undefined,'record-item');
            item.open=i===openIndex;
            const heading=make('summary',(i+1)+'. '+(row.project||'New project'));
            const fields=make('div',undefined,'record-item-fields');
            for(const [key,label,type,max] of [
                ['company','Company','text',250],['project','Project','text',500],
                ['location','Location','text',250],['dateStart','Date Start','date',null]
            ]) {
                const input=make('input');input.type=type;input.value=row[key];
                if(max) input.maxLength=max;
                if(type==='date'){input.min=MIN_YEAR+'-01-01';input.max=MAX_YEAR+'-12-31';}
                input.addEventListener('input',()=>{
                    row[key]=input.value;
                    if(key==='project') heading.textContent=(i+1)+'. '+(row.project||'New project');
                    update();
                });
                fields.append(labelField(label,input));
            }
            fields.append(button('Remove project '+(i+1),()=>{
                value.rows.splice(i,1);renderRows();update();
            }));
            item.append(heading,fields);fragment.append(item);
        });
        list.replaceChildren(fragment);
    }
    function update(notify=true) {
        count.textContent='Project records: '+value.rows.length+' / '+limit;
        add.disabled=value.rows.length>=limit;clear.disabled=!value.rows.length;
        const stats=summarizeRecords(value);
        preview.textContent=stats.rangeLabel? 'Chart: '+stats.bars.map(b=>b.label+': '+b.count).join(' · '):'Chart: no dated records.';
        let error='';
        try{validateRecords(value,limit);}catch(e){error=e.message;}
        status.textContent=error||'Records and chart are synchronized. Publish changes from the Admin toolbar.';
        status.dataset.error=String(Boolean(error));
        if(notify) onChange(structuredClone(value));
    }
    wrapper.append(count,settings,preview,status,controls,list);
    container.replaceChildren(wrapper);renderRows();update(false);
    return wrapper;
}
