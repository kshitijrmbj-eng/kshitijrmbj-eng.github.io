// Free helper: turns a short typed request into something the app can do.
// It runs entirely on this device. No AI service, no key, nothing is sent anywhere.
// parseAsk(text, now) -> {kind, text, tokens, type, typeWord, sub, period, ...}
(() => {
const MON = ['january','february','march','april','may','june','july','august','september','october','november','december'];
const monIdx = w => MON.findIndex(m => w === m || w === m.slice(0, 3) || (w === 'sept' && m === 'september'));
const MONRE = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const day = (d, n = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const TYPEW = [['Motor', /\b(motor|car|cars|bike|bikes|vehicle|vehicles|two[ -]?wheeler|truck)\b/], ['Fire', /\bfire\b/], ['Health', /\b(health|mediclaim)\b/], ['Marine', /\bmarine\b/], ['Life', /\blife\b/]];
const STOP = new Set(('a an the of for to from in on at by with and or is are was were be do does did i me my mine we our you your it its this that these those there any all please pls can could will would should have has had get got give show list find search tell see open view need want what which who whom when where how many much count number no total sum amount rs inr rupees ' +
  'policy policies insurance insured customer customers client clients party detail details record records entry entries data name phone mobile sub-agent sub-agents subagent subagents sub agent agents broker ' +
  'renew renewal renewals renewing expire expires expiring expired expiry due dues overdue lapse lapsed lapsing upcoming coming soon ending ends end ' +
  'pending credit outstanding unpaid balance owe owes owed payment payments paid pay premium premiums collection collected collect received receive money ' +
  'remind reminder reminders whatsapp message messages send draft write commission commissions payout payouts earned earning earnings income net share statement ' +
  'started starting start issued sold new saved added made between during within next last as now up summary').split(' '));

// Finds a time period and returns it with the text that is left over.
function period(s, now) {
  const t = day(now), y = t.getFullYear(), m = t.getMonth(), wd = (t.getDay() + 6) % 7;
  const mo = (yy, mm) => [new Date(yy, mm, 1), new Date(yy, mm + 1, 0)];
  const mname = d => `${MON[d.getMonth()][0].toUpperCase()}${MON[d.getMonth()].slice(1)} ${d.getFullYear()}`;
  const fy = m >= 3 ? y : y - 1;
  const rules = [
    [/\b(next|coming|within|in|last|past|previous)\s+(?:the\s+)?(?:next\s+|last\s+)?(\d{1,3})\s*(day|week|month)s?\b/, x => {
      const back = /last|past|previous/.test(x[0]), n = +x[2];
      const far = x[3] === 'month' ? new Date(y, m + (back ? -n : n), t.getDate()) : day(t, (back ? -n : n) * (x[3] === 'week' ? 7 : 1));
      return [back ? far : t, back ? t : far, `${back ? 'last' : 'next'} ${n} ${x[3]}${n === 1 ? '' : 's'}`]; }],
    [/\b(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})\s*(?:to|till|until|and|-)\s*(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})\b/, x => [new Date(+x[3], x[2] - 1, +x[1]), new Date(+x[6], x[5] - 1, +x[4]), `${x[1]}/${x[2]}/${x[3]} to ${x[4]}/${x[5]}/${x[6]}`]],
    [/\btoday\b/, () => [t, t, 'today']],
    [/\btomorrow\b/, () => [day(t, 1), day(t, 1), 'tomorrow']],
    [/\byesterday\b/, () => [day(t, -1), day(t, -1), 'yesterday']],
    [/\bthis week\b/, () => [day(t, -wd), day(t, 6 - wd), 'this week']],
    [/\bnext week\b/, () => [day(t, 7 - wd), day(t, 13 - wd), 'next week']],
    [/\blast week\b/, () => [day(t, -7 - wd), day(t, -1 - wd), 'last week']],
    [/\bthis month\b/, () => [...mo(y, m), 'this month, ' + mname(t)]],
    [/\bnext month\b/, () => [...mo(y, m + 1), 'next month, ' + mname(new Date(y, m + 1, 1))]],
    [/\blast month\b/, () => [...mo(y, m - 1), 'last month, ' + mname(new Date(y, m - 1, 1))]],
    [/\b(this|last|next)\s+(?:financial year|fy)\b/, x => { const f = fy + ({ last: -1, next: 1 }[x[1]] || 0); return [new Date(f, 3, 1), new Date(f + 1, 2, 31), `financial year ${f}-${String(f + 1).slice(2)}`]; }],
    [/\b(this|last|next)\s+year\b/, x => { const f = y + ({ last: -1, next: 1 }[x[1]] || 0); return [new Date(f, 0, 1), new Date(f, 11, 31), `year ${f}`]; }],
    // "in March", "March 2027". A bare month word needs in/of/for/during or a year, so names such as May are left alone.
    [new RegExp(`\\b(?:(?:in|of|for|during)\\s+${MONRE}(?:\\s+(\\d{4}))?|${MONRE}\\s+(\\d{4}))\\b(?!(?<=\\bmay)\\s+[a-z])`), (x, want) => {
      const mi = monIdx((x[1] || x[3])), yr = +(x[2] || x[4]) || (want === 'past' ? (mi > m ? y - 1 : y) : (mi < m ? y + 1 : y));
      return [...mo(yr, mi), mname(new Date(yr, mi, 1))]; }],
  ];
  return want => {
    for (const [re, fn] of rules) { const x = s.match(re); if (x) { const r = fn(x, want); return { from: r[0], to: r[1], label: r[2], rest: s.replace(x[0], ' ') }; } }
    return null;
  };
}

const amount = (n, u) => { const v = parseFloat(String(n).replace(/,/g, '')); return Math.round(v * (/^k|^thousand/i.test(u || '') ? 1e3 : /^la(?:kh|c)/i.test(u || '') ? 1e5 : 1) * 100) / 100; };
const AMT = '(?:rs\\.?\\s*|inr\\s*|₹\\s*)?(\\d[\\d,]*(?:\\.\\d{1,2})?)(?![\\d\\/.-]*\\d)\\s*(k|thousand|lakhs?|lacs?)?\\b(?!\\s*(?:days?|weeks?|months?)\\b)(?:\\s*(?:rs|rupees|\\/-))?';
function payMode(s) {
  return /\b(upi|gpay|google pay|phonepe|phone pe|paytm|bhim)\b/i.test(s) ? 'UPI' : /\b(cheque|check|chq)\b/i.test(s) ? 'Cheque' :
    /\b(neft|rtgs|imps|online|card|bank transfer|net ?banking)\b/i.test(s) ? 'Online / NEFT / card' : /\b(through|via|by)\s+(?:the\s+)?sub[- ]?agent\b/i.test(s) ? 'Through sub-agent' : /\bcash\b/i.test(s) ? 'Cash' : '';
}
const toks = s => s.toLowerCase().replace(/[?!,;:|"“”()]/g, ' ').replace(/['’]s\b/g, '').replace(/['’]/g, '').split(/\s+/).map(w => w.replace(/^[.\-\/]+|[.\-\/]+$/g, '')).filter(w => w && !STOP.has(w));

// "Received 5000 from Ramesh by UPI ref 1234 on 20/12/2026"
function payment(raw, now) {
  const verb = '(?:received|receive|recd|got|collected|paid|pays|record(?:\\s+(?:a\\s+)?payment)?(?:\\s+of)?)';
  const m = raw.match(new RegExp(`\\b${verb}\\s+(?:a\\s+)?(?:payment\\s+)?(?:of\\s+)?${AMT}`, 'i')) || raw.match(new RegExp(`${AMT}\\s+(?:was\\s+|is\\s+)?(?:received|recd|collected|paid)\\b`, 'i'));
  if (!m || /^\d{10,}$/.test(m[1])) return null;
  const amt = amount(m[1], m[2]); if (!amt) return null;
  let s = raw.replace(m[0], ' | ');
  let date = null, x;
  if ((x = s.match(/\b(?:on\s+)?(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})\b/i))) { date = new Date(+x[3], x[2] - 1, +x[1]); s = s.replace(x[0], ' | '); }
  else if ((x = s.match(/\bon\s+(\d{1,2})[\/.-](\d{1,2})\b/i))) { date = new Date(now.getFullYear(), x[2] - 1, +x[1]); if (date > now) date.setFullYear(date.getFullYear() - 1); s = s.replace(x[0], ' | '); }
  else if ((x = s.match(/\b(today|yesterday)\b/i))) { date = day(now, /yes/i.test(x[1]) ? -1 : 0); s = s.replace(x[0], ' | '); }
  const mode = payMode(s);
  let ref = '', acct = '';
  if ((x = s.match(/\b(?:ref(?:erence)?|utr|cheque no|chq no|txn)\.?\s*(?:no\.?|number)?\s*[:#]?\s*([A-Za-z0-9\-\/]*\d[A-Za-z0-9\-\/]*)/i))) { ref = x[1]; s = s.replace(x[0], ' | '); }
  if ((x = s.match(/\bin(?:to)?\s+(?:my\s+|the\s+)?([A-Za-z][A-Za-z0-9 ]*?)\s+(?:account|a\/c)\b/i))) { acct = x[1].trim(); s = s.replace(x[0], ' | '); }
  s = s.replace(/\b(?:by|via|through|in|on|using)?\s*(?:the\s+)?(?:sub[- ]?agent|upi|gpay|google pay|phonepe|phone pe|paytm|bhim|cheque|check|chq|neft|rtgs|imps|online|card|bank transfer|net ?banking|cash)\b/gi, ' | ');
  const from = s.match(/\bfrom\s+([^|]+)/i);
  return { kind: 'record', amt, date, mode, ref, acct, tokens: toks(from ? from[1] : s) };
}

// "Add motor policy for Ramesh Kumar, phone 9876543210, policy no ABC/123, company ICICI Lombard, from 01/01/2027 to 31/12/2027, premium 12500"
function newPolicy(raw) {
  if (!/^\s*(?:please\s+)?(?:(?:add|create|enter|make)\b[^,]*?\bpolicy\b|new\s+(?:\w+\s+)?policy\b)/i.test(raw)) return null;
  const DATE = '\\d{1,2}[\\/.-]\\d{1,2}[\\/.-]\\d{4}';
  const L = [
    ['net', 'net premium'], ['prem', '(?:total |gross )?premium'], ['si', 'sum insured|idv'],
    ['no', 'policy\\s*(?:no\\b\\.?|number|#)'], ['phone', 'phone(?:\\s*(?:no\\b\\.?|number))?|mobile(?:\\s*(?:no\\b\\.?|number))?|mob\\b\\.?'],
    ['reg', '(?:vehicle|registration|regn?)\\s*(?:no\\b\\.?|number)?'], ['model', 'model'],
    ['sub', 'sub[- ]?agent'], ['agent', 'broker|agent'], ['insurer', 'insurance company|insurer|company|with'],
    ['from', `(?:valid |start(?:s|ing)? |period )?(?:from|start(?:s|ing)?|on)\\s+(?=${DATE})`],
    ['to', `(?:valid |period )?(?:to|till|until|upto|expir(?:y|es|ing)(?:\\s+(?:date|on))?|ends?)\\s+(?=${DATE})`],
    ['name', 'insured name|customer name|insured|customer|name|for'],
  ];
  const re = new RegExp('(?:^|[\\s,;])(?:' + L.map(([k, r]) => `(?<${k}>${r})`).join('|') + ')(?=[\\s:=#]|\\d|$)', 'gi');
  const head = raw.match(/^.*?\bpolicy\b(?!\s*(?:no\b|number|#))/i), body = head ? raw.slice(head[0].length) : raw;
  const hits = [...body.matchAll(re)], f = {};
  hits.forEach((h, i) => {
    const k = Object.keys(h.groups).find(g => h.groups[g] !== undefined);
    const v = body.slice(h.index + h[0].length, hits[i + 1]?.index ?? body.length).split(/[;\n]|,(?!\d{2,3}\b)/).map(z => z.replace(/^[\s:=#]+|[\s.]+$/g, '').replace(/^is\s+/i, '')).find(Boolean) || '';
    if (v && !f[k]) f[k] = v;
  });
  const dt = v => { const x = String(v || '').match(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/); return x ? `${x[1].padStart(2, '0')}/${x[2].padStart(2, '0')}/${x[3]}` : ''; };
  const mny = v => { const x = String(v || '').match(new RegExp(AMT, 'i')); return x ? amount(x[1], x[2]) : null; };
  const ph = String(f.phone || '').replace(/\D/g, '') || (raw.match(/(?:^|[^\dA-Za-z\/-])((?:\+?91[ -]?)?[6-9]\d{9})(?![\dA-Za-z\/-])/) || [])[1] || '';
  const reg = (f.reg || (raw.match(/\b[A-Z]{2}[ -]?\d{1,2}[ -]?[A-Z]{1,3}[ -]?\d{4}\b/i) || [])[0] || '').toUpperCase();
  const type = (TYPEW.find(([, r]) => r.test((head ? head[0] : raw).toLowerCase())) || [reg ? 'Motor' : 'Other'])[0];
  return { kind: 'add', type, name: f.name || '', phone: ph, no: f.no || '', insurer: f.insurer || '', from: dt(f.from), to: dt(f.to), prem: mny(f.prem), net: mny(f.net), si: mny(f.si), reg, model: f.model || '', sub: f.sub || '', agent: f.agent || '' };
}

window.parseAsk = (raw, now = new Date()) => {
  raw = String(raw || '').trim();
  let s = raw.toLowerCase().replace(/\s+/g, ' ');
  if (!s || /^(help|hi|hello|hey|what can you do)\b/.test(s)) return { kind: 'help' };
  const direct = newPolicy(raw) || payment(raw, now); if (direct) return direct;
  const has = re => re.test(s);
  const payish = has(/\b(payments?|premiums?|pay|credit|money|balance|outstanding|unpaid|owes?|owed)\b/), renish = has(/\b(renew\w*|expir\w*|laps\w*)\b/);
  let kind = 'find', about = '';
  if (has(/\b(commissions?|payouts?|earn\w*)\b/)) kind = 'commission';
  else if (has(/\b(remind\w*|whatsapp|messages?)\b/)) { kind = 'remind'; about = renish ? 'renewal' : payish || has(/\bpending\b/) ? 'payment' : ''; }
  else if (renish) kind = 'renewals';
  else if (has(/\b(pending|credit|outstanding|unpaid|balance|owes?|owed|dues)\b/) || (payish && has(/\b(due|overdue)\b/))) kind = 'pending';
  else if (has(/\b(payments?|received|collect\w*)\b/)) kind = 'received';
  else if (has(/\b(due|overdue)\b/)) kind = 'renewals';
  const past = !['renewals', 'remind'].includes(kind) || has(/\bexpired|lapsed\b/);
  const per = period(s, now)(past ? 'past' : 'next'); if (per) s = per.rest;
  let sub = ''; const sm = s.match(/\bsub[- ]?agent\s+(?!accounts?\b|commissions?\b|payouts?\b)(.+)/);
  if (sm) { sub = toks(sm[1]).join(' '); s = s.replace(sm[0], ' '); }
  const tw = TYPEW.find(([, r]) => r.test(s)); let typeWord = '';
  if (tw) { typeWord = s.match(tw[1])[0]; s = s.replace(tw[1], ' '); }
  return { kind, about, type: tw ? tw[0] : '', typeWord, sub, tokens: toks(s), expired: kind === 'renewals' && !per && /\b(expired|lapsed|overdue)\b/.test(raw.toLowerCase()), period: per ? { from: per.from, to: per.to, label: per.label } : null };
};
})();
