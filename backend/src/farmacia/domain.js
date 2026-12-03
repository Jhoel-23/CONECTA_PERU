export const fail=(status,message)=>Object.assign(new Error(message),{status});
export const transiciones={pendiente:['confirmado','cancelado'],confirmado:['preparando','cancelado'],preparando:['despachado','cancelado'],despachado:['entregado'],entregado:[],cancelado:[]};
export function itemsValidos(items){if(!Array.isArray(items)||!items.length||items.length>50)throw fail(400,'Carrito inválido.');const m=new Map();for(const i of items){if(!Number.isSafeInteger(i?.id)||i.id<1||!Number.isSafeInteger(i.cantidad)||i.cantidad<1||i.cantidad>99)throw fail(400,'Cantidad inválida.');m.set(i.id,(m.get(i.id)||0)+i.cantidad);if(m.get(i.id)>99)throw fail(400,'Máximo 99 por producto.');}return [...m].sort((a,b)=>a[0]-b[0]);}
export function centavos(n){return Math.round(Number(n)*100);}
export function texto(v,max=200){if(typeof v!=='string'||!v.trim()||v.trim().length>max)throw fail(400,'Revisa los campos obligatorios.');return v.trim();}
