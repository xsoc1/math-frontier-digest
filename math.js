/* Mathematics in the digest. Keep the source text separate from its presentation. */
(function (root) {
  'use strict';
  const powers = '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿⁱ';
  const indices = '₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₙᵢₖ';
  const translate = (s, alphabet) => [...s].map(c => '0123456789+-=()nik'[alphabet.indexOf(c)]).join('');
  const symbols = { '⌈':'lceil','⌉':'rceil','⌊':'lfloor','⌋':'rfloor','≤':'le','≥':'ge',
    '≠':'ne','→':'to','∞':'infty','×':'times','·':'cdot','ℓ':'ell','√':'surd' };
  const funcs = /^(?:log|ln|exp|max|min|lim|sin|cos|tan|det|dim|ker|gcd|lcm|sup|inf)$/;
  // Plain-text powers in early issues use ^97000 or ^(k^291011), not TeX's one-token rule.
  function legacy(raw) {
    if (raw.length > 260 || /^[¹²³⁰-⁾₀-₎ₙᵢₖ_^]/u.test(raw) || !/[A-Za-zΑ-ωℓℤℝℕℂℚ^¹²³⁰-⁹₀-₉]/u.test(raw)) return;
    if (!/[_^¹²³⁰-⁾₀-₎=≤≥≠<>→∈∼≈≪≫∣]/u.test(raw) && !/^\|[^|]+\|(?:\/\|[^|]+\|)?$/.test(raw)) return;
    if (/(?:[a-zA-Z]{2,}_[\w]+|_[a-zA-Z]{2,}|[a-zA-Z]\d+\.\d+\.|[=<>≤≥→−/·×]$)/.test(raw)) return;
    if ((raw.match(/[a-zA-Z]{2,}/g)||[]).some(s => !funcs.test(s) && !/^(?:[A-Z]{2,3}|[a-zA-Z]{2})$/.test(s))) return;
    const pairs = {'(':')','{':'}','[':']','⌈':'⌉','⌊':'⌋'};
    let i = 0;
    function parse(end) {
      let tex = '';
      while (i < raw.length) {
        const c = raw[i++];
        if (end && c === end) return tex;
        if (')]}⌉⌋'.includes(c)) return null;
        if (c === '^' || c === '_') {
          if (!tex) return null;
          let arg;
          if (raw[i] === '(' || raw[i] === '{') {
            arg = parse(pairs[raw[i++]]);
          } else if (raw[i] === '⌊' || raw[i] === '⌈') {
            const start = raw[i++], inner = parse(pairs[start]);
            if (!inner) return null;
            arg = start+inner+pairs[start];
          } else {
            const m = raw.slice(i).match(/^[−+-]?(?:\d+(?:\.\d+)?|[A-Za-zΑ-ωℓℕℝℂℚℤ∞]|[+-])/u);
            if (!m) return null;
            arg = m[0]; i += arg.length;
            const idx = raw.slice(i).match(/^[₀-₉ₙᵢₖ]+/u);
            if (idx) {arg += idx[0];i += idx[0].length}
            if (/^[OoΩΘ]$/.test(arg) && raw[i] === '(') {
              i++; const inner = parse(')');
              if (!inner) return null;
              arg += '(' + inner + ')';
            }
          }
          if (!arg) return null;
          tex += c+'{'+arg+'}';
        } else if (pairs[c]) {
          const inner = parse(pairs[c]);
          if (inner === null || c === '{') return null;
          tex += c+inner+pairs[c];
        } else tex += c;
      }
      return end ? null : tex;
    }
    const tex = parse();
    if (!tex) return;
    return tex.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿⁱ]+/gu, s => '^{'+translate(s,powers)+'}')
      .replace(/[₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₙᵢₖ]+/gu, s => '_{'+translate(s,indices)+'}')
      .replace(/[a-zA-Z]{2,}/g, s => funcs.test(s) ? (s==='lcm'?'\\operatorname{lcm}':'\\'+s)+' ' : s)
      .replace(/\\log +(?=\\log|[a-zA-Z])/g, '\\log\\,')
      .replace(/[ℝℂℕℚℤ]/gu, s => '\\mathbb{'+s.normalize('NFKC')+'}')
      .replace(/[⌈⌉⌊⌋≤≥≠→∞×·ℓ√]/gu, s => '\\'+symbols[s]+' ').replace(/−/g,'-').replace(/ +/g,' ').trim();
  }
  const candidate = /(?:[a-zA-Z0-9Α-ωℓℕℝℂℚℤ′¹²³⁰-⁾₀-₎ⁿⁱₙᵢₖ^_=|∣<>(){}[\]⌈⌉⌊⌋+−≤≥≠→∞×·√∈∼≈≪≫/-]|\.(?=\d)|,(?=[\dA-Za-zΑ-ω⌈⌊∞])| (?=log\b)|(?<=log) )+/gu;
  const marked = /https?:\/\/[^\s，。；、）]+|\x60[^\x60\n]+\x60|(?<!\\)(?:\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]|\$\$([\s\S]*?)(?<!\\)\$\$|\$(?![\s$])((?:\\.|[^$\n\\])+?)(?<![\s\\])\$(?![\d$]))/gu;
  function split(text, detect = true) {
    const out = [];
    function plain(raw) {
      if (!raw) return;
      if (!detect) {out.push({raw});return}
      let from = 0;
      for (const m of raw.matchAll(candidate)) {
        const tex = legacy(m[0]);
        if (!tex) continue;
        if (m.index > from) out.push({raw:raw.slice(from,m.index)});
        out.push({raw:m[0],tex,display:false});
        from = m.index+m[0].length;
      }
      if (from < raw.length) out.push({raw:raw.slice(from)});
    }
    let from = 0;
    for (const m of text.matchAll(marked)) {
      plain(text.slice(from,m.index));
      const tex = m[1] ?? m[2] ?? m[3] ?? m[4];
      out.push(tex === undefined ? {raw:m[0]} : {raw:m[0],tex:tex.trim(),display:m[2]!=null||m[3]!=null,explicit:true});
      from = m.index+m[0].length;
    }
    plain(text.slice(from));
    return out;
  }
  function options(part) {
    if (!part.tex || part.tex.length > 4096 || /\\(?:href|url|includegraphics|html\w+|class|style|def|gdef|xdef|edef|global|let|newcommand|renewcommand|require)\b/.test(part.tex))
      throw new Error('无效或不支持的公式');
    return {output:'mathml',displayMode:part.display,throwOnError:true,trust:false,strict:'ignore',maxExpand:400,maxSize:12};
  }
  function lines(text) {
    return split(text,false).map(p=>p.explicit?p.raw.replace(/\s*\n\s*/g,' '):p.raw).join('').split(/\n+/);
  }
  function append(node,text,pattern,matchFormula) {
    for (const p of split(text)) {
      if (p.tex && root.katex) {
        const matched = pattern && (matchFormula ? matchFormula(p.raw) : p.raw.search(pattern)!==-1);
        const holder = document.createElement(matched?'mark':'span');
        holder.className = 'formula'+(p.display?' block':'');
        holder.title = p.tex;
        try {
          root.katex.render(p.tex, holder, options(p));
          node.append(holder);
          continue;
        } catch { /* A bad formula must not hide or alter the rest of the article. */ }
      }
      if (!pattern) {node.append(p.raw);continue}
      p.raw.split(pattern).forEach((s,i)=>{
        if (i%2) {const mark=document.createElement('mark');mark.textContent=s;node.append(mark)}
        else node.append(s);
      });
    }
  }
  const api = {split,options,append,lines};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DigestMath = api;
})(globalThis);
