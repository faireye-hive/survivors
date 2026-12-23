// Each stop maps to an existing walkable porch, surveyed in metres (z positive south).
export const STOPS=Object.freeze({
 well:{x:-1.98,z:1.49,name:'poço da praça central',hint:'ao sudoeste do poço, no passeio'},
 kitchen:{x:-3.9,z:-9.42,name:'cozinha do João',hint:'na rua diante da porta, ao norte da praça central'},
 loom:{x:-16.06,z:-16.65,name:'tear da Gia',hint:'no passeio ao sul do tear, no Bairro Norte'},
 school:{x:3.4,z:-18.25,name:'escola da Mara',hint:'na entrada da escola, no nordeste do Bairro Norte'},
 forge:{x:7.25,z:-14.83,name:'forja do Hugo',hint:'na calçada em frente à forja, no Bairro Norte'},
 workshop:{x:2.15,z:-11.61,name:'carpintaria',hint:'na calçada em frente à carpintaria'},
 clinic:{x:-3.15,z:-17.10,name:'botica da Nara',hint:'ao sul da fachada da botica, no Bairro Norte'},
 market:{x:3.17,z:-.45,name:'banca da feira central',hint:'do lado sul da primeira banca na praça central'}
});
const S=(key,verb)=>({event:'stop:'+key,text:verb+' no local: '+STOPS[key].name+' ('+STOPS[key].hint+').'});
const L=(key,place,where)=>({event:'site:'+key,text:'Examine '+place+' usando a interação no terreno. '+where});
const F=(key,name,where)=>({event:'fauna:'+key,text:'Observe '+name+' de perto com E ou o botão de interação, sem atacar. '+where});
const spec=(id,kind,author,title,letter,ending,good,reward,steps)=>({id,kind,author,title,letter,ending,good,reward,steps});
export const CONTRACTS=Object.freeze([
 spec('agua','Malote','Bento e João','A sopa não pode esperar','A água do primeiro balde saiu turva. Bento amarrou um pano azul no jarro que já decantou. João precisa dele antes de acender a panela.','João devolveu o pano. Agora é a tampa da panela que assobia, não a fila lá fora.','water',7,[S('well','Retire o jarro lacrado'),S('kitchen','Entregue o jarro')]),
 spec('pavio','Malote','Gia e Nara','A luz da botica','A lamparina da botica fumega. Gia trançou um pavio novo, mas não quer deixar o tear enquanto houver sol.','Nara aparou o pavio. A chama parou de sujar o vidro e já dá para ler os rótulos.','medicine',8,[S('loom','Pegue o pavio de algodão'),S('clinic','Leve o pavio')]),
 spec('puncoes','Malote','Hugo e Mara','Letras de ferro','As crianças tentaram copiar uma inscrição na argila. Hugo fez punções largos o bastante para mãos pequenas.','Antes de você sair, a primeira letra já estava secando no parapeito.','ore',8,[S('forge','Recolha o estojo de punções'),S('school','Deixe o estojo')]),
 spec('cabo','Malote','Lia e Elsa','Uma balança honesta','O fiel da balança raspou na madeira e a feira quase virou discussão. Elsa mediu outro suporte; Lia guardou a primeira maçã para o teste.','Desta vez os pratos ficaram à mesma altura. Lia cortou a maçã ao meio.','wood',7,[S('workshop','Pegue o suporte aferido'),S('market','Instale o suporte')]),
 spec('toca-vigia','Cartografia','Mara · Cartógrafos','Marcas de quem voltou','A cópia de um mapa infantil põe pegadas junto à torre. Mara desconfia que o copista juntou dois lugares na mesma dobra.','A dobra cortava a estrada, não a floresta. Mara traçou duas marcas distintas no mapa.','fibre',13,[L('toca','a Toca dos Musgos','Procure o ramal que desce para sudoeste na várzea.'),L('vigia','as Ruínas do Vigia','A torre caída fica além do bosque a oeste.')]),
 spec('eco-elfo','Cartografia','Gia · Cartógrafos','Dois sinais no mesmo fio','Um viajante bordou uma pedra azul e uma árvore acesa no avesso de sua capa. Gia quer confirmar a ordem do caminho.','Gia deixou os pontos à vista: o próximo viajante não precisará virar a capa do avesso.','clothes',14,[L('eco','a Gruta do Eco','Saia pelo norte e entre pela curva ocidental.'),L('elfos','a Clareira dos Elfos','Regresse à superfície; siga a trilha a nordeste do portão leste.')]),
 spec('duas-margens','Cartografia','Lia · Correio','Carta para a outra margem','O livro dos fretes cobra duas travessias de uma passagem só. Lia pediu que comparassem os sinais às duas entradas.','Lia riscou a segunda taxa no livro. A primeira carta do outro lado chegou sem sobretaxa.','grain',15,[L('atalho-oeste','a Entrada da Várzea','O ramal parte dos campos ao sul.'),L('atalho-leste','a Entrada do Barranco','Examine na superfície a saída junto à margem oriental.')]),
 spec('raposa','Naturalismo','Cira · Caderno de campo','A meia-luva no barro','Cira encontrou marcas escuras perto do lago. É o bicho que escureceu o barro ou o barro que pintou as patas? Observe; não traga uma pele.','Cira anotou: patas escuras mesmo sobre a pedra seca. O incidente foi arquivado sem uma armadilha.','hide',11,[F('fox','a raposa-de-luva','Vá à margem seca do Bosque do Lago, a oeste.'),S('school','Entregue o desenho das patas')]),
 spec('ibex','Naturalismo','Nara · Caderno de campo','O sal da montanha','Um pastor jurou ter visto cinzas se mexendo. Nara suspeita que a rocha guarda sal. Basta observar os cascos, sem espantar o rebanho.','A amostra pode esperar. Nara marcou a salina como lugar de beber dos animais, não como pedreira.','herbs',17,[F('ibex','o íbex-da-brasa','Procure os rastros na curva alta do flanco oeste do vulcão.'),S('clinic','Repasse as anotações')])
]);
export const BY_CONTRACT=new Map(CONTRACTS.map(s=>[s.id,s]));
export const FAMILIES=['Malote','Cartografia','Naturalismo'];

