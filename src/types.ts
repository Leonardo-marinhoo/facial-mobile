export type Worksite = {id:string; name:string; code?:string; address?:string; notes?:string; is_active:boolean};
export type Device = {id:string; name:string; notes?:string; model?:string; manufacturer?:string; is_active:boolean; needs_setup:boolean; worksite?:Worksite; last_synced_at?:string};
export type Position = {id:number; name:string};
export type Embedding = {id?:string; slot:number; model?:string; model_name:string; model_version:string; vector_base64?:string; dimensions?:number; is_active?:boolean; created_at?:string};
export type Employee = {id:string; name:string; position?:Position; current_worksite?:Worksite; embeddings?:Embedding[]; last_punch?:{type:'entry'|'exit'; occurred_at:string}; facial_status?:string};
export type AuthUser = {id:number; name:string; email:string; tenant_id:number; tenant:{id:number;name:string}};
export type PendingEvent = {client_event_id:string; employee_id:string; type:'entry'|'exit'; occurred_at:string; local_day?:string; timezone:string; similarity:number; model_name:string; model_version:string; was_offline:boolean};
export type RootStackParamList = {Login:undefined; Setup:undefined; Home:undefined; Clock:undefined; Employees:undefined; EmployeeCreate:undefined; EmployeeDetail:{employeeId:string}; FaceEnroll:{employeeId:string; employeeName:string; slot?:number}; Reports:undefined; Settings:undefined};
