// Original terrestrial dungeon of the Novo Santuário, independent of the
// celestial route to Âmbar. Cell layout is shared by movement and scenery.
export const AMBER_MINE_ID='mina-ambar',AMBER_MINE_NAME='Mina do Âmbar';
export const AMBER_MINE_CELL=2.65,AMBER_MINE_ENTRY=Object.freeze([6,14]);
export const AMBER_MINE_GRID=Object.freeze([
 '.............',
 '....#####....',
 '....#####....',
 '....#####....',
 '......#......',
 '......#......',
 '..#########..',
 '..##..#.l##..',
 '..##..#.l##..',
 '..###.b.###..',
 '...##.#.##...',
 '......#......',
 '.....###.....',
 '......#......',
 '......#......'
]);
const point=(col,row)=>Object.freeze({x:(col-6)*AMBER_MINE_CELL,z:(row-7)*AMBER_MINE_CELL});
export const AMBER_MINE_LORE_POINT=point(6,9);
export const AMBER_MINE_LORE='Um livro de turnos conserva a última anotação: "O veio abriu três olhos. Selamos a Lente da Aurora na câmara norte, mas os guardiões de pedra despertaram. Se ouvirmos os trilhos de novo, não será a equipe da madrugada."';
export const AMBER_MINE_CACHE=point(6,1);
export const AMBER_MINE_GUARDS=Object.freeze([
 Object.freeze({id:'sentry-west',name:'Sentinela da Extração',...point(3,8),hp:84,damage:9,windup:1.14,reach:60}),
 Object.freeze({id:'sentry-east',name:'Sentinela da Cisterna',...point(9,8),hp:84,damage:10,windup:1.18,reach:63}),
 Object.freeze({id:'vault-keeper',name:'Guardião da Aurora',...point(6,2),hp:140,damage:14,windup:1.35,reach:75,radius:26})
]);
export const AMBER_MINE_RELIC='Lente da Aurora',AMBER_MINE_REWARD=42;
