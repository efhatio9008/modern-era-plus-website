import { displayDate, summarizeRecords } from './project-records-model.js?v=2.11.2';
import { recordEditor } from './project-records-editor.js?v=2.11.2';

const key = 'projects.records', limit=42;
const dialog=document.getElementById('mep-archive-dialog');
const trigger=document.getElementById('mep-archive-open');
if (dialog && trigger) {
    const tbody=dialog.querySelector('tbody');
    const title=trigger.querySelector('.mep-archive-title');
    const summary=trigger.querySelector('.mep-archive-summary');
    const heading=dialog.querySelector('#mep-archive-title');
    const description=dialog.querySelector('#mep-archive-description');
    const bars=dialog.querySelector('.mep-archive-bars');
    const total=dialog.querySelector('.mep-archive-total strong');
    const chartNote=dialog.querySelector('.mep-archive-chart .mep-archive-note');
    const tableNote=dialog.querySelector('.mep-archive-panel:not(.mep-archive-chart) .mep-archive-note');
    const editorHost=dialog.querySelector('[data-project-editor]');
    const defaults={rows:[...tbody.querySelectorAll('tr')].map(tr=>{
        const [company,project,location,date]=[...tr.cells].map(td=>td.textContent.trim());
        return {company,project,location,dateStart:date.split('.').reverse().join('-')};
    }),startYear:null,endYear:null,barCount:6};
    let value=window.MEP_EDITS?.[key]??defaults;
    const sourceTitle=title.textContent.trim(), sourceSummary=summary.textContent.trim();
    let preview=false;
    try {
        preview=window.parent!==window && new URLSearchParams(location.search).has('editor-preview') &&
            window.parent.location.pathname.endsWith('/admin.html');
    } catch { /* public visitor */ }
    const make=(tag,text,cls)=>{
        const el=document.createElement(tag);
        if(text!==undefined)el.textContent=text;
        if(cls)el.className=cls;
        return el;
    };
    function render() {
        const stats=summarizeRecords(value);
        const period=stats.rangeLabel;
        const edited=Object.hasOwn(window.MEP_EDITS||{},key)||preview;
        const base=sourceTitle.replace(/(?:\s*[·|–—-]\s*\d{4}(?:\s*[-–—]\s*\d{4})?|\s+\d{4}\s*[-–—]\s*\d{4})\s*$/,'').trim()||'Completed Projects';
        // Preserve customized outer text; synchronize its date range and record count.
        title.textContent=period?base+' · '+period:base;
        const countPattern=/\b\d+\s+(?=(?:archived\s+)?project records\b)/i;
        summary.textContent=countPattern.test(sourceSummary)?
            sourceSummary.replace(countPattern,stats.total+' '):stats.total+' project records. '+sourceSummary;
        heading.textContent='Completed Projects'+(period?' · '+period:'');
        description.textContent='Completed-project records of Modern Pyramid, the former parent company of Modern Era Plus.'+(period?' Records cover '+period+'.':' No projects are currently listed.');
        tbody.replaceChildren();
        for(const row of value.rows){
            const tr=make('tr');tr.setAttribute('role','row');
            for(const [label,text] of [['Company',row.company],['Project',row.project],['Location',row.location],['Date Start',displayDate(row.dateStart)]]){
                const td=make('td',text||'—');td.dataset.label=label;td.setAttribute('role','cell');tr.append(td);
            }
            tbody.append(tr);
        }
        if(!value.rows.length){
            const tr=make('tr');tr.setAttribute('role','row');const td=make('td','No project records.');td.colSpan=4;td.className='mep-archive-empty';tr.append(td);tbody.append(tr);
        }
        total.textContent=String(stats.total);
        bars.replaceChildren();
        bars.style.gridTemplateColumns='repeat('+Math.max(1,stats.bars.length)+', minmax(0,1fr))';
        const scale=Math.max(1,Math.ceil((Math.max(0,...stats.bars.map(b=>b.count))+1)/2)*2);
        stats.bars.forEach((b,i)=>{
            const li=make('li',undefined,'mep-archive-bar-item');li.setAttribute('aria-label',b.label+': '+b.count+' project records');
            li.style.setProperty('--bar-height',(100*b.count/scale)+'%');
            li.style.setProperty('--bar-delay',((i+1)/10)+'s');
            const track=make('div',undefined,'mep-archive-track');track.setAttribute('aria-hidden','true');
            const col=make('div',undefined,'mep-archive-column');col.append(make('span',String(b.count),'mep-archive-count'));track.append(col);
            const label=make('span',undefined,'mep-archive-year');label.setAttribute('aria-hidden','true');
            if(b.from===b.to)label.textContent=String(b.from);
            else {label.append(make('span',String(b.from)+'–'),make('span',String(b.to)));}
            li.append(track,label);bars.append(li);
        });
        if(!stats.bars.length){
            const item=make('li','No dated records to chart.');bars.append(item);
        }
        if(edited){
            tableNote.textContent='A dash denotes information not provided.';
            chartNote.textContent=stats.counted!==stats.total?'Some draft records do not yet have valid dates inside the selected range.':'Counts are calculated automatically from each Date Start. Longer periods are grouped into consecutive year ranges.';
        }
    }
    if (Object.hasOwn(window.MEP_EDITS||{},key)||preview) render();
    if(preview){
        editorHost.hidden=false;
        // A collapsible editor keeps the original record list and chart visible until needed.
        const panel=make('details');panel.className='mep-record-editor-panel';
        const sum=make('summary','Edit project records & chart');
        const host=make('div');panel.append(sum,host);
        editorHost.replaceChildren(panel);
        const editorWrap=()=>recordEditor(host,value,limit,next=>{
            value=next;render();
            window.parent.postMessage({type:'mep-edit-project-records',key,value},location.origin);
        });
        editorWrap();
        addEventListener('message',event=>{
            if(event.source!==window.parent||event.origin!==location.origin||event.data?.type!=='mep-sync-project-records'||event.data.key!==key) return;
            value=event.data.value;render();editorWrap();
        });
    }
}
