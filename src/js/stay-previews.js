/* Controls used only on the local accommodation design studies. */
(function(){
 'use strict';
 if(window.self!==window.top)document.documentElement.classList.add('study-embedded');
 const tabs=document.querySelector('[data-stay-tabs]');
 if(tabs){
  const buttons=Array.from(tabs.querySelectorAll('[data-study-tab]'));
  const panels=Array.from(tabs.querySelectorAll('[data-study-panel]'));
  tabs.querySelector('nav').setAttribute('role','tablist');
  function choose(name,focus=false){
   buttons.forEach(button=>{
    const active=button.dataset.studyTab===name;
    button.setAttribute('role','tab');
    button.setAttribute('aria-controls','study-panel-'+button.dataset.studyTab);
    button.setAttribute('aria-selected',String(active));
    button.tabIndex=active?0:-1;
    if(active&&focus)button.focus();
   });
   panels.forEach(panel=>{panel.setAttribute('role','tabpanel');panel.tabIndex=0;panel.hidden=panel.dataset.studyPanel!==name;});
  }
  buttons.forEach((button,index)=>{
   button.addEventListener('click',()=>choose(button.dataset.studyTab));
   button.addEventListener('keydown',event=>{
    const next=event.key==='ArrowRight'?(index+1)%buttons.length:event.key==='ArrowLeft'?(index+buttons.length-1)%buttons.length:event.key==='Home'?0:event.key==='End'?buttons.length-1:null;
    if(next!==null){event.preventDefault();choose(buttons[next].dataset.studyTab,true);}
   });
  });
  document.querySelectorAll('[data-study-show-photos]').forEach(link=>link.addEventListener('click',()=>choose('photos')));
  choose('overview');
 }
 const board=document.querySelector('[data-preview-board]');
 if(!board)return;
 let device='desktop',position='middle';
 const frames=Array.from(board.querySelectorAll('iframe'));
 function resize(){
  frames.forEach(frame=>{
   const width=device==='mobile'?390:1200;
   const scale=frame.parentElement.clientWidth/width;
   frame.style.width=width+'px';
   frame.style.height=740/scale+'px';
   frame.style.transform=`scale(${scale})`;
  });
 }
 function positionFrame(frame){
  if(!frame.contentDocument?.getElementById('stay-details'))return;
  frame.contentDocument.documentElement.classList.toggle('study-middle-only',position==='middle');
  frame.contentWindow.scrollTo({top:0,behavior:'instant'});
 }
 board.querySelectorAll('[data-preview-device]').forEach(button=>button.addEventListener('click',()=>{
  device=button.dataset.previewDevice;board.dataset.device=device;
  board.querySelectorAll('[data-preview-device]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  resize();frames.forEach(positionFrame);
 }));
 board.querySelectorAll('[data-preview-position]').forEach(button=>button.addEventListener('click',()=>{
  position=button.dataset.previewPosition;
  board.querySelectorAll('[data-preview-position]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  frames.forEach(positionFrame);
 }));
 frames.forEach(frame=>{
  frame.addEventListener('load',()=>{resize();positionFrame(frame);});
  if(frame.contentDocument?.readyState==='complete')positionFrame(frame);
 });
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe(board.querySelector('.study-board-columns'));
 else window.addEventListener('resize',resize);
 resize();
})();
