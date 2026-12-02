interface CUPageLife {
 signal: AbortSignal;
 cleanup(callback:()=>void):void;
}
interface Window {
 CUPage:{register(name:string,init:(life:CUPageLife)=>void):void};
}
