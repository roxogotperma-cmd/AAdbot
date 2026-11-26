const db = require('./db');
const cfg = require('./config');
const { today } = require('./util');

const isOwner = (id) => id === cfg.OWNER_ID;
const isAdmin = (id) => id === cfg.OWNER_ID || db.data.admins.includes(id);
const isPremium = (u) => !!u && (u.premiumUntil === -1 || u.premiumUntil > Date.now());

function limits(u) {
  const s = db.data.settings;
  const p = isPremium(u);
  return {
    premium: p,
    accounts: p ? s.premiumAccounts : s.freeAccounts,
    groups: p ? Infinity : s.freeGroups,
    daily: p ? s.premiumDaily : s.freeDaily,
    timers: p ? cfg.PREMIUM_TIMERS : cfg.FREE_TIMERS,
  };
}
const userAccounts = (uid) =>
  Object.values(db.data.accounts).filter((a) => a.owner === uid).sort((a, b) => a.createdAt - b.createdAt);

function effTimer(acc, u) {
  const L = limits(u);
  const m = acc.timerMin || 30;
  return L.timers.includes(m) ? m : L.timers.includes(30) ? 30 : L.timers[0];
}
function effAd(acc, u) {
  if (isPremium(u) && acc.adUrl) return acc.adUrl;
  return u.adUrl || acc.adUrl || '';
}
const wantTag = (acc, u) => !(isPremium(u) && acc.removeTag);
function dayCount(u) {
  const d = today();
  if (!u.day || u.day.d !== d) u.day = { d, n: 0 };
  return u.day.n;
}
const capReached = (u) => dayCount(u) >= limits(u).daily;
function allowedAccount(acc, u) {
  const list = userAccounts(u.id);
  return list.findIndex((a) => a.id === acc.id) < limits(u).accounts;
}
module.exports = { isOwner, isAdmin, isPremium, limits, userAccounts, effTimer, effAd, wantTag, dayCount, capReached, allowedAccount };
