/* Property photographs: native links without JavaScript, a modal viewer with it. */
(function () {
 'use strict';
 const gallery=document.querySelector('[data-stay-gallery]');
 const dialog=document.querySelector('[data-photo-dialog]');
 if(!gallery||!dialog||typeof dialog.showModal!=='function')return;
 const photos=Array.from(gallery.querySelectorAll('[data-photo]'));
 if(!photos.length)return;
 const image=dialog.querySelector('[data-photo-image]');
 const caption=dialog.querySelector('[data-photo-caption]');
 const count=dialog.querySelector('[data-photo-count]');
 const status=dialog.querySelector('[data-photo-status]');
 const stage=dialog.querySelector('[data-photo-stage]');
 const close=dialog.querySelector('[data-photo-close]');
 let index=0,opener=null,overflow='',start=null;
 function show(next){
  index=(next+photos.length)%photos.length;
  const photo=photos[index];
  image.alt=photo.dataset.photoAlt;
  image.width=Number(photo.dataset.photoWidth);
  image.height=Number(photo.dataset.photoHeight);
  caption.textContent=photo.dataset.photoCaption;
  count.textContent=`${index+1} / ${photos.length}`;
  status.textContent='';
  image.src=photo.href;
 }
 function open(next,trigger){
  opener=trigger;
  overflow=document.body.style.overflow;
  show(next);
  dialog.showModal();
  document.body.style.overflow='hidden';
  close.focus();
 }
 photos.forEach((photo,i)=>photo.addEventListener('click',event=>{
  if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();open(i,photo);
 }));
 close.addEventListener('click',()=>dialog.close());
 dialog.querySelector('[data-photo-prev]').addEventListener('click',()=>show(index-1));
 dialog.querySelector('[data-photo-next]').addEventListener('click',()=>show(index+1));
 dialog.addEventListener('keydown',event=>{
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
   event.preventDefault();show(index+(event.key==='ArrowRight'?1:-1));
  }
 });
 dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
 dialog.addEventListener('close',()=>{
  document.body.style.overflow=overflow;
  start=null;
  if(opener)opener.focus({preventScroll:true});
 });
 image.addEventListener('error',()=>{status.textContent='This photo could not load. Please try another.';});
 stage.addEventListener('touchstart',event=>{
  start=event.touches.length===1?{x:event.touches[0].clientX,y:event.touches[0].clientY}:null;
 },{passive:true});
 stage.addEventListener('touchcancel',()=>{start=null;},{passive:true});
 stage.addEventListener('touchend',event=>{
  if(!start||event.touches.length||!event.changedTouches.length)return;
  const dx=event.changedTouches[0].clientX-start.x,dy=event.changedTouches[0].clientY-start.y;
  start=null;
  if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.3)show(index+(dx<0?1:-1));
 },{passive:true});
 gallery.classList.add('is-enhanced');
})();
