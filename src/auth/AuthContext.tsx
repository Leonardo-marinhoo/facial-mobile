import React,{createContext,useContext,useEffect,useState} from 'react';
import * as Keychain from 'react-native-keychain';
import DeviceInfo from 'react-native-device-info';
import {api} from '../api/client';
import {getInstallationId} from '../device/installationId';
import type {AuthUser,Device} from '../types';

type AuthState={ready:boolean; user:AuthUser|null; device:Device|null; login:(email:string,password:string)=>Promise<void>; refresh:()=>Promise<void>; logout:(hasPending:boolean)=>Promise<void>};
const Context=createContext<AuthState>(null as never);
export function AuthProvider({children}:{children:React.ReactNode}){const [ready,setReady]=useState(false);const [user,setUser]=useState<AuthUser|null>(null);const [device,setDevice]=useState<Device|null>(null);
 const refresh=async()=>{try{const result=await api<{user:AuthUser;device:Device}>('/mobile/me');setUser(result.user);setDevice(result.device);}catch{setUser(null);setDevice(null);}finally{setReady(true);}};
 useEffect(()=>{refresh();},[]);
 const login=async(email:string,password:string)=>{const result=await api<{token:string;user:AuthUser;device:Device}>('/mobile/auth/login',{method:'POST',body:JSON.stringify({email,password,installation_id:await getInstallationId(),manufacturer:DeviceInfo.getManufacturerSync(),model:DeviceInfo.getModel(),android_version:DeviceInfo.getSystemVersion(),app_version:DeviceInfo.getVersion()})});await Keychain.setGenericPassword('token',result.token,{service:'facial-point-token'});setUser(result.user);setDevice(result.device);};
 const logout=async(hasPending:boolean)=>{await api('/mobile/logout',{method:'POST',body:JSON.stringify({has_pending_events:hasPending})});await Keychain.resetGenericPassword({service:'facial-point-token'});setUser(null);setDevice(null);};
 return <Context.Provider value={{ready,user,device,login,refresh,logout}}>{children}</Context.Provider>}
export const useAuth=()=>useContext(Context);
