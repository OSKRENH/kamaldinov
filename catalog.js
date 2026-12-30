import { normalize, categories } from './admin/model.js';

// Curated order and short exhibition titles. Detail routes use the original project names.
const lineup = [
  ['aurix','AURIX','AURIX','#24123c'],
  ['etalon','Эталон','Эталон','#23242a'],
  ['finance','The 5 Secrets','Financial Social Work','#fc3c20'],
  ['a5','A5','A5','#736f68'],
  ['ai','Artificial Intelligence','AI & Big Data','#19172c'],
  ['spentys','Spentys','Spentys Playbook','#17374f'],
  ['flat','FLAT','FLAT','#8f0000'],
  ['popolam','Пополам','Пополам','#716456'],
  ['jabali','Jabali','Jabali ISR','#8f1419'],
  ['portland','Portland','Portland','#586876'],
  ['itm','ITM Brand','ITM Brand','#003a4a'],
  ['sales','State of Account','Sales Development','#235163'],
  ['ecosystem','SU Ecosystem','SU Ecosystem','#234831'],
  ['seervision','Seervision','Seervision Manual','#515453'],
  ['membership','SU Membership','SU Membership','#471d47'],
  ['ccsa','CCSA','CCSA Report','#3f4556'],
  ['recruiting','3 Crucial','Recruiting in Insurance','#435134'],
  ['music','Music Theory','Music Theory','#4e4340']
];
export async function catalog(){
  const response=await fetch('./content.json');
  if(!response.ok)throw Error(response.status);
  const {projects}=normalize(await response.json());
  const slug=p=>p.title.toLocaleLowerCase('ru').replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'');
  const match=p=>lineup.findIndex(([,prefix])=>p.title.startsWith(prefix));
  const rank=p=>match(p)<0?lineup.length:match(p);
  return projects.sort((a,b)=>rank(a)-rank(b)).map(p=>{
    const [id,,title,tint]=lineup[match(p)]||[slug(p),'',p.title,'#313136'];
    const section=p.category==='pets'?'Сайты':categories[p.category].label;
    const route=[p.category,p.subcategory,slug(p)].map(encodeURIComponent).join('/');
    const href=id==='aurix'?'aurix/index.html#film':'projects.html?work='+encodeURIComponent(id)+'#/'+route;
    const cover=p.cover.replace('https://oskrenh.github.io/kamaldinov/','./');
    return {id,title,tint,section,href,cover,client:id==='finance'?'FSW':p.client,detail:id==='aurix'?'Discover Stars':id==='etalon'?'Наружная реклама':p.subcategory||'Дизайн',full:p.title};
  });
}
