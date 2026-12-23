import {CLASSES} from '../data/classes.js';
export const HERO_CLASS_KEY='cronicas_eter_hero_class_v1';
export function savedHeroClass(storage){
 try{const id=(storage??globalThis.localStorage)?.getItem(HERO_CLASS_KEY);return Object.hasOwn(CLASSES,id)?id:null;}
 catch{return null;}
}
export function saveHeroClass(id,storage){
 if(!Object.hasOwn(CLASSES,id))return false;
 try{const s=storage??globalThis.localStorage;if(!s)return false;s.setItem(HERO_CLASS_KEY,id);return true;}catch{return false;}
}
