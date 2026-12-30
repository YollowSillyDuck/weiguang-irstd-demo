const $=s=>document.querySelector(s), root=$('article')
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icons={
 ask:'M4 4h16v13H9l-5 4z M8 9h8M8 13h5',search:'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
 library:'M4 4v16M8 4v16M12 4v16M16 4l4 16',chart:'M4 19V9h4v10zM10 19V4h4v15zM16 19V12h4v7z',
 draft:'M3 4h18v16H3zM3 10h18M3 15h18M10 10v10',clock:'M3 12a9 9 0 1 0 2-6L3 8M3 3v5h5M12 7v5l4 2',
 up:'M5 19L19 5M6 5h13v13',right:'M5 12h14m-6-6 6 6-6 6',send:'M12 20V4m-7 7 7-7 7 7',
 module:'M12 3l10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14'}
const icon=k=>'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[k]+'"/></svg>'

const opts=(arr,v)=>arr.map(a=>'<option '+(a===v?'selected':'')+'>'+esc(a)+'</option>').join('')
const scopes=()=>'<option value="">全部论文</option>'+papers.map(p=>'<option value="'+p.id+'">'+esc(p.study||p.title)+'</option>').join('')

function contours(){
 let svg='<svg viewBox="0 0 720 225" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="g"><stop stop-color="#319888" stop-opacity="0"/><stop offset="1" stop-color="#047e71" stop-opacity=".5"/></linearGradient><pattern id="dots" width="15" height="15" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r=".85" fill="#388075" opacity=".3"/></pattern></defs><rect width="450" height="200" x="270" fill="url(#dots)"/>'
 for(let i=0;i<42;i++){
  let path=''
  for(let x=0;x<=730;x+=5){
   let height=(120-1.6*i)*Math.exp(-((x-540-i*1.5)**2)/(5700+i*260))+40*Math.exp(-((x-285+i)**2)/7600)
   path+=(x?'L':'M')+x+' '+(151+i*2.1-height+Math.sin(x/51+i*.09)*9).toFixed(1)
  }
  svg+='<path d="'+path+'" stroke="url(#g)" fill="none" stroke-width=".9"/>'
 }
 return svg+'<g transform="translate(540 34)" fill="none" stroke="#d77532"><circle r="21" opacity=".55" stroke-dasharray="2 3"/><circle r="11"/><path d="M-28 0h12m32 0h12M0 -28v12m0 32v12"/><circle r="4.5" fill="#f58945"/></g></svg>'
}

