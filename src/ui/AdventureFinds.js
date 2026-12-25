// This is a read-only view of the authoritative, persistent quest ledgers.
// Quest items are not town stock and cannot be sold/duplicated as equipment.
import {CITY_RELICS,relicStatus} from '../world/CityRelics.js';
import {caveProgress} from '../world/CaveCombat.js';
import {aerialSurveyProgress,AERIAL_SURVEY_ITEM} from '../world/AerialSurvey.js';

export function adventureFinds(wallet){
 const items=[];
 for(const r of CITY_RELICS)if(relicStatus(wallet,r.id)==='carried')items.push({id:r.id,name:r.item,detail:'Leve ao arquivo da Rosa dos Ventos',kind:'relic'});
 for(const r of caveProgress(wallet))if(r.recovered)items.push({id:'cave-'+r.id,name:r.relic,detail:'Recuperado em '+r.name,kind:'relic'});
 if(aerialSurveyProgress(wallet,null).completed)items.push({id:'aerial-chart',name:AERIAL_SURVEY_ITEM,detail:'Cartografia aérea registrada',kind:'chart'});
 return items;
}
