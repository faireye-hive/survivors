import { createOrchardLedger } from './OrchardLedger.js';
import { getFarm, farmAction } from '../storage/Farm.js';

const pt = new Intl.NumberFormat('pt-BR');
const number = n => pt.format(n || 0);
const price = n => number(n) + (n === 1 ? ' moeda' : ' moedas');
const duration = ms => Math.ceil(Math.max(0, ms) / 1000) + ' s';
const signs = { wheat: '❧', carrot: '◆' };
const icons = { irrigation: '≈', helper: '✣', tower: '♜' };

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function button(label, click, className = '') {
  const node = el('button', 'sz-button ' + className, label);
  node.type = 'button';
  node.addEventListener('click', event => {
    if (node.getAttribute('aria-disabled') === 'true') return;
    click(event);
  });
  return node;
}
const enabled = (node, value) => node.setAttribute('aria-disabled', String(!value));
function panel(eyebrow, title, className) {
  const section = el('section', 'sz-panel ' + (className || ''));
  section.append(el('p', 'sz-kicker', eyebrow), el('h2', null, title));
  return section;
}
function row(name, iconText, onClick, initial) {
  const root = el('li', 'sz-row');
  const icon = el('span', 'sz-medallion', iconText);
  icon.setAttribute('aria-hidden', 'true');
  const detail = el('div', 'sz-detail');
  const title = el('strong', null, name);
  const note = el('span', 'sz-note');
  const btn = button(initial, onClick, 'sz-button--row');
  detail.append(title, note);
  root.append(icon, detail, btn);
  return { root, title, note, btn };
}