async function chart(){
 root.innerHTML='<div class="busy">正在加载实验库…</div>'

 if(tab!=='chart')return
 if(!records.length){root.innerHTML='<p>暂未建立性能数据库。</p>';return}
 const names=(rs,k)=>[...new Set(rs.map(r=>r[k]))].sort()
 root.innerHTML='<h2>跨论文性能对比</h2><div class="tools filter"><select aria-label="数据集" id="ds">'+opts(names(records,'dataset'),'IRSTD-1k')+'</select><select aria-label="指标" id="metric"></select><select id="cscope">'+scopes()+'</select><input id="models" placeholder="模型名，可用逗号分隔"></div><p>保留每篇论文的原始报告值。不同划分不直接等价，倍率未标的结果单独展示。</p><div id="plot"></div>'
 function metrics(){const e=$('#metric');e.innerHTML=opts(names(records.filter(r=>r.dataset===$('#ds').value),'metric'),e.value||'IoU');draw()}
 function draw(){
  refs=[]
  const ms=$('#models').value.toLowerCase().split(/[,，、]/).map(v=>v.trim()).filter(Boolean)
  const filtered=records.filter(r=>r.dataset===$('#ds').value&&r.metric===$('#metric').value&&(!$('#cscope').value||r.paper_id===$('#cscope').value)&&(!ms.length||ms.some(m=>r.model.toLowerCase().includes(m))))
  const groups=new Map()
  for(let r of filtered){
   const unit=r.unit==='1e-5'?'1e-6':r.unit
   if(!groups.has(unit))groups.set(unit,[])
   groups.get(unit).push({...r,num:r.unit==='1e-5'?Number((r.value*10).toPrecision(10)):r.value})
  }
  $('#plot').innerHTML=[...groups].map(([unit,rs])=>{
   rs.sort((a,b)=>(a.num-b.num)*(a.metric==='Fa'?1:-1))
   const max=Math.max(...rs.map(r=>r.num),1e-9)
   return '<div class="panel"><h3>'+esc(rs[0].metric)+' · '+esc(unit)+'　'+rs.length+' 条</h3><p>'+(unit==='1e-6'?'图形与数值统一到 ×10⁻⁶，原始倍率见下一列。':'')+'</p><table><tr><th>模型</th><th>性能分布</th><th>数值</th><th>原表单位</th><th>论文与来源</th><th>实验条件</th></tr>'+rs.map(r=>'<tr><td>'+esc(r.model)+'</td><td><div class="track '+(r.num===rs[0].num?'best':'')+'"><i style="width:'+100*r.num/max+'%"></i></div></td><td><b>'+r.num+'</b></td><td>'+esc(r.unit)+'</td><td>'+ref(r)+'</td><td>'+esc(r.protocol)+'</td></tr>').join('')+'</table></div>'
  }).join('')||'<p class="panel">未找到对应实验值，请调整筛选条件。</p>'
 }
 $('#ds').onchange=metrics;$('#metric').onchange=$('#cscope').onchange=$('#models').oninput=draw;metrics()
}
const tabs={ask:'科研问答',library:'论文检索',chart:'性能对比',module:'消融实验'}
let tab='ask',refs=[]
const norm=v=>v.toLowerCase().replace(/[^a-z0-9一-龥]/g,'')
const ref=r=>'<button class="link" data-paper="'+esc(r.study)+'">'+esc(r.study)+' · 第 '+r.page+' 页 · 表 '+esc(r.table_no)+'</button>'
function go(k,study=''){
 tab=k
 $('aside').classList.remove('open')
 $('nav').innerHTML=Object.entries(tabs).map(([id,title])=>'<button data-nav="'+id+'" class="'+(id===k?'active':'')+'">'+icon(id)+title+'</button>').join('')
 $('#title').textContent=tabs[k]
 window.scrollTo(0,0)
 if(k==='chart'){
  chart()
  if(study){
   const rec=records.find(r=>r.study===study)
   $('#cscope').value=study
   $('#ds').value=rec.dataset
   $('#ds').onchange()
  }
  return
 }
 if(k==='library'){
  root.innerHTML='<h1>论文检索</h1><p>按模型简称、论文标题或收录的数据集查找。</p><br><input id="find" placeholder="例如 DNA-Net 或 IRSTD-1k" aria-label="论文检索"><div id="list"></div>'
  $('#find').value=study
  function draw(){
   const q=norm($('#find').value)
   $('#list').innerHTML=papers.map(p=>{
    const rows=records.filter(r=>r.study===p.study)
    const ds=[...new Set(rows.map(r=>r.dataset))].join(' · ')
    if(!norm(p.study+p.title+ds).includes(q))return ''
    return '<section class="panel"><div class="bar"><strong>'+esc(p.study)+'</strong><small>'+p.page_count+' 页 · '+rows.length+' 条数据</small></div><p>'+esc(p.title)+'</p><div class="bar"><small>'+esc(ds)+'</small><button class="link" data-study="'+esc(p.study)+'">查看实验数据</button></div></section>'
   }).join('')||'<p>没有匹配的题录。</p>'
  }
  $('#find').oninput=draw;draw();return
 }
 const abl=k==='module'
 root.innerHTML='<div class="hero">'+contours()+'<div class="eyebrow">INFRARED SMALL TARGET DETECTION</div><h1>'+(abl?'模块带来了多少提升？':'红外小目标检测研究助手')+'</h1><p>'+(abl?'比较完整模型与移除单个模块后的表现。':'检索已有问答，核对不同模型的实验结果。')+'</p><div class="composer tools"><input id="find" class="grow" aria-label="查找问答" placeholder="输入模型、数据集或指标"><button class="primary" data-nav="chart">自由对比</button></div></div><div id="answer"></div><h2 id="count"></h2><div id="list"></div>'
 function draw(){
  const words=$('#find').value.trim().split(/\s+/).map(norm)
  const items=qa.map((t,i)=>({...t,i})).filter(t=>(!abl||t.kind==='消融差值')&&words.every(w=>norm(t.q).includes(w)))
  items.sort((a,b)=>Number(b.kind==='跨论文差值')-Number(a.kind==='跨论文差值'))
  $('#count').textContent='示例回放 · '+items.length+' 题'
  $('#answer').innerHTML=''
  $('#list').innerHTML=items.map(t=>'<button class="row" data-q="'+t.i+'"><span class="tag">'+esc(t.kind)+'</span><div>'+esc(t.q)+'</div>'+icon('book')+'</button>').join('')||'<p>没有匹配的示例，可切换至性能对比查询实验值。</p>'
 }
 $('#find').oninput=draw;draw()
}
document.onclick=e=>{
 const b=e.target.closest('button')
 if(!b){$('aside').classList.remove('open');return}
 const d=b.dataset
 if(b.id==='menu')$('aside').classList.toggle('open')
 if(b.id==='new')go('ask')
 if(d.nav)go(d.nav)
 if(d.study)go('chart',d.study)
 if(d.paper)go('library',d.paper)
 if(d.q!=null){
  const t=qa[Number(d.q)]
  $('#answer').innerHTML='<section class="panel"><span class="tag">已计算的示例 · '+esc(t.kind)+'</span><h2>'+esc(t.q)+'</h2><div class="answer">'+esc(t.a)+'</div><br><button class="primary" data-nav="chart">查询其他模型</button></section>'
  $('#answer').scrollIntoView({block:'start'})
 }
}
$('#new').textContent='浏览问答示例'
go('ask')
