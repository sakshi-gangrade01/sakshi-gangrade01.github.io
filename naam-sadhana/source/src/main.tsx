import React, {useEffect,useState,useMemo} from 'react';
import {createRoot} from 'react-dom/client';
import {createClient, type Session} from '@supabase/supabase-js';
import Practice from './Practice';
import type {Profile,ProfileApi} from './Profile';
import './styles.css';
const config=(window as any).NAAM_SADHANA_CONFIG||{};
const supabase=config.supabaseUrl&&config.supabasePublishableKey?createClient(config.supabaseUrl,config.supabasePublishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}):null;
function App(){
 const [session,setSession]=useState<Session|null>(null); const [loaded,setLoaded]=useState(!supabase);
 useEffect(()=>{
  if(!supabase)return;
  const {data}=supabase.auth.onAuthStateChange((_event,session)=>{setSession(session);setLoaded(true)});
  supabase.auth.getSession().then(({data})=>{setSession(data.session);setLoaded(true)}).catch(()=>setLoaded(true));
  return ()=>data.subscription.unsubscribe()
 },[]);
 const externalAuth=useMemo(()=>({
  configured:!!supabase,
  async requestCode(email:string){if(!supabase)throw Error('Email authentication is not configured.');const {error}=await supabase.auth.signInWithOtp({email,options:{shouldCreateUser:true}});if(error)throw Error(error.message)},
  async verifyCode(email:string,code:string){if(!supabase)throw Error('Email authentication is not configured.');const {error}=await supabase.auth.verifyOtp({email,token:code,type:'email'});if(error)throw Error(error.message)},
  async signOut(){if(!supabase)return;const {error}=await supabase.auth.signOut();if(error)throw Error(error.message)}
 }),[]);
 const transport=useMemo(()=>async(events:any[],settings?:{naam:string;goal:number})=>{
  if(!supabase)throw Error('Cloud service unavailable');
  const {data,error}=await supabase.rpc('sync_naam_sadhana',{p_events:events,p_settings:settings||null});if(error)throw Error(error.message);return data;
 },[]);
 const profileApi=useMemo<ProfileApi>(()=>({
  async load(id){if(!supabase)throw Error('Cloud service unavailable.');const {data,error}=await supabase.from('jaap_profiles').select('display_name,avatar_data').eq('user_id',id).maybeSingle();if(error)throw Error(error.message);return data?{name:data.display_name,photo:data.avatar_data}:null},
  async save(id,profile:Profile){if(!supabase)throw Error('Cloud service unavailable.');const {data,error}=await supabase.from('jaap_profiles').upsert({user_id:id,display_name:profile.name,avatar_data:profile.photo},{onConflict:'user_id'}).select('display_name,avatar_data').single();if(error)throw Error('Could not save your profile. Check your connection and try again.');return {name:data.display_name,photo:data.avatar_data}}
 }),[]);
 const u=session?.user;
 const user=useMemo(()=>u?{id:u.id,name:u.user_metadata?.full_name||u.email?.split('@')[0]||'Devotee',email:u.email||''}:null,[u?.id,u?.email,u?.user_metadata?.full_name]);
 if(!loaded)return <div style={{padding:24,color:'#9d4d28'}}>Opening your sacred space…</div>;
 return <Practice key={user?.id||'guest'} user={user} signin="#" signout="#" transport={transport} externalAuth={externalAuth} profileApi={profileApi}/>;
}
createRoot(document.getElementById('root')!).render(<App/>);
