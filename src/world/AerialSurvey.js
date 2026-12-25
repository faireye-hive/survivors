// The cartographer's three real ground landmarks, measured from the local surface
// in metres. Surveying is a hover, not a second race through the wind seals.
export const AERIAL_SURVEY_SITES=Object.freeze([
  {id:'enseada',name:'Enseada do Rio',hint:'Pairando sobre a curva larga do rio, ao norte, localize a margem para o mapa.',x:33,z:8.8,height:12.5,color:0x72e6dd},
  {id:'barranco',name:'Entrada do Barranco',hint:'Na margem oriental, localize do alto a saída da passagem subterrânea.',x:46.2,z:23.9,height:16.5,color:0x97caff},
  {id:'fendas',name:'Trilha das Fendas',hint:'No sudeste, marque a grande fenda para avisar viajantes do perigo.',x:37.7,z:40.2,height:20.5,color:0xdeb9ff}
].map(Object.freeze));
export const AERIAL_SURVEY_REWARD=16;
export const AERIAL_SURVEY_ITEM='Carta Celeste do Poente';
export const SURVEY_RADIUS=2.8, SURVEY_HEIGHT_TOLERANCE=2.1, SURVEY_HOLD=1.1;
const FULL=(1<<AERIAL_SURVEY_SITES.length)-1;
const countBits=mask=>AERIAL_SURVEY_SITES.filter((_,i)=>mask&(1<<i)).length;
export function normalizeAerialSurvey(raw){
  if(raw?.version!==1||!Number.isInteger(raw.mask)||raw.mask<0||raw.mask>FULL)return null;
  return {version:1,mask:raw.mask,completed:raw.mask===FULL&&raw.completed===true};
}
export function aerialSurveyProgress(wallet,flight){
  const saved=normalizeAerialSurvey(wallet?.aerialSurvey);
  const mask=(saved?.mask??0)|(flight?.surveyEnabled?flight.surveyMask&FULL:0);
  return {mask,count:countBits(mask),completed:!!saved?.completed,pending:mask===FULL&&!saved?.completed,
    reward:AERIAL_SURVEY_REWARD,item:AERIAL_SURVEY_ITEM,enabled:!!wallet&&!(wallet.aerialSurvey?.version>1)};
}
export function beginAerialSurvey(wallet){
  const p=aerialSurveyProgress(wallet);
  return {surveyEnabled:p.enabled&&!p.completed,surveyMask:p.mask,surveySite:-1,surveyHold:0};
}
export function nearestSurveySite(f){
  if(!f.surveyEnabled)return null;
  let result=null;
  AERIAL_SURVEY_SITES.forEach((site,i)=>{
    if(f.surveyMask&(1<<i))return;
    const distance=Math.hypot(site.x-f.x,site.z-f.z);
    if(!result||distance<result.distance)result={site,index:i,distance};
  });
  return result;
}
export function advanceAerialSurvey(f,dt){
  const n=nearestSurveySite(f);
  if(f.phase!=='cruise'||!n||n.distance>SURVEY_RADIUS||Math.abs(f.height-n.site.height)>SURVEY_HEIGHT_TOLERANCE||Math.abs(f.speed)>2.8){
    f.surveySite=-1;f.surveyHold=0;return null;
  }
  if(f.surveySite!==n.index){f.surveySite=n.index;f.surveyHold=0;}
  f.surveyHold+=Math.min(.1,Math.max(0,Number.isFinite(dt)?dt:0));
  if(f.surveyHold<SURVEY_HOLD)return null;
  f.surveyMask|=1<<n.index;f.surveySite=-1;f.surveyHold=0;
  return n.site;
}
// The chart is earned only on safe return. The transaction covers progress,
// payment and collectible together; a failed disk write cannot mint coins.
export function finishAerialSurvey(wallet,flight,write){
  const progress=aerialSurveyProgress(wallet);
  if(!progress.enabled||progress.completed||!flight?.surveyEnabled)return null;
  const mask=progress.mask|(flight.surveyMask&FULL);
  if(mask===progress.mask&&mask!==FULL)return null;
  const completed=mask===FULL;
  const candidate={...wallet,aerialSurvey:{version:1,mask,completed},coins:wallet.coins+(completed?AERIAL_SURVEY_REWARD:0)};
  if(!Number.isSafeInteger(candidate.coins)||!write(candidate))return {saved:false,completed:false,count:progress.count};
  return {saved:true,completed,count:countBits(mask),wallet:candidate};
}