export function createSafeZone({ onClose = () => {}, onExpedition, allowRemoteClearing = false } = {}) {
  let ui, timer, returnFocus, current, seed;
  const plots = new Map(), seeds = new Map(), market = new Map(), workshop = new Map(), orders = new Map();
  const lookup = id => current.crops.find(crop => crop.id === id);

  function announce(message = '', ok = true) {
    ui.feedback.dataset.kind = ok ? 'good' : 'error';
    ui.feedback.textContent = message;
  }
  function update(next) {
    current = next;
    const { crops, coins, inventory, defense, now } = next;
    ui.orchard.update(next);
    const saveNotice = next.saveFailed ? 'Não foi possível salvar a colheita automática. Seus cultivos continuam disponíveis.' : '';
    if (ui.saveNotice.textContent !== saveNotice) ui.saveNotice.textContent = saveNotice;
    ui.coins.textContent = number(coins);
    ui.basket.textContent = number(crops.reduce((sum, crop) => sum + (inventory[crop.id] || 0), 0)+Object.values(next.orchard.fruit).reduce((sum,n)=>sum+n,0));
    ui.fields.textContent = next.plots.filter(plot => !plot.locked).length + ' de ' + next.plots.length + ' áreas abertas';
    for (const crop of crops) {
      const chip = seeds.get(crop.id);
      chip.setAttribute('aria-pressed', String(crop.id === seed));
      chip.title = duration(crop.durationMs) + ' · rende ' + number(crop.yield) + ' por colheita';
      const item = market.get(crop.id), stock = inventory[crop.id] || 0;
      item.note.textContent = number(stock) + ' na cesta · ' + price(crop.price) + ' / un.';
      enabled(item.btn, stock > 0);
    }
    for (const plot of next.plots) {
      const item = plots.get(plot.id), crop = lookup(plot.cropId);
      const stage = plot.locked ? 'locked' : plot.ready ? 'ready' : crop ? 'growing' : 'empty';
      item.root.dataset.stage = stage;
      item.root.dataset.crop = crop?.id || '';
      item.title.textContent = plot.label;
      item.note.textContent = plot.blocked ? plot.obstacleLabel + ' · limpe antes de plantar' : plot.locked ? 'Terreno fechado · ' + price(plot.unlockCost)
        : crop ? crop.label + ' · ' + (plot.ready ? 'Pronto para colher' : duration(plot.readyAt - now) + ' restantes')
          : 'Livre para plantar';
      item.benefit.textContent = plot.description || '';
      item.btn.textContent = plot.blocked ? (allowRemoteClearing ? 'Limpar talhão' : 'Limpar no campo') : plot.locked ? 'Comprar terreno' : plot.ready ? 'Colher' : crop ? 'Crescendo' : 'Plantar';
      item.btn.setAttribute('aria-label', item.btn.textContent + ' · ' + plot.label);
      enabled(item.btn, plot.blocked ? allowRemoteClearing : plot.locked ? coins >= plot.unlockCost : !crop || plot.ready);
      item.progress.hidden = stage !== 'growing';
      if (stage === 'growing') item.progress.value = Math.max(0, Math.min(1, 1 - (plot.readyAt - now) / (plot.durationMs || crop.durationMs)));
    }
    for (const upgrade of next.upgrades) {
      const item = workshop.get(upgrade.id);
      item.note.textContent = upgrade.description;
      item.btn.textContent = upgrade.owned ? 'Ativo' : price(upgrade.cost);
      item.btn.setAttribute('aria-label', upgrade.owned ? upgrade.label + ' · Ativo' : 'Comprar ' + upgrade.label + ' · ' + price(upgrade.cost));
      enabled(item.btn, !upgrade.owned && coins >= upgrade.cost);
    }
    for (const order of next.contracts) {
      const item = orders.get(order.id);
      const required = order.quantity;
      const have = inventory[order.cropId] || 0;
      item.note.textContent = Math.min(required, have) + '/' + required + ' ' + (lookup(order.cropId)?.label.toLowerCase() || '') + ' · ' + price(order.reward);
      enabled(item.btn, order.available);
    }
    ui.defenseNote.textContent = defense.description;
    ui.defenseStats.textContent = 'Força da base ' + number(defense.power) + ' · Ameaça ' + number(defense.target) + ' · Prêmio ' + price(defense.reward);
    ui.defenseStats.hidden = !defense.target;
    enabled(ui.defend, defense.available);
  }
  function refresh() {
    if (!ui?.dialog.open || document.hidden) return;
    try { update(getFarm()); } catch { announce('Não foi possível ler o progresso salvo.', false); }
  }
  function act(action, id) {
    try {
      const result = farmAction(action, id);
      update(result.farm);
      announce(result.message, result.ok);
    } catch { announce('Não foi possível salvar. Verifique o armazenamento do navegador.', false); }
  }
  function plotClick(id) {
    const plot = current.plots.find(value => value.id === id);
    if (plot.blocked) { if (allowRemoteClearing) act('clear', id); }
    else if (plot.locked) act('unlock', id);
    else if (plot.ready) act('harvest', id);
    else if (!plot.cropId) act('plant', { plotId: id, cropId: seed });
  }
  function makeFarm(initial) {
    const dialog = el('dialog', 'sz-screen');
    dialog.id = 'safe-zone';
    dialog.setAttribute('aria-labelledby', 'sz-title');
    dialog.addEventListener('cancel', event => { event.preventDefault(); leave(onClose); });
    const frame = el('div', 'sz-frame');
    const top = el('header', 'sz-header');
    const identity = el('span', 'sz-brand', 'Crônicas do Éter');
    const actions = el('div', 'sz-actions');
    const back = button('Voltar', () => leave(onClose), 'sz-button--plain');
    const expedition = button('Voltar às expedições', () => leave(onExpedition), 'sz-button--outline');
    actions.append(back);
    if (typeof onExpedition === 'function') actions.append(expedition);
    top.append(identity, actions);
    const hero = el('section', 'sz-hero');
    const intro = el('div', 'sz-intro');
    const title = el('h1', null, 'Zona Segura');
    title.id = 'sz-title';
    title.tabIndex = -1;
    intro.append(el('p', 'sz-kicker', 'A fazenda da fronteira'), title,
      el('p', 'sz-intro-note', 'Plante, colha e invista na sua fortaleza. Aqui, o combate só começa se você quiser.'));
    const balance = el('div', 'sz-balance');
    const coins = el('strong', null), basket = el('strong', null);
    const balanceCell = (amount, label) => {
      const cell = el('div');
      cell.append(amount, el('span', null, label));
      return cell;
    };
    balance.append(balanceCell(coins, 'Moedas da vila'), balanceCell(basket, 'Unidades na cesta'));
    hero.append(intro, balance);
    const feedback = el('p', 'sz-feedback');
    feedback.setAttribute('role', 'status');
    feedback.setAttribute('aria-atomic', 'true');
    const saveNotice = el('p', 'sz-feedback sz-save-note');
    saveNotice.setAttribute('role', 'alert');
    const main = el('div', 'sz-main');
    const left = el('div', 'sz-stack'), right = el('div', 'sz-stack');
    const field = panel('01 · Cultivo', 'Canteiros', 'sz-field');
    const fields = el('p', 'sz-note');
    const seedbox = el('div', 'sz-seeds');
    const seedLabel = el('span', 'sz-note', 'Escolha o que plantar');
    seedbox.setAttribute('role', 'group');
    seedbox.setAttribute('aria-label', seedLabel.textContent);
    seedbox.append(seedLabel);
    for (const crop of initial.crops) {
      const chip = button((signs[crop.id] || '❋') + ' ' + crop.label, () => {
        seed = crop.id;
        update(current);
      }, 'sz-seed');
      seeds.set(crop.id, chip);
      seedbox.append(chip);
    }
    const grid = el('ul', 'sz-plots');
    for (const plot of initial.plots) {
      const root = el('li', 'sz-plot');
      const picture = el('div', 'sz-furrows');
      picture.setAttribute('aria-hidden', 'true');
      picture.append(el('span'), el('span'), el('span'));
      const label = el('h3', null, plot.label), note = el('p', 'sz-note'), benefit = el('p', 'sz-note sz-plot-benefit');
      const progress = el('progress', 'sz-progress');
      progress.max = 1;
      progress.setAttribute('aria-label', 'Crescimento · ' + plot.label);
      const btn = button('Plantar', () => plotClick(plot.id), 'sz-button--plot');
      root.append(picture, label, note, benefit, progress, btn);
      plots.set(plot.id, { root, title: label, note, benefit, progress, btn });
      grid.append(root);
    }
    field.append(fields, seedbox, grid);
    const economy = panel('02 · Comércio', 'Mercado');
    economy.append(el('p', 'sz-note', 'Venda da cesta por unidade, ou guarde para uma encomenda.'));
    const marketList = el('ul', 'sz-list');
    for (const crop of initial.crops) {
      const item = row(crop.label, signs[crop.id] || '❋', () => act('sell', crop.id), 'Vender 1');
      item.btn.setAttribute('aria-label', 'Vender 1 · ' + crop.label);
      market.set(crop.id, item);
      marketList.append(item.root);
    }
    economy.append(marketList);
    const contracts = panel('03 · Encomendas', 'Pedidos da vila');
    const orderList = el('ul', 'sz-list');
    for (const order of initial.contracts) {
      const item = row(order.label, '✦', () => act('contract', order.id), 'Entregar');
      item.btn.setAttribute('aria-label', 'Entregar · ' + order.label);
      orders.set(order.id, item);
      orderList.append(item.root);
    }
    contracts.append(orderList);
    const improvements = panel('04 · Construção', 'Oficina da fortaleza');
    const upgrades = el('ul', 'sz-list');
    for (const upgrade of initial.upgrades) {
      const item = row(upgrade.label, icons[upgrade.id] || '✧', () => act('upgrade', upgrade.id), 'Comprar');
      workshop.set(upgrade.id, item);
      upgrades.append(item.root);
    }
    improvements.append(upgrades);
    const watch = panel('05 · Defesa voluntária', 'Defesa da fronteira', 'sz-watch');
    const defenseNote = el('p', 'sz-note'), defenseStats = el('p', 'sz-defense-stats');
    const defend = button('Iniciar defesa', () => act('defend'));
    watch.append(defenseNote, defenseStats, defend);
    const orchard=createOrchardLedger({initial,act,remote:allowRemoteClearing});
    left.append(field, orchard.root, improvements);
    right.append(economy, contracts, watch);
    main.append(left, right);
    frame.append(top, hero, feedback, saveNotice, main);
    dialog.append(frame);
    document.body.append(dialog);
    return { orchard, dialog, title, coins, basket, fields, feedback, saveNotice, defenseNote, defenseStats, defend };
  }
  function close() {
    if (!ui?.dialog.open) return;
    clearInterval(timer);
    timer = undefined;
    ui.dialog.close();
    if (returnFocus?.isConnected) returnFocus.focus();
    returnFocus = undefined;
  }
  function leave(handler) {
    close();
    handler();
  }
  function open(trigger = document.activeElement) {
    if (ui?.dialog.open) return;
    const initial = getFarm();
    returnFocus = trigger;
    seed ||= initial.crops[0]?.id;
    if (!ui) ui = makeFarm(initial);
    announce();
    update(initial);
    ui.dialog.scrollTop = 0;
    ui.dialog.showModal();
    ui.title.focus();
    timer = setInterval(refresh, 1000);
  }
  return { open, close };
}
