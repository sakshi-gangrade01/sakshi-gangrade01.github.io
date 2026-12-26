import {useState,useRef,useEffect} from 'react';
import {Camera,Trash2,Check,UserRound} from 'lucide-react';

export type Profile={name:string;photo:string|null};
export type ProfileApi={load:(id:string)=>Promise<Profile|null>;save:(id:string,profile:Profile)=>Promise<Profile>};

export function Avatar({name,photo,size=''}:{name:string;photo?:string|null;size?:string}){
 const initials=Array.from(name.trim().split(/\s+/).slice(0,2),word=>Array.from(word)[0]||'').join('').toUpperCase();
 return <span className={'avatar '+size}>{photo?<img src={photo} alt="" referrerPolicy="no-referrer"/>:initials||<UserRound size={20}/>}</span>
}

// Re-encode locally to a small JPEG, removing source metadata and limiting database use.
export async function compressPhoto(file:File):Promise<string>{
 if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Choose a JPG, PNG or WebP photo.');
 if(file.size>10*1024*1024)throw Error('Choose a photo smaller than 10 MB.');
 const url=URL.createObjectURL(file);
 try{
  const image=new Image();
  await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(Error('This photo could not be opened. Try another image.'));image.src=url});
  if(!image.naturalWidth||!image.naturalHeight)throw Error('This photo could not be opened.');
  const canvas=document.createElement('canvas');const ctx=canvas.getContext('2d');
  if(!ctx)throw Error('Photo processing is unavailable in this browser.');
  const crop=Math.min(image.naturalWidth,image.naturalHeight);
  for(const size of [192,160,128]){
   canvas.width=canvas.height=size;ctx.fillStyle='#fffaf2';ctx.fillRect(0,0,size,size);
   ctx.drawImage(image,(image.naturalWidth-crop)/2,(image.naturalHeight-crop)/2,crop,crop,0,0,size,size);
   for(const q of [.84,.7,.55,.4]){const encoded=canvas.toDataURL('image/jpeg',q);if(encoded.startsWith('data:image/jpeg;base64,')&&encoded.length<=49152)return encoded}
  }
  throw Error('This photo is too detailed. Try a different image.');
 }finally{URL.revokeObjectURL(url)}
}

export default function ProfileEditor({profile,email,onSave,onSignOut}:{profile:Profile;email:string;onSave:(profile:Profile)=>Promise<void>;onSignOut:()=>Promise<void>}){
 const [name,setName]=useState(profile.name),[photo,setPhoto]=useState(profile.photo),[busy,setBusy]=useState(false),[reading,setReading]=useState(false),[error,setError]=useState(''),[saved,setSaved]=useState(false);
 const picker=useRef<HTMLInputElement>(null);const alive=useRef(true);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[]);
 const trimmed=name.trim();
 const valid=Array.from(trimmed).length>=1&&Array.from(trimmed).length<=60&&!/[\u0000-\u001f\u007f]/.test(trimmed);
 const changed=trimmed!==profile.name||photo!==profile.photo;
 async function choose(file:File){setReading(true);setError('');setSaved(false);try{const data=await compressPhoto(file);if(alive.current)setPhoto(data)}catch(e){if(alive.current)setError(e instanceof Error?e.message:'Could not open photo.')}finally{if(alive.current)setReading(false)}}
 async function save(e:React.FormEvent){e.preventDefault();if(!valid||busy||reading||!changed)return;setBusy(true);setError('');setSaved(false);try{await onSave({name:trimmed,photo});if(alive.current){setName(trimmed);setSaved(true)}}catch(e){if(alive.current)setError(e instanceof Error?e.message:'Could not save your profile. Please retry.')}finally{if(alive.current)setBusy(false)}}
 return <div className="profile-editor">
  <form onSubmit={save}>
   <div className="profile-photo-row"><Avatar name={trimmed} photo={photo} size="profile-avatar"/><div className="photo-controls"><button type="button" className="outline-button" disabled={busy||reading} onClick={()=>picker.current?.click()}><Camera size={18}/>{reading?'Preparing photo…':photo?'Change photo':'Add photo'}</button>{photo&&<button className="plain-button remove-photo" type="button" disabled={busy||reading} onClick={()=>{setPhoto(null);setSaved(false);setError('')}}><Trash2 size={15}/> Remove</button>}<small>JPG, PNG or WebP · max 10 MB</small></div><input ref={picker} className="photo-input" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose profile photo" onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void choose(file)}}/></div>
   <label htmlFor="profile-name">Your name / username</label><input id="profile-name" autoComplete="name" placeholder="Enter your name" maxLength={60} value={name} onChange={e=>{setName(e.target.value);setSaved(false);setError('')}} required disabled={busy}/>
   <p className="field-hint">This name appears in your dashboard greeting.</p>
   <label htmlFor="profile-email">Email address</label><input id="profile-email" type="email" value={email} readOnly className="readonly-input"/><p className="field-hint">Your email is used for secure sign-in.</p>
   {error&&<p className="profile-error" role="alert">{error}</p>}
   {saved&&<p className="profile-success" role="status"><Check size={17}/> Profile saved successfully.</p>}
   <button type="submit" className="primary-button block" disabled={busy||reading||!valid||!changed}>{busy?'Saving…':'Save profile'}</button>
  </form>
  <div className="profile-footer"><span>Your profile and jaap are private.</span><button type="button" className="plain-button" disabled={busy||reading} onClick={()=>void onSignOut()}>Sign out</button></div>
 </div>
}
