/* Modern Era Plus | Archived client profiles. Manual navigation only. */
(() => {
  'use strict';
  if (document.body.dataset.page !== 'about' || document.getElementById('mep-client-dialog')) return;
  const board = document.querySelector('main .client-board');
  if (!board) return;
  const profiles = [
    {name:'PETRONAS Carigali Sdn. Bhd.', country:'Malaysia', industry:'Upstream oil and gas exploration, field development and production.', size:'PETRONAS upstream portfolio: Malaysia and 20 other countries (2025; group-wide).', founded:'1978', sources:[['Company registration','https://mydata-ssm.my/report/PETRONAS-CARIGALI-SDN-BHD_39275-U_197801002266'],['International operations','https://www.petronas.com/suppliers/international-vendor-registration-activities'],['2025 integrated report','https://www.petronas.com/integrated-report-2025/']]},
    {name:'Malaysia LNG Sdn. Bhd. (MLNG)', country:'Malaysia', industry:'Natural gas liquefaction and LNG exports.', size:'Bintulu LNG complex: 9 production trains; about 29 million tonnes of annual capacity (complex-wide).', founded:'1978', sources:[['PETRONAS LNG profile','https://www.petronas.com/progressing-energy/liquefied-natural-gas'],['Bintulu Development Authority','https://www.bda.gov.my/web/subpage/webpage_view/59']]},
    {name:'Kebabangan Petroleum Operating Company Sdn. Bhd. (KPOC)', country:'Malaysia', industry:'Offshore oil and gas field operations, including the Kebabangan gas field.', size:'Approximately 201–500 employees (public company profile).', founded:'2007', note:'Now a wholly owned subsidiary of ConocoPhillips Sabah Gas Ltd.', sources:[['Company profile','https://www.linkedin.com/company/kebabangan-petroleum-operating-company/']]},
    {name:'JX Nippon Oil & Gas Exploration Corporation', country:'Japan', industry:'Oil and natural gas exploration and production; carbon capture and storage solutions.', size:'About 1,200 group employees (March 2026).', founded:'1991', note:'Renamed ENEOS Xplora Inc. in January 2025.', sources:[['Corporate data','https://www.eneos-xplora.com/english/corporate/outline.html'],['Group workforce','https://www.eneos-xplora.com/english/aboutus/'],['Name change','https://www.eneos-xplora.com/company_name/index_en.html']]},
    {name:'Shell plc', country:'United Kingdom / Netherlands (historical origins); UK headquarters', industry:'Integrated energy, oil and gas, LNG, fuels and petrochemicals.', size:'About 85,000 employees across more than 70 countries (2025).', founded:'1907 (Royal Dutch Shell Group formed)', sources:[['Shell at a glance','https://www.shell.com/who-we-are/shell-at-a-glance.html'],['Company history','https://www.shell.com/who-we-are/our-history/our-company-history.html']]},
    {name:'Yinson Holdings Berhad', country:'Malaysia', industry:'Offshore energy infrastructure and FPSO services, renewables and green technology.', size:'About 1,650 regular group employees (FY2026).', founded:'1984', sources:[['Company history','https://www.yinson.com/about-us/history/'],['FY2026 annual report','https://ar.yinson.com/2026/'],['FY2026 workforce','https://stockanalysis.com/quote/klse/YINSON/employees/']]},
    {name:'Murphy Oil Corporation', country:'United States', industry:'Independent oil and natural gas exploration and production.', size:'About 800 employees (2026 proxy statement).', founded:'1950 (incorporated)', note:'Its Malaysian operations were sold to PTTEP in July 2019; this is a historical reference.', sources:[['Company history','https://www.murphyoilcorp.com/our-history/'],['2026 proxy statement','https://www.sec.gov/Archives/edgar/data/717423/000119312526127236/d903131ddef14a.htm'],['Malaysia divestment','https://ir.murphyoilcorp.com/news-releases/news-release-details/murphy-oil-corporation-announces-close-malaysia-portfolio']]},
    {name:'Dayang Enterprise Holdings Berhad', country:'Malaysia', industry:'Offshore maintenance, fabrication, hook-up and commissioning, and marine support.', size:'About 490 office employees and 1,760 average contract-based crew (2025).', founded:'1980 (operations); holding company incorporated 2005', sources:[['Company profile','https://desb.net/about-us.php'],['FY2025 annual report','https://financialfilings.com/filings/dayang-enterprise-holdings-berhad/annual-report/2026/49095269/']]},
    {name:'Sapura Energy Berhad', country:'Malaysia', industry:'Energy engineering and construction, offshore operations and maintenance, and drilling.', size:'Global workforce of about 13,000 across 20 countries (company website).', founded:'2011 (incorporated); group formed 2012', note:'Renamed Vantris Energy Berhad on 1 August 2025.', sources:[['Current company profile','https://www.vantrisenergy.com/'],['Group founding year','https://www.linkedin.com/company/vantris-energy'],['Name change','https://www.vantrisenergy.com/press_release/sapura-energy-berhad-is-now-officially-vantris-energy-berhad/']]},
    {name:'PETRA Energy Berhad', country:'Malaysia', industry:'Offshore maintenance, marine services, fabrication and oilfield development and production.', size:'Up to 2,000 offshore crew during peak operations (company profile).', founded:'2005 (incorporated)', sources:[['PETRA group profile','https://www.petraenergy.com.my/about-petra-energy/'],['Corporate profile','https://markets.ft.markitdigital.com/data/equities/tearsheet/profile?s=PENERGY%3AKLS']]}
  ];
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'client-board mep-client-trigger';
  trigger.setAttribute('aria-label','Explore archived client company profiles');
  trigger.setAttribute('aria-haspopup','dialog');
  trigger.setAttribute('aria-controls','mep-client-dialog');
  while (board.firstChild) trigger.append(board.firstChild);
  const hint = document.createElement('span'); hint.className = 'mep-client-hint';
  hint.textContent = 'Explore client profiles →'; trigger.append(hint);
  board.replaceWith(trigger);
  const dialog = document.createElement('dialog');
  dialog.id = 'mep-client-dialog'; dialog.setAttribute('aria-labelledby','mep-client-title');
  dialog.innerHTML = `<header class="mep-client-head"><div><div class="mep-client-kicker">MODERN ERA PLUS / CLIENT ARCHIVE</div><h2 id="mep-client-title">Client profiles</h2></div><button type="button" class="mep-client-close" aria-label="Close client profiles" autofocus>×</button></header><div class="mep-client-content"><div class="mep-client-profile" aria-live="polite" aria-atomic="true"></div><details class="mep-client-sources"><summary>Information sources</summary><div class="mep-client-links"></div></details><p class="mep-client-disclaimer">Historical client references. Company sizes are approximate; profiles do not confirm current commercial relationships.</p></div><nav class="mep-client-nav" aria-label="Client profile navigation"><button class="mep-client-prev" type="button" aria-label="Previous company">‹ <span>Previous</span></button><div class="mep-client-progress"><span class="mep-client-count"></span><div class="mep-client-track" aria-hidden="true"><i></i></div></div><button class="mep-client-next" type="button" aria-label="Next company"><span>Next</span> ›</button></nav>`;
  document.body.append(dialog);
  const profile = dialog.querySelector('.mep-client-profile'), previous = dialog.querySelector('.mep-client-prev'), next = dialog.querySelector('.mep-client-next'), close = dialog.querySelector('.mep-client-close');
  let index = 0;
  function render() {
    const p=profiles[index];
    const dl=document.createElement('dl');
    [['Company name',p.name],['Country of origin',p.country],['Industry',p.industry],['Company size',p.size],['Founded',p.founded]].forEach(([key,value])=>{
      const row=document.createElement('div'), dt=document.createElement('dt'), dd=document.createElement('dd');
      dt.textContent=key; dd.textContent=value; row.append(dt,dd); dl.append(row);
    });
    profile.replaceChildren(dl);
    if (p.note) {const note=document.createElement('p');note.className='mep-client-note';note.textContent=p.note;profile.append(note);}
    const links=dialog.querySelector('.mep-client-links'); links.replaceChildren();
    p.sources.forEach(([label,url])=>{const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=label+' ↗';links.append(a);});
    dialog.querySelector('.mep-client-sources').open=false;
    dialog.querySelector('.mep-client-count').textContent=`${index+1} / ${profiles.length}`;
    dialog.querySelector('.mep-client-track i').style.width=`${(index+1)/profiles.length*100}%`;
    previous.disabled=index===0; next.disabled=index===profiles.length-1;
    dialog.querySelector('.mep-client-content').scrollTop=0;
  }
  function step(delta) {const target=index+delta;if(target<0||target>=profiles.length)return;index=target;render();if(document.activeElement?.disabled)(delta>0?previous:next).focus({preventScroll:true});}
  trigger.addEventListener('click',()=>{if(dialog.open)return;index=0;render();dialog.showModal();document.documentElement.classList.add('mep-client-open');close.focus({preventScroll:true});});
  previous.addEventListener('click',()=>step(-1)); next.addEventListener('click',()=>step(1)); close.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1);}});
  dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();});
  dialog.addEventListener('close',()=>{document.documentElement.classList.remove('mep-client-open');trigger.focus({preventScroll:true});});
})();
