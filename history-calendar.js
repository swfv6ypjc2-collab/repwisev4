/* Calendar-year history and a compact date picker. Dates use the device's local day. */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.RepwiseHistory = api; api.bind(); }
})(globalThis, function() {
  'use strict';
  const pad = n => String(n).padStart(2, '0');
  const key = date => date.getFullYear() + '-' + pad(date.getMonth()+1) + '-' + pad(date.getDate());
  function localDate(value) {
    if (value == null || value === '') return null;
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
    const s = String(value || ''), match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    const date = match ? new Date(+match[1], +match[2]-1, +match[3], 12) : new Date(value);
    return Number.isNaN(date.getTime()) || (match && key(date) !== s) ? null : date;
  }
  function dayKey(value) { const date = localDate(value); return date ? key(date) : ''; }
  function calendarMonth(year, month) {
    const first = new Date(year, month, 1, 12);
    const count = new Date(year, month+1, 0, 12).getDate();
    return {offset:(first.getDay()+6)%7, days:Array.from({length:count}, (_,i)=>key(new Date(year, month, i+1, 12)))};
  }
  function groupRecords(records) {
    const days = new Map();
    for (const record of records || []) {
      const day = dayKey(record?.date);
      if (day) {
        if (!days.has(day)) days.set(day, []);
        days.get(day).push(record);
      }
    }
    return days;
  }
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+({
    calendar:'M4 6h16v15H4zM4 10h16M8 3v5M16 3v5',
    left:'m15 18-6-6 6-6', right:'m9 18 6-6-6-6', close:'m6 6 12 12M18 6 6 18',
    workout:'M3 9v6M7 6v12M7 12h10M17 6v12M21 9v6'
  }[name] || '')+'"/></svg>';
  const formatters = new Map();
  const format = (day, options) => {
    const date=localDate(day); if(!date)return '';
    const id=JSON.stringify(options);
    if(!formatters.has(id))formatters.set(id,new Intl.DateTimeFormat(undefined,options));
    return formatters.get(id).format(date);
  };
  const fullDate = day => format(day,{weekday:'long',month:'long',day:'numeric',year:'numeric'});
  const monthName = (year, month) => format(new Date(year,month,1,12),{month:'long'});
  const nav = (action, label, glyph, value) => '<button type="button" class="rw-hc-icon" data-hc="'+action+'" data-value="'+value+'" aria-label="'+label+'">'+icon(glyph)+'</button>';
  let year = null, lastSelected = '', visibleCount = 20, dialog, cursorYear, cursorMonth, closing = false;
  function render(records, selected, isWorkingSet) {
    const today = dayKey(new Date()), selectedKey = dayKey(selected);
    if (year === null) year = +(selectedKey || today).slice(0,4);
    if (selectedKey !== lastSelected) {
      if (selectedKey) year = +selectedKey.slice(0,4);
      visibleCount = 20; lastSelected = selectedKey;
    }
    const days = groupRecords(records);
    const active = [...days.keys()].filter(day=>+day.slice(0,4)===year).length;
    const months = Array.from({length:12}, (_,m)=>{
      const grid = calendarMonth(year,m);
      const cells = '<span aria-hidden="true"></span>'.repeat(grid.offset)+grid.days.map(day=>{
        const count = days.get(day)?.length || 0;
        return '<button type="button" data-hc="day" data-value="'+day+'" class="'+(count?'has-workout ':'')+(day===today?'is-today ':'')+(day===selectedKey?'is-selected':'')+'" aria-pressed="'+(day===selectedKey)+'" aria-label="'+escape(fullDate(day)+(count?', '+count+' workouts':''))+'"></button>';
      }).join('');
      return '<div class="rw-hc-month"><span>'+escape(monthName(year,m))+'</span><div class="rw-hc-squares">'+cells+'</div></div>';
    }).join('');
    const list = (records || []).filter(r=>dayKey(r?.date) && (!selectedKey || dayKey(r.date)===selectedKey))
      .slice().sort((a,b)=>localDate(b.date)-localDate(a.date));
    const rows = list.slice(0,visibleCount).map(w=>{
      const sets=(w.sets||[]).filter(s=>s.ok!==false&&(isWorkingSet?isWorkingSet(s):!s.w&&!s.warmup&&(!s.activityType||s.activityType==='strength'))).length;
      return '<button class="rw-history-session" data-rx="workout|'+escape(w.id||w.date)+'"><span><b>'+escape(w.name||'Workout')+'</b><small>'+escape(format(w.date,{month:'short',day:'numeric',year:'numeric'}))+' · '+sets+' working '+(sets===1?'set':'sets')+'</small></span>'+icon('right')+'</button>';
    }).join('');
    return '<div class="rw-history-page"><header class="rw-section-head"><h1>History</h1></header>'+
      '<div class="rw-hc-filter"><button type="button" class="rw-hc-picker" data-hc="open">'+icon('calendar')+'<span><small>Date</small><b>'+escape(selectedKey?fullDate(selectedKey):'Select a date')+'</b></span>'+icon('right')+'</button>'+
      (selectedKey?nav('clear','Clear selected date','close',''):'')+'</div>'+
      '<section class="c rw-hc-year"><div class="rw-hc-year-head"><div><h2>Training activity</h2><small>'+active+' active '+(active===1?'day':'days')+'</small></div><div class="rw-hc-nav">'+nav('year-prev','Previous year','left','')+'<b>'+year+'</b>'+nav('year-next','Next year','right','')+'</div></div>'+
      '<div class="rw-hc-months">'+months+'</div></section>'+
      '<section class="rw-hc-results"><div class="rw-hc-results-head"><h2>'+(selectedKey?'Workouts on this date':'Recent workouts')+'</h2>'+(selectedKey?'<button type="button" class="rw-hc-clear" data-hc="clear">Show recent</button>':'')+'</div>'+
      (rows || '<p class="rw-product-empty">'+(selectedKey?'No workouts recorded on this date.':'Completed workouts will appear here.')+'</p>')+
      (list.length>visibleCount?'<button type="button" class="rw-hc-more" data-hc="more">Load more</button>':'')+'</section></div>';
  }
  function choose(day, toggle=false) {
    const date = localDate(day);
    if (!date) return;
    const next = toggle && dayKey(sel)===key(date) ? '' : date.toDateString();
    sel = next; year = date.getFullYear(); month = new Date(year,date.getMonth(),1);
    visibleCount = 20;
    redraw();
  }
  function redraw() {
    const scroll = document.getElementById('v')?.scrollTop || 0;
    draw();
    const view = document.getElementById('v'); if (view) view.scrollTop = scroll;
  }
  function drawPicker() {
    const grid = calendarMonth(cursorYear,cursorMonth), selected = dayKey(sel), today = dayKey(new Date());
    dialog.innerHTML = '<div class="rw-hc-sheet"><div class="rw-hc-sheet-head"><h2 tabindex="-1" autofocus>Select date</h2>'+nav('close','Close date selector','close','')+'</div>'+
      '<div class="rw-hc-calendar-head">'+nav('month-prev','Previous month','left','')+'<b>'+escape(monthName(cursorYear,cursorMonth)+' '+cursorYear)+'</b>'+nav('month-next','Next month','right','')+'</div>'+
      '<div class="rw-hc-picker-grid">'+['M','T','W','T','F','S','S'].map(d=>'<span>'+d+'</span>').join('')+
      '<i></i>'.repeat(grid.offset)+grid.days.map(day=>'<button type="button" data-hc="pick" data-value="'+day+'" class="'+(day===selected?'is-selected ':'')+(day===today?'is-today':'')+'" aria-label="'+escape(fullDate(day))+'" aria-pressed="'+(day===selected)+'">'+Number(day.slice(-2))+'</button>').join('')+
      '</div>'+(selected?'<button type="button" class="rw-hc-more" data-hc="clear-close">Clear selected date</button>':'')+'</div>';
  }
  function openPicker() {
    const current = localDate(sel) || new Date();
    cursorYear = current.getFullYear(); cursorMonth = current.getMonth();
    if (!dialog) {
      dialog = document.createElement('dialog'); dialog.className = 'rw-hc-dialog';
      dialog.setAttribute('aria-label','Select history date'); document.body.append(dialog);
      dialog.addEventListener('click', e=>{if(e.target===dialog)closePicker();});
      dialog.addEventListener('cancel', e=>{e.preventDefault();closePicker();});
      let touchY = null;
      dialog.addEventListener('touchstart',e=>{touchY=e.target.closest('.rw-hc-sheet-head')?e.touches[0].clientY:null;},{passive:true});
      dialog.addEventListener('touchend',e=>{if(touchY!==null&&e.changedTouches[0].clientY-touchY>70)closePicker();touchY=null;},{passive:true});
    }
    closing = false; dialog.classList.remove('is-closing'); drawPicker();
    if (!dialog.open) RW_MODAL_SCROLL.open(dialog);
  }
  function closePicker() {
    if (!dialog?.open || closing) return;
    closing = true; dialog.classList.add('is-closing');
    const finish=()=>{dialog.close();dialog.classList.remove('is-closing');closing=false;};
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) finish(); else setTimeout(finish,180);
  }
  function bind() {
    document.addEventListener('click', e=>{
      const button=e.target.closest?.('[data-hc]'); if(!button)return;
      e.preventDefault(); e.stopImmediatePropagation();
      const action=button.dataset.hc, value=button.dataset.value;
      if(action==='open') openPicker();
      else if(action==='close') closePicker();
      else if(action==='day') choose(value,true);
      else if(action==='pick') {closePicker();choose(value);}
      else if(action==='clear'||action==='clear-close') {
        sel='';visibleCount=20;if(action==='clear-close')closePicker();redraw();
      } else if(action==='year-prev'||action==='year-next') {
        year=Math.max(100,Math.min(9999,year+(action==='year-prev'?-1:1)));
        if(sel&&+dayKey(sel).slice(0,4)!==year)sel='';
        visibleCount=20;redraw();
      } else if(action==='month-prev'||action==='month-next') {
        const date=new Date(cursorYear,cursorMonth+(action==='month-prev'?-1:1),1,12);
        cursorYear=date.getFullYear();cursorMonth=date.getMonth();drawPicker();
        dialog.querySelector('[data-hc="'+action+'"]')?.focus();
      } else if(action==='more') {visibleCount+=20;redraw();}
    },true);
  }
  return {dayKey,localDate,calendarMonth,groupRecords,render,bind};
});
