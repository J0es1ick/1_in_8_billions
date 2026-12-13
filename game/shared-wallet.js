// Common bills are settled once. Each person's remaining contribution keeps its owner.
export function projectSharedWallet(s, mate, income, partnerIncome, bills) {
  if (!mate) return null;
  const previous =
    s.sharedWallet?.partnerId === mate.id ? s.sharedWallet : null;
  const openingOwn = previous?.own ?? 0,
    openingPartner = previous?.partner ?? 0;
  const reserveTarget = Math.ceil(bills / 2);
  const needed = Math.max(
    0,
    bills + reserveTarget - openingOwn - openingPartner,
  );
  const ownPlan = Math.floor(income * 0.4),
    partnerPlan = Math.floor(partnerIncome * 0.4);
  const planned = ownPlan + partnerPlan;
  const deposit = Math.min(needed, planned);
  const partnerDeposit = planned
    ? Math.round((deposit * partnerPlan) / planned)
    : 0;
  const shortfall = Math.max(0, bills - openingOwn - openingPartner - deposit);
  const ownDeposit = deposit - partnerDeposit + shortfall;
  const ownFunds = openingOwn + ownDeposit,
    partnerFunds = openingPartner + partnerDeposit;
  const total = ownFunds + partnerFunds;
  const ownSpent = total ? Math.round((bills * ownFunds) / total) : 0;
  const partnerSpent = bills - ownSpent;
  return {
    partnerId: mate.id,
    year: s.year,
    income,
    partnerIncome,
    bills,
    openingOwn,
    openingPartner,
    ownDeposit,
    partnerDeposit,
    shortfall,
    ownSpent,
    partnerSpent,
    own: ownFunds - ownSpent,
    partner: partnerFunds - partnerSpent,
  };
}
export function settleSharedWallet(s, plan) {
  if (plan)
    s.sharedWallet = {
      partnerId: plan.partnerId,
      own: plan.own,
      partner: plan.partner,
      last: plan,
    };
}
export function closeSharedWallet(s, inheritPartner = false) {
  const wallet = s.sharedWallet;
  if (!wallet) return 0;
  const partner = s.people[wallet.partnerId];
  if (partner && !inheritPartner)
    partner.privateSavings = (partner.privateSavings ?? 0) + wallet.partner;
  const released = wallet.own + (inheritPartner ? wallet.partner : 0);
  s.cash += released;
  s.sharedWallet = null;
  return released;
}
export function transferShared(s, mate, direction, amount) {
  if (!mate || !Number.isSafeInteger(amount) || amount <= 0) return false;
  const wallet = s.sharedWallet ?? { partnerId: mate.id, own: 0, partner: 0 };
  if (wallet.partnerId !== mate.id) return false;
  if (direction === "deposit" && s.cash >= amount) {
    s.cash -= amount;
    wallet.own += amount;
  } else if (direction === "withdraw" && wallet.own >= amount) {
    s.cash += amount;
    wallet.own -= amount;
  } else return false;
  s.sharedWallet = wallet;
  return true;
}

export const worth = (s) =>
  Math.round(
    s.cash +
      (s.sharedWallet?.own ?? 0) +
      (s.savings ?? 0) +
      (s.investment ?? 0) +
      s.company.value * s.company.share +
      s.homeValue -
      s.debt,
  );
