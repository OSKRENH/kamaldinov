import { normalize, categories } from './admin/model.js';

// Curated order and short exhibition titles. Detail routes use the original project names.
const lineup = [
  ['aurix','AURIX','AURIX','#24123c'],
  ['finance','The 5 Secrets','Financial Social Work','#fc3c20'],
];
export async function catalog(){
  const response=await fetch('./content.json?v=6',{cache:'no-cache'});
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
    return {id,title,tint,section,href,cover,client:id==='finance'?'FSW':p.client,detail:id==='aurix'?'Discover Stars':p.subcategory||'Дизайн',full:p.title};
  });
}
