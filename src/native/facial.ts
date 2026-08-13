import {NativeModules} from 'react-native';import type {Employee} from '../types';
export type FaceResult={status:'matched'|'unknown'|'no_face'|'multiple_faces'|'small_face'|'wrong_pose';employee_id?:string;similarity?:number;model_name?:string;model_version?:string;pose?:string};
const NativeFacial=NativeModules.FacialRecognition as {analyze:(path:string,employeesJson:string,expectedPose?:string)=>Promise<FaceResult>};
export const analyzeFace=(path:string,employees:Employee[],expectedPose='')=>NativeFacial.analyze(path,JSON.stringify(employees),expectedPose);
