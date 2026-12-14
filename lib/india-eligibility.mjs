/**
 * Conservative geography classifier. Unknown is NOT an approval.
 * Do not use a country word buried in generic page chrome as eligibility evidence.
 */
const INDIA = /\b(india|bharat|bengaluru|bangalore|hyderabad|pune|mumbai|chennai|gurugram|gurgaon|noida|delhi|kolkata|ahmedabad|jaipur|indore|bhopal|nagpur)\b/i;
const GLOBAL = /\b(worldwide|work from anywhere|anywhere in the world|globally remote|remote globally|global remote|any country|all countries)\b/i;
const REMOTE = /\b(remote|work from home|wfh|distributed)\b/i;
const RESTRICTED = /\b(us(?:a)? only|united states only|uk only|united kingdom only|canada only|europe only|eu only|emea only|remote[\s,–:-]+(?:us|usa|uk|canada|europe|emea)|(?:must|need to) (?:be )?based in (?:the )?(?:us|usa|united states|uk|united kingdom|canada|europe)|(?:us|usa|united states|uk|united kingdom|canada|europe) residents? only|(?:not|excluding|except) (?:available )?(?:in |to )?india|india (?:is )?not (?:eligible|supported|available))\b/i;
const HYBRID = /\b(hybrid|on[ -]?site|in[ -]?office|office based)\b/i;
function normalize(value) { return String(value || '').replace(/\s+/g, ' ').trim(); }
export function assessIndiaEligibility({location = '', description = '', title = ''} = {}) {
  const loc = normalize(location);
  const desc = normalize(description).slice(0, 12000);
  const role = normalize(title);
  const combined = [loc, desc].filter(Boolean).join(' | ');
  const hasIndia = INDIA.test(loc);
  const hasGlobal = GLOBAL.test(loc) || /\bremote\s*[-–:,/]?\s*(?:global|worldwide)\b/i.test(loc);
  const blocked = RESTRICTED.test(combined);
  if (blocked) return { status: 'ineligible', reason: 'Explicit geography restriction; inspect posting for conflicting statements' };
  if (hasIndia) {
    if (HYBRID.test(loc) && !REMOTE.test(loc)) return {status:'eligible_india_onsite',reason:'India-based on-site or hybrid role'};
    return {status:'eligible_india',reason:'India stated in posting location'};
  }
  if (hasGlobal) return {status:'eligible_global',reason:'Worldwide/global location explicitly stated'};
  // The full JD may mention India incidentally; require proximity to a hiring or work-location phrase.
  if (/\b(?:remote|work|hire|hiring|based|location|eligible|applicants?)\b.{0,48}\bindia\b|\bindia\b.{0,48}\b(?:remote|work|hire|hiring|based|location|eligible|applicants?)\b/i.test(desc))
    return {status:'eligible_india',reason:'Description ties India to hiring or work location'};
  return {status:'unknown',reason:loc ? 'Location does not confirm India eligibility' : 'No reliable candidate-location evidence'};
}
export function assessRole(title = '', criteria = {}) {
  const t = normalize(title).toLowerCase();
  const blocked = (criteria.blocked_phrases || []).some(x => t.includes(String(x).toLowerCase()));
  const allowed = (criteria.allowed_titles || []).some(x => {
    const term = String(x).toLowerCase();
    return term === 'go' ? /\bgo\b/.test(t) : t.includes(term);
  });
  if (blocked || !allowed) return {status:'reject',reason:'Title mismatch'};
  const exp = t.match(/(?:\b|\()(\d{1,2})\s*(?:\+|[-–]\s*(\d{1,2}))?\s*(?:years?|yrs?)\b/i);
  const max = Number(criteria.experience?.max_years ?? 99);
  if (exp && Number(exp[1]) > max) return {status:'reject',reason:'Experience requirement exceeds maximum'};
  return {status:'match',reason:'Title and experience compatible'};
}