// Optional detours change what the player actually does, not just the letter text.
// The accepted cycle selects these; reopening the journal never rerolls a task.
const extras={
 Malote:[S('market','Peça o selo de pesagem da feira'),S('workshop','Confira a trava do malote'),S('school','Registre a remessa no livro de cópias'),S('forge','Confira o lacre de metal')],
 Cartografia:[L('toca','a Toca dos Musgos','Marque a trilha baixa no mapa de volta.'),L('vigia','as Ruínas do Vigia','Compare a linha do horizonte a oeste.'),L('elfos','a Clareira dos Elfos','Marque a árvore como baliza da próxima viagem.'),L('eco','a Gruta do Eco','Registre a entrada abrigada como alternativa para chuva.')]
};
const poses={
 fox:[['Farejando raízes','farejando as raízes'],['Escutando a lagoa','parada, escutando a lagoa'],['Voltando à toca','voltando à toca']],
 ibex:[['Lambendo o sal da rocha','lambendo a salina'],['Vigiando o vale','parado, vigiando o vale'],['Subindo a laje','subindo a laje']]
};
const detours=new Map(CONTRACTS.map(s=>{
 const species=s.kind==='Naturalismo'&&s.steps[0].event.slice(6);
 const options=species?poses[species].map(([job,label])=>({event:'pose:'+species+':'+job,text:'Sem atacar, observe de novo o animal '+label+'.'})):
   extras[s.kind].filter(e=>!s.steps.some(step=>step.event===e.event));
 return [s.id,options];
}));
export function optionalStamp(a){
 const s=BY_CONTRACT.get(a?.id);if(!s)return null;const options=detours.get(s.id);
 // Every authored letter eventually receives every eligible optional detour.
 const at=(Math.floor(a.cycle/(s.kind==='Malote'?4:s.kind==='Cartografia'?3:2))+s.title.length)%options.length;
 return options[at];
}
