// Illustrations are historical works. The captions and per-scene credits identify their subjects.
const sources = {
 reed: ['Virginia Reed’s recollection of the cabin roof, Donner Party Diary, January 8', 'https://www.donnerpartydiary.com/jan47.html'],
 straps: ['Heinrich Lienhard’s secondhand account, Donner Summit Historical Society, November 2014, p. 14', 'https://www.donnersummithistoricalsociety.org/PDFs/newsletters/news14/november14.pdf#page=14'],
 william: ['C. F. McGlashan, History of the Donner Party, William Breen’s birth in 1848', 'https://www.cyberlibrary.org/en/books/history-of-the-donner-party-a-tragedy-of-the-sierra-6077/chapters/46/'],
 brown: ['Daniel James Brown, The Indifferent Stars Above', 'https://www.danieljamesbrown.com/books/indifferent-stars/'],
 family: ['Sierra State Parks Foundation, Sarah’s departure and family', 'https://shop.sierrastateparks.org/products/the_indifferent_stars_above'],
 graves: ['Kristin Johnson, The Graves Family, including Sarah’s account of Jay’s death', 'https://user.xmission.com/~octa/DonnerParty/Graves.htm'],
 route: ['National Park Service, Hastings Cutoff', 'https://www.nps.gov/places/hastings-cutoff.htm'],
 joined: ['Donner Party Diary, August 1846, William Graves’s account', 'https://www.donnerpartydiary.com/aug46.html'],
 park: ['California State Parks, Donner Party chronology, pp. 16–19', 'https://www.parks.ca.gov/pages/485/files/donnermasterguide.pdf#page=17'],
 breen: ['Patrick Breen’s diary, November 20 and December 31, 1846, via PBS', 'https://www.pbs.org/wgbh/americanexperience/features/donner-diary-patrick-breen/'],
 pbs: ['PBS American Experience, The Donner Party, film transcript', 'https://www.pbs.org/wgbh/americanexperience/films/donner/'],
 hike: ['Bill Oudegeest, Donner Summit Historical Society, History of the Forlorn Hope', 'https://historyexp.org/events/forlorn-hope-2020/read/history-of-the-forlorn-hope'],
 kqed: ['KQED, Endless Winter, including Dahlton Brown of Wilton Rancheria on Luis and Salvador', 'https://www.kqed.org/news/11844011/donner-party-pt-1']
};
export const art = {
 pine: ['A figure on a snowbound path between tall pines.', 'Albert Bierstadt, Winter, California, 1872, detail', 'https://www.artheroes.com/en/artwork/Albert-Bierstadt-Winter-California-1872/1053552'],
 wagon: ['Oxen and wagons on the plains in the evening light.', 'Albert Bierstadt, Emigrants Crossing the Plains, or The Oregon Trail, 1869', 'https://commons.wikimedia.org/wiki/File:Emigrants_Crossing_the_Plains,_or_The_Oregon_Trail_(Albert_Bierstadt),_1869.jpg'],
 desert: ['A column of wagons crossing the Great Salt Lake Desert on a later expedition.', 'Crossing the Great Salt Lake Desert, 1859 expedition, National Archives 305637', 'https://commons.wikimedia.org/wiki/File:Crossing_the_Great_Salt_Lake_Desert_From_Simpson%27s_Spring_to_Short_Cut_Pass,_Granite_Mountain_in_the_distance._-_NARA_-_305637.jpg'],
 camp: ['Illustration of the lake camp with cabins between tall pines.', 'Camp at Donner Lake, Nov. 1846, Thompson & West, History of Yuba County (1879), via Donner Party Diary', 'https://www.donnerpartydiary.com/nov46.html'],
 mary: ['Portrait of Mary Ann Graves, Sarah’s younger sister.', 'Mary Ann Graves, later portrait via Donner Party Diary', 'https://www.donnerpartydiary.com/img/mary-graves.jpg'],
 winter: ['Bare trees on a snowy riverbank in a painting of the Sierra Nevada.', 'Albert Bierstadt, Winter in Yosemite, an illustration of a Sierra winter', 'https://commons.wikimedia.org/wiki/File:Albert_Bierstadt_-_Winter_in_Yosemite.jpg'],
 vista: ['Sunlight over Donner Lake as seen from high in the Sierra.', 'Albert Bierstadt, View of Donner Lake, California', 'https://printoyster.com/products/art-print-bierstadt-albert-view-of-donner-lake-california-pl11030'],
 diary: ['The handwritten cover of the diary of Patrick Breen.', 'Diary of Patrick Breen, cover, Bancroft Library', 'https://patrickbreen.wordpress.com/about-this-diary/'],
 breens: ['Engraved portraits of Patrick and Margaret Breen and their children.', 'The Breen Family, C. F. McGlashan, History of the Donner Party, via SFGATE', 'https://www.sfgate.com/sfhistory/article/What-happened-to-Donner-Party-survivors-16714121.php']
};
export const story = [
 {
  when:'Sierra Nevada, 1846–47',title:'The Donner Party',design:'cover',art:'pine',
  body:'Based on <cite>The Indifferent Stars Above</cite><br>by Daniel James Brown',
  say:'I checked the road conditions for this trip and apparently I left the year set to 1846. You guys knew I was going to bring up the Donner Party. Give me four minutes. I want to tell you about a woman named Sarah Graves.',
  refs:['brown']
 },
 {
  when:'Illinois, spring 1846',title:'Sarah’s honeymoon',design:'split',art:'wagon',
  body:'Sarah Graves was 21. Her parents and eight siblings were leaving for California.<p>She married Jay Fosdick, a violin player, and the newlyweds went with them.</p>',
  say:'Brown starts with a decision I can actually imagine having to make. Sarah had planned to stay in Illinois. But if she let those wagons pull away, that might be the last time she saw her family. So she and Jay Fosdick, a violin player, got married and spent their honeymoon crossing the plains.',
  refs:['brown','family','graves']
 },
 {
  when:'Wyoming, July 1846',title:'Which way west?',design:'vote',
  body:'Your wagons need to clear the Sierra before the first heavy snow. Which route gets your vote?',
  say:'Quick show of hands. The old trail takes you north through Fort Hall. A guidebook author named Lansford Hastings thinks you can cut hundreds of miles off the trip by heading southwest. Other wagons are already trying it. Who takes the old road? Who takes the shortcut?',
  cue:'Tap the room’s pick, or press the right arrow for the history. No points here.',
  refs:['route','park','pbs']
 },
 {
  when:'Utah, late summer 1846',title:'The Hastings Cutoff',design:'split sand',art:'desert',
  body:'The Donner Party chose the cutoff. It was <strong>over 100 miles longer</strong> than the old trail.<p>They cut a wagon road through the Wasatch Mountains and lost oxen on the salt flats.</p>',
  say:'The Donners took the cutoff. Sarah’s family caught up with them along the way. Imagine reaching a forest with all your stuff in a wagon and realizing you have to build the road. By the time they got back to the main trail in Nevada, it was late September. They still had the Sierra to cross.',
  refs:['route','joined','park']
 },
 {
  when:'Truckee Lake, winter of 1846–47',title:'Three miles short',design:'split',art:'camp',
  body:'Snow stopped Patrick Breen’s group three miles from the summit.<p>As food ran out, families boiled strips of oxhide from their cabin roofs. One account says they even boiled and ate <strong>leather harness straps.</strong></p>',
  say:'Three miles. That’s less than a 5K. The families made camp at what we now call Donner Lake and at nearby Alder Creek. Sarah’s mother and younger siblings stayed at the lake. Virginia Reed was thirteen. She remembered her family taking down the very hides that kept the snow out. Once boiled, she said, they were “a pot of glue.”',
  refs:['reed','straps','breen','park','pbs','graves'],detail:'Virginia Reed gave a firsthand account of the boiled oxhides. Heinrich Lienhard heard the account about leather harness straps at Sutter’s Fort.'
 },
 {
  when:'Mid-December 1846',title:'The Forlorn Hope',design:'split portrait',art:'mary',caption:'Mary Ann Graves, Sarah’s sister',
  body:'Fifteen people pressed on across the pass to find help. Sarah went with her sister Mary Ann, their father Franklin and her husband Jay.<p>They had makeshift snowshoes and <strong>six days of food.</strong></p>',
  say:'Sarah’s father helped make snowshoes out of rawhide and oxbows, the curved pieces of wood that fit around the oxen’s necks. Sarah had gone west to stay with her family. To get help for them, she had to walk away from the cabin. She set out with Jay, her father Franklin and her sister Mary Ann.',
  refs:['graves','hike','pbs','brown']
 },
 {
  when:'On the trail, January 1847',title:'A night without fire',design:'wide',art:'winter',
  body:'Sarah’s father died around Christmas. Days later, Jay could walk no farther.<p>Sarah wrapped him in a blanket and sat beside him until he died around midnight.</p>',
  say:'There’s a detail in the family story that Sarah used to stay up with Jay when it was his turn to stand guard on the plains. Months later, in the snow, she stayed up with him one last time. She wrapped him in a blanket and stayed beside him until he died.',
  refs:['graves','hike']
 },
 {
  when:'The snowshoe party',title:'Luis and Salvador',design:'names',
  body:'These two Miwok men had brought food to the wagon train. When starving members of the group began eating the dead, Luis and Salvador refused.<p>William Foster later shot and killed both men for food.</p>',
  say:'There are two men I want to name here. Luis and Salvador were two Miwok men who had come from Sutter’s Fort with supplies and then joined the effort to get help. When they heard that William Foster intended to kill them, they fled. The group found them again, too weak to walk. Foster shot and killed them for food.',
  refs:['kqed','pbs']
 },
 {
  when:'Sierra foothills, January 1847',title:'Over a month on foot',design:'wide dawn',art:'vista',
  body:'Indigenous villagers in the foothills gave the survivors food and shelter.<p>Seven of the 15 survived the crossing, including all five women. Sarah and Mary Ann were among them.</p>',
  say:'They’d packed six days of food. More than a month later, seven of the fifteen were still alive. People in the foothills took them in and helped William Eddy reach a settler’s cabin. Now word could get out about the families still at the lake.',
  refs:['kqed','pbs','hike']
 },
 {
  when:'California, 1847',title:'After the rescue',design:'ending',
  body:'Rescuers reached the lake in February. The last survivor came out in April. In all, about half of the Donner Party survived.<p>Sarah went on to teach children in Napa Valley under a shelter made of branches.</p>',
  say:'Of the 87 people in the PBS account, 46 survived. Sarah lost her mother, too. We know so much about the worst winter of her life that it’s easy to stop there. Sarah went on to teach school in California. I love that we even know what her classroom looked like. The roof was made of branches.',
  refs:['park','pbs','graves']
 },
 {
  when:'December 31, 1846',title:'180 years ago tonight',design:'split letter',art:'diary',caption:'The cover of Patrick Breen’s diary',
  body:'<blockquote>“Last of the year. May we, with God’s help, spend the coming year better than the past…”</blockquote><p>Patrick Breen, writing at the lake</p>',
  say:'I want to go back to the lake for a second. While Sarah and her sister were still out there, a father named Patrick Breen sat down and wrote this on New Year’s Eve, exactly 180 years ago tonight.',
  cue:'Read the entry aloud. Pause, then advance once to show his family.',
  refs:['breen','pbs'],detail:'The quotation follows the modernized spelling and punctuation in the PBS film transcript, excerpted from the December 31 entry.'
 },
 {
  when:'The Breen family',title:'Why ten faces?',design:'split portrait family',art:'breens',
  body:'Patrick, Margaret and their seven children all survived. That’s nine.<p><strong>Can you find the extra face?</strong></p>',
  say:'Count the faces. Patrick and Margaret, plus seven kids. So who’s the tenth?',
  cue:'Give everyone a moment to count, then advance once.',
  refs:['breen','william']
 },
 {
  when:'San Juan Bautista, 1848',title:'The tenth face',design:'split portrait family',art:'breens',
  body:'At the very top is William. Margaret gave birth to him in California in 1848, the year after the rescue.',
  say:'That’s William, right at the top. He was born the year after the rescue. Think about that New Year’s wish, and now look at who got to join the family. Here’s to a warm house and the people we get to share it with.',
  cue:'Leave the family on screen for the toast.',
  refs:['breen','william']
 }
];

