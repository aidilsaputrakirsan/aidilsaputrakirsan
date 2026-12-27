const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const menu = $('.menu');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const motionOK = () => window.anime && !reduced.matches;
function enter(items, amount=10){
  if(!motionOK() || !items.length) return;
  anime.animate(items, {
    opacity:[0.1,1], y:[amount,0], duration:350, ease:'outCubic',
    delay:anime.stagger(38)
  });
}
function showMenu(open) {
  $('#nav').classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
}
menu.onclick = () => showMenu(!$('#nav').classList.contains('open'));
document.addEventListener('click', e => { if (!menu.contains(e.target)) showMenu(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#nav').classList.contains('open')) {
    showMenu(false);
    menu.focus();
  }
});

const sections = $$('main section');
function highlight(){
  let current = sections.filter(x => x.getBoundingClientRect().top <= 130).pop() || sections[0];
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 3) current = sections.at(-1);
  for(const link of $$('#nav a')){
    if(link.hash === '#' + current.id) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll', highlight, {passive:true});
highlight();

const search = $('input[type=search]');
const list = $('#records');
const more = $('#more');
let category, limit;
function node(tag, label, css){
  const el = document.createElement(tag);
  if (label) el.textContent = label;
  if (css) el.className = css;
  return el;
}
function draw(){
  const term = search.value.trim().toLowerCase();
  const matches = arsip[category].items.filter(x=>[x.title,x.detail,x.year,x.first].join(' ').toLowerCase().includes(term));
  list.replaceChildren();
  matches.slice(0,limit).forEach(x => {
    const row = node('article');
    const cell = node('div');
    const heading = node('h3');
    if (x.url) {
      const a = node('a',x.title);
      a.href=x.url;
      a.insertAdjacentHTML('beforeend','<svg class="icon" aria-hidden="true"><use href="#arr"/></svg>');
      heading.append(a);
    } else heading.textContent = x.title;
    if(category==='pengajaran'){
      cell.append(heading,node('p',x.classes+' kelas dalam '+x.semesters+' semester' + (x.semesters>1 ? ' · Sejak '+x.first : '')));
      const period=node('span','Terakhir mengajar ','semester');
      period.append(node('b',x.year));
      row.append(cell,period);
    }else{
      cell.append(heading,node('p',x.detail));
      row.append(cell,node('span',x.year,'year'));
    }
    list.append(row);
  });
  $('#result').textContent = !matches.length ? 'Tidak ada hasil. Coba kata kunci lain.' : term ? matches.length + ' hasil ditemukan.' : '';
  more.hidden = matches.length <= 5;
  more.textContent = limit === 5 ? 'Tampilkan semua ('+matches.length+') ↓' : 'Tampilkan lebih sedikit ↑';
}
function choose(key) {
  category=key;
  const data=arsip[key];
  for(const tab of $$('.tabs button')) tab.setAttribute('aria-pressed',tab.dataset.key===key);
  const source=node('a',data.label+' ↗');
  source.href=data.source;
  const note = key==='pengajaran'
    ? data.items.reduce((sum,x)=>sum+x.classes,0)+' kelas '+data.note.toLowerCase()
    : data.note;
  $('#summary').replaceChildren(note + ' · ',source);
  search.value='';
  search.placeholder = key==='pengajaran' ? 'Cari mata kuliah' : 'Cari judul atau tahun';
  limit=5;
  draw();
}
search.oninput=()=>{limit=5;draw()};
more.onclick=()=>{
  limit=limit===5?Infinity:5;
  draw();
  if (limit!==5) enter($$('.records article').slice(5,11));
  if (limit===5) $('#tridarma').scrollIntoView();
};
for(const tab of $$('.tabs button')){
  const count = arsip[tab.dataset.key].items.length;
  tab.append(node('small',count));
}
for(const tab of $$('.tabs button')) tab.onclick=()=>{
  choose(tab.dataset.key);
  enter($$('.records article'));
  if ($('#tridarma').getBoundingClientRect().top < 0) $('#tridarma').scrollIntoView();
  if (location.protocol === 'http:' || location.protocol === 'https:') {
    history.replaceState(null,'','#'+category);
  }
};
function fromHash(){
  const key=location.hash.slice(1);
  if(Object.hasOwn(arsip,key)){
    choose(key);
    $('#tridarma').scrollIntoView({behavior:'instant'});
  } else if(!category) choose('pengajaran');
}
window.addEventListener('hashchange',fromHash);
fromHash();

const filters = $$('.project-filter button');
const projects = $$('.projects article');
filters.forEach(button => {
  button.onclick = () => {
    const group = button.dataset.group;
    filters.forEach(b => b.setAttribute('aria-pressed', b===button));
    projects.forEach(row => row.hidden = group!=='semua' && row.dataset.type!==group);
    enter(projects.filter(row=>!row.hidden));
    if ($('#proyek').getBoundingClientRect().top<0) $('#proyek').scrollIntoView();
  };
});
if(motionOK() && !location.hash) {
  enter($$('.identity, .bio, .links'),16);
  anime.animate('.portrait img',{opacity:[0.3,1],duration:650,ease:'outCubic'});
}
function pulse(){
  if(!motionOK() || $('.sensor').getBoundingClientRect().width===0) return;
  anime.animate('.points circle',{
    scale:[1,1.65,1],duration:620,delay:anime.stagger(95),ease:'inOutSine'
  });
}
if(!location.hash) pulse();
$('.portrait').addEventListener('pointerenter',pulse);
if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{
    for (const e of entries) {
      if(!e.isIntersecting) continue;
      observer.unobserve(e.target);
      if(e.boundingClientRect.top>0) enter([...e.target.querySelectorAll('.entry, .projects article:not([hidden])')]);
    }
  }, {threshold:0.04});
  $$('.block').forEach(section=>observer.observe(section));
}
