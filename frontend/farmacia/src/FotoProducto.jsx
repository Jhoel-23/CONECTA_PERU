import React,{useState,useEffect} from 'react';
import fotos from './fotos-catalogo.json';
export function FotoProducto({imagen, nombre='', hero=false}) {
 const foto=fotos[imagen];
 const normal=imagen?.startsWith('/productos/')?'/farmacia'+imagen:imagen;
 const fuentes=foto?['/farmacia/fotos/'+foto.archivo,...(foto.url?[foto.url]:[])]:normal&&!/\.svg(?:$|\?)/i.test(normal)?[normal]:[];
 const [intento,setIntento]=useState(0);
 useEffect(()=>setIntento(0),[imagen]);
 const src=fuentes[intento];
 if(!src)return <div className="foto-no-disponible" role="img" aria-label={'Fotografía no disponible: '+nombre}>Fotografía no disponible</div>;
 return <img key={src} src={src} alt={nombre||foto?.nombre||'Fotografía referencial'} title={foto?'Fotografía referencial: '+foto.nombre:nombre} loading={hero?'eager':'lazy'} decoding="async" referrerPolicy="no-referrer" onError={()=>setIntento(i=>i+1)}/>;
}
