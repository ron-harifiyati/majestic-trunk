const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('src/js/stay-gallery.js','utf8');
function element(extra={}){
 return Object.assign({listeners:{},textContent:'',classList:{add(){}},addEventListener(type,handler){this.listeners[type]=handler;},focus(){this.focused=true;},fire(type,event={}){let prevented=false;this.listeners[type]?.({...event,preventDefault(){prevented=true;}});return prevented;}},extra);
}
function fixture(){
 const photos=Array.from({length:6},(_,i)=>element({href:`https://example.test/majestic-trunk/assets/img/stays/property/${i}.webp`,dataset:{photoAlt:`Photo ${i}`,photoCaption:`Room ${i}`,photoWidth:'1400',photoHeight:'933'}}));
 const image=element(),caption=element(),count=element(),status=element(),stage=element(),close=element(),prev=element(),next=element(),first=photos[0];
 const selectors={'[data-photo-image]':image,'[data-photo-caption]':caption,'[data-photo-count]':count,'[data-photo-status]':status,'[data-photo-stage]':stage,'[data-photo-close]':close,'[data-photo-prev]':prev,'[data-photo-next]':next};
 const dialog=element({open:false,querySelector(s){return selectors[s];},showModal(){this.open=true;},close(){this.open=false;this.fire('close');}});
 const gallery=element({querySelectorAll(){return photos;}});
 const body={style:{overflow:'auto'}};
 vm.runInNewContext(source,{document:{body,querySelector(s){return s==='[data-stay-gallery]'?gallery:s==='[data-photo-dialog]'?dialog:null;},querySelectorAll(){return [first];}}});
 return {photos,image,caption,count,status,stage,close,prev,next,first,dialog,body};
}
test('opening a property photo loads its full local image and closing restores scroll and focus',()=>{
 const f=fixture();assert.equal(f.image.src,undefined);
 assert.equal(f.photos[2].fire('click'),true);assert.equal(f.dialog.open,true);
 assert.equal(f.image.src,f.photos[2].href);assert.equal(f.image.alt,'Photo 2');assert.equal(f.image.width,1400);
 assert.equal(f.caption.textContent,'Room 2');assert.equal(f.count.textContent,'3 / 6');assert.equal(f.body.style.overflow,'hidden');assert.equal(f.close.focused,true);
 f.close.fire('click');assert.equal(f.dialog.open,false);assert.equal(f.body.style.overflow,'auto');assert.equal(f.photos[2].focused,true);
});
test('first photo opens the viewer, controls wrap and keyboard navigation stays inside the viewer',()=>{
 const f=fixture();f.first.fire('click');f.prev.fire('click');assert.equal(f.count.textContent,'6 / 6');
 assert.equal(f.dialog.fire('keydown',{key:'ArrowRight'}),true);assert.equal(f.image.src,f.photos[0].href);
 f.next.fire('click');assert.equal(f.count.textContent,'2 / 6');
 f.dialog.fire('close');assert.equal(f.first.focused,true);
});
test('horizontal swipes change photographs while vertical gestures and pinch gestures do not',()=>{
 const f=fixture();f.first.fire('click');
 const start=(x,y)=>f.stage.fire('touchstart',{touches:[{clientX:x,clientY:y}]});
 const end=(x,y)=>f.stage.fire('touchend',{touches:[],changedTouches:[{clientX:x,clientY:y}]});
 start(250,100);end(90,110);assert.equal(f.count.textContent,'2 / 6');
 start(250,100);end(240,250);assert.equal(f.count.textContent,'2 / 6');
 start(90,100);end(250,110);assert.equal(f.count.textContent,'1 / 6');
 f.stage.fire('touchstart',{touches:[{clientX:0,clientY:0},{clientX:100,clientY:0}]});end(250,110);assert.equal(f.count.textContent,'1 / 6');
});
test('modified links keep normal browser behaviour and a failed image can be skipped',()=>{
 const f=fixture();assert.equal(f.photos[0].fire('click',{metaKey:true}),false);assert.equal(f.dialog.open,false);
 f.first.fire('click');f.image.fire('error');assert.match(f.status.textContent,/could not load/);
 f.next.fire('click');assert.equal(f.status.textContent,'');assert.equal(f.count.textContent,'2 / 6');
 f.dialog.fire('click',{target:f.stage});assert.equal(f.dialog.open,true);
 f.dialog.fire('click',{target:f.dialog});assert.equal(f.dialog.open,false);
});