export const images={
 "pine": "/chase/donner/pine.jpg",
 "wagon": "/chase/donner/wagon.jpg",
 "desert": "/chase/donner/desert.jpg",
 "camp": "/chase/donner/camp.jpg",
 "mary": "/chase/donner/mary.png",
 "winter": "/chase/donner/winter.jpg",
 "vista": "/chase/donner/vista.jpg",
 "diary": "/chase/donner/diary.jpg",
 "breens": "/chase/donner/breens.jpg"
};

// This dialog leaves the current race, ballot, media and scoreboard mounted.
export function openDonner({icon, onExit, readAll=false, initial, onSlide, passive=false, scripted=false}) {
 const dialog = document.createElement('dialog');
 dialog.className='donner';
 dialog.setAttribute('aria-label','The Donner Party');
 let current=initial?.slide ?? 0, mode=readAll?'all':scripted?'notes':'story', vote=initial?.route || '';
 let shown=-1, picked='';
 const last=story.length-1;
 const button=(action,label,cl='',title='')=>`<button type="button" data-dq="${action}" class="${cl}" ${title?'title="'+title+'"':''}>${label}</button>`;
 const link=([label,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
 function notes(s,i){
  const image=art[s.art];
  return `<article><div class="dq-label">${i+1} of ${story.length} / ${s.when}</div><h2>${s.title}</h2><p>${s.say}</p>
  ${s.design.includes('letter')?'<p>'+s.body.split('</blockquote>')[0].replace('<blockquote>','')+'</p>':''}
  ${scripted&&s.design==='vote'?'<div class="dq-route-pick">'+button('A','A · Old trail')+button('B','B · Cutoff')+'</div>':s.cue?'<p class="dq-cue">'+s.cue+'</p>':''}
  <details><summary>Sources${image?' and image credit':''}</summary>${s.detail?'<p>'+s.detail+'</p>':''}
  ${s.refs.map(key=>link(sources[key])).join('')}${image?link(image.slice(1)):''}</details>
  ${mode==='all'?button('show'+i,'Show this slide'):button('all','All speaker notes')}</article>`;
 }
 function scene(s) {
  let choice='';
  if (s.design==='vote') {
   choice=`<div class="dq-votes">
    <button type="button" data-dq="A" aria-pressed="${vote==='A'}"><b>A</b><span><strong>Follow the old trail</strong><small>Take the established wagon route north through Fort Hall.</small></span></button>
    <button type="button" data-dq="B" aria-pressed="${vote==='B'}"><b>B</b><span><strong>Take the cutoff</strong><small>Go south of Great Salt Lake. Hastings says it could save 300 to 400 miles.</small></span></button></div>`;
  } else if (s.design.includes('sand') && vote) {
   choice=`<div class="dq-choice">The room chose ${vote==='A'?'the old trail.':'the cutoff, too.'}</div>`;
  }
  const title=s.design==='cover'?'<span>The Donner</span> Party':s.title;
  return `<section class="dq-view ${s.design}" aria-live="polite" aria-atomic="true">
  <div class="dq-text"><div class="dq-label">${s.when}</div><h1 class="dq-title">${title}</h1><div class="dq-body">${s.body}</div>${choice}</div>
  ${s.art?`<figure><img src="${images[s.art]}" alt="${art[s.art][0]}">${s.caption?'<figcaption>'+s.caption+'</figcaption>':''}</figure>`:''}
  </section>`;
 }
 function paint() {
  const s=story[current], inStory=mode==='story';
  if(passive){
   dialog.innerHTML=`<header class="dq-bar dq-head"><b>The Chase</b><span>${current+1} / ${story.length}</span></header>
   ${scene(s)}<footer class="dq-bar dq-foot"><div class="dq-num"><i><u style="width:${100*(current+1)/story.length}%"></u></i></div></footer>`;
   dialog.querySelectorAll?.('.dq-votes button').forEach(b=>b.disabled=true);
   return;
  }
  const status=onSlide?document.getElementById('dq-live')?.textContent:'';
  const label=current===last?'The Chase':s.design==='vote'?'Reveal route':current===last-1?'Reveal':'Next';
  dialog.innerHTML=`<header class="dq-bar dq-head"><div><b>${inStory?'The Chase / Side quest':'Speaker notes'}</b>${onSlide?'<small id="dq-live" role="status"></small>':''}</div>
   ${button('exit','The Chase '+icon('x'),'','Return to The Chase (Esc)')}</header>
   ${inStory?scene(s):'<section class="dq-script">'+(mode==='all'?story.map(notes).join(''):notes(s,current))+'</section>'}
   <footer class="dq-bar dq-foot">
   ${button('notes',icon('notes')+(inStory?'Notes':'Slides'),'','Toggle notes on this screen (N)')}
   <div class="dq-num"><i><u style="width:${100*(current+1)/story.length}%"></u></i>${mode==='all'?'':(current+1)+' / '+story.length}</div>
   ${document.fullscreenEnabled?button('full',icon('full'),'dq-smallhide','Toggle fullscreen (F)'):''}
   ${current>0&&mode!=='all'?button('prev','Back'):''}
   ${mode==='all'?button('notes','Return','dq-step'):button('next',label,'dq-step')}</footer>`;
  if(status&&document.getElementById('dq-live'))document.getElementById('dq-live').textContent=status;
  const stage=dialog.querySelector('section');
  stage.tabIndex=-1;stage.style.outline='none';stage.focus({preventScroll:true});
  if(mode==='all'&&current>0) stage.scrollTop=stage.querySelectorAll('article')[current].offsetTop-stage.querySelector('article').offsetTop;
  // A presenter can read notes privately as the room follows the current slide.
  if(onSlide && (current!==shown || vote!==picked)){
   shown=current; picked=vote;
   onSlide(current,vote||null);
  }
 }
 function dispatch(a) {
  if(a==='exit')return dialog.close();
  if(a==='full'){
   const call=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
   call?.catch(()=>{});return;
  }
  if(a==='notes')mode=mode==='story'?'notes':'story';
  else if(a==='all')mode='all';
  else if(a.startsWith('show')){current=Number(a.slice(4));mode=scripted?'notes':'story'}
  else if(a==='next'||a==='prev'||a==='A'||a==='B'){
   if(mode==='all')return;
   if((a==='A'||a==='B')&&story[current].design==='vote')vote=a;
   if(a==='prev')current=Math.max(0,current-1);
   else if(current===last)return dialog.close();
   else current++;
  }else return;
  paint();
 }
 if(passive){
  dialog.track=frame=>{
   if(current===frame.slide&&vote===(frame.route||''))return;
   current=frame.slide;vote=frame.route||'';paint();
  };
  dialog.addEventListener('cancel',e=>e.preventDefault());
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  document.body.append(dialog);dialog.showModal();paint();
  return dialog;
 }
 dialog.addEventListener('click',e=>{
  const b=e.target.closest('[data-dq]');
  if(b){e.stopPropagation();dispatch(b.dataset.dq)}
 });
 dialog.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||e.repeat)return;
  const k=e.key.toLowerCase();
  if(k===' '&&e.target.closest('button,summary,a'))return;
  if(mode==='all'&&[' ','arrowleft','arrowright','pageup','pagedown'].includes(k))return;
  const a=({arrowright:'next',pagedown:'next',' ':'next',arrowleft:'prev',pageup:'prev',n:'notes',f:'full',escape:mode==='story'?'exit':'notes'})[k]
    || (mode==='story'&&story[current].design==='vote'&&['a','b'].includes(k)?k.toUpperCase():null);
  if(a){e.stopPropagation();e.preventDefault();dispatch(a)}
 });
 dialog.addEventListener('close',()=>{dialog.remove();onExit()},{once:true});
 document.body.append(dialog);
 dialog.showModal();
 paint();
}
